import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MainPageData } from '../../../shared/types';
import { wikiConfig } from '../../../wiki.config';
import { assetUrl, wikiApi } from '../../lib/wikiApi';

export const MainPage: React.FC = () => {
  const [data, setData] = useState<MainPageData | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    wikiApi.getMainPage().then(setData).catch((e) => setErr(String(e)));
  }, []);

  if (err) return <p className="mute">载入首页失败：{err}</p>;
  if (!data) return <p className="mute">正在载入首页数据…</p>;

  const tfa = data.featured_article;
  const wotd = data.entry_of_the_day;

  return (
    <div>
      {/* Wikipedia Classic Welcome Banner */}
      <section className="mp-welcome">
        <div>
          <h1>欢迎来到 {wikiConfig.title}</h1>
          <p>{wikiConfig.tagline}</p>
          <p>
            目前共收录{' '}
            <Link to="/browse">
              <strong>{data.stats.total_entries}</strong> 篇词条
            </Link>
            、
            <Link to="/categories">
              <strong>{data.stats.total_categories}</strong> 个分类
            </Link>
            、
            <Link to="/timeline">
              <strong>{data.stats.total_timeline}</strong> 个编年节点
            </Link>
            与{' '}
            <Link to="/disputes">
              <strong>{data.stats.total_disputes}</strong> 处设定分歧
            </Link>
            。
          </p>
        </div>
        <div>
          <ul className="mp-portals">
            {data.root_categories.map((cat) => (
              <li key={cat.slug}>
                <Link to={`/category/${cat.slug}`}>
                  <strong>{cat.name}</strong>
                </Link>{' '}
                <span className="mute small">({cat.count})</span>
              </li>
            ))}
            <li>
              <Link to={`/tables/${wikiConfig.defaultTableKey}`}>参考对照表</Link>
            </li>
            <li>
              <Link to="/graph">实体关系图</Link>
            </li>
          </ul>
        </div>
      </section>

      {/* Wikipedia Classic Two-Column Main Page Boxes */}
      <div className="mp-grid">
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {tfa && (
            <section className="mp-box">
              <div className="mp-box-h">
                <span>精选条目</span>
                <Link to={`/wiki/${tfa.slug}`}>阅读全文 »</Link>
              </div>
              <div className="mp-box-b clearfix">
                {tfa.image && (
                  <img
                    className="mp-tfa-img"
                    src={assetUrl(tfa.image)}
                    alt={tfa.title}
                    loading="lazy"
                  />
                )}
                <p style={{ marginTop: 0 }}>
                  <strong>
                    <Link to={`/wiki/${tfa.slug}`}>{tfa.title}</Link>
                  </strong>
                  {tfa.title_en ? `（${tfa.title_en}）` : ''}——{tfa.summary}
                </p>
                <p className="small mute" style={{ marginBottom: 0 }}>
                  归属分类：
                  {tfa.categories.slice(0, 3).map((c, idx) => (
                    <React.Fragment key={c}>
                      {idx > 0 ? ' · ' : ''}
                      <Link to={`/category/${c}`}>{c}</Link>
                    </React.Fragment>
                  ))}
                </p>
              </div>
            </section>
          )}

          <section className="mp-box">
            <div className="mp-box-h">
              <span>你知道吗 / 设定考据</span>
              <Link to="/disputes">全部分歧 »</Link>
            </div>
            <div className="mp-box-b">
              <ul>
                {data.did_you_know.map((item, idx) => (
                  <li key={idx}>
                    <Link to={`/wiki/${item.slug}`}>
                      <strong>{item.link_text}</strong>
                    </Link>
                    ：{item.text}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="mp-box">
            <div className="mp-box-h">
              <span>近期剧情动态</span>
              <Link to="/category/events">全部事件 »</Link>
            </div>
            <div className="mp-box-b">
              <ul>
                {data.latest_updates.map((ev) => (
                  <li key={ev.slug}>
                    <Link to={`/wiki/${ev.slug}`}>
                      <strong>{ev.title}</strong>
                    </Link>
                    {ev.meta?.date ? <span className="mute small">（{String(ev.meta.date)}）</span> : null}
                    ：{ev.summary.slice(0, 68)}
                    {ev.summary.length > 68 ? '…' : ''}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="mp-box">
            <div className="mp-box-h">
              <span>历史编年摘要</span>
              <Link to="/timeline">完整时间线 »</Link>
            </div>
            <div className="mp-box-b">
              <ul>
                {data.chronology_highlights.slice(0, 6).map((tl) => (
                  <li key={tl.id}>
                    <strong>{tl.date}</strong> —{' '}
                    {tl.linked_slugs[0] ? (
                      <Link to={`/wiki/${tl.linked_slugs[0]}`}>{tl.title}</Link>
                    ) : (
                      tl.title
                    )}
                    ：{tl.summary.slice(0, 48)}
                    {tl.summary.length > 48 ? '…' : ''}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>

      {/* Cambridge Dictionary Style Entry of the Day */}
      {wotd && (
        <section className="mp-oed">
          <div className="mp-box-h">
            <span>词典精选词条（Cambridge Dictionary 视图）</span>
            <Link to="/browse">浏览 A–Z 词典索引 »</Link>
          </div>
          <div className="mp-box-b">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '6px 10px' }}>
              <Link to={`/wiki/${wotd.slug}`} style={{ fontFamily: 'var(--serif)', fontSize: 20, fontWeight: 700 }}>
                {wotd.title}
              </Link>
              {wotd.title_en && <span className="mute">{wotd.title_en}</span>}
              <span className="tag-blue">
                {wikiConfig.entryTypeLabels[wotd.entry_type] || wotd.entry_type}
              </span>
            </div>
            {wotd.first_sense && (
              <div className="cd-block" style={{ marginBottom: 8 }}>
                <div className="cd-guideword">
                  <span>{wotd.first_sense.label}</span>
                  {wotd.first_sense.era && <span className="cd-era-pill">{wotd.first_sense.era}</span>}
                </div>
                <div className="cd-def">{wotd.first_sense.definition}</div>
                {wotd.first_citation && (
                  <ul className="cd-examples">
                    <li>
                      “{wotd.first_citation.quote || wotd.first_citation.source}”{' '}
                      <span className="mute small">—— {wotd.first_citation.source}</span>
                    </li>
                  </ul>
                )}
              </div>
            )}
            <div className="small">
              <Link to={`/wiki/${wotd.slug}?tab=dictionary`}>打开完整词典释义、例证与引用 »</Link>
            </div>
          </div>
        </section>
      )}

      {/* Featured Media Gallery (WH40K Portraits) */}
      {data.featured_media && (
        <section className="mp-box" style={{ marginBottom: 16 }}>
          <div className="mp-box-h">
            <span>{data.featured_media.title}</span>
            <Link to="/tables/legions">查看全部二十军团 »</Link>
          </div>
          <div className="mp-box-b">
            <p className="small mute" style={{ marginTop: 0 }}>
              {data.featured_media.description}
            </p>
            <div className="mp-gallery">
              {data.featured_media.items.map((item) => (
                <Link key={item.slug} to={`/wiki/${item.slug}`}>
                  {item.image && <img src={assetUrl(item.image)} alt={item.title} loading="lazy" />}
                  <div>
                    <strong>{item.title}</strong>
                  </div>
                  {item.subtitle && <div className="mute">{item.subtitle}</div>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Sister Wiki & Maintenance Bar */}
      <section className="mp-box">
        <div className="mp-box-h">
          <span>维基维护与姊妹计划</span>
          <Link to="/categories">全部目录 »</Link>
        </div>
        <div className="mp-box-b" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <strong>姊妹维基：</strong>
            <a
              href={import.meta.env.DEV ? wikiConfig.sisterWiki.localUrl : wikiConfig.sisterWiki.url}
              target="_blank"
              rel="noreferrer"
            >
              {wikiConfig.sisterWiki.title} ↗
            </a>
            <span className="mute small"> — {wikiConfig.sisterWiki.description}</span>
          </div>
          <div className="small">
            维护状态：
            <Link to="/browse?status=needs_citation">待核条目 ({data.stats.needs_citation_count})</Link>
            {' · '}
            <Link to="/browse?status=stub">待补条目 ({data.stats.stub_count})</Link>
          </div>
        </div>
      </section>
    </div>
  );
};
