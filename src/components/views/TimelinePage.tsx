import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EraDef, TimelineNode } from '../../../shared/types';
import { wikiApi } from '../../lib/wikiApi';

export const TimelinePage: React.FC<{ titleBySlug: Record<string, string> }> = ({ titleBySlug }) => {
  const [data, setData] = useState<{ eras: EraDef[]; nodes: TimelineNode[] } | null>(null);
  const [eraFilter, setEraFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');

  useEffect(() => {
    wikiApi.getTimeline().then(setData);
  }, []);

  if (!data) return <p className="mute">正在载入编年时间线…</p>;

  const hasTaixu = data.nodes.some((n) => n.group === 'taixu');
  const visibleEras = data.eras.filter((e) => eraFilter === 'all' || e.id === eraFilter);

  return (
    <div>
      <h1 className="page-h1">编年时间线</h1>
      <p className="mute">按剧情内时代顺序排列全部关键历史节点，点击下方蓝色标签可直接跳转至对应维基条目。</p>

      <div className="filter-row">
        <button
          type="button"
          className="btn"
          aria-pressed={eraFilter === 'all'}
          onClick={() => setEraFilter('all')}
        >
          全部时代
        </button>
        {data.eras.map((e) => (
          <button
            key={e.id}
            type="button"
            className="btn"
            aria-pressed={eraFilter === e.id}
            onClick={() => setEraFilter(e.id)}
          >
            {e.name}
          </button>
        ))}
      </div>

      {hasTaixu && (
        <div className="filter-row">
          <button
            type="button"
            className="btn"
            aria-pressed={groupFilter === 'all'}
            onClick={() => setGroupFilter('all')}
          >
            全部编年 ({data.nodes.length})
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={groupFilter === 'main'}
            onClick={() => setGroupFilter('main')}
          >
            主线编年
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={groupFilter === 'taixu'}
            onClick={() => setGroupFilter('taixu')}
          >
            太虚剑派专项年表
          </button>
        </div>
      )}

      {visibleEras.map((era) => {
        const nodes = data.nodes.filter(
          (n) => n.era === era.id && (groupFilter === 'all' || (n.group || 'main') === groupFilter)
        );
        if (nodes.length === 0) return null;
        return (
          <section key={era.id}>
            <h2 className="section-h2">
              {era.name} <span className="mute small">({era.date_range})</span>
            </h2>
            {nodes.map((node) => (
              <div key={node.id} className="tl-item">
                <div className="tl-date">
                  {node.date}
                  {node.needs_verification && <span className="tag-blue" style={{ marginLeft: 8 }}>待核</span>}
                  {node.is_stub && <span className="tag-plain" style={{ marginLeft: 6 }}>待补</span>}
                </div>
                <h3 style={{ margin: '2px 0 4px', fontSize: 16 }}>{node.title}</h3>
                <p style={{ margin: '0 0 6px' }}>{node.summary}</p>
                {node.linked_slugs.length > 0 && (
                  <div className="small">
                    关联条目：
                    {node.linked_slugs.map((s, idx) => (
                      <React.Fragment key={s}>
                        {idx > 0 && ' · '}
                        <Link to={`/wiki/${s}`}>{titleBySlug[s] || s}</Link>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
};
