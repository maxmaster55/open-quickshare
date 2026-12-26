<script setup lang="ts">
defineProps<{ label: string, hint?: string, on: boolean, disabled?: boolean }>();
const emit = defineEmits<{ toggle: [] }>();
</script>

<template>
	<label class="switch-row">
		<span class="stack small">
			<span class="gg-name">{{ label }}</span>
			<span v-if="hint" class="dim">{{ hint }}</span>
		</span>
		<span class="gg-switch">
			<input
				type="checkbox" role="switch" :checked="on" :disabled="disabled"
				@change="emit('toggle')">
			<i />
		</span>
	</label>
</template>
