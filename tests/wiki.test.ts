import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildWiki } from '../scripts/build-wiki';
import { searchEntries, suggestEntries } from '../src/lib/search';
import type { CategoryNode, CompiledEntry, MainPageData, SearchIndexItem } from '../shared/types';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public', 'wiki-data');

describe('wh40k-wiki compiler, taxonomy & bilingual search', () => {
  it('compiles all migrated entries losslessly', () => {
    const res = buildWiki(ROOT);
    expect(res.entriesCount).toBe(157); // 20 legions + 30 events + 12 factions + 14 branches + 81 gear
    expect(res.categoriesCount).toBe(26);
    expect(res.timelineCount).toBe(38);
    expect(res.disputesCount).toBe(5);
    expect(res.tablesCount).toBe(2);
  });

  it('unifies Imperium, Chaos, Lost Legions, and Xenos under Factions & Organizations', () => {
    const cats = JSON.parse(fs.readFileSync(path.join(OUT, 'categories.json'), 'utf8')) as {
      tree: CategoryNode[];
      by_slug: Record<string, CategoryNode>;
    };
    const factions = cats.by_slug['factions'];
    expect(factions).toBeDefined();
    const subSlugs = factions.subcategories.map((s) => s.slug);
    expect(subSlugs).toEqual(expect.arrayContaining(['imperium', 'chaos', 'legions-lost', 'xenos']));
    expect(cats.by_slug['imperium'].subcategories.map((s) => s.slug)).toEqual(
      expect.arrayContaining(['imperium-branches', 'legions-loyal'])
    );
    expect(cats.by_slug['legions-loyal'].entries.length).toBe(9);
    expect(cats.by_slug['legions-traitor'].entries.length).toBe(9);
    expect(cats.by_slug['legions-lost'].entries.length).toBe(2);
    expect(cats.by_slug['imperium-branches'].entries.length).toBe(14);
  });

  it('preserves all 20 legion portraits, disputes, breadcrumbs, and backlinks', () => {
    const xiii = JSON.parse(
      fs.readFileSync(path.join(OUT, 'entries', 'legion-xiii.json'), 'utf8')
    ) as CompiledEntry;
    expect(xiii.title).toContain('极限战士');
    expect(xiii.image).toBe('img/xiii.webp');
    expect(fs.existsSync(path.join(ROOT, 'public', xiii.image!))).toBe(true);
    expect(xiii.breadcrumbs.map((b) => b.slug)).toEqual(['factions', 'imperium', 'legions-loyal']);
    expect(xiii.disputes.length).toBeGreaterThan(0);
    expect(xiii.backlinks.length).toBeGreaterThan(0);
    expect(xiii.navbox?.items.length).toBe(20);
  });

  it('supports bilingual CN/EN instant autocomplete and full-text search', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(OUT, 'search-index.json'), 'utf8')) as SearchIndexItem[];
    expect(suggestEntries(idx, 'Horus').some((i) => i.slug === 'legion-xvi')).toBe(true);
    expect(searchEntries(idx, '荷鲁斯').length).toBeGreaterThan(3);
    expect(searchEntries(idx, '无畏').some((h) => h.item.entry_type === 'gear')).toBe(true);
    expect(searchEntries(idx, 'Land Raider').some((h) => h.item.title.includes('兰德掠袭者'))).toBe(true);
  });

  it('generates valid Main Page payload', () => {
    const mp = JSON.parse(fs.readFileSync(path.join(OUT, 'mainpage.json'), 'utf8')) as MainPageData;
    expect(mp.stats.total_entries).toBe(157);
    expect(mp.featured_article?.slug).toBe('legion-xiii');
    expect(mp.featured_media?.items.length).toBe(8);
  });
});
