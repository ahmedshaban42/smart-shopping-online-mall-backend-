import { PRICING } from '../config/pricing';

export function formatMoney(minor: number, currency: string = PRICING.currency): string {
    return `${(minor / 100).toFixed(2)} ${currency}`;
}