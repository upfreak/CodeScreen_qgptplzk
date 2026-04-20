import axios from "axios";
import type { PaginatedResponse } from "../types";

/**
 * Rewrites absolute `links.next` URLs from the API (often `http://localhost:3000/...`)
 * to same-origin `/api/...` paths so the Vite dev proxy is always used.
 */
export function toProxiedApiUrl(absoluteOrRelative: string): string {
  try {
    const u = new URL(absoluteOrRelative, window.location.origin);
    return `/api${u.pathname}${u.search}`;
  } catch {
    return absoluteOrRelative.startsWith("/api") ? absoluteOrRelative : `/api${absoluteOrRelative}`;
  }
}

/**
 * Follows `links.next` until exhausted. Pass a path starting with `/api/...`.
 */
export async function fetchAllPages<T>(initialPath: string): Promise<T[]> {
  const out: T[] = [];
  let next: string | undefined = initialPath;

  while (next) {
    const { data: body } = await axios.get<PaginatedResponse<T>>(next);
    out.push(...body.data);
    next = body.links?.next ? toProxiedApiUrl(body.links.next) : undefined;
  }

  return out;
}
