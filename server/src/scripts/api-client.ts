/** Use 127.0.0.1 so Node’s fetch does not depend on localhost → ::1 resolution. */
const BASE_URL = process.env.API_BASE_URL ?? "http://127.0.0.1:3000";

interface PaginatedResponse<T> {
  data: T[];
  links: { next?: string };
}

function connectionHint(): string {
  return (
    `Cannot reach the API (expected at ${BASE_URL}). ` +
    `Start the server first, then rerun this script: ` +
    `from the repo root run \`npm run server:start\`, or \`cd server && npm run start\`. ` +
    `If the app listens elsewhere, set API_BASE_URL (e.g. API_BASE_URL=http://localhost:3000).`
  );
}

async function fetchPage<T>(url: string): Promise<PaginatedResponse<T>> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    throw new Error(`${connectionHint()}\nUnderlying error: ${detail}`);
  }
  if (!res.ok) {
    throw new Error(`Request failed: ${res.status} ${res.statusText} — ${url}`);
  }
  return res.json() as Promise<PaginatedResponse<T>>;
}

/**
 * Fetches all pages of a paginated API resource by following `links.next`
 * until there are no further pages. Handles shard traversal transparently
 * since the server embeds the correct shard cursor in each next-link URL.
 */
export async function fetchAllPages<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let url: string | undefined = `${BASE_URL}${path}`;

  while (url) {
    const result: PaginatedResponse<T> = await fetchPage<T>(url);
    items.push(...result.data);
    url = result.links?.next;
  }

  return items;
}
