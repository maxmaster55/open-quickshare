<script setup lang="ts">
import { PropType } from 'vue';
import { utils } from '../vue_lib';
import { history, removeHistory, clearHistory, HistoryEntry } from '../vue_lib/history';
import { fileNames } from '../vue_lib/transfer';
import { t, locale } from '../i18n';
import ModalDialog from '../ui/ModalDialog.vue';
import PixelIcon from '../ui/PixelIcon.vue';

defineProps({
	enabled: {
		type: Boolean,
		required: true
	},
	openUrl: {
		type: Function as PropType<(url: string) => void>,
		required: true
	},
	copyText: {
		type: Function as PropType<(text: string) => void>,
		required: true
	}
});

const emit = defineEmits(['close']);

function when(time: number): string {
	return new Date(time).toLocaleString(locale.value, { dateStyle: 'medium', timeStyle: 'short' });
}

function title(e: HistoryEntry): string {
	const name = e.device === 'Unknown' ? t('unknown_device') : e.device;
	return t(e.outbound ? 'sent_to' : 'received_from', { name });
}

function failure(e: HistoryEntry): string {
	if (e.state === 'Cancelled') return t('transfer_cancelled');
	if (e.state === 'Rejected') return t('transfer_declined');
	return t('history_failed');
}
</script>

<template>
	<ModalDialog :title="t('history')" @close="emit('close')">
		<template v-if="history.length" #actions>
			<button class="gg-btn" @click="clearHistory()">
				{{ t('history_clear_all') }}
			</button>
		</template>

		<div v-if="history.length === 0" class="gg-empty small">
			<PixelIcon name="clock" />
			{{ t(enabled ? 'history_empty' : 'history_off') }}
		</div>

		<article v-for="e in history" :key="e.key" class="gg-card small">
			<header class="section">
				<h3 class="gg-name">
					<span class="clip" :title="title(e)">{{ title(e) }}</span>
				</h3>
				<button class="gg-iconbtn" :title="t('remove')" :aria-label="t('remove')" @click="removeHistory(e.key)">
					<PixelIcon name="close" />
				</button>
			</header>
			<p class="amounts dim">
				<time>{{ when(e.time) }}</time>
				<span v-if="e.state !== 'Finished'" class="failure"><PixelIcon name="warn" />{{ failure(e) }}</span>
				<span v-else-if="e.files && e.total_bytes">{{ utils.fmtBytes(e.total_bytes) }}</span>
			</p>
			<p v-if="e.files" class="clamp" :title="fileNames(e.files)">
				{{ fileNames(e.files) }}
			</p>
			<p v-if="e.text_type === 'Url' && e.text_payload" class="clip">
				<a class="link" :title="e.text_payload" @click="openUrl(e.text_payload)">{{ e.text_payload }}</a>
			</p>
			<p v-else-if="e.text_payload" class="copyable history-text">
				{{ e.text_payload }}
			</p>
			<p v-else-if="e.text_type" class="dim">
				{{ t('history_text') }}
			</p>
			<div class="actions">
				<button v-if="e.text_type === 'Url' && e.text_payload" class="gg-btn" @click="openUrl(e.text_payload)">
					{{ t('open') }}
				</button>
				<button v-if="e.saved_paths?.length === 1" class="gg-btn" @click="openUrl(e.saved_paths[0])">
					{{ t('open') }}
				</button>
				<button v-if="e.files && e.destination" class="gg-btn" @click="openUrl(e.destination)">
					{{ t('open_folder') }}
				</button>
				<button v-if="e.text_payload" class="gg-btn" @click="copyText(e.text_payload)">
					{{ t('copy') }}
				</button>
			</div>
		</article>
	</ModalDialog>
</template>
