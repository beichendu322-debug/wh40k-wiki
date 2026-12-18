import type { WikiConfig } from './shared/types';

export const wikiConfig: WikiConfig = {
  id: 'wh40k-wiki',
  title: '战锤40k 中文维基词典',
  subtitle: 'Warhammer 40,000 Encyclopedia & Lexicon',
  tagline: '按维基百科分类体系与牛津词典引证规范整理的战锤40k中文设定资料库',
  basePath: '/wh40k-wiki/',
  repoUrl: 'https://github.com/beichendu322-debug/wh40k-wiki',
  repoBranch: 'main',
  disclaimer:
    '非官方同人整理。Warhammer 40,000 及相关名称归 Games Workshop 所有；文字为概述，不含官方原文与官方图片。原体立绘为本仓库作者的同人创作。带“约”的年份为常见说法，不同出版物之间可能存在出入。',
  sisterWiki: {
    title: '崩坏3 中文维基词典',
    description: '同架构姊妹维基：前文明至第二部火星篇的编年史、势力、律者与神之键资料库。',
    url: 'https://beichendu322-debug.github.io/honkai3-index/',
    localUrl: 'http://localhost:5174/',
  },
  featuredSlug: 'legion-xiii',
  entryOfTheDaySlug: 'event-cadia',
  latestSlugs: ['event-500', 'event-armageddon4', 'event-arks'],
  entryTypeLabels: {
    legion: '初创军团',
    event: '重大事件',
    faction: '势力',
    branch: '帝国军种',
    gear: '装备载具',
    article: '条目',
  },
  navboxTitles: {
    'legions-all': '二十个初创星际战士军团',
    'factions-chaos': '混沌诸神与信仰体系',
    'factions-xenos': '银河主要异形种族',
    'branches-imperium': '人类帝国军种与关键机构',
    'events-heresy': '荷鲁斯之乱主要战役',
    'events-m42': '裂隙时代（M42）主要事件',
  },
  defaultTableKey: 'legions',
  hasGallery: true,
  hasRelationGraph: true,
};
