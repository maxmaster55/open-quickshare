<script setup lang="ts">
import { OutboundPayload } from '@martichou/core_lib/bindings/OutboundPayload';
import { TauriVM } from '../vue_lib/helper/ParamsHelper';
import { PropType } from 'vue';
import { t } from '../i18n';
import PixelIcon from '../ui/PixelIcon.vue';

const props = defineProps({
	vm: {
		type: Object as PropType<TauriVM>,
		required: true
	}
});

const emits = defineEmits(['outboundPayload', 'discoveryRunning']);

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
	<h2 v-if="!vm.displayedIsEmpty" class="gg-label">
		{{ t('nearby_devices') }}
	</h2>
	<div v-else-if="vm.outboundPayload" class="gg-empty small">
		{{ t('ready_receive_send') }}
		<div class="gg-spinner">
			<i v-for="n in 8" :key="n" />
		</div>
	</div>
	<div v-else class="gg-dropzone small" :class="{ over: vm.isDragHovering }">
		<PixelIcon name="send" />
		<span class="gg-name">{{ t('drop_files') }}</span>
		<span>{{ t('paste_hint') }}</span>
		<button class="gg-btn primary" @click="openFilePicker()">
			{{ t('select') }}
		</button>
	</div>
</template>
