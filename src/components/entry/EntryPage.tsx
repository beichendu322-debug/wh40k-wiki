import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { CategoryNode, CompiledEntry, TocItem } from '../../../shared/types';
import { wikiConfig } from '../../../wiki.config';
import { assetUrl, wikiApi } from '../../lib/wikiApi';
import { renderInline, renderMarkdownBody } from '../../lib/markdown';
import { CiteModal } from './CiteModal';
import { LocalEntryEditor } from './LocalEntryEditor';

interface EntryPageProps {
  categoriesBySlug: Record<string, CategoryNode>;
  validSlugs: Set<string>;
  localEditable: boolean;
  onTocChange: (toc: TocItem[]) => void;
  onDataMutated: () => void;
}

type ViewTab = 'article' | 'dictionary' | 'relations' | 'disputes' | 'history' | 'edit';

export const EntryPage: React.FC<EntryPageProps> = ({
  categoriesBySlug,
  validSlugs,
  localEditable,
  onTocChange,
  onDataMutated,
}) => {
  const { slug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [entry, setEntry] = useState<CompiledEntry | null>(null);
  const [error, setError] = useState('');
  const [showCite, setShowCite] = useState(false);
  const [showExamples, setShowExamples] = useState(true);
  const [navboxOpen, setNavboxOpen] = useState(true);

  const rawTab = (searchParams.get('tab') as ViewTab) || 'article';
  const activeTab: ViewTab = rawTab === 'edit' && !localEditable ? 'article' : rawTab;

  const setTab = (t: ViewTab) => {
    if (t === 'article') setSearchParams({});
    else setSearchParams({ tab: t });
  };

  const load = (bypass = false) => {
    setError('');
    wikiApi
      .getEntry(slug, bypass)
      .then((d) => {
        setEntry(d);
        onTocChange(d.toc || []);
      })
      .catch(() => {
        setEntry(null);
        onTocChange([]);
        setError('not-found');
      });
  };

  useEffect(() => {
    load(false);
    return () => onTocChange([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (error === 'not-found') {
    return (
      <div>
        <h1 className="page-h1">条目尚未创建：{slug}</h1>
        <p>
          维基词典中目前没有标识符为 <span className="mono">{slug}</span> 的条目。你可以尝试搜索相关名称，或返回分类目录浏览。
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to={`/search?q=${encodeURIComponent(slug)}`} className="btn">
            站内搜索 “{slug}”
          </Link>
          <Link to="/categories" className="btn">
            查看分类目录
          </Link>
          {localEditable && (
            <Link to={`/new?slug=${encodeURIComponent(slug)}`} className="btn btn-primary">
              + 创建此条目
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (!entry) return <p className="mute">正在载入条目…</p>;

  const typeLabel = wikiConfig.entryTypeLabels[entry.entry_type] || entry.entry_type;
  const statusLabel =
    entry.verification_status === 'stub'
      ? '待补（正文不完整）'
      : entry.verification_status === 'needs_citation'
        ? '待核（部分说法待对照原文）'
        : '已整理';

  const githubSourceUrl = `${wikiConfig.repoUrl}/blob/${wikiConfig.repoBranch}/${entry.file_path}`;
  const githubIssueUrl = `${wikiConfig.repoUrl}/issues/new?title=${encodeURIComponent(`条目勘误：${entry.title} (${entry.slug})`)}`;

  return (
    <article id="top">
      {/* Hierarchical Wikipedia Breadcrumb */}
      <nav className="breadcrumbs" aria-label="分类路径">
        <Link to="/categories">分类目录</Link>
        {entry.breadcrumbs.map((bc) => (
          <React.Fragment key={bc.slug}>
            {' › '}
            <Link to={`/category/${bc.slug}`}>{bc.name}</Link>
          </React.Fragment>
        ))}
        {' › '}
        <span>{entry.title}</span>
      </nav>

      {/* Wikipedia Top Namespace & Action Tabs */}
      <div className="ns-tabs">
        <div className="ns-tab-group" role="tablist">
          <button
            type="button"
            role="tab"
            className={`ns-tab${activeTab === 'article' ? ' active' : ''}`}
            onClick={() => setTab('article')}
          >
            条目
          </button>
          <button
            type="button"
            role="tab"
            className={`ns-tab${activeTab === 'dictionary' ? ' active' : ''}`}
            onClick={() => setTab('dictionary')}
          >
            词典释义
          </button>
          <button
            type="button"
            role="tab"
            className={`ns-tab${activeTab === 'relations' ? ' active' : ''}`}
            onClick={() => setTab('relations')}
          >
            关联与链入 ({entry.relations.length + entry.backlinks.length})
          </button>
          <button
            type="button"
            role="tab"
            className={`ns-tab${activeTab === 'disputes' ? ' active' : ''}`}
            onClick={() => setTab('disputes')}
          >
            设定分歧 ({entry.disputes.length})
          </button>
        </div>

        <div className="ns-tab-group">
          <button
            type="button"
            className={`ns-tab${activeTab === 'history' ? ' active' : ''}`}
            onClick={() => setTab('history')}
          >
            历史
          </button>
          <button type="button" className="ns-tab" onClick={() => setShowCite(true)}>
            引用
          </button>
          {localEditable ? (
            <button
              type="button"
              className={`ns-tab${activeTab === 'edit' ? ' active' : ''}`}
              onClick={() => setTab('edit')}
            >
              编辑（本地）
            </button>
          ) : (
            <a className="ns-tab" href={githubSourceUrl} target="_blank" rel="noreferrer">
              查看源码 ↗
            </a>
          )}
        </div>
      </div>

      {/* Headword Block (Wikipedia Title × Cambridge Dictionary Metadata) */}
      <header className="oed-headword">
        <div className="oed-title-row">
          <h1>{entry.title}</h1>
          {entry.title_en && <span className="oed-en">{entry.title_en}</span>}
        </div>
        <div className="oed-sub">
          <span className="tag-blue">{typeLabel}</span>
          {entry.aliases && entry.aliases.length > 0 && (
            <span>又称：{entry.aliases.join(' / ')}</span>
          )}
          <span>· 状态：{statusLabel}</span>
          <span>· 约 {entry.word_count} 字</span>
        </div>
      </header>

      {/* Maintenance Notice Box (like Wikipedia Stub / Citation Needed banner) */}
      {activeTab !== 'edit' && entry.verification_status !== 'verified' && (
        <div className="notice-box">
          {entry.verification_status === 'stub' ? (
            <>
              <strong>本条目为待补小作品</strong>：正文内容尚待补充完善。
            </>
          ) : (
            <>
              <strong>本条目包含待核说法</strong>：部分设定或出处卷次尚需对照官方原文核对。
            </>
          )}{' '}
          {!localEditable && (
            <a href={githubIssueUrl} target="_blank" rel="noreferrer">
              前往 GitHub 反馈勘误 ↗
            </a>
          )}
        </div>
      )}

      {/* TAB 1: WIKIPEDIA ARTICLE VIEW */}
      {activeTab === 'article' && (
        <div className="clearfix">
          {((entry.infobox && entry.infobox.length > 0) || entry.image) && (
            <table className="infobox" aria-label="条目信息框">
              <tbody>
                <tr>
                  <th colSpan={2} className="infobox-title">
                    {entry.title}
                  </th>
                </tr>
                {entry.image && (
                  <tr>
                    <td colSpan={2} className="infobox-media">
                      <img src={assetUrl(entry.image)} alt={entry.title} />
                      {entry.image_caption && <div className="infobox-caption">{entry.image_caption}</div>}
                    </td>
                  </tr>
                )}
                {(entry.infobox || []).map((row, idx) => (
                  <tr key={idx}>
                    <th>{row.label}</th>
                    <td>{renderInline(row.value, { validSlugs })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="article-body">{renderMarkdownBody(entry.body_md, validSlugs)}</div>

          {/* Inline Canon Disputes Preview */}
          {entry.disputes.length > 0 && (
            <section>
              <h2 className="section-h2">设定分歧</h2>
              {entry.disputes.map((d) => (
                <div key={d.id} className="notice-box" style={{ background: 'var(--bg)' }}>
                  <strong>{d.topic}</strong>
                  <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
                    {d.claims.map((c, idx) => (
                      <li key={idx} style={{ marginBottom: 4 }}>
                        {c.claim}{' '}
                        <span className="mute small">
                          （出处：
                          {c.url ? (
                            <a href={c.url} target="_blank" rel="noreferrer">
                              {c.source} ↗
                            </a>
                          ) : (
                            c.source
                          )}
                          {c.needs_verification ? ' · 待核' : ''}）
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </section>
          )}

          {/* Wikipedia Numbered References */}
          {entry.citations && entry.citations.length > 0 && (
            <section>
              <h2 className="section-h2">参考资料与引证</h2>
              <ol className="ref-list">
                {entry.citations.map((cit) => (
                  <li key={cit.key} id={`cite-ref-${cit.key}`}>
                    <a href={`#cite-back-${cit.key}`} title="返回正文">
                      ^
                    </a>{' '}
                    {cit.year ? <strong>[{cit.year}] </strong> : null}
                    {cit.url ? (
                      <a href={cit.url} target="_blank" rel="noreferrer">
                        {cit.source} ↗
                      </a>
                    ) : (
                      <span>{cit.source}</span>
                    )}
                    {cit.needs_verification && <span className="tag-plain">卷次待核</span>}
                    {cit.quote && <div className="mute small">“{cit.quote}”</div>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Wikipedia Collapsible Navbox */}
          {entry.navbox && (
            <nav className="navbox" aria-label={entry.navbox.title}>
              <div className="navbox-h">
                <span>导航框：{entry.navbox.title}</span>
                <button type="button" className="btn" onClick={() => setNavboxOpen((v) => !v)}>
                  {navboxOpen ? '收起' : '展开'}
                </button>
              </div>
              {navboxOpen && (
                <div className="navbox-b">
                  {entry.navbox.items.map((item, idx) => (
                    <React.Fragment key={item.slug}>
                      {idx > 0 && <span className="navbox-sep">·</span>}
                      <Link
                        to={`/wiki/${item.slug}`}
                        className={item.slug === entry.slug ? 'current' : undefined}
                      >
                        {item.title}
                      </Link>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </nav>
          )}

          {/* Wikipedia Categories Bar */}
          <div className="cat-bar">
            <strong>分类：</strong>
            {entry.categories.map((catSlug, idx) => {
              const cat = categoriesBySlug[catSlug];
              return (
                <React.Fragment key={catSlug}>
                  {idx > 0 && ' | '}
                  <Link to={`/category/${catSlug}`}>{cat ? cat.name : catSlug}</Link>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CAMBRIDGE DICTIONARY VIEW */}
      {activeTab === 'dictionary' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="small mute">
              剑桥词典式释义视图：按导引词（Guideword）与时期列出核心定义、文献例证与关联词表。
            </span>
            <button type="button" className="btn" onClick={() => setShowExamples((v) => !v)}>
              {showExamples ? '隐藏例证' : '显示例证'}
            </button>
          </div>

          {(entry.senses && entry.senses.length > 0
            ? entry.senses
            : [{ number: '1', label: '基本释义', definition: entry.summary }]
          ).map((sense, idx) => (
            <div key={idx} className="cd-block">
              <div className="cd-guideword">
                <span>{sense.label}</span>
                {sense.era && <span className="cd-era-pill">{sense.era}</span>}
                <span className="tag-plain">{typeLabel}</span>
              </div>
              <div className="cd-def">{sense.definition}</div>
              {showExamples && idx === 0 && entry.citations && entry.citations.length > 0 && (
                <ul className="cd-examples">
                  {entry.citations.map((c) => (
                    <li key={c.key}>
                      {c.quote ? `“${c.quote}”` : c.source}
                      <div className="mute small">
                        —— {c.year ? `${c.year} · ` : ''}
                        {c.url ? (
                          <a href={c.url} target="_blank" rel="noreferrer">
                            {c.source} ↗
                          </a>
                        ) : (
                          c.source
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          {/* Cambridge Smart Vocabulary: Related Words & Aliases */}
          <div className="cd-smart-vocab">
            <h4>相关词条与同义称呼（Smart Vocabulary）</h4>
            <div className="cd-vocab-list">
              {(entry.aliases || []).map((a) => (
                <span key={a} className="tag-plain">
                  {a}
                </span>
              ))}
              {entry.relations.map((r) => (
                <Link key={`${r.slug}-${r.label}`} to={`/wiki/${r.slug}`}>
                  {r.title} <span className="mute small">({r.label})</span>
                </Link>
              ))}
              {entry.relations.length === 0 && (!entry.aliases || entry.aliases.length === 0) && (
                <span className="mute small">暂无额外关联词条。</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RELATIONS & WHAT LINKS HERE */}
      {activeTab === 'relations' && (
        <div>
          <h2 className="section-h2" style={{ marginTop: 0 }}>
            直接关联条目（{entry.relations.length}）
          </h2>
          {entry.relations.length > 0 ? (
            <table className="wikitable">
              <thead>
                <tr>
                  <th>关联条目</th>
                  <th>类型</th>
                  <th>关系说明</th>
                </tr>
              </thead>
              <tbody>
                {entry.relations.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <Link to={`/wiki/${r.slug}`}>{r.title}</Link>
                    </td>
                    <td>{wikiConfig.entryTypeLabels[r.entry_type] || r.entry_type}</td>
                    <td>
                      {r.label}
                      {r.needs_verification ? ' [待核]' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mute">暂无显式关系记录。</p>
          )}

          <h2 className="section-h2">链入页面 / What links here（{entry.backlinks.length}）</h2>
          {entry.backlinks.length > 0 ? (
            <ul>
              {entry.backlinks.map((b) => (
                <li key={b.slug}>
                  <Link to={`/wiki/${b.slug}`}>{b.title}</Link>{' '}
                  <span className="mute small">
                    ({wikiConfig.entryTypeLabels[b.entry_type] || b.entry_type})
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mute">目前还没有其他条目在正文中链接到本页。</p>
          )}
        </div>
      )}

      {/* TAB 4: CANON DISPUTES */}
      {activeTab === 'disputes' && (
        <div>
          <h2 className="section-h2" style={{ marginTop: 0 }}>
            本条目设定分歧与考据（{entry.disputes.length}）
          </h2>
          {entry.disputes.length > 0 ? (
            entry.disputes.map((d) => (
              <div key={d.id} className="notice-box" style={{ background: 'var(--bg)' }}>
                <strong>{d.topic}</strong>
                <ol style={{ margin: '8px 0 0', paddingLeft: 20 }}>
                  {d.claims.map((c, idx) => (
                    <li key={idx} style={{ marginBottom: 6 }}>
                      <div>{c.claim}</div>
                      <div className="mute small">
                        出处：
                        {c.url ? (
                          <a href={c.url} target="_blank" rel="noreferrer">
                            {c.source} ↗
                          </a>
                        ) : (
                          c.source
                        )}
                        {c.needs_verification ? ' · [卷次待核]' : ''}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))
          ) : (
            <p className="mute">本条目目前没有记录设定分歧。</p>
          )}
          <p className="small">
            发现不同版本设定出入或错漏？
            <a href={githubIssueUrl} target="_blank" rel="noreferrer">
              在 GitHub 提交勘误议题 ↗
            </a>
          </p>
        </div>
      )}

      {/* TAB 5: GIT REVISION HISTORY */}
      {activeTab === 'history' && (
        <div>
          <h2 className="section-h2" style={{ marginTop: 0 }}>
            修订历史（基于 Git 提交记录）
          </h2>
          <p className="small mute">
            源文件：<span className="mono">{entry.file_path}</span> ·{' '}
            <a
              href={`${wikiConfig.repoUrl}/commits/${wikiConfig.repoBranch}/${entry.file_path}`}
              target="_blank"
              rel="noreferrer"
            >
              在 GitHub 查看完整变更历史与差异对比 ↗
            </a>
          </p>
          <table className="wikitable">
            <thead>
              <tr>
                <th>版本</th>
                <th>日期</th>
                <th>作者</th>
                <th>提交说明</th>
              </tr>
            </thead>
            <tbody>
              {entry.revisions.map((rev, idx) => (
                <tr key={idx}>
                  <td className="mono">
                    {rev.hash !== 'working-tree' ? (
                      <a href={`${wikiConfig.repoUrl}/commit/${rev.hash}`} target="_blank" rel="noreferrer">
                        {rev.shortHash}
                      </a>
                    ) : (
                      rev.shortHash
                    )}
                  </td>
                  <td className="mono">{rev.date.slice(0, 10)}</td>
                  <td>{rev.author}</td>
                  <td>{rev.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 6: LOCAL OWNER EDITOR (dev only) */}
      {activeTab === 'edit' && localEditable && (
        <LocalEntryEditor
          initial={entry}
          categoriesBySlug={categoriesBySlug}
          validSlugs={validSlugs}
          onSaved={(savedSlug) => {
            onDataMutated();
            load(true);
            setTab('article');
            if (savedSlug !== slug) navigate(`/wiki/${savedSlug}`);
          }}
          onCancel={() => setTab('article')}
        />
      )}

      {showCite && <CiteModal entry={entry} onClose={() => setShowCite(false)} />}
    </article>
  );
};
