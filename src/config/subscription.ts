
import { SUBSCRIPTION_DAYS } from '../constants/constants';

const MS_PER_DAY = 86_400_000;

export function isSubscriptionActive(endAt: Date | null): boolean {
    if (endAt === null) return false;

    return endAt.getTime() > Date.now();
}

export function daysLeft(endsAt: Date | null): number {
    if (endsAt === null) return 0;

    const now = Date.now();
    const remainingTime = endsAt.getTime() - now;

    if (remainingTime <= 0) return 0;

    return Math.ceil(remainingTime / MS_PER_DAY);
}

export function subscriptionEndFromNow(): Date {
    const now = Date.now();

    return new Date(now + SUBSCRIPTION_DAYS * MS_PER_DAY);
}
