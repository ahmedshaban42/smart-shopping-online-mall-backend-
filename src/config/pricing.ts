import { z } from 'zod';

export const PRICING = {
    currency: 'EGP',
    shippingFlatMinor: 5_000,
    freeShippingFromMinor: 100_000,
    maxItemQuantity: 20,
} as const;

export function shippingFor(subtotalMinor: number): number {
    if (subtotalMinor <= 0) return 0;
    return subtotalMinor >= PRICING.freeShippingFromMinor ? 0 : PRICING.shippingFlatMinor;
}