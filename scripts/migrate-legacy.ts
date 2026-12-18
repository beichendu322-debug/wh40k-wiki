import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import type {
  CategoryDef,
  Citation,
  DisputeItem,
  EntryFrontmatter,
  EntrySense,
  EraDef,
  InfoboxRow,
  RelationEdge,
  TimelineNode,
} from '../shared/types';

const ROOT = process.cwd();
const LEGACY_FILE = path.join(ROOT, 'legacy', 'data.js');
const CONTENT_DIR = path.join(ROOT, 'content');
const ENTRIES_DIR = path.join(CONTENT_DIR, 'entries');

function loadLegacyData(): any {
  const code = fs.readFileSync(LEGACY_FILE, 'utf8');
  const win: Record<string, any> = {};
  new Function('window', code)(win);
  return win.D;
}

function writeYaml(relPath: string, data: unknown) {
  const full = path.join(CONTENT_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, YAML.stringify(data, { lineWidth: 100 }), 'utf8');
}

function writeMarkdown(group: string, fm: EntryFrontmatter, bodyMd: string) {
  const full = path.join(ENTRIES_DIR, group, `${fm.slug}.md`);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const front = YAML.stringify(fm, { lineWidth: 100 }).trim();
  const content = `---\n${front}\n---\n\n${bodyMd.trim()}\n`;
  fs.writeFileSync(full, content, 'utf8');
}

