<script setup lang="ts">
import { IconName, iconPath } from './icons';

defineProps<{ name: IconName }>();
</script>

<template>
	<svg class="gg-icon" viewBox="0 0 7 7" aria-hidden="true">
		<path :d="iconPath(name)" />
	</svg>
</template>
