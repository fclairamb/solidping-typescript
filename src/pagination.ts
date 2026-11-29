/** Iteration over a paginated list. */

interface Page {
  data?: unknown[];
  pagination?: { cursor?: string };
}

/**
 * Yield the items of `data` page after page. The next page is requested with `pagination.cursor`
 * verbatim. The API returns a cursor even on the last page, so the cursor is not a stop signal:
 * iteration ends on an empty page, on a page shorter than the requested `size`, when there is no
 * cursor (lists that are not paginated) or when it does not move.
 */
export async function* paginate<T>(
  fetchPage: (query: Record<string, unknown>) => Promise<Page | undefined>,
  query: Record<string, unknown> = {},
): AsyncGenerator<T, void, undefined> {
  const q: Record<string, unknown> = { ...query };
  const size = q.size ?? q.limit;
  while (true) {
    const page = (await fetchPage(q)) ?? {};
    const items = page.data ?? [];
    yield* items as T[];
    const cursor = page.pagination?.cursor;
    if (items.length === 0 || !cursor || cursor === q.cursor) return;
    if (typeof size === 'number' && items.length < size) return;
    q.cursor = cursor;
  }
}