function slugifyEn(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const ROMAN_ORDER: Record<string, string> = {
  i: '01', ii: '02', iii: '03', iv: '04', v: '05',
  vi: '06', vii: '07', viii: '08', ix: '09', x: '10',
  xi: '11', xii: '12', xiii: '13', xiv: '14', xv: '15',
  xvi: '16', xvii: '17', xviii: '18', xix: '19', xx: '20',
};

export function migrateWh40k() {
  const D = loadLegacyData();
  if (fs.existsSync(ENTRIES_DIR)) {
    fs.rmSync(ENTRIES_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(ENTRIES_DIR, { recursive: true });

  // 1. Corrected Wikipedia Category Tree
  const categories: CategoryDef[] = [
    { slug: 'factions', name: '势力与组织', name_en: 'Factions & Organizations', description: '银河系内的主要政权、阵营、军种与军团。', sort_order: 10 },
    { slug: 'imperium', name: '人类帝国', name_en: 'Imperium of Man', parent: 'factions', description: '帝皇建立的人类银河帝国及其下属军事与行政机构。', sort_order: 11 },
    { slug: 'imperium-branches', name: '帝国军种与机构', name_en: 'Imperial Branches', parent: 'imperium', description: '帝国的武装力量、审判与行政机构。', sort_order: 12 },
    { slug: 'legions-loyal', name: '忠诚初创军团', name_en: 'Loyalist First Founding Legions', parent: 'imperium', description: '在荷鲁斯之乱中忠于帝皇的九支初创星际战士军团。', sort_order: 13 },
    { slug: 'chaos', name: '混沌', name_en: 'Chaos', parent: 'factions', description: '亚空间混沌诸神及其堕落军团。', sort_order: 14 },
    { slug: 'chaos-gods', name: '混沌诸神', name_en: 'Chaos Gods', parent: 'chaos', description: '亚空间中的主要混沌神明与混沌不分信仰。', sort_order: 15 },
    { slug: 'legions-traitor', name: '叛变军团', name_en: 'Traitor Legions', parent: 'chaos', description: '在荷鲁斯之乱中叛变的九支星际战士军团。', sort_order: 16 },
    { slug: 'legions-lost', name: '被抹除的军团', name_en: 'Lost Legions', parent: 'factions', description: '大远征期间从帝国档案中彻底删除的两支初创军团。', sort_order: 17 },
    { slug: 'xenos', name: '异形种族', name_en: 'Xenos', parent: 'factions', description: '银河系中除人类与混沌外的各大外星种族。', sort_order: 18 },

    { slug: 'events', name: '历史与事件', name_en: 'History & Events', description: '从科技黑暗时代至 M42 裂隙时代的重大战役与转折点。', sort_order: 20 },
    { slug: 'events-early', name: '大远征及之前事件', name_en: 'Pre-Heresy Events', parent: 'events', description: '灵族陨落、统一战争与大远征时期事件。', sort_order: 21 },
    { slug: 'events-heresy', name: '荷鲁斯之乱事件', name_en: 'Horus Heresy Events', parent: 'events', description: '导致帝国分裂的银河内战关键节点。', sort_order: 22 },
    { slug: 'events-imperium', name: '帝国万年事件', name_en: 'Age of the Imperium Events', parent: 'events', description: 'M31 至 M41 期间的重大远征与战争。', sort_order: 23 },
    { slug: 'events-m42', name: '裂隙时代（M42）事件', name_en: 'Era Indomitus Events', parent: 'events', description: '凯迪亚陷落、大裂隙开启后的最新剧情。', sort_order: 24 },

    { slug: 'gear', name: '装备与载具', name_en: 'Equipment & Vehicles', description: '帝国各军种的无畏机甲、单兵武器、动力甲、装甲载具与泰坦。', sort_order: 30 },
    { slug: 'gear-dread', name: '星际战士 · 无畏', name_en: 'Space Marine Dreadnoughts', parent: 'gear', sort_order: 31 },
    { slug: 'gear-weapon', name: '星际战士 · 武器', name_en: 'Space Marine Weapons', parent: 'gear', sort_order: 32 },
    { slug: 'gear-armour', name: '星际战士 · 动力甲', name_en: 'Power & Terminator Armour', parent: 'gear', sort_order: 33 },
    { slug: 'gear-vehicle', name: '星际战士 · 载具', name_en: 'Space Marine Vehicles', parent: 'gear', sort_order: 34 },
    { slug: 'gear-militarum', name: '星界军装备', name_en: 'Astra Militarum Equipment', parent: 'gear', sort_order: 35 },
    { slug: 'gear-custodes', name: '帝皇禁军装备', name_en: 'Adeptus Custodes Equipment', parent: 'gear', sort_order: 36 },
    { slug: 'gear-sororitas', name: '战斗修女装备', name_en: 'Adepta Sororitas Equipment', parent: 'gear', sort_order: 37 },
    { slug: 'gear-titan', name: '泰坦级战争机器', name_en: 'Imperial Titans', parent: 'gear', sort_order: 38 },

    { slug: 'maintenance', name: '维基考据与维护', name_en: 'Canon & Maintenance', description: '收录存在不同出版物说法的条目与待核条目。', sort_order: 90 },
    { slug: 'disputes-cat', name: '含设定分歧条目', name_en: 'Entries with Canon Disputes', parent: 'maintenance', sort_order: 91 },
    { slug: 'needs-citation', name: '卷次待核条目', name_en: 'Entries Needing Citation', parent: 'maintenance', sort_order: 92 },
  ];
  writeYaml('categories.yaml', categories);

  // 2. Eras
  const eras: EraDef[] = D.ERAS.map((e: any, idx: number) => ({
    id: e.id,
    name: e.name,
    date_range: e.d,
    sort_order: idx + 1,
  }));
  writeYaml('eras.yaml', eras);

  // Lookup maps
  const legById = new Map<string, any>(D.LEG.map((l: any) => [l.id, l]));
  const evById = new Map<string, any>(D.EV.map((e: any) => [e.id, e]));
  const facById = new Map<string, any>(D.FAC.map((f: any) => [f.id, f]));
  const gcatById = new Map<string, any>(D.GCAT.map((g: any) => [g.id, g]));

  // Map event -> era from timeline
  const evEraMap = new Map<string, string>();
  for (const t of D.TL) {
    for (const eid of t.e || []) {
      if (!evEraMap.has(eid)) evEraMap.set(eid, t.era);
    }
  }

  // 3. Timeline
  const timeline: TimelineNode[] = D.TL.map((t: any, idx: number) => {
    const linked: string[] = [
      ...(t.e || []).map((id: string) => `event-${id}`),
      ...(t.l || []).map((id: string) => `legion-${id}`),
      ...(t.f || []).map((id: string) => `faction-${id}`),
    ];
    return {
      id: `tl-${String(idx + 1).padStart(2, '0')}`,
      era: t.era,
      date: t.d,
      title: t.t,
      summary: t.p,
      linked_slugs: linked,
    };
  });
  writeYaml('timeline.yaml', timeline);

  const relations: RelationEdge[] = [];
  const relSeen = new Set<string>();
  const addRel = (source: string, target: string, label: string) => {
    const key = `${source}|${target}|${label}`;
    const rev = `${target}|${source}|${label}`;
    if (source === target || relSeen.has(key) || relSeen.has(rev)) return;
    relSeen.add(key);
    relations.push({ source, target, label });
  };

  const disputes: DisputeItem[] = [];
  let dispSeq = 1;

  // 4. Legions (20)
  for (const l of D.LEG) {
    const slug = `legion-${l.id}`;
    const statusMap: Record<string, string> = { loyal: '忠诚', traitor: '叛变', lost: '被抹除' };
    const catSlug =
      l.st === 'loyal' ? 'legions-loyal' : l.st === 'traitor' ? 'legions-traitor' : 'legions-lost';
    const entryCats = [catSlug];
    let needsCit = false;

    const citations: Citation[] = [];
    if (l.disp) {
      entryCats.push('disputes-cat');
      for (const d of l.disp) {
        const claims = d.v.map((v: any) => {
          if (v.q) needsCit = true;
          citations.push({
            key: String(citations.length + 1),
            source: v.s,
            quote: v.c,
            url: v.u,
            needs_verification: Boolean(v.q),
          });
          return {
            claim: v.c,
            source: v.s,
            url: v.u,
            needs_verification: Boolean(v.q),
          };
        });
        disputes.push({
          id: `disp-${dispSeq++}`,
          entry_slug: slug,
          entry_title: `${l.n} · ${l.name}`,
          topic: d.topic,
          claims,
        });
      }
    }
    if (needsCit) entryCats.push('needs-citation');

    const infobox: InfoboxRow[] = [
      { label: '军团编号', value: `第 ${l.n} 军团` },
      { label: '基因原体', value: `${l.pr}（${l.pren}）` },
      { label: '阵营', value: statusMap[l.st] || l.st },
      { label: '母星', value: l.home },
      { label: '涂装', value: l.colors },
    ];
    if (l.god) infobox.push({ label: '信仰', value: l.god });
    infobox.push(
      { label: '原体现状', value: l.now },
      { label: '知名人物', value: l.people },
      { label: '主要后继', value: l.succ }
    );

    const senses: EntrySense[] = [
      {
        number: 'I',
        era: '大远征',
        label: '初创军团时期',
        definition: l.p[0] || '',
      },
    ];
    if (l.heresy && l.heresy !== '—') {
      senses.push({
        number: 'II',
        era: '005–014.M31',
        label: '荷鲁斯之乱时期',
        definition: l.heresy,
      });
    }
    if (l.p[1]) {
      senses.push({
        number: 'III',
        era: 'M31–M42',
        label: '战后演变与现状',
        definition: `${l.p[1]} 当前原体状态：${l.now}。`,
      });
    }

    const evLinks = (l.e || [])
      .filter((id: string) => evById.has(id))
      .map((id: string) => {
        addRel(slug, `event-${id}`, '参战 / 相关事件');
        return `- [[event-${id}|${evById.get(id).t}]]`;
      });

    const godLinks = D.FAC.filter((f: any) => (f.l || []).includes(l.id)).map((f: any) => {
      addRel(slug, `faction-${f.id}`, '信仰 / 隶属势力');
      return `- [[faction-${f.id}|${f.name}]]`;
    });

    const bodySections: string[] = [
      l.p[0],
      '## 历史与特点',
      ...(l.p.slice(1).length ? l.p.slice(1) : [l.p[0]]),
    ];
    if (l.heresy && l.heresy !== '—') {
      bodySections.push('## 荷鲁斯之乱', l.heresy);
    }
    bodySections.push(
      '## 人物与后继',
      `- **基因原体**：${l.pr}（${l.pren}）——现状：${l.now}`,
      `- **知名人物**：${l.people}`,
      `- **主要后继**：${l.succ}`
    );
    if (evLinks.length || godLinks.length) {
      bodySections.push('## 相关条目', ...evLinks, ...godLinks);
    }

    const fm: EntryFrontmatter = {
      slug,
      title: `${l.n} · ${l.name}`,
      title_en: `${l.en} / ${l.pren}`,
      aliases: [l.name, l.pr, l.pren, ...(l.alt ? [l.alt] : [])],
      entry_type: 'legion',
      era: 'crusade',
      categories: entryCats,
      verification_status: needsCit ? 'needs_citation' : 'verified',
      navbox_group: 'legions-all',
      is_featured: l.id === 'xiii',
      sort_key: `L-${ROMAN_ORDER[l.id] || l.id}`,
      image: D.IMG?.[l.id] ? `img/${l.id}.webp` : undefined,
      image_caption: `${l.pr}（同人原体立绘）`,
      infobox,
      senses,
      citations,
      meta: {
        numeral: l.n,
        legion_name: l.name,
        primarch: l.pr,
        primarch_en: l.pren,
        homeworld: l.home,
        status: statusMap[l.st] || l.st,
        status_code: l.st,
        god: l.god || '—',
        now: l.now,
      },
    };
    writeMarkdown('legions', fm, bodySections.join('\n\n'));
  }

  // 5. Events (30)
  for (const e of D.EV) {
    const slug = `event-${e.id}`;
    const era = evEraMap.get(e.id) || 'imperium';
    const eraCat =
      era === 'heresy'
        ? 'events-heresy'
        : era === 'm42'
          ? 'events-m42'
          : era === 'imperium'
            ? 'events-imperium'
            : 'events-early';
    const entryCats = [eraCat];
    const citations: Citation[] = [];
    let needsCit = false;

    if (e.u) {
      citations.push({
        key: '1',
        year: '2026',
        source: 'Warhammer Community 官方介绍',
        url: e.u,
      });
    }
    if (e.disp) {
      entryCats.push('disputes-cat');
      for (const d of e.disp) {
        const claims = d.v.map((v: any) => {
          if (v.q) needsCit = true;
          citations.push({
            key: String(citations.length + 1),
            source: v.s,
            quote: v.c,
            url: v.u,
            needs_verification: Boolean(v.q),
          });
          return {
            claim: v.c,
            source: v.s,
            url: v.u,
            needs_verification: Boolean(v.q),
          };
        });
        disputes.push({
          id: `disp-${dispSeq++}`,
          entry_slug: slug,
          entry_title: e.t,
          topic: d.topic,
          claims,
        });
      }
    }
    if (needsCit) entryCats.push('needs-citation');

    const relLegs = (e.l || []).filter((id: string) => legById.has(id));
    const relFacs = (e.f || []).filter((id: string) => facById.has(id));

    for (const lid of relLegs) addRel(slug, `legion-${lid}`, '相关军团');
    for (const fid of relFacs) addRel(slug, `faction-${fid}`, '相关势力');

    const infobox: InfoboxRow[] = [
      { label: '时间', value: e.d },
      { label: '英文名', value: e.en },
    ];
    if (relLegs.length) {
      infobox.push({
        label: '涉及军团',
        value: relLegs.map((id: string) => `[[legion-${id}|${legById.get(id).name}]]`).join('、'),
      });
    }
    if (relFacs.length) {
      infobox.push({
        label: '涉及势力',
        value: relFacs.map((id: string) => `[[faction-${id}|${facById.get(id).name}]]`).join('、'),
      });
    }

    const senses: EntrySense[] = e.p.map((para: string, i: number) => ({
      number: i === 0 ? 'I' : `I.${String.fromCharCode(97 + i - 1)}`,
      era: e.d,
      label: i === 0 ? '核心经过' : '后续影响',
      definition: para,
    }));

    const bodyParts: string[] = [e.p[0]];
    if (e.p.length > 1) {
      bodyParts.push('## 经过与影响', ...e.p.slice(1));
    }
    if (relLegs.length || relFacs.length) {
      bodyParts.push(
        '## 关联军团与势力',
        ...relLegs.map((id: string) => `- [[legion-${id}|${legById.get(id).n} · ${legById.get(id).name}]]`),
        ...relFacs.map((id: string) => `- [[faction-${id}|${facById.get(id).name}]]`)
      );
    }

    const fm: EntryFrontmatter = {
      slug,
      title: e.t,
      title_en: e.en,
      aliases: [e.en],
      entry_type: 'event',
      era,
      categories: entryCats,
      verification_status: needsCit ? 'needs_citation' : 'verified',
      navbox_group: era === 'heresy' ? 'events-heresy' : era === 'm42' ? 'events-m42' : undefined,
      sort_key: `E-${slugifyEn(e.en)}`,
      infobox,
      senses,
      citations,
      meta: { date: e.d },
    };
    writeMarkdown('events', fm, bodyParts.join('\n\n'));
  }

  // 6. Factions (Chaos + Xenos: 12)
  for (const f of D.FAC) {
    const slug = `faction-${f.id}`;
    const isChaos = f.g === '混沌';
    const relLegs = (f.l || []).filter((id: string) => legById.has(id));
    const relEvs = Array.from(
      new Set([
        ...(f.e || []),
        ...D.EV.filter((e: any) => (e.f || []).includes(f.id)).map((e: any) => e.id),
      ])
    ).filter((id) => evById.has(id));

    for (const lid of relLegs) addRel(slug, `legion-${lid}`, '关联军团');
    for (const eid of relEvs) addRel(slug, `event-${eid}`, '相关战役');

    const infobox: InfoboxRow[] = [
      { label: '阵营归类', value: f.g },
      { label: '英文名', value: f.en },
    ];
    if (relLegs.length) {
      infobox.push({
        label: '关联军团',
        value: relLegs.map((id: string) => `[[legion-${id}|${legById.get(id).name}]]`).join('、'),
      });
    }

    const bodyParts: string[] = [f.p];
    if (relLegs.length || relEvs.length) {
      bodyParts.push(
        '## 相关条目',
        ...relLegs.map((id: string) => `- [[legion-${id}|${legById.get(id).n} · ${legById.get(id).name}]]`),
        ...relEvs.map((id: string) => `- [[event-${id}|${evById.get(id).t}]]`)
      );
    }

    const fm: EntryFrontmatter = {
      slug,
      title: f.name,
      title_en: f.en,
      aliases: [f.en],
      entry_type: 'faction',
      categories: [isChaos ? 'chaos-gods' : 'xenos'],
      verification_status: 'verified',
      navbox_group: isChaos ? 'factions-chaos' : 'factions-xenos',
      sort_key: `F-${slugifyEn(f.en)}`,
      infobox,
      senses: [{ number: 'I', label: `${f.g}势力释义`, definition: f.p }],
      citations: [],
      meta: { group: f.g },
    };
    writeMarkdown('factions', fm, bodyParts.join('\n\n'));
  }

  // 7. Imperial Branches (14) — unified under 势力与组织 › 人类帝国 › 帝国军种与机构
  for (const b of D.BR) {
    const slug = `branch-${b.id}`;
    const gearCats = (b.g || []).filter((c: string) => gcatById.has(c));
    const infobox: InfoboxRow[] = [
      { label: '隶属', value: '人类帝国' },
      { label: '英文名', value: b.en },
      { label: '编制', value: b.org },
    ];
    const bodyParts: string[] = [
      b.p,
      '## 编制与职责',
      b.org,
    ];
    if (gearCats.length) {
      bodyParts.push(
        '## 对应装备分类',
        ...gearCats.map((c: string) => `- 参见装备分类：[[category:gear-${c}|${gcatById.get(c).name}]]`)
      );
    }

    const fm: EntryFrontmatter = {
      slug,
      title: b.name,
      title_en: b.en,
      aliases: [b.en],
      entry_type: 'branch',
      categories: ['imperium-branches'],
      verification_status: 'verified',
      navbox_group: 'branches-imperium',
      sort_key: `B-${slugifyEn(b.en)}`,
      infobox,
      senses: [
        { number: 'I', label: '帝国军种/机构定位', definition: b.p },
        { number: 'I.a', label: '编制结构', definition: b.org },
      ],
      citations: [],
      meta: { org: b.org, gear_cats: gearCats },
    };
    writeMarkdown('branches', fm, bodyParts.join('\n\n'));
  }

  // 8. Gear (81)
  const usedGearSlugs = new Set<string>();
  for (const g of D.G) {
    let baseSlug = `gear-${g.c}-${slugifyEn(g.en)}`;
    if (usedGearSlugs.has(baseSlug)) baseSlug += `-${usedGearSlugs.size}`;
    usedGearSlugs.add(baseSlug);
    const catName = gcatById.get(g.c)?.name || g.c;

    const fm: EntryFrontmatter = {
      slug: baseSlug,
      title: g.n,
      title_en: g.en,
      aliases: [g.en, catName],
      entry_type: 'gear',
      categories: [`gear-${g.c}`],
      verification_status: 'verified',
      sort_key: `G-${slugifyEn(g.en)}`,
      infobox: [
        { label: '所属分类', value: catName },
        { label: '英文名', value: g.en },
        { label: '服役时期', value: g.era },
        { label: '战术定位', value: g.role },
      ],
      senses: [
        { number: 'I', era: g.era, label: g.role, definition: g.w },
      ],
      citations: [],
      meta: {
        gear_cat: g.c,
        gear_cat_name: catName,
        era: g.era,
        role: g.role,
        loadout: g.w,
      },
    };
    writeMarkdown(
      'gear',
      fm,
      `${g.n}（${g.en}）是${catName}序列中的${g.role}装备，主要活跃于${g.era}。\n\n## 配置与说明\n\n${g.w}`
    );
  }

  writeYaml('relations.yaml', relations);
  writeYaml('disputes.yaml', disputes);

  console.log(
    `[wh40k-wiki] Migrated: ${categories.length} categories, ${eras.length} eras, ${timeline.length} timeline nodes, ${D.LEG.length} legions, ${D.EV.length} events, ${D.FAC.length} factions, ${D.BR.length} branches, ${D.G.length} gear, ${disputes.length} disputes, ${relations.length} relations.`
  );
}

if (process.argv[1] && process.argv[1].includes('migrate-legacy')) {
  migrateWh40k();
}
