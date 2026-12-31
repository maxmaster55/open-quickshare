<script setup lang="ts">
import { computed, ref } from 'vue';
import { DisplayedItem, utils } from '../vue_lib';
import { fileNames, litCells, phaseOf, visiblePin } from '../vue_lib/transfer';
import { t } from '../i18n';
import PixelIcon from '../ui/PixelIcon.vue';
import { deviceIcon, IconName } from '../ui/icons';

const props = defineProps<{
	item: DisplayedItem,
	/** Bytes per second, once known. */
	speed?: number,
	canRetry: boolean,
	/** The phone gave up while the connection was being set up. */
	handshakeDrop: boolean,
}>();

const emit = defineEmits<{
	accept: [always: boolean],
	decline: [],
	cancel: [],
	retry: [],
	clear: [],
	open: [target: string],
	copy: [text: string],
}>();

const CELLS = 34;
const { fmtBytes } = utils;

const always = ref(false);
const phase = computed(() => phaseOf(props.item));
const pin = computed(() => visiblePin(props.item));
const percent = computed(() => utils.getProgress(props.item));
const lit = computed(() => litCells(percent.value, CELLS));
const files = computed(() => fileNames(props.item.files));
const movingLabel = computed(() => t(props.item.state === 'ReceivingFiles' ? 'receiving' : 'sending'));

const icon = computed<IconName>(() => {
	if (phase.value === 'finished') return 'check';
	if (phase.value === 'failed') return 'warn';
	return deviceIcon(props.item.deviceType);
});

const amount = computed(() => {
	const { total_bytes: total, ack_bytes: done = 0 } = props.item;
	return total ? t('progress_of', { done: fmtBytes(done), total: fmtBytes(total) }) : '';
});
const rate = computed(() => {
	const { total_bytes: total, ack_bytes: done = 0 } = props.item;
	if (!total || !props.speed || props.speed <= 1024) return '';
	const seconds = Math.max(1, Math.round((total - done) / props.speed));
	return t('progress_speed', { speed: fmtBytes(props.speed), seconds });
});

const failure = computed(() => {
	if (props.item.state === 'Cancelled') return { title: t('transfer_cancelled') };
	if (props.item.state === 'Rejected') return { title: t('transfer_declined'), hint: t('declined_hint') };
	if (props.handshakeDrop) return { title: t('handshake_drop'), hint: t('handshake_drop_hint') };
	return { title: t('unexpected_disconnection') };
});
</script>

<template>
	<article class="gg-card small gg-m-appear" :class="phase">
		<header class="section">
			<h3 class="gg-name">
				<PixelIcon :name="icon" />
				<span class="clip" :title="item.name">{{ item.name === 'Unknown' ? t('unknown_device') : item.name }}</span>
			</h3>
			<span v-if="pin" class="pin">PIN <b class="gg-value">{{ pin }}</b></span>
			<button v-if="phase === 'moving'" class="gg-btn" @click="emit('cancel')">
				{{ t('cancel') }}
			</button>
			<button
				v-else-if="phase === 'finished' || phase === 'failed'" class="gg-iconbtn"
				:title="t('clear')" :aria-label="t('clear')" @click="emit('clear')">
				<PixelIcon name="close" />
			</button>
		</header>

		<p v-if="phase === 'connecting'" class="switch-row dim">
			{{ t('connecting') }}
			<span class="gg-spinner"><i v-for="n in 8" :key="n" /></span>
		</p>

		<template v-else-if="phase === 'consent'">
			<p class="clamp" :title="files">
				{{ t('wants_to_share', { what: files || (item.text_description ?? t('some_files')) }) }}
			</p>
			<label class="switch-row dim">
				{{ t('always_accept') }}
				<input v-model="always" type="checkbox" class="gg-check">
			</label>
			<div class="actions">
				<button class="gg-btn" @click="emit('decline')">
					{{ t('decline') }}
				</button>
				<button class="gg-btn primary" @click="emit('accept', always)">
					{{ t('accept') }}
				</button>
			</div>
		</template>

		<template v-else-if="phase === 'moving'">
			<p class="clip" :title="files">
				<span class="dim">{{ movingLabel }}</span> {{ files }}
			</p>
			<div
				v-if="lit" class="gg-cells" role="progressbar" :aria-valuenow="Math.floor(percent)"
				:aria-label="movingLabel">
				<i v-for="n in CELLS" :key="n" :class="{ full: n <= lit }" />
			</div>
			<div v-else class="gg-spinner">
				<i v-for="n in 8" :key="n" />
			</div>
			<p v-if="amount" class="amounts dim">
				<span>{{ amount }}</span>
				<span>{{ rate }}</span>
			</p>
		</template>

		<template v-else-if="phase === 'finished'">
			<p class="clamp" :title="files">
				<span class="gg-good">{{ t((item.outbound ? 'sent' : 'received') + (item.text_type ? '_text' : '')) }}</span>
				{{ files }}
			</p>
			<p v-if="item.text_type === 'Url' && item.text_payload" class="clip">
				<a class="link" :title="item.text_payload" @click="emit('open', item.text_payload)">{{ item.text_payload }}</a>
			</p>
			<p v-else-if="item.text_payload" class="clamp copyable">
				{{ item.text_payload }}
			</p>
			<div class="actions">
				<button v-if="item.text_type === 'Url' && item.text_payload" class="gg-btn" @click="emit('open', item.text_payload)">
					{{ t('open') }}
				</button>
				<button v-if="item.saved_paths?.length === 1" class="gg-btn" @click="emit('open', item.saved_paths[0])">
					{{ t('open') }}
				</button>
				<button
					v-if="item.files && item.destination" class="gg-btn" :title="t('saved_to', { path: item.destination })"
					@click="emit('open', item.destination)">
					{{ t('open_folder') }}
				</button>
				<button v-if="item.text_type && item.text_payload" class="gg-btn" @click="emit('copy', item.text_payload)">
					{{ t('copy') }}
				</button>
			</div>
		</template>

		<template v-else-if="phase === 'failed'">
			<p>{{ failure.title }}</p>
			<p v-if="failure.hint" class="dim">
				{{ failure.hint }}
			</p>
			<div v-if="canRetry" class="actions">
				<button class="gg-btn" @click="emit('retry')">
					{{ t('retry') }}
				</button>
			</div>
		</template>
	</article>
</template>
