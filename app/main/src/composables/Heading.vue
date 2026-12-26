<script setup lang="ts">
import { PropType } from 'vue';
import { TauriVM } from '../vue_lib/helper/ParamsHelper';
import { t } from '../i18n';
import PixelIcon from '../ui/PixelIcon.vue';

defineProps({
	vm: {
		type: Object as PropType<TauriVM>,
		required: true
	}
});

const emit = defineEmits(['openSettings', 'openHistory']);
</script>

<template>
	<header class="gg-bar">
		<div class="grow">
			<img src="/icon.png" alt="" width="28" height="28">
			<h1 class="small gg-name">
				Open QuickShare
			</h1>
		</div>
		<div>
			<span class="gg-value clip" :title="t('device_name')">{{ vm.hostname }}</span>
			<button class="gg-iconbtn" :title="t('history')" :aria-label="t('history')" @click="emit('openHistory')">
				<PixelIcon name="clock" />
			</button>
			<button class="gg-iconbtn" :title="t('settings')" :aria-label="t('settings')" @click="emit('openSettings')">
				<PixelIcon name="gear" />
			</button>
		</div>
	</header>
</template>
