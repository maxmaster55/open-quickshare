<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { t } from '../i18n';
import PixelIcon from './PixelIcon.vue';

defineProps<{ title: string }>();
const emit = defineEmits<{ close: [] }>();

function onKey(e: KeyboardEvent) {
	if (e.key === 'Escape') emit('close');
}
onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));
</script>

<template>
	<div class="gg-scrim" @click.self="emit('close')">
		<div class="gg-dialog gg-m-appear" role="dialog" aria-modal="true" :aria-label="title">
			<header>
				<h2 class="small gg-name">
					<span class="clip">{{ title }}</span>
				</h2>
				<slot name="actions" />
				<button class="gg-iconbtn" :title="t('close')" :aria-label="t('close')" @click="emit('close')">
					<PixelIcon name="close" />
				</button>
			</header>
			<div class="gg-body">
				<slot />
			</div>
		</div>
	</div>
</template>
