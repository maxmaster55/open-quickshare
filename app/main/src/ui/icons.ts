import { DeviceType } from '@martichou/core_lib/bindings/DeviceType';
import kit from '@glowgrid/kit/icons/icons.json';

// Icons the Glowgrid kit does not have, in its format: seven rows of seven
// cells, '1' = lit.
const own = {
	clock: ['0111110', '1001001', '1001001', '1001111', '1000001', '1000001', '0111110'],
	phone: ['0111110', '0100010', '0100010', '0100010', '0100010', '0111110', '0110110'],
	tablet: ['1111111', '1000001', '1000001', '1000001', '1000001', '1111111', '1110111'],
	laptop: ['0111110', '0100010', '0100010', '0100010', '0111110', '0000000', '1111111'],
};

export type IconName = keyof typeof kit.icons | keyof typeof own;

const icons: Record<IconName, string[]> = { ...kit.icons, ...own };

/** The icon as an SVG path of unit squares on a 7×7 grid. */
export function iconPath(name: IconName): string {
	return icons[name]
		.flatMap((row, y) => [...row].map((cell, x) => cell === '1' ? `M${x} ${y}h1v1h-1z` : ''))
		.join('');
}

export function deviceIcon(type: DeviceType): IconName {
	switch (type) {
	case 'Laptop': return 'laptop';
	case 'Phone': return 'phone';
	case 'Tablet': return 'tablet';
	default: return 'question';
	}
}
