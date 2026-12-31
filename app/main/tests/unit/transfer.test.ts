import { describe, expect, it } from 'vitest';
import { DisplayedItem } from '../../src/vue_lib/types';
import { fileNames, litCells, phaseOf, visiblePin } from '../../src/vue_lib/transfer';

const item = (over: Partial<DisplayedItem>): DisplayedItem =>
	({ id: 'x', name: 'Pixel', deviceType: 'Phone', endpoint: false, ...over });

describe('phaseOf', () => {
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

describe('fileNames', () => {
	it('joins the names without their folders', () => {
		expect(fileNames(['/home/u/a.jpg', 'b.pdf'])).toBe('a.jpg, b.pdf');
		expect(fileNames()).toBe('');
	});
});
