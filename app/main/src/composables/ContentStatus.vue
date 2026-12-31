<script setup lang="ts">
import { OutboundPayload } from '@martichou/core_lib/bindings/OutboundPayload';
import { TauriVM } from '../vue_lib/helper/ParamsHelper';
import { PropType } from 'vue';
import { DisplayedItem } from '../vue_lib';
import { t } from '../i18n';
import { deviceIcon } from '../ui/icons';
import PixelIcon from '../ui/PixelIcon.vue';

const props = defineProps({
	vm: {
		type: Object as PropType<TauriVM>,
		required: true
	},
	devices: {
		type: Array as PropType<DisplayedItem[]>,
		required: true
	}
});

const emits = defineEmits(['outboundPayload', 'discoveryRunning', 'send']);

function openFilePicker() {
	props.vm.dialogOpen({
		title: t('pick_file_title'),
		directory: false,
		multiple: true,
	}).then(async (el) => {
		let elem;
		if (el === null) {
			return;
		}

		if (el instanceof Array) {
			if (el.length > 0 && Object.hasOwn(el[0], 'path')) {
				elem = el.map((e) => e.path);
			} else {
				elem = el;
			}
		} else {
			elem = [el];
		}

		emits('outboundPayload', {
			Files: elem
		} as OutboundPayload);
		if (!props.vm.discoveryRunning) await props.vm.invoke('start_discovery');
		emits('discoveryRunning');
	})
}
</script>

<template>
	<section v-if="vm.outboundPayload" class="nearby small">
		<header class="section">
			<h2 class="gg-name">
				{{ t('nearby_devices') }}
			</h2>
			<span class="gg-spinner"><i v-for="n in 8" :key="n" /></span>
		</header>
		<button
			v-for="device in devices" :key="device.id" class="gg-row" :aria-busy="device.connecting"
			@click="emits('send', device.id)">
			<PixelIcon :name="deviceIcon(device.deviceType)" />
			<span class="grow clip" :title="device.name">{{ device.name === 'Unknown' ? t('unknown_device') : device.name }}</span>
			<span v-if="device.connecting">{{ t('connecting') }}</span>
			<PixelIcon v-else name="send" />
		</button>
		<p v-if="vm.displayedIsEmpty" class="dim">
			{{ t('sharing_hint') }}
		</p>
	</section>
	<div v-else class="gg-dropzone small" :class="{ over: vm.isDragHovering }">
		<PixelIcon name="send" />
		<span class="gg-name">{{ t('drop_files') }}</span>
		<span>{{ t('paste_hint') }}</span>
		<button class="gg-btn primary" @click="openFilePicker()">
			{{ t('select') }}
		</button>
	</div>
</template>
