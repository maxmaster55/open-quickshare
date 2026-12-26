<script setup lang="ts">
import { TauriVM } from '../vue_lib/helper/ParamsHelper';
import { computed, PropType } from 'vue';
import { t } from '../i18n';
import SwitchRow from '../ui/SwitchRow.vue';
import PixelIcon from '../ui/PixelIcon.vue';

const props = defineProps({
	vm: {
		type: Object as PropType<TauriVM>,
		required: true
	}
});

const emits = defineEmits(['invertVisibility', 'clearSending']);

const visibility = computed(() => ({
	Visible: { label: t('always_visible'), text: t('visible_desc') },
	Invisible: { label: t('hidden_from_everyone'), text: t('hidden_desc') },
	Temporarily: { label: t('temporarily_visible'), text: t('temporarily_desc') },
}[props.vm.visibility]));
</script>

<template>
	<aside v-if="vm.outboundPayload === undefined" class="side">
		<SwitchRow
			:label="visibility.label" :hint="visibility.text" :on="vm.visibility !== 'Invisible'" :disabled="vm.visibility === 'Temporarily'"
			@toggle="emits('invertVisibility')" />
	</aside>
	<aside v-else class="side">
		<span class="gg-label accent">{{ t('sharing_files', { count: vm.outboundPayload.Files.length }) }}</span>
		<div v-for="f in vm.outboundPayload.Files" :key="f" class="small switch-row">
			<PixelIcon name="file" />
			<span class="clip grow" :title="f">{{ f.split('/').pop() }}</span>
		</div>
		<p class="small dim">
			{{ t('sharing_hint') }}
		</p>
		<button class="gg-btn" @click="emits('clearSending')">
			{{ t('cancel') }}
		</button>
	</aside>
</template>
