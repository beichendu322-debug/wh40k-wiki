import type {
  CategoryNode,
  CompiledEntry,
  DisputeItem,
  EraDef,
  GraphData,
  MainPageData,
  ReferenceTableDef,
  SearchIndexItem,
  TimelineNode,
} from '../../shared/types';

const BASE = `${import.meta.env.BASE_URL}wiki-data`;
const cache = new Map<string, Promise<any>>();

async function fetchJson<T>(relPath: string, bypassCache = false): Promise<T> {
  const url = `${BASE}/${relPath}`;
  if (!bypassCache && cache.has(url)) return cache.get(url)!;
  const p = fetch(url).then((r) => {
    if (!r.ok) throw new Error(`Failed to load ${url} (${r.status})`);
    return r.json() as Promise<T>;
  });
  cache.set(url, p);
  return p;
}

export function clearWikiCache() {
  cache.clear();
}

export function assetUrl(relPath?: string): string {
  if (!relPath) return '';
  if (relPath.startsWith('http://') || relPath.startsWith('https://')) return relPath;
  return `${import.meta.env.BASE_URL}${relPath.replace(/^\/+/, '')}`;
}

export const wikiApi = {
  getMainPage: () => fetchJson<MainPageData>('mainpage.json'),
  getCategories: () =>
    fetchJson<{ tree: CategoryNode[]; by_slug: Record<string, CategoryNode> }>('categories.json'),
  getSearchIndex: () => fetchJson<SearchIndexItem[]>('search-index.json'),
  getEntry: (slug: string, bypass = false) =>
    fetchJson<CompiledEntry>(`entries/${encodeURIComponent(slug)}.json`, bypass),
  getTimeline: () => fetchJson<{ eras: EraDef[]; nodes: TimelineNode[] }>('timeline.json'),
  getGraph: () => fetchJson<GraphData>('graph.json'),
  getDisputes: () => fetchJson<DisputeItem[]>('disputes.json'),
  getTables: () => fetchJson<ReferenceTableDef[]>('tables.json'),
  getManifest: () => fetchJson<{ built_at: string; entry_slugs: string[]; eras: EraDef[] }>('manifest.json'),

  async isLocalEditable(): Promise<boolean> {
    if (!import.meta.env.DEV) return false;
    try {
      const r = await fetch('/__local_api/status');
      if (!r.ok) return false;
      const d = (await r.json()) as { editable?: boolean };
      return Boolean(d.editable);
    } catch {
      return false;
    }
  },

  async saveLocalEntry(payload: { frontmatter: any; body_md: string; folder?: string }) {
    const r = await fetch('/__local_api/entry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Save failed');
    clearWikiCache();
    return d as { ok: boolean; slug: string; file: string };
  },
};
