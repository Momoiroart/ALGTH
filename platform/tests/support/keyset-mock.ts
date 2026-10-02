import type { Page, Request, Route } from '@playwright/test';

type Handler = (route: Route, request: Request) => unknown;
type Fulfill = NonNullable<Parameters<Route['fulfill']>[0]>;

/** True for a later keyset page: the reader asks for rows after the previous page's last key. */
const isCursorPage = (url: URL) => /\.gt\./.test(url.searchParams.get('or') ?? '');
const orderColumns = (url: URL) => (url.searchParams.get('order') ?? '').split(',').map(part => part.split('.')[0]).filter(Boolean);

function sortRows<T>(rows: readonly T[], columns: string[]): T[] {
  return [...rows].sort((a, b) => {
    for (const column of columns) {
      const left = (a as Record<string, unknown>)?.[column], right = (b as Record<string, unknown>)?.[column];
      if (left === right) continue;
      const less = typeof left === 'number' && typeof right === 'number' ? left < right : String(left) < String(right);
      return less ? -1 : 1;
    }
    return 0;
  });
}

/**
 * The operations screens read whole tables in keyset pages (pagedRead.ts): rows ordered by their key, then pages
 * after the last key until an empty page. A mock that answers every request with its whole fixture would send the
 * same rows again on page 2, which the reader refuses as a duplicate. keysetPage answers like PostgREST for a
 * fixture that fits on one page: the rows sorted by the requested order, and nothing after them.
 */
export function keysetPage<T>(url: URL, rows: readonly T[]): T[] {
  if (isCursorPage(url)) return [];
  const columns = orderColumns(url), offset = Number(url.searchParams.get('offset') ?? 0);
  const limit = Number(url.searchParams.get('limit') ?? rows.length);
  return (columns.length ? sortRows(rows, columns) : [...rows]).slice(offset, offset + limit);
}

/**
 * The same for a mock whose handler builds its fixture inline: cursor pages get nothing, and an array the handler
 * fulfills for an ordered, limited read is sorted first. Mocks that page through their fixtures themselves must not
 * use it.
 */
export function keysetPages(handler: Handler): Handler {
  return (route, request) => {
    const url = new URL(request.url());
    if (isCursorPage(url)) return route.fulfill({ json: [] });
    const columns = url.searchParams.has('limit') ? orderColumns(url) : [];
    if (!columns.length) return handler(route, request);
    const fulfill = (options: Fulfill = {}) => route.fulfill(Array.isArray(options.json)
      ? { ...options, json: sortRows(options.json, columns) } : options);
    const sorted = new Proxy(route, {
      get(target, property) {
        if (property === 'fulfill') return fulfill;
        const value = Reflect.get(target, property, target) as unknown;
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    return handler(sorted, request);
  };
}

/** page.route with keysetPages around the handler. */
export const routeKeyset = (page: Page, url: Parameters<Page['route']>[0], handler: Handler) =>
  page.route(url, keysetPages(handler));
