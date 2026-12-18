export type VerificationStatus = 'verified' | 'needs_citation' | 'stub';

export interface InfoboxRow {
  label: string;
  value: string;
}

export interface EntrySense {
  number: string;
  era?: string;
  label: string;
  definition: string;
}

export interface Citation {
  key: string;
  year?: string;
  source: string;
  quote?: string;
  url?: string;
  needs_verification?: boolean;
}

export interface EntryFrontmatter {
  slug: string;
  title: string;
  title_en?: string;
  aliases?: string[];
  entry_type: string;
  era?: string;
  categories: string[];
  verification_status: VerificationStatus;
  navbox_group?: string;
  is_featured?: boolean;
  sort_key?: string;
  image?: string;
  image_caption?: string;
  infobox?: InfoboxRow[];
  senses?: EntrySense[];
  citations?: Citation[];
  meta?: Record<string, string | number | boolean | string[]>;
}

export interface TocItem {
  id: string;
  level: number;
  text: string;
  number: string;
}

export interface GitRevision {
  hash: string;
  shortHash: string;
  date: string;
  author: string;
  message: string;
}

export interface DisputeClaim {
  claim: string;
  source: string;
  url?: string;
  needs_verification?: boolean;
}

export interface DisputeItem {
  id: string;
  entry_slug?: string;
  entry_title?: string;
  topic: string;
  claims: DisputeClaim[];
}

export interface EntryRelation {
  slug: string;
  title: string;
  entry_type: string;
  label: string;
  needs_verification?: boolean;
}

export interface CategoryBreadcrumb {
  slug: string;
  name: string;
}

export interface NavboxData {
  group: string;
  title: string;
  items: { slug: string; title: string; subtitle?: string }[];
}

export interface CompiledEntry extends EntryFrontmatter {
  file_path: string;
  summary: string;
  body_md: string;
  toc: TocItem[];
  breadcrumbs: CategoryBreadcrumb[];
  backlinks: { slug: string; title: string; entry_type: string }[];
  relations: EntryRelation[];
  disputes: DisputeItem[];
  revisions: GitRevision[];
  navbox?: NavboxData;
  word_count: number;
}

export interface EntrySummary {
  slug: string;
  title: string;
  title_en?: string;
  aliases?: string[];
  entry_type: string;
  era?: string;
  categories: string[];
  verification_status: VerificationStatus;
  summary: string;
  sort_key: string;
  image?: string;
  has_dispute: boolean;
  meta?: Record<string, string | number | boolean | string[]>;
}

export interface CategoryDef {
  slug: string;
  name: string;
  name_en?: string;
  parent?: string;
  description?: string;
  sort_order: number;
}

export interface CategoryNode extends CategoryDef {
  subcategories: CategoryNode[];
  entry_count: number;
  direct_count: number;
  entries: EntrySummary[];
  breadcrumbs: CategoryBreadcrumb[];
}

export interface EraDef {
  id: string;
  name: string;
  date_range: string;
  sort_order: number;
}

export interface TimelineNode {
  id: string;
  era: string;
  date: string;
  title: string;
  summary: string;
  linked_slugs: string[];
  needs_verification?: boolean;
  is_stub?: boolean;
  group?: string;
}

export interface RelationEdge {
  source: string;
  target: string;
  label: string;
  needs_verification?: boolean;
}

export interface GraphData {
  nodes: {
    slug: string;
    title: string;
    entry_type: string;
    group: string;
    group_label: string;
    degree: number;
  }[];
  edges: RelationEdge[];
  groups: { id: string; label: string }[];
}

export interface ReferenceTableColumn {
  key: string;
  label: string;
  isLink?: boolean;
}

export interface ReferenceTableRow {
  slug?: string;
  cells: Record<string, string>;
  filter_value?: string;
}

export interface ReferenceTableDef {
  key: string;
  title: string;
  description: string;
  filter_label?: string;
  filter_options?: { value: string; label: string }[];
  columns: ReferenceTableColumn[];
  rows: ReferenceTableRow[];
}

export interface SearchIndexItem {
  slug: string;
  title: string;
  title_en: string;
  aliases: string;
  entry_type: string;
  era: string;
  categories: string[];
  verification_status: VerificationStatus;
  has_dispute: boolean;
  summary: string;
  search_text: string;
  sort_key: string;
}

export interface MainPageData {
  stats: {
    total_entries: number;
    total_categories: number;
    total_timeline: number;
    total_disputes: number;
    needs_citation_count: number;
    stub_count: number;
  };
  featured_article: EntrySummary | null;
  entry_of_the_day: {
    slug: string;
    title: string;
    title_en?: string;
    entry_type: string;
    aliases?: string[];
    first_sense?: EntrySense;
    first_citation?: Citation;
    summary: string;
  } | null;
  latest_updates: EntrySummary[];
  did_you_know: { text: string; slug: string; link_text: string }[];
  chronology_highlights: TimelineNode[];
  featured_media: {
    title: string;
    description: string;
    items: { slug: string; title: string; subtitle?: string; image?: string }[];
  } | null;
  root_categories: { slug: string; name: string; count: number; description?: string }[];
}

export interface WikiConfig {
  id: string;
  title: string;
  subtitle: string;
  tagline: string;
  basePath: string;
  repoUrl: string;
  repoBranch: string;
  disclaimer: string;
  sisterWiki: {
    title: string;
    description: string;
    url: string;
    localUrl: string;
  };
  featuredSlug: string;
  entryOfTheDaySlug: string;
  latestSlugs: string[];
  entryTypeLabels: Record<string, string>;
  navboxTitles: Record<string, string>;
  defaultTableKey: string;
  hasGallery: boolean;
  hasRelationGraph: boolean;
}
