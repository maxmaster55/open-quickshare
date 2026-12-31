<template>
	<div class="gg app">
		<ToastNotification />
		<SettingsModal :vm="vm" @close="settingsOpen = false" />
		<HistoryModal
			v-if="historyOpen" :enabled="keepHistory" :open-url="openUrl" :copy-text="writeToClipboard"
			@close="historyOpen = false" />

		<Heading @open-settings="settingsOpen = true" @open-history="historyOpen = true" />

		<SideMenu :vm="vm" @invert-visibility="invertVisibility(vm)" @clear-sending="clearSending(vm)" />

		<main class="main">
			<TransferCard
				v-for="item in transfers" :key="item.id" :item="item" :speed="rates[item.id]?.speed"
				:can-retry="canRetry(item)" :handshake-drop="handshakeDrops.has(item.id)"
				@accept="(always: boolean) => acceptTransfer(item, always)"
				@decline="sendCmd(vm, item.id, 'RejectTransfer')"
				@cancel="sendCmd(vm, item.id, 'CancelTransfer')"
				@retry="retrySend(item)"
				@clear="removeRequest(vm, item.id)"
				@open="openUrl"
				@copy="writeToClipboard" />

			<ContentStatus
				:vm="vm" :devices="nearby" @send="(id: string) => sendInfo(vm, id)"
				@outbound-payload="(el: OutboundPayload) => outboundPayload = el" @discovery-running="discoveryRunning = true;" />
		</main>
	</div>
</template>

<script lang="ts">
import { ref, nextTick } from 'vue'
import { UnlistenFn, listen } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { getVersion } from '@tauri-apps/api/app';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { getStore } from "@tauri-apps/plugin-store";
import { isPermissionGranted, requestPermission } from '@tauri-apps/plugin-notification';
import { open as tauriDialog } from '@tauri-apps/plugin-dialog';

import { ChannelMessage } from '@martichou/core_lib/bindings/ChannelMessage';
import { EndpointInfo } from '@martichou/core_lib/bindings/EndpointInfo';
import { OutboundPayload } from '@martichou/core_lib/bindings/OutboundPayload';
import { Visibility } from '@martichou/core_lib/bindings/Visibility';

import { t } from '../i18n';
import { addHistory, entryFor, loadHistory } from '../vue_lib/history';
import { ToastNotification, ToDelete, stateToDisplay, numberToVisibility, DisplayedItem, useToastStore, opt, ToastType, utils } from '../vue_lib';

import SettingsModal from '../composables/SettingsModal.vue';
import Heading from '../composables/Heading.vue';
import SideMenu from '../composables/SideMenu.vue';
import ContentStatus from '../composables/ContentStatus.vue';
import TransferCard from '../composables/TransferCard.vue';
import HistoryModal from '../composables/HistoryModal.vue';

