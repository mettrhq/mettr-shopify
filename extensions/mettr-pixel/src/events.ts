/**
 * Shopify's standard customer events, as mettr takes them from a browser
 * with a public key: a page view, or one of the shop's own events with a
 * few props. Nothing of the customer (no email, no address, no search
 * words); a sale is not one either: mettr reads paid orders from their
 * webhook, which a visitor cannot forge.
 */

/** As much of a standard event as the pixel reads. */
export type ShopifyEvent = {
    name?: string;
    context?: {
        document?: {
            location?: { href?: string };
            referrer?: string;
        };
    };
    data?: Record<string, unknown>;
};

export type MettrEvent = {
    type: 'pageview' | 'event';
    name?: string;
    url?: string;
    referrer?: string;
    props?: Record<string, string | number>;
};

/** mettr keeps a prop's text to this length. */
const PROP_LENGTH = 200;

/** Shopify's event names and mettr's for them. */
const NAMES: Record<string, string> = {
    product_viewed: 'product_viewed',
    collection_viewed: 'collection_viewed',
    search_submitted: 'search_submitted',
    cart_viewed: 'cart_viewed',
    product_added_to_cart: 'add_to_cart',
    product_removed_from_cart: 'remove_from_cart',
    checkout_started: 'checkout_started',
    checkout_completed: 'checkout_completed',
};

function at(value: unknown, ...path: string[]): unknown {
    return path.reduce<unknown>(
        (node, key) =>
            node !== null && typeof node === 'object'
                ? (node as Record<string, unknown>)[key]
                : undefined,
        value,
    );
}

function text(value: unknown): string | undefined {
    return typeof value === 'string' && value !== ''
        ? value.slice(0, PROP_LENGTH)
        : undefined;
}

/**
 * A product's title and how many, from an event's cart line or variant.
 */
function productProps(data: Record<string, unknown> | undefined): Record<string, string | number> {
    const props: Record<string, string | number> = {};
    const product =
        text(at(data, 'cartLine', 'merchandise', 'product', 'title')) ??
        text(at(data, 'productVariant', 'product', 'title'));
    const quantity = at(data, 'cartLine', 'quantity');
    const collection = text(at(data, 'collection', 'title'));

    if (product !== undefined) {
        props.product = product;
    }

    if (typeof quantity === 'number') {
        props.quantity = quantity;
    }

    if (collection !== undefined) {
        props.collection = collection;
    }

    return props;
}

/**
 * The mettr event for a Shopify one; null for an event mettr does not take.
 */
export function toMettr(event: ShopifyEvent): MettrEvent | null {
    const url = text(event.context?.document?.location?.href);
    const referrer = text(event.context?.document?.referrer);
    const page = {
        ...(url === undefined ? {} : { url }),
        ...(referrer === undefined ? {} : { referrer }),
    };

    if (event.name === 'page_viewed') {
        return { type: 'pageview', ...page };
    }

    const name = event.name === undefined ? undefined : NAMES[event.name];

    if (name === undefined) {
        return null;
    }

    const props = productProps(event.data);

    return {
        type: 'event',
        name,
        ...(url === undefined ? {} : { url }),
        ...(Object.keys(props).length === 0 ? {} : { props }),
    };
}

/**
 * Sends one event to mettr's ingest as the browser script does: text/plain
 * (no CORS preflight), kept alive past the page. A failure is dropped:
 * analytics never breaks a store.
 */
export function send(
    fetcher: typeof fetch,
    endpoint: string,
    key: string,
    event: MettrEvent,
): Promise<void> {
    return fetcher(`${endpoint.replace(/\/+$/, '')}/api/v1/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ key, ...event }),
        keepalive: true,
    }).then(
        () => undefined,
        () => undefined,
    );
}
