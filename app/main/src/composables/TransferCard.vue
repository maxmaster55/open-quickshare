<script setup lang="ts">
import { computed, ref } from 'vue';
import { DisplayedItem, utils } from '../vue_lib';
import { litCells, phaseOf, visiblePin } from '../vue_lib/transfer';
import { t } from '../i18n';
import PixelIcon from '../ui/PixelIcon.vue';
import { IconName } from '../ui/icons';

const props = defineProps<{
	item: DisplayedItem,
	/** Bytes per second, once known. */
	speed?: number,
	canRetry: boolean,
	/** The phone gave up while the connection was being set up. */
	handshakeDrop: boolean,
}>();

const emit = defineEmits<{
	send: [],
	accept: [always: boolean],
	decline: [],
	cancel: [],
	retry: [],
	clear: [],
	open: [target: string],
	copy: [text: string],
}>();

const CELLS = 24;
const { fmtBytes } = utils;

const always = ref(false);
const phase = computed(() => phaseOf(props.item));
const pin = computed(() => visiblePin(props.item));
const lit = computed(() => litCells(utils.getProgress(props.item), CELLS));

const icon = computed<IconName>(() => {
	if (phase.value === 'finished') return 'check';
	if (phase.value === 'failed') return 'warn';
	switch (props.item.deviceType) {
	case 'Laptop': return 'laptop';
	case 'Phone': return 'phone';
	case 'Tablet': return 'tablet';
	default: return 'question';
	}
});

const progress = computed(() => {
	const { total_bytes: total, ack_bytes: done = 0 } = props.item;
	if (!total) return '';
	const text = t('progress_of', { done: fmtBytes(done), total: fmtBytes(total) });
	if (!props.speed || props.speed <= 1024) return text;
	const seconds = Math.max(1, Math.round((total - done) / props.speed));
	return `${text} · ${t('progress_speed', { speed: fmtBytes(props.speed), seconds })}`;
});

const failure = computed(() => {
	if (props.item.state === 'Cancelled') return { title: t('transfer_cancelled') };
	if (props.item.state === 'Rejected') return { title: t('transfer_declined'), hint: t('declined_hint') };
	if (props.handshakeDrop) return { title: t('handshake_drop'), hint: t('handshake_drop_hint') };
	return { title: t('unexpected_disconnection') };
});

function send() {
	if (props.item.endpoint) emit('send');
}
</script>

<template>
	<article
		class="gg-card transfer gg-m-appear" :class="{ interactive: item.endpoint }"
		:role="item.endpoint ? 'button' : undefined" :tabindex="item.endpoint ? 0 : undefined"
		@click="send" @keydown.enter.self="send" @keydown.space.self.prevent="send">
		<div class="gg-slot" :class="{ good: phase === 'finished', bad: phase === 'failed' }">
			<PixelIcon :name="icon" />
		</div>

		<div class="stack grow small">
			<h3 class="gg-name clip">
				{{ item.name === 'Unknown' ? t('unknown_device') : item.name }}
			</h3>

			<p v-if="pin" class="switch-row">
				<span class="gg-label">PIN</span>
				<span class="gg-value">{{ pin }}</span>
			</p>

			<template v-if="phase === 'connecting'">
				<p class="dim">
					{{ t('connecting') }}
				</p>
				<div class="gg-spinner">
					<i v-for="n in 8" :key="n" />
				</div>
			</template>

			<template v-else-if="phase === 'consent'">
				<p>{{ t('wants_to_share', { what: item.files?.join(', ') ?? item.text_description ?? t('some_files') }) }}</p>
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
				<p class="dim">
					{{ t(item.state === 'ReceivingFiles' ? 'receiving' : 'sending') }}
				</p>
				<p v-for="f in item.files ?? []" :key="f" class="clip">
					{{ f }}
				</p>
				<div v-if="lit" class="gg-cells">
					<i v-for="n in CELLS" :key="n" :class="{ full: n <= lit }" />
				</div>
				<div v-else class="gg-spinner">
					<i v-for="n in 8" :key="n" />
				</div>
				<p v-if="progress" class="gg-value soft">
					{{ progress }}
				</p>
				<div class="actions">
					<button class="gg-btn" @click="emit('cancel')">
						{{ t('cancel') }}
					</button>
				</div>
			</template>

			<template v-else-if="phase === 'finished'">
				<p class="gg-good">
					{{ t((item.outbound ? 'sent' : 'received') + (item.text_type ? '_text' : '')) }}
				</p>
				<p v-for="f in item.files ?? []" :key="f" class="clip">
					{{ f }}
				</p>
				<p v-if="item.files && !item.outbound && item.destination" class="clip dim">
					{{ t('saved_to', { path: item.destination }) }}
				</p>
				<p v-if="item.text_type === 'Url' && item.text_payload" class="clip">
					<a class="link" @click="emit('open', item.text_payload)">{{ item.text_payload }}</a>
				</p>
				<p v-else-if="item.text_type" class="clip copyable">
					{{ item.text_payload }}
				</p>
				<div class="actions">
					<button v-if="item.text_type === 'Url' && item.text_payload" class="gg-btn" @click="emit('open', item.text_payload)">
						{{ t('open') }}
					</button>
					<button v-if="item.saved_paths?.length === 1" class="gg-btn" @click="emit('open', item.saved_paths[0])">
						{{ t('open') }}
					</button>
					<button v-if="item.files && item.destination" class="gg-btn" @click="emit('open', item.destination)">
						{{ t('open_folder') }}
					</button>
					<button v-if="item.text_type && item.text_payload" class="gg-btn" @click="emit('copy', item.text_payload)">
						{{ t('copy') }}
					</button>
					<button class="gg-btn ghost" @click="emit('clear')">
						{{ t('clear') }}
					</button>
				</div>
			</template>

			<template v-else-if="phase === 'failed'">
				<p>{{ failure.title }}</p>
				<p v-if="failure.hint" class="dim">
					{{ failure.hint }}
				</p>
				<div class="actions">
					<button class="gg-btn ghost" @click="emit('clear')">
						{{ t('clear') }}
					</button>
					<button v-if="canRetry" class="gg-btn" @click="emit('retry')">
						{{ t('retry') }}
					</button>
				</div>
			</template>
		</div>
	</article>
</template>
