import { describe, expect, it, vi } from 'vitest';
import { send, toMettr } from './events';
import type { ShopifyEvent } from './events';
import { pixel } from './pixel';

vi.mock('@shopify/web-pixels-extension', () => ({ register: vi.fn() }));

const page = {
    document: {
        location: { href: 'https://mugs.example/products/blue-mug' },
        referrer: 'https://www.google.com/',
    },
};

/** The pixel on a store, the events it is given, and what it sent. */
function store(settings: Record<string, unknown>) {
    let listener: ((event: ShopifyEvent) => void) | undefined;
    const fetcher = vi.fn(() => Promise.resolve(new Response(null, { status: 202 })));
    const subscribe = vi.fn((name: string, callback: (event: ShopifyEvent) => void) => {
        expect(name).toBe('all_standard_events');
        listener = callback;
    });

    pixel({ analytics: { subscribe }, settings }, fetcher as unknown as typeof fetch);

    return {
        subscribe,
        emit: (event: ShopifyEvent) => listener?.(event),
        sent: () =>
            fetcher.mock.calls.map((call) => {
                const [url, init] = call as unknown as [string, RequestInit];

                return { url, init, body: JSON.parse(String(init.body)) as unknown };
            }),
    };
}

describe('the web pixel', () => {
    it('sends page views and the store\'s events to the linked site', () => {
        const shop = store({ key: 'pk_shop', endpoint: 'https://mettr.app/' });

        shop.emit({ name: 'page_viewed', context: page, data: {} });
        shop.emit({
            name: 'product_added_to_cart',
            context: page,
            data: { cartLine: { quantity: 2, merchandise: { product: { title: 'Blue mug' } } } },
        });
        shop.emit({ name: 'alert_displayed', context: page });

        const sent = shop.sent();

        expect(sent).toHaveLength(2);
        expect(sent[0]?.url).toBe('https://mettr.app/api/v1/events');
        expect(sent[0]?.init).toMatchObject({ method: 'POST', headers: { 'Content-Type': 'text/plain' }, keepalive: true });
        expect(sent.map((one) => one.body)).toEqual([
            { key: 'pk_shop', type: 'pageview', url: 'https://mugs.example/products/blue-mug', referrer: 'https://www.google.com/' },
            { key: 'pk_shop', type: 'event', name: 'add_to_cart', url: 'https://mugs.example/products/blue-mug', props: { product: 'Blue mug', quantity: 2 } },
        ]);
    });

    it('sends nothing without its settings, or to an address that is not https', () => {
        for (const settings of [{}, { key: 'pk_shop' }, { key: 'pk_shop', endpoint: 'http://mettr.app' }, { key: 7, endpoint: 'https://mettr.app' }]) {
            expect(store(settings).subscribe).not.toHaveBeenCalled();
        }
    });
});

describe('Shopify\'s events as mettr takes them', () => {
    it('names each with its props, and nothing of the customer', () => {
        expect(toMettr({ name: 'product_viewed', context: page, data: { productVariant: { product: { title: 'x'.repeat(300) } } } })).toEqual({
            type: 'event',
            name: 'product_viewed',
            url: 'https://mugs.example/products/blue-mug',
            props: { product: 'x'.repeat(200) },
        });
        expect(toMettr({ name: 'collection_viewed', data: { collection: { title: 'Mugs' } } })).toEqual({ type: 'event', name: 'collection_viewed', props: { collection: 'Mugs' } });
        expect(toMettr({ name: 'search_submitted', data: { searchResult: { query: 'my secret' } } })).toEqual({ type: 'event', name: 'search_submitted' });
        expect(
            toMettr({
                name: 'checkout_completed',
                data: { checkout: { email: 'jo@example.com', totalPrice: { amount: 49.5 } } },
            }),
        ).toEqual({ type: 'event', name: 'checkout_completed' });
        expect(toMettr({ name: 'page_viewed' })).toEqual({ type: 'pageview' });
        expect(toMettr({ name: 'page_viewed', context: { document: { location: { href: '' }, referrer: '' } } })).toEqual({ type: 'pageview' });
        expect(toMettr({})).toBeNull();
        expect(toMettr({ name: 'cart_viewed', data: { cartLine: 'not a line' } })).toEqual({ type: 'event', name: 'cart_viewed' });
    });

    it('drops a failed send', async () => {
        const fetcher = vi.fn(() => Promise.reject(new Error('offline')));

        await expect(send(fetcher as unknown as typeof fetch, 'https://mettr.app', 'pk', { type: 'pageview' })).resolves.toBeUndefined();
    });
});

describe('the extension', () => {
    it('registers the pixel with Shopify', async () => {
        const { register } = await import('@shopify/web-pixels-extension');
        await import('./index');

        expect(register).toHaveBeenCalledWith(pixel);
    });
});
