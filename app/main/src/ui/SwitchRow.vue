<script setup lang="ts">
defineProps<{ label: string, note?: string, hint?: string, on: boolean, disabled?: boolean }>();
const emit = defineEmits<{ toggle: [] }>();
</script>

<template>
	<label class="switch-row small" :title="hint">
		<span class="gg-name">{{ label }}</span>
		<span v-if="note" class="note dim"><span class="clip">{{ note }}</span></span>
		<span class="gg-switch">
			<input
				type="checkbox" role="switch" :checked="on" :disabled="disabled"
				@change="emit('toggle')">
			<i />
		</span>
	</label>
</template>
