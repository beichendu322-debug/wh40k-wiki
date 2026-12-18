import type { SearchIndexItem } from '../../shared/types';

export interface SearchHit {
  item: SearchIndexItem;
  score: number;
  snippet: string;
}

export function searchEntries(
  index: SearchIndexItem[],
  query: string,
  filters?: {
    type?: string;
    era?: string;
    status?: string;
    hasDispute?: boolean;
  }
): SearchHit[] {
  const q = query.trim().toLowerCase();
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];

  const hits: SearchHit[] = [];
  for (const item of index) {
    if (filters?.type && filters.type !== 'all' && item.entry_type !== filters.type) continue;
    if (filters?.era && filters.era !== 'all' && item.era !== filters.era) continue;
    if (filters?.status && filters.status !== 'all' && item.verification_status !== filters.status) continue;
    if (filters?.hasDispute && !item.has_dispute) continue;

    if (terms.length === 0) {
      hits.push({ item, score: 1, snippet: item.summary.slice(0, 140) });
      continue;
    }

    const titleLow = item.title.toLowerCase();
    const enLow = item.title_en.toLowerCase();
    const aliasLow = item.aliases.toLowerCase();

    let allMatch = true;
    let score = 0;

    for (const term of terms) {
      const inTitle = titleLow.includes(term);
      const inEn = enLow.includes(term);
      const inAlias = aliasLow.includes(term);
      const inBody = item.search_text.includes(term);

      if (!inTitle && !inEn && !inAlias && !inBody) {
        allMatch = false;
        break;
      }

      if (titleLow === term || enLow === term) score += 100;
      else if (titleLow.startsWith(term) || enLow.startsWith(term)) score += 60;
      else if (inTitle || inEn) score += 35;
      else if (inAlias) score += 20;
      else score += 5;
    }

    if (!allMatch) continue;

    const firstTerm = terms[0];
    const pos = item.summary.toLowerCase().indexOf(firstTerm);
    let snippet = item.summary;
    if (pos < 0) {
      const bodyPos = item.search_text.indexOf(firstTerm);
      if (bodyPos >= 0) {
        const start = Math.max(0, bodyPos - 35);
        snippet = `${start > 0 ? '…' : ''}${item.search_text.slice(start, start + 140)}…`;
      }
    }
    hits.push({ item, score, snippet: snippet.slice(0, 160) });
  }

  hits.sort((a, b) => b.score - a.score || a.item.sort_key.localeCompare(b.item.sort_key, 'en'));
  return hits;
}

export function suggestEntries(index: SearchIndexItem[], query: string, limit = 8): SearchIndexItem[] {
  if (!query.trim()) return [];
  return searchEntries(index, query)
    .slice(0, limit)
    .map((h) => h.item);
}
