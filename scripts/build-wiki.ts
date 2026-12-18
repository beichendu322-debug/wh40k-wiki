import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import YAML from 'yaml';
import { wikiConfig } from '../wiki.config';
import type {
  CategoryBreadcrumb,
  CategoryDef,
  CategoryNode,
  CompiledEntry,
  DisputeItem,
  EntryFrontmatter,
  EntryRelation,
  EntrySummary,
  EraDef,
  GitRevision,
  GraphData,
  MainPageData,
  ReferenceTableDef,
  RelationEdge,
  SearchIndexItem,
  TimelineNode,
  TocItem,
} from '../shared/types';

function readYamlIfExists<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  const raw = fs.readFileSync(filePath, 'utf8');
  return (YAML.parse(raw) as T) ?? fallback;
}

function walkMarkdownFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkMarkdownFiles(full));
    else if (ent.isFile() && ent.name.endsWith('.md')) out.push(full);
  }
  return out;
}

export function parseMarkdownFile(filePath: string): { fm: EntryFrontmatter; body: string } {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    throw new Error(`Invalid frontmatter in ${filePath}`);
  }
  const fm = YAML.parse(match[1]) as EntryFrontmatter;
  const body = match[2].trim();
  return { fm, body };
}

export function extractToc(bodyMd: string): TocItem[] {
  const lines = bodyMd.split('\n');
  const toc: TocItem[] = [];
  let h2 = 0;
  let h3 = 0;
  for (const line of lines) {
    const m = line.match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!m) continue;
    const level = m[1].length;
    const text = m[2].replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, (_, s, l) => l || s).trim();
    if (level === 2) {
      h2 += 1;
      h3 = 0;
    } else {
      h3 += 1;
    }
    const number = level === 2 ? `${h2}` : `${h2}.${h3}`;
    const id = `sec-${number.replace(/\./g, '-')}`;
    toc.push({ id, level, text, number });
  }
  return toc;
}

export function extractWikilinks(text: string): string[] {
  const links: string[] = [];
  const re = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const target = m[1].trim();
    if (!target.startsWith('category:')) {
      links.push(target);
    }
  }
  return Array.from(new Set(links));
}

