<script setup lang="ts">
import { utils, useToastStore, ToastType } from '../vue_lib';
import { t, languages, languageSetting } from '../i18n';
import { computed, PropType, ref, watchEffect } from 'vue';
import { TauriVM } from '../vue_lib/helper/ParamsHelper';
import ModalDialog from '../ui/ModalDialog.vue';
import SwitchRow from '../ui/SwitchRow.vue';
import PixelIcon from '../ui/PixelIcon.vue';

const props = defineProps({
	vm: {
		type: Object as PropType<TauriVM>,
		required: true
	}
});

const trusted = ref<string[]>([]);
watchEffect(async () => {
	if (props.vm.settingsOpen) trusted.value = await utils.getTrusted(props.vm);
});
async function dropTrusted(name: string) {
	trusted.value = await utils.removeTrusted(props.vm, name);
}

const emit = defineEmits(['close']);

const toastStore = useToastStore();
async function toggleFileManagerMenu() {
	const enable = !props.vm.filemanagerMenu;
	try {
		await utils.setFileManagerMenu(props.vm, enable);
		toastStore.addToast(t(enable ? 'fm_added' : 'fm_removed'), ToastType.Success);
	} catch (e) {
		toastStore.addToast(typeof e === 'string' ? e : t('fm_error'), ToastType.Error);
	}
}

function openDownloadPicker() {
	props.vm.dialogOpen({
		title: t('pick_download_title'),
		directory: true,
		multiple: false,
	}).then(async (el) => {
		if (el === null) {
			return;
		}

		await utils.setDownloadPath(props.vm, el as string);
	});
}

const switches = computed(() => [
	{ key: 'fm_menu', on: props.vm.filemanagerMenu, toggle: toggleFileManagerMenu },
	{ key: 'keep_history', on: props.vm.keepHistory, toggle: () => utils.setKeepHistory(props.vm, !props.vm.keepHistory) },
]);
</script>

<template>
	<ModalDialog v-if="vm.settingsOpen" :title="t('settings')" @close="emit('close')">
		<label class="stack small">
			<span class="gg-name">{{ t('device_name') }}</span>
			<input
				type="text" class="gg-input" :value="vm.hostname" :placeholder="t('device_name')"
				@change="(e) => utils.setDeviceName(vm, (e.target as HTMLInputElement).value)">
			<span class="dim">{{ t('device_name_hint') }}</span>
		</label>

		<label class="stack small">
			<span class="gg-name">{{ t('language') }}</span>
			<select
				class="gg-input" :value="languageSetting"
				@change="(e) => utils.setLanguage(vm, (e.target as HTMLSelectElement).value)">
				<option value="system">
					{{ t('language_system') }}
				</option>
				<option v-for="(name, tag) in languages" :key="tag" :value="tag">
					{{ name }}
				</option>
			</select>
			<span class="dim">{{ t('language_hint') }}</span>
		</label>

		<div class="switch-row">
			<div class="stack small">
				<span class="gg-name">{{ t('download_folder') }}</span>
				<span class="dim">{{ t('download_folder_hint') }}</span>
				<span class="clip">{{ vm.downloadPath ?? t('download_folder_default') }}</span>
			</div>
			<button class="gg-iconbtn" :title="t('download_folder')" :aria-label="t('download_folder')" @click="openDownloadPicker()">
				<PixelIcon name="folder" />
			</button>
		</div>

		<hr class="gg-divider">

		<SwitchRow
			v-for="s in switches" :key="s.key" :label="t(s.key)" :hint="t(`${s.key}_hint`)"
			:on="s.on" @toggle="s.toggle()" />

		<hr class="gg-divider">

		<div class="stack small">
			<span class="gg-name">{{ t('trusted_devices') }}</span>
			<span class="dim">{{ t(trusted.length ? 'trusted_hint' : 'trusted_none') }}</span>
			<div v-for="device in trusted" :key="device" class="switch-row">
				<span class="clip">{{ device }}</span>
				<button class="gg-iconbtn" :title="t('remove')" :aria-label="t('remove')" @click="dropTrusted(device)">
					<PixelIcon name="close" />
				</button>
			</div>
		</div>
	</ModalDialog>
</template>
