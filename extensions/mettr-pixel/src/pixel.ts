import { send, toMettr } from './events';
import type { ShopifyEvent } from './events';

/** As much of Shopify's pixel API as the pixel uses. */
export type PixelApi = {
    analytics: {
        subscribe: (name: string, callback: (event: ShopifyEvent) => void) => unknown;
    };
    settings: Record<string, unknown>;
};

/**
 * The pixel: every standard event, those mettr takes sent to the linked
 * site. With no key or address set (the app sets both) it sends nothing.
 */
export function pixel({ analytics, settings }: PixelApi, fetcher: typeof fetch = fetch): void {
    const key = typeof settings.key === 'string' ? settings.key : '';
    const endpoint = typeof settings.endpoint === 'string' ? settings.endpoint : '';

    if (key === '' || !endpoint.startsWith('https://')) {
        return;
    }

    analytics.subscribe('all_standard_events', (event) => {
        const mettr = toMettr(event);

        if (mettr !== null) {
            void send(fetcher, endpoint, key, mettr);
        }
    });
}
