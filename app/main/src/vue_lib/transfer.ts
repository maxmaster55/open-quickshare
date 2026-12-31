import { DisplayedItem } from './types';

/** What a transfer's card is showing. */
export type Phase = 'connecting' | 'consent' | 'moving' | 'finished' | 'failed';

export function phaseOf(item: DisplayedItem): Phase {
	switch (item.state) {
	case 'WaitingForUserConsent':
		return 'consent';
	case 'SentIntroduction':
	case 'SendingFiles':
	case 'ReceivingFiles':
		return 'moving';
	case 'Finished':
		return 'finished';
	case 'Cancelled':
	case 'Rejected':
	case 'Disconnected':
		return 'failed';
	default:
		return 'connecting';
	}
}

/** The code both devices show, while it can still be compared. */
export function visiblePin(item: DisplayedItem): string | undefined {
	const comparing = ['WaitingForUserConsent', 'SentUkeyClientInit', 'SentIntroduction'];
	return comparing.includes(item.state ?? '') ? item.pin_code : undefined;
}

/** How many of `total` progress cells are lit; any progress lights the first. */
export function litCells(percent: number, total: number): number {
	return percent > 0 ? Math.max(1, Math.floor(percent / 100 * total)) : 0;
}

/** The files' names in one line, without their folders. */
export function fileNames(paths: string[] = []): string {
	return paths.map((path) => path.split('/').pop()).join(', ');
}