export default {
	name: "HomePage",

	components: {
		ToastNotification,
		SettingsModal,
		Heading,
		SideMenu,
		ContentStatus,
		TransferCard,
		HistoryModal
	},

	async setup() {
		const store = (await getStore(".settings.json"))!;
		const toastStore = useToastStore();

		const dialogOpen = tauriDialog;

		return {
			stateToDisplay,
			t,
			store,
			toastStore,
			invoke,
			getVersion,
			dialogOpen,
			...utils
		};
	},

	data() {
		return {
			isAppInForeground: false,
			discoveryRunning: ref(false),
			isDragHovering: ref(false),
			pasteInFlight: ref(false),

			requests: ref<ChannelMessage[]>([]),
			endpointsInfo: ref<EndpointInfo[]>([]),
			toDelete: ref<ToDelete[]>([]),
			handshakeDrops: new Set<string>(),
			rates: {} as Record<string, { t: number; bytes: number; speed: number }>,
			outboundPayload: ref<OutboundPayload | undefined>(),

			unlisten: Array<UnlistenFn>(),

			version: opt<string>(),

			filemanagerMenu: ref<boolean>(true),
			visibility: ref<Visibility>('Visible'),
			downloadPath: ref<string | undefined>(),

			hostname: ref<string>(),
			connectingId: opt<string>(),

			settingsOpen: ref<boolean>(false),
			historyOpen: ref<boolean>(false),
			keepHistory: ref<boolean>(true),
		};
	},

	mounted: function () {
		nextTick(async () => {
			await this.getLanguage(this);
			await this.getDeviceName(this);
			this.version = await getVersion();

			await this.getVisibility(this);

			await this.getFileManagerMenu(this);
			await this.getDownloadPath(this);
			await this.getKeepHistory(this);
			await loadHistory();

			// Check permission for notification
			if (!await isPermissionGranted()) {
				await requestPermission();
			}

			this.unlisten.push(
				await listen('rs2js_visibility', (event) => {
					// The tray toggle changed visibility; keep the UI in sync.
					const v = numberToVisibility[event.payload as number];
					if (v) this.visibility = v;
				})
			);

			this.unlisten.push(
				await listen('rs2js_channelmessage', async (event) => {
					const cm = event.payload as ChannelMessage;
					// The transfer now has a real state; the endpoint's
					// "Connecting…" placeholder is done.
					if (this.connectingId === cm.id) this.connectingId = null;
					const idx = this.requests.findIndex((el) => el.id === cm.id);

					if (cm.state === "Disconnected") {
						// A drop before SendingFiles on an outbound BLE transfer is the
						// phone abandoning the handshake — typically because its
						// unassociated Wi-Fi radio is scanning and starving Bluetooth
						// (it never even shows a consent prompt). Tag it so the card
						// can explain instead of shrugging "unexpected". A non-BLE id
						// is a network endpoint; its failures are reachability, not
						// handshake, so it gets no such tag.
						const prevState = idx !== -1 ? this.requests.at(idx)?.state : undefined;
						if (cm.rtype === 'Outbound' && cm.id.startsWith('ble://')
							&& prevState !== 'SendingFiles' && prevState !== 'Finished') {
							this.handshakeDrops.add(cm.id);
						}
						// A Wi-Fi endpoint that failed to connect is a stale mDNS
						// card (the device left the network) — remove it so it can't
						// be clicked again; the live BLE card stays.
						const eidx = this.endpointsInfo.findIndex((e) => e.id === cm.id && !e.ble_addr);
						if (eidx !== -1) this.endpointsInfo.splice(eidx, 1);
						this.toDelete.push({
							id: cm.id,
							triggered: new Date().getTime()
						});
					} else {
						this.handshakeDrops.delete(cm.id);
					}

					// Transfer-speed bookkeeping (EMA) for the progress card.
					const ack = cm.meta?.ack_bytes as number | undefined;
					if (ack !== undefined && ['SendingFiles', 'ReceivingFiles'].includes(cm.state ?? '')) {
						const now = Date.now();
						const r = this.rates[cm.id];
						if (!r) {
							this.rates[cm.id] = { t: now, bytes: ack, speed: 0 };
						} else if (now - r.t >= 250 && ack >= r.bytes) {
							const inst = (ack - r.bytes) / ((now - r.t) / 1000);
							this.rates[cm.id] = { t: now, bytes: ack, speed: r.speed > 0 ? r.speed * 0.7 + inst * 0.3 : inst };
						}
					} else if (['Finished', 'Cancelled', 'Rejected'].includes(cm.state ?? '')) {
						delete this.rates[cm.id];
					}

					// Auto-accept transfers from trusted devices.
					if (cm.state === 'WaitingForUserConsent') {
						const from = cm.meta?.source?.name;
						if (from && (await utils.getTrusted(this.vm)).includes(from)) {
							utils.sendCmd(this.vm, cm.id, 'AcceptTransfer');
							this.toastStore.addToast(t('auto_accepted', { name: from }), ToastType.Info);
						}
					}

					// Desktop notification when a transfer lands and the window
					// isn't focused (tray / background use).
					if (cm.state === 'Finished' && cm.rtype === 'Inbound' && !document.hasFocus()) {
						if (await isPermissionGranted()) {
							const from = cm.meta?.source?.name ?? t('nearby_device');
							// Via Rust so it carries our app name and icon (the
							// plugin's would show up as "open-quickshare").
							await invoke('notify', {
								title: 'Open QuickShare',
								body: cm.meta?.files?.length
									? t('notif_received_files', { count: cm.meta.files.length, name: from })
									: t('notif_received_text', { name: from }),
							});
						}
					}

					// TODO - Automatically open || copy to clipboard + toast

					if (idx !== -1) {
						const prev = this.requests.at(idx);
						const merged = {
							...cm,
							state: cm.state ?? prev!.state,
							meta: cm.meta ?? prev!.meta,
						};
						// Update the existing message at index 'idx'
						this.requests.splice(idx, 1, merged);
						// Remember it once, when it reaches its final state.
						const ended = ['Finished', 'Cancelled', 'Rejected', 'Disconnected'];
						if (this.keepHistory && cm.state && !ended.includes(prev!.state ?? '')) {
							const device = merged.meta?.source?.name
								?? this.endpointsInfo.find((e) => e.id === cm.id)?.name
								?? 'Unknown';
							const entry = entryFor(merged, device);
							if (entry) addHistory(entry).catch((e) => console.error('history: could not save', e));
						}
					} else {
						// Push the new message if not found
						this.requests.push(cm);
					}

					return;
				})
			);

			this.unlisten.push(
				await listen('rs2js_endpointinfo', (event) => {
					const ei = event.payload as EndpointInfo;
					const idx = this.endpointsInfo.findIndex((el) => el.id === ei.id);

					if (!ei.present) {
						if (idx !== -1) {
							this.endpointsInfo.splice(idx, 1);
						}

						return;
					}

					if (idx !== -1) {
						this.endpointsInfo.splice(idx, 1, ei);
					} else {
						this.endpointsInfo.push(ei);
					}
				})
			);

			this.unlisten.push(
				await listen('visibility_updated', async () => {
					console.log("Visibility changed");
					await this.getVisibility(this);
				})
			);

			// "Send via Quick Share" from the file manager (`--send <files>`):
			// collect files queued before the UI was up, and later requests.
			this.unlisten.push(await listen('rs2js_send_files', () => this.collectPendingSend()));
			await this.collectPendingSend();

			this.unlisten.push(
				await getCurrentWindow().onDragDropEvent(async (event) => {
					if (event.payload.type === 'over') {
						this.isDragHovering = true;
					} else if (event.payload.type === 'drop') {
						console.log("Dropped");
						this.isDragHovering = false;
						this.outboundPayload = {
							Files: event.payload.paths
						} as OutboundPayload;
						if (!this.discoveryRunning) await invoke('start_discovery');
						this.discoveryRunning = true;
					} else {
						this.isDragHovering = false;
					}
				})
			);

			// Paste-to-share: Ctrl/Cmd+V and Ctrl+Shift+V share the clipboard
			// (files as-is, text as a generated .txt). WebKitGTK never fires a
			// 'paste' event outside editable elements, so listen for the key.
			const onPasteKey = (e: KeyboardEvent) => {
				if (!(e.ctrlKey || e.metaKey) || e.altKey || (e.key !== 'v' && e.key !== 'V') || e.repeat) return;
				const el = document.activeElement;
				if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || (el as HTMLElement).isContentEditable)) return;
				e.preventDefault();
				this.pasteFromClipboard();
			};
			window.addEventListener('keydown', onPasteKey);
			this.unlisten.push(() => window.removeEventListener('keydown', onPasteKey));

		});
	},

	unmounted: function() {
		this.unlisten.forEach((el) => el());
	},

	computed: {
		vm() {
			return this;
		},
		displayedIsEmpty(): boolean {
			return this.displayedItems.length == 0
		},
		displayedItems(): Array<DisplayedItem> {
			return this._displayedItems(this);
		},
		transfers(): Array<DisplayedItem> {
			return this.displayedItems.filter((item) => !item.endpoint);
		},
		nearby(): Array<DisplayedItem> {
			return this.displayedItems.filter((item) => item.endpoint);
		}
	},

	methods: {
		collectPendingSend: async function() {
			const files = await invoke('take_pending_send') as string[] | null;
			if (files === null) return;
			if (files.length === 0) {
				this.toastStore.addToast(t('only_files'), ToastType.Error);
				return;
			}
			this.outboundPayload = {
				Files: files
			} as OutboundPayload;
			if (!this.discoveryRunning) await invoke('start_discovery');
			this.discoveryRunning = true;
			this.toastStore.addToast(t('choose_device', { count: files.length }), ToastType.Info);
		},
		pasteFromClipboard: async function() {
			if (this.pasteInFlight) return;
			this.pasteInFlight = true;
			try {
				const res = await invoke('resolve_paste') as { paths: string[], is_text: boolean };
				this.outboundPayload = {
					Files: res.paths
				} as OutboundPayload;
				if (!this.discoveryRunning) await invoke('start_discovery');
				this.discoveryRunning = true;
				this.toastStore.addToast(
					res.is_text ? t('sharing_clipboard_text') : t('sharing_clipboard_files', { count: res.paths.length }),
					ToastType.Success);
			} catch (e) {
				this.toastStore.addToast(typeof e === 'string' ? e : t('nothing_shareable'), ToastType.Error);
				console.error("Paste failed", e);
			} finally {
				this.pasteInFlight = false;
			}
		},
		writeToClipboard: async function(text: string) {
			try {
				// Rust side: GTK clipboard first so it works on Wayland without XWayland.
				await invoke('copy_text', { text });
				this.toastStore.addToast(t('copied'), ToastType.Success);
			} catch (e) {
				this.toastStore.addToast(typeof e === 'string' ? e : t('copy_error'), ToastType.Error);
				console.error("Error copying text", e);
			}
		},
		openUrl: async function(url: string) {
			// The toast doubles as proof the click handler fired — a launch
			// problem after this point shows up in the backend log.
			this.toastStore.addToast(t('opening'), ToastType.Info);
			try {
				// Direct xdg-open via a Rust command — the shell plugin's open()
				// silently rejects without a configured scope.
				await invoke('open_path', { path: url });
			} catch (e) {
				this.toastStore.addToast(typeof e === 'string' ? e : t('open_error'), ToastType.Error);
				console.error("Error opening URL", e);
			}
		},
		dirOf: function(p: string): string {
			const i = p.lastIndexOf('/');
			return i > 0 ? p.substring(0, i) : p;
		},
		acceptTransfer: async function(item: DisplayedItem, always: boolean) {
			if (always && item.name && item.name !== 'Unknown') {
				await utils.addTrusted(this.vm, item.name);
				this.toastStore.addToast(t('will_auto_accept', { name: item.name }), ToastType.Info);
			}
			utils.sendCmd(this.vm, item.id, 'AcceptTransfer');
		},
		canRetry: function(item: DisplayedItem): boolean {
			return !!this.outboundPayload
				&& this.endpointsInfo.some((e) => e.id === item.id || (e.name ?? '') === item.name);
		},
		retrySend: async function(item: DisplayedItem) {
			const ei = this.endpointsInfo.find((e) => e.id === item.id)
				?? this.endpointsInfo.find((e) => (e.name ?? '') === item.name);
			if (!ei || !this.outboundPayload) {
				this.toastStore.addToast(t('nothing_to_retry'), ToastType.Error);
				return;
			}
			utils.removeRequest(this.vm, item.id);
			await utils.sendInfo(this.vm, ei.id);
		},
	},
}
</script>