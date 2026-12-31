<script setup lang="ts">
import { getCurrentWindow } from '@tauri-apps/api/window';
import { t } from '../i18n';
import PixelIcon from '../ui/PixelIcon.vue';

const emit = defineEmits(['openSettings', 'openHistory']);
</script>

<template>
	<header class="gg-bar" data-tauri-drag-region>
		<img src="/icon.png" alt="" width="20" height="20">
		<h1 class="small gg-name" data-tauri-drag-region>
			Open QuickShare
		</h1>
		<button class="gg-iconbtn" :title="t('history')" :aria-label="t('history')" @click="emit('openHistory')">
			<PixelIcon name="clock" />
		</button>
		<button class="gg-iconbtn" :title="t('settings')" :aria-label="t('settings')" @click="emit('openSettings')">
			<PixelIcon name="gear" />
		</button>
		<button class="gg-iconbtn" :title="t('close')" :aria-label="t('close')" @click="getCurrentWindow().close()">
			<PixelIcon name="close" />
		</button>
	</header>
</template>
