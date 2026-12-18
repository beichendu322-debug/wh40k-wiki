import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { DisputeItem } from '../../../shared/types';
import { wikiApi } from '../../lib/wikiApi';

export const DisputesPage: React.FC = () => {
  const [disputes, setDisputes] = useState<DisputeItem[] | null>(null);

  useEffect(() => {
    wikiApi.getDisputes().then(setDisputes);
  }, []);

  if (!disputes) return <p className="mute">正在载入设定分歧…</p>;

  return (
    <div>
      <h1 className="page-h1">设定分歧与考据</h1>
      <p className="mute">
        不同版本出版物、官方资料或剧情渠道中存在出入的说法在此集中列出，逐条标注来源与核对状态。
      </p>

      {disputes.map((d) => (
        <section key={d.id} className="notice-box" style={{ background: 'var(--bg)', marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <strong style={{ fontSize: 16 }}>{d.topic}</strong>
            {d.entry_slug && (
              <Link to={`/wiki/${d.entry_slug}`} className="small">
                所属条目：{d.entry_title || d.entry_slug} »
              </Link>
            )}
          </div>
          <ol style={{ margin: '8px 0 0', paddingLeft: 22 }}>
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
        </section>
      ))}
    </div>
  );
};
