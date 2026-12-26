<script lang="ts" setup>
import { PropType } from 'vue';
import { ToastType } from '../../types';

defineProps({
	id: {
		type: Number,
		required: true,
	},
	type: {
		type: String as PropType<ToastType>,
		default: ToastType.Success,
	},
	message: {
		type: String,
		required: true,
	},
});
</script>

<template>
	<div class="gg-toast small gg-m-appear" role="status">
		<i class="toast-mark" :class="type" />
		<span>{{ message }}</span>
	</div>
</template>