function extractSummary(bodyMd: string): string {
  const firstPara = bodyMd
    .split(/\n\s*\n/)
    .find((p) => p.trim() && !p.trim().startsWith('#') && !p.trim().startsWith('-'));
  if (!firstPara) return '';
  return firstPara
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/[*_`]/g, '')
    .trim();
}

function loadAllGitHistories(rootDir: string): Map<string, GitRevision[]> {
  const map = new Map<string, GitRevision[]>();
  try {
    const out = execFileSync(
      'git',
      ['log', '-n', '200', '--name-only', '--format=@@@%H|%h|%aI|%an|%s'],
      { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    let current: GitRevision | null = null;
    for (const rawLine of out.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('@@@')) {
        const [hash, shortHash, date, author, ...msgParts] = line.slice(3).split('|');
        current = { hash, shortHash, date, author, message: msgParts.join('|') };
      } else if (current) {
        const norm = line.replace(/\\/g, '/');
        const arr = map.get(norm) || [];
        if (arr.length < 10) {
          arr.push(current);
          map.set(norm, arr);
        }
      }
    }
  } catch {
    // ignore if not a git repo
  }
  return map;
}

function getGitHistory(rootDir: string, relFile: string, gitHistoryMap: Map<string, GitRevision[]>): GitRevision[] {
  const found = gitHistoryMap.get(relFile);
  if (found && found.length > 0) return found;
  const stat = fs.statSync(path.join(rootDir, relFile));
  return [
    {
      hash: 'working-tree',
      shortHash: 'local',
      date: stat.mtime.toISOString(),
      author: '仓库维护者',
      message: '本地工作区版本（待 git commit）',
    },
  ];
}

export function buildWiki(rootDir = process.cwd()) {
  const contentDir = path.join(rootDir, 'content');
  const entriesDir = path.join(contentDir, 'entries');
  const outDir = path.join(rootDir, 'public', 'wiki-data');
  const outEntriesDir = path.join(outDir, 'entries');

  fs.mkdirSync(outEntriesDir, { recursive: true });
  // Clean stale entry JSONs
  for (const f of fs.readdirSync(outEntriesDir)) {
    if (f.endsWith('.json')) fs.unlinkSync(path.join(outEntriesDir, f));
  }

  const categories = readYamlIfExists<CategoryDef[]>(path.join(contentDir, 'categories.yaml'), []);
  const eras = readYamlIfExists<EraDef[]>(path.join(contentDir, 'eras.yaml'), []);
  const timeline = readYamlIfExists<TimelineNode[]>(path.join(contentDir, 'timeline.yaml'), []);
  const rawRelations = readYamlIfExists<RelationEdge[]>(path.join(contentDir, 'relations.yaml'), []);
  const disputes = readYamlIfExists<DisputeItem[]>(path.join(contentDir, 'disputes.yaml'), []);
  const taixuSeven = readYamlIfExists<any[]>(path.join(contentDir, 'taixu-seven.yaml'), []);

  const catMap = new Map<string, CategoryDef>(categories.map((c) => [c.slug, c]));
  const eraMap = new Map<string, EraDef>(eras.map((e) => [e.id, e]));

  const getBreadcrumbs = (catSlug: string): CategoryBreadcrumb[] => {
    const chain: CategoryBreadcrumb[] = [];
    let cur = catMap.get(catSlug);
    const guard = new Set<string>();
    while (cur && !guard.has(cur.slug)) {
      guard.add(cur.slug);
      chain.unshift({ slug: cur.slug, name: cur.name });
      cur = cur.parent ? catMap.get(cur.parent) : undefined;
    }
    return chain;
  };

  // Parse all Markdown entries
  const mdFiles = walkMarkdownFiles(entriesDir);
  const parsedEntries: {
    fm: EntryFrontmatter;
    body: string;
    relPath: string;
    summary: string;
    outgoing: string[];
  }[] = [];

  for (const file of mdFiles) {
    const { fm, body } = parseMarkdownFile(file);
    const relPath = path.relative(rootDir, file).replace(/\\/g, '/');
    const summary = extractSummary(body);
    const infoboxText = (fm.infobox || []).map((r) => r.value).join(' ');
    const outgoing = extractWikilinks(`${body}\n${infoboxText}`);
    parsedEntries.push({ fm, body, relPath, summary, outgoing });
  }

  const entryBySlug = new Map(parsedEntries.map((e) => [e.fm.slug, e]));

  // Compute Backlinks
  const backlinkMap = new Map<string, { slug: string; title: string; entry_type: string }[]>();
  for (const item of parsedEntries) {
    for (const target of item.outgoing) {
      if (!entryBySlug.has(target) || target === item.fm.slug) continue;
      const arr = backlinkMap.get(target) || [];
      arr.push({ slug: item.fm.slug, title: item.fm.title, entry_type: item.fm.entry_type });
      backlinkMap.set(target, arr);
    }
  }

  // Group disputes by entry slug
  const disputesBySlug = new Map<string, DisputeItem[]>();
  for (const d of disputes) {
    if (!d.entry_slug) continue;
    const arr = disputesBySlug.get(d.entry_slug) || [];
    arr.push(d);
    disputesBySlug.set(d.entry_slug, arr);
  }

  // Group relations by entry slug
  const relationsBySlug = new Map<string, EntryRelation[]>();
  for (const r of rawRelations) {
    const src = entryBySlug.get(r.source);
    const tgt = entryBySlug.get(r.target);
    if (!src || !tgt) continue;
    const sArr = relationsBySlug.get(r.source) || [];
    sArr.push({
      slug: tgt.fm.slug,
      title: tgt.fm.title,
      entry_type: tgt.fm.entry_type,
      label: r.label,
      needs_verification: r.needs_verification,
    });
    relationsBySlug.set(r.source, sArr);

    const tArr = relationsBySlug.get(r.target) || [];
    tArr.push({
      slug: src.fm.slug,
      title: src.fm.title,
      entry_type: src.fm.entry_type,
      label: r.label,
      needs_verification: r.needs_verification,
    });
    relationsBySlug.set(r.target, tArr);
  }

  // Group navboxes
  const navboxGroups = new Map<string, { slug: string; title: string; subtitle?: string; sort_key: string }[]>();
  for (const item of parsedEntries) {
    if (!item.fm.navbox_group) continue;
    const arr = navboxGroups.get(item.fm.navbox_group) || [];
    arr.push({
      slug: item.fm.slug,
      title: item.fm.title,
      subtitle: item.fm.title_en,
      sort_key: item.fm.sort_key || item.fm.slug,
    });
    navboxGroups.set(item.fm.navbox_group, arr);
  }
  for (const arr of navboxGroups.values()) {
    arr.sort((a, b) => a.sort_key.localeCompare(b.sort_key, 'en'));
  }

  // Build CompiledEntry & EntrySummary & SearchIndex
  const gitHistoryMap = loadAllGitHistories(rootDir);
  const summaries: EntrySummary[] = [];
  const searchIndex: SearchIndexItem[] = [];
  const compiledMap = new Map<string, CompiledEntry>();

  for (const item of parsedEntries) {
    const { fm, body, relPath, summary } = item;
    const entryDisputes = disputesBySlug.get(fm.slug) || [];
    const primaryCat = fm.categories.find((c) => !['disputes-cat', 'needs-citation', 'stubs'].includes(c)) || fm.categories[0];
    const breadcrumbs = primaryCat ? getBreadcrumbs(primaryCat) : [];
    const navItems = fm.navbox_group ? navboxGroups.get(fm.navbox_group) : undefined;

    const compiled: CompiledEntry = {
      ...fm,
      file_path: relPath,
      summary,
      body_md: body,
      toc: extractToc(body),
      breadcrumbs,
      backlinks: (backlinkMap.get(fm.slug) || []).sort((a, b) => a.title.localeCompare(b.title, 'zh-CN')),
      relations: relationsBySlug.get(fm.slug) || [],
      disputes: entryDisputes,
      revisions: getGitHistory(rootDir, relPath, gitHistoryMap),
      navbox:
        fm.navbox_group && navItems && navItems.length > 1
          ? {
              group: fm.navbox_group,
              title: wikiConfig.navboxTitles[fm.navbox_group] || fm.navbox_group,
              items: navItems.map(({ slug, title, subtitle }) => ({ slug, title, subtitle })),
            }
          : undefined,
      word_count: body.replace(/\s+/g, '').length,
    };

    compiledMap.set(fm.slug, compiled);
    fs.writeFileSync(path.join(outEntriesDir, `${fm.slug}.json`), JSON.stringify(compiled), 'utf8');

    const summaryObj: EntrySummary = {
      slug: fm.slug,
      title: fm.title,
      title_en: fm.title_en,
      aliases: fm.aliases,
      entry_type: fm.entry_type,
      era: fm.era,
      categories: fm.categories,
      verification_status: fm.verification_status,
      summary,
      sort_key: fm.sort_key || fm.title_en || fm.title,
      image: fm.image,
      has_dispute: entryDisputes.length > 0,
      meta: fm.meta,
    };
    summaries.push(summaryObj);

    const searchParts = [
      fm.title,
      fm.title_en || '',
      (fm.aliases || []).join(' '),
      summary,
      body,
      (fm.infobox || []).map((r) => `${r.label} ${r.value}`).join(' '),
      (fm.senses || []).map((s) => `${s.label} ${s.definition}`).join(' '),
      entryDisputes.map((d) => `${d.topic} ${d.claims.map((c) => c.claim).join(' ')}`).join(' '),
    ];
    searchIndex.push({
      slug: fm.slug,
      title: fm.title,
      title_en: fm.title_en || '',
      aliases: (fm.aliases || []).join(' · '),
      entry_type: fm.entry_type,
      era: fm.era || '',
      categories: fm.categories,
      verification_status: fm.verification_status,
      has_dispute: entryDisputes.length > 0,
      summary,
      search_text: searchParts.join(' ').replace(/\s+/g, ' ').toLowerCase(),
      sort_key: summaryObj.sort_key,
    });
  }

  summaries.sort((a, b) => a.sort_key.localeCompare(b.sort_key, 'en'));
  searchIndex.sort((a, b) => a.sort_key.localeCompare(b.sort_key, 'en'));

  // Build Hierarchical Category Tree
  const directByCat = new Map<string, EntrySummary[]>();
  for (const s of summaries) {
    for (const c of s.categories) {
      const arr = directByCat.get(c) || [];
      arr.push(s);
      directByCat.set(c, arr);
    }
  }

  const childrenMap = new Map<string, CategoryDef[]>();
  const roots: CategoryDef[] = [];
  const sortedCats = [...categories].sort((a, b) => a.sort_order - b.sort_order);
  for (const c of sortedCats) {
    if (c.parent && catMap.has(c.parent)) {
      const arr = childrenMap.get(c.parent) || [];
      arr.push(c);
      childrenMap.set(c.parent, arr);
    } else {
      roots.push(c);
    }
  }

  const flatCategoryNodes: Record<string, CategoryNode> = {};
  const buildCatNode = (def: CategoryDef): { node: CategoryNode; uniqueSlugs: Set<string> } => {
    const direct = directByCat.get(def.slug) || [];
    const uniqueSlugs = new Set(direct.map((e) => e.slug));
    const subNodes: CategoryNode[] = [];
    for (const child of childrenMap.get(def.slug) || []) {
      const res = buildCatNode(child);
      subNodes.push(res.node);
      for (const s of res.uniqueSlugs) uniqueSlugs.add(s);
    }
    const node: CategoryNode = {
      ...def,
      subcategories: subNodes,
      direct_count: direct.length,
      entry_count: uniqueSlugs.size,
      entries: direct,
      breadcrumbs: getBreadcrumbs(def.slug),
    };
    flatCategoryNodes[def.slug] = node;
    return { node, uniqueSlugs };
  };

  const categoryTree = roots.map((r) => buildCatNode(r).node);

  // Build Reference Tables dynamically based on wiki contents
  const tables: ReferenceTableDef[] = [];

  const legionEntries = summaries.filter((s) => s.entry_type === 'legion');
  if (legionEntries.length > 0) {
    tables.push({
      key: 'legions',
      title: '二十个初创星际战士军团对照表',
      description: '涵盖全部二十支初创军团的编号、原体、母星、阵营归属与 M42 现状。点击军团名进入完整条目。',
      filter_label: '阵营筛选',
      filter_options: [
        { value: 'all', label: '全部 (20)' },
        { value: 'loyal', label: '忠诚 (9)' },
        { value: 'traitor', label: '叛变 (9)' },
        { value: 'lost', label: '被抹除 (2)' },
      ],
      columns: [
        { key: 'numeral', label: '编号' },
        { key: 'legion_name', label: '军团', isLink: true },
        { key: 'primarch', label: '基因原体' },
        { key: 'homeworld', label: '母星' },
        { key: 'status', label: '阵营' },
        { key: 'now', label: '原体现状' },
      ],
      rows: legionEntries.map((l) => ({
        slug: l.slug,
        filter_value: String(l.meta?.status_code || ''),
        cells: {
          numeral: String(l.meta?.numeral || ''),
          legion_name: `${l.meta?.legion_name || l.title} (${l.title_en?.split(' / ')[0] || ''})`,
          primarch: `${l.meta?.primarch || ''} (${l.meta?.primarch_en || ''})`,
          homeworld: String(l.meta?.homeworld || ''),
          status: String(l.meta?.status || '') + (l.meta?.god && l.meta.god !== '—' ? ` · ${l.meta.god}` : ''),
          now: String(l.meta?.now || ''),
        },
      })),
    });
  }

  const gearEntries = summaries.filter((s) => s.entry_type === 'gear');
  if (gearEntries.length > 0) {
    const gCats = new Map<string, string>();
    for (const g of gearEntries) {
      const k = String(g.meta?.gear_cat || '');
      const n = String(g.meta?.gear_cat_name || k);
      if (k) gCats.set(k, n);
    }
    tables.push({
      key: 'gear',
      title: '帝国各军种装备与载具对照表',
      description: '共收录 81 条常见装备、无畏机甲、动力甲、载具与泰坦配置；点击名称可查看词典条目。',
      filter_label: '装备分类',
      filter_options: [
        { value: 'all', label: `全部 (${gearEntries.length})` },
        ...Array.from(gCats.entries()).map(([value, label]) => ({
          value,
          label: `${label} (${gearEntries.filter((g) => g.meta?.gear_cat === value).length})`,
        })),
      ],
      columns: [
        { key: 'name', label: '名称', isLink: true },
        { key: 'cat', label: '分类' },
        { key: 'era', label: '时期' },
        { key: 'role', label: '定位' },
        { key: 'loadout', label: '配置与说明' },
      ],
      rows: gearEntries.map((g) => ({
        slug: g.slug,
        filter_value: String(g.meta?.gear_cat || ''),
        cells: {
          name: `${g.title} (${g.title_en || ''})`,
          cat: String(g.meta?.gear_cat_name || ''),
          era: String(g.meta?.era || ''),
          role: String(g.meta?.role || ''),
          loadout: String(g.meta?.loadout || ''),
        },
      })),
    });
  }

  const seqHerrschers = summaries.filter((s) => s.entry_type === 'herrscher' && !s.meta?.extra);
  if (seqHerrschers.length > 0) {
    tables.push({
      key: 'herrschers',
      title: '十四位序列律者对照表',
      description: '对照上世代与本世代十四位序列律者的权能、核心与对应神之键。点击律者名进入条目。',
      columns: [
        { key: 'seq', label: '序列' },
        { key: 'name', label: '律者', isLink: true },
        { key: 'pow', label: '权能' },
        { key: 'pre', label: '上世代' },
        { key: 'now', label: '本世代' },
        { key: 'key_name', label: '神之键' },
      ],
      rows: seqHerrschers.map((h) => ({
        slug: h.slug,
        cells: {
          seq: `第 ${h.meta?.seq} 律`,
          name: `${h.meta?.short_name || h.title}${h.verification_status === 'needs_citation' ? ' [待核]' : ''}`,
          pow: String(h.meta?.pow || ''),
          pre: String(h.meta?.pre || ''),
          now: String(h.meta?.now || ''),
          key_name: String(h.meta?.key_name || '—'),
        },
      })),
    });
  }

  const keyEntries = summaries.filter((s) => s.entry_type === 'divine_key');
  if (keyEntries.length > 0) {
    tables.push({
      key: 'divine-keys',
      title: '十三把神之键对照表',
      description: '前文明以律者核心和魂钢制作的十三种弑神兵装，由梅博士提出、维尔薇制作。',
      columns: [
        { key: 'num', label: '序号' },
        { key: 'name', label: '名称', isLink: true },
        { key: 'code', label: '代号' },
        { key: 'core', label: '驱动核心' },
        { key: 'form', label: '形态与能力' },
        { key: 'hold', label: '持有者' },
      ],
      rows: keyEntries.map((k) => ({
        slug: k.slug,
        cells: {
          num: `No.${k.meta?.num}`,
          name: `${k.meta?.short_name || k.title}${k.verification_status === 'needs_citation' ? ' [待核]' : ''}`,
          code: String(k.meta?.code || ''),
          core: String(k.meta?.core || ''),
          form: String(k.meta?.form || ''),
          hold: String(k.meta?.hold || ''),
        },
      })),
    });
  }

  if (taixuSeven.length > 0) {
    tables.push({
      key: 'taixu-seven',
      title: '太虚剑派 · 太虚七剑名录',
      description: '隶属“势力与组织 › 本世代组织 › 太虚剑派”。赤鸢仙人门下七位弟子对照表。',
      columns: [
        { key: 'n', label: '排行' },
        { key: 'name', label: '弟子', isLink: true },
        { key: 'desc', label: '简介' },
      ],
      rows: taixuSeven.map((x) => ({
        slug: x.id ? `char-${x.id}` : undefined,
        cells: {
          n: `第 ${x.n} 徒`,
          name: `${x.name}${x.todo ? ' [待补]' : ''}`,
          desc: x.p,
        },
      })),
    });
  }

  // Build Relation Graph (focused on primary graphable entities so the SVG stays readable)
  const degreeCount = new Map<string, number>();
  const validEdges = rawRelations.filter((r) => entryBySlug.has(r.source) && entryBySlug.has(r.target));
  // Prefer character-only graph if characters exist (Honkai 3rd), else legions + factions (WH40K)
  const hasChars = summaries.some((s) => s.entry_type === 'character');
  const graphEdges = validEdges.filter((r) => {
    const s = entryBySlug.get(r.source)!.fm;
    const t = entryBySlug.get(r.target)!.fm;
    if (hasChars) return s.entry_type === 'character' && t.entry_type === 'character';
    return (
      (s.entry_type === 'legion' || s.entry_type === 'faction') &&
      (t.entry_type === 'legion' || t.entry_type === 'faction' || t.entry_type === 'event')
    );
  });

  const graphNodeSlugs = new Set<string>();
  for (const e of graphEdges) {
    graphNodeSlugs.add(e.source);
    graphNodeSlugs.add(e.target);
    degreeCount.set(e.source, (degreeCount.get(e.source) || 0) + 1);
    degreeCount.set(e.target, (degreeCount.get(e.target) || 0) + 1);
  }
  // Keep top 42 most connected nodes if large
  const selectedSlugs = Array.from(graphNodeSlugs)
    .sort((a, b) => (degreeCount.get(b) || 0) - (degreeCount.get(a) || 0))
    .slice(0, 42);
  const selectedSet = new Set(selectedSlugs);
  const filteredEdges = graphEdges.filter((e) => selectedSet.has(e.source) && selectedSet.has(e.target));

  const groupLabels = new Map<string, string>();
  const graphNodes = selectedSlugs.map((slug) => {
    const fm = entryBySlug.get(slug)!.fm;
    const group = hasChars
      ? String(fm.meta?.part || fm.era || 'other')
      : fm.entry_type === 'legion'
        ? `legion-${fm.meta?.status_code || 'other'}`
        : fm.entry_type;
    const groupLabel = hasChars
      ? String(fm.meta?.part_label || eraMap.get(group)?.name || group)
      : group === 'legion-loyal'
        ? '忠诚军团'
        : group === 'legion-traitor'
          ? '叛变军团'
          : wikiConfig.entryTypeLabels[fm.entry_type] || fm.entry_type;
    groupLabels.set(group, groupLabel);
    return {
      slug,
      title: fm.title,
      entry_type: fm.entry_type,
      group,
      group_label: groupLabel,
      degree: degreeCount.get(slug) || 0,
    };
  });

  const graphData: GraphData = {
    nodes: graphNodes,
    edges: filteredEdges,
    groups: Array.from(groupLabels.entries()).map(([id, label]) => ({ id, label })),
  };

  // Build Main Page Data
  const summaryBySlug = new Map(summaries.map((s) => [s.slug, s]));
  const featured = summaryBySlug.get(wikiConfig.featuredSlug) || summaries[0] || null;
  const wotdCompiled = compiledMap.get(wikiConfig.entryOfTheDaySlug) || compiledMap.get(summaries[0]?.slug || '');
  const latest = wikiConfig.latestSlugs
    .map((s) => summaryBySlug.get(s))
    .filter((x): x is EntrySummary => Boolean(x));

  const didYouKnow: { text: string; slug: string; link_text: string }[] = disputes.slice(0, 4).map((d) => ({
    text: `关于「${d.topic}」，不同资料存在 ${d.claims.length} 种说法（如：${d.claims[0]?.claim.slice(0, 48)}…）`,
    slug: d.entry_slug || summaries[0]?.slug || '',
    link_text: d.entry_title || d.topic,
  }));

  if (didYouKnow.length < 4) {
    for (const s of summaries.filter((x) => x.slug !== featured?.slug).slice(0, 4 - didYouKnow.length)) {
      didYouKnow.push({
        text: `${s.summary.slice(0, 68)}${s.summary.length > 68 ? '…' : ''}`,
        slug: s.slug,
        link_text: s.title,
      });
    }
  }

  const portraitEntries = summaries.filter((s) => Boolean(s.image));
  const mainPage: MainPageData = {
    stats: {
      total_entries: summaries.length,
      total_categories: categories.length,
      total_timeline: timeline.length,
      total_disputes: disputes.length,
      needs_citation_count: summaries.filter((s) => s.verification_status === 'needs_citation').length,
      stub_count: summaries.filter((s) => s.verification_status === 'stub').length,
    },
    featured_article: featured,
    entry_of_the_day: wotdCompiled
      ? {
          slug: wotdCompiled.slug,
          title: wotdCompiled.title,
          title_en: wotdCompiled.title_en,
          entry_type: wotdCompiled.entry_type,
          aliases: wotdCompiled.aliases,
          first_sense: wotdCompiled.senses?.[0],
          first_citation: wotdCompiled.citations?.[0],
          summary: wotdCompiled.summary,
        }
      : null,
    latest_updates: latest,
    did_you_know: didYouKnow,
    chronology_highlights: timeline.filter((t) => !t.group || t.group === 'main').slice(0, 8),
    featured_media:
      wikiConfig.hasGallery && portraitEntries.length > 0
        ? {
            title: '初创军团原体立绘一览',
            description: '点击任意立绘进入对应军团的完整维基条目与设定考据。',
            items: portraitEntries.slice(0, 8).map((p) => ({
              slug: p.slug,
              title: p.title,
              subtitle: String(p.meta?.primarch || p.title_en || ''),
              image: p.image,
            })),
          }
        : null,
    root_categories: categoryTree.map((c) => ({
      slug: c.slug,
      name: c.name,
      count: c.entry_count,
      description: c.description,
    })),
  };

  // Write JSON artifacts
  fs.writeFileSync(path.join(outDir, 'mainpage.json'), JSON.stringify(mainPage), 'utf8');
  fs.writeFileSync(
    path.join(outDir, 'categories.json'),
    JSON.stringify({ tree: categoryTree, by_slug: flatCategoryNodes }),
    'utf8'
  );
  fs.writeFileSync(path.join(outDir, 'search-index.json'), JSON.stringify(searchIndex), 'utf8');
  fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify({ eras, nodes: timeline }), 'utf8');
  fs.writeFileSync(path.join(outDir, 'graph.json'), JSON.stringify(graphData), 'utf8');
  fs.writeFileSync(path.join(outDir, 'disputes.json'), JSON.stringify(disputes), 'utf8');
  fs.writeFileSync(path.join(outDir, 'tables.json'), JSON.stringify(tables), 'utf8');
  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    JSON.stringify({
      built_at: new Date().toISOString(),
      entry_slugs: summaries.map((s) => s.slug),
      eras,
    }),
    'utf8'
  );

  return {
    entriesCount: summaries.length,
    categoriesCount: categories.length,
    timelineCount: timeline.length,
    disputesCount: disputes.length,
    tablesCount: tables.length,
  };
}

if (process.argv[1] && process.argv[1].includes('build-wiki')) {
  const res = buildWiki();
  console.log(
    `[${wikiConfig.id}] Built wiki-data: ${res.entriesCount} entries, ${res.categoriesCount} categories, ${res.timelineCount} timeline nodes, ${res.disputesCount} disputes, ${res.tablesCount} tables.`
  );
}
