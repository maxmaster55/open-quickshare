import { describe, expect, it } from 'vitest';
import { DisplayedItem } from '../../src/vue_lib/types';
import { litCells, phaseOf, visiblePin } from '../../src/vue_lib/transfer';
import { stateToDisplay } from '../../src/vue_lib/types';

const item = (over: Partial<DisplayedItem>): DisplayedItem =>
	({ id: 'x', name: 'Pixel', deviceType: 'Phone', endpoint: false, ...over });

describe('phaseOf', () => {
	it('tells a nearby device from one being connected to', () => {
		expect(phaseOf(item({ endpoint: true }))).toBe('nearby');
		expect(phaseOf(item({ endpoint: true, connecting: true }))).toBe('connecting');
	});

	it('never shows a transfer as a merely nearby device', () => {
		for (const state of stateToDisplay) expect(phaseOf(item({ state })), state).not.toBe('nearby');
	});

	it('treats every way of ending early as a failure', () => {
		for (const state of ['Cancelled', 'Rejected', 'Disconnected'] as const) expect(phaseOf(item({ state }))).toBe('failed');
	});
});

describe('visiblePin', () => {
	it('is hidden once files move', () => {
		expect(visiblePin(item({ state: 'WaitingForUserConsent', pin_code: '1234' }))).toBe('1234');
		expect(visiblePin(item({ state: 'ReceivingFiles', pin_code: '1234' }))).toBeUndefined();
	});
});

describe('litCells', () => {
	it('lights the first cell early and the last only when done', () => {
		expect([0, 0.1, 50, 99.9, 100].map((p) => litCells(p, 24))).toEqual([0, 1, 12, 23, 24]);
	});
});
