<script setup lang="ts">
import { TauriVM } from '../vue_lib/helper/ParamsHelper';
import { computed, PropType } from 'vue';
import { fileNames } from '../vue_lib/transfer';
import { t } from '../i18n';
import SwitchRow from '../ui/SwitchRow.vue';

const props = defineProps({
	vm: {
		type: Object as PropType<TauriVM>,
		required: true
	}
});

const emits = defineEmits(['invertVisibility', 'clearSending']);

const files = computed(() => fileNames(props.vm.outboundPayload?.Files));
const visibility = computed(() => ({
	Visible: { label: t('always_visible'), text: t('visible_desc') },
	Invisible: { label: t('hidden_from_everyone'), text: t('hidden_desc') },
	Temporarily: { label: t('temporarily_visible'), text: t('temporarily_desc') },
}[props.vm.visibility]));
</script>

<template>
	<aside v-if="vm.outboundPayload === undefined" class="side">
		<SwitchRow
			:label="visibility.label" :note="vm.hostname" :hint="visibility.text"
			:on="vm.visibility !== 'Invisible'" :disabled="vm.visibility === 'Temporarily'"
			@toggle="emits('invertVisibility')" />
	</aside>
	<aside v-else class="side small">
		<div class="switch-row">
			<span class="gg-name accent">{{ t('sharing_files', { count: vm.outboundPayload.Files.length }) }}</span>
			<button class="gg-btn" @click="emits('clearSending')">
				{{ t('cancel') }}
			</button>
		</div>
		<p class="clip" :title="files">
			{{ files }}
		</p>
	</aside>
</template>
