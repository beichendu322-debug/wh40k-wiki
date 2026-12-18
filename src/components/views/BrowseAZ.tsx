import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { SearchIndexItem } from '../../../shared/types';
import { wikiConfig } from '../../../wiki.config';

interface BrowseAZProps {
  index: SearchIndexItem[];
}

const LETTERS = ['ALL', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];

export const BrowseAZ: React.FC<BrowseAZProps> = ({ index }) => {
  const [params, setParams] = useSearchParams();
  const [letter, setLetter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState(params.get('type') || 'all');
  const [statusFilter, setStatusFilter] = useState(params.get('status') || 'all');
  const [onlyDisputes, setOnlyDisputes] = useState(params.get('dispute') === '1');

  const types = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of index) {
      counts.set(item.entry_type, (counts.get(item.entry_type) || 0) + 1);
    }
    return Array.from(counts.entries());
  }, [index]);

  const filtered = useMemo(() => {
    return index.filter((item) => {
      if (typeFilter !== 'all' && item.entry_type !== typeFilter) return false;
      if (statusFilter !== 'all' && item.verification_status !== statusFilter) return false;
      if (onlyDisputes && !item.has_dispute) return false;
      if (letter !== 'ALL') {
        const key = (item.title_en || item.slug).replace(/^[^a-zA-Z]+/, '').toUpperCase();
        if (!key.startsWith(letter)) return false;
      }
      return true;
    });
  }, [index, typeFilter, statusFilter, onlyDisputes, letter]);

  const updateStatus = (st: string) => {
    setStatusFilter(st);
    const next = new URLSearchParams(params);
    if (st === 'all') next.delete('status');
    else next.set('status', st);
    setParams(next, { replace: true });
  };

  return (
    <div>
      <h1 className="page-h1">词典 A–Z 索引与筛选</h1>
      <p className="mute">
        按英文词头字母、条目类型或核验状态快速查词。点击条目名进入维基百科正文，点击“词典”直达剑桥词典式释义视图。
      </p>

      <div className="az-bar" aria-label="英文首字母索引">
        {LETTERS.map((l) => (
          <button
            key={l}
            type="button"
            className={letter === l ? 'active' : undefined}
            onClick={() => setLetter(l)}
          >
            {l === 'ALL' ? '全部' : l}
          </button>
        ))}
      </div>

      <div className="filter-row">
        <button
          type="button"
          className="btn"
          aria-pressed={typeFilter === 'all'}
          onClick={() => setTypeFilter('all')}
        >
          全部类型 ({index.length})
        </button>
        {types.map(([t, count]) => (
          <button
            key={t}
            type="button"
            className="btn"
            aria-pressed={typeFilter === t}
            onClick={() => setTypeFilter(t)}
          >
            {wikiConfig.entryTypeLabels[t] || t} ({count})
          </button>
        ))}
      </div>

      <div className="filter-row">
        <button
          type="button"
          className="btn"
          aria-pressed={statusFilter === 'all'}
          onClick={() => updateStatus('all')}
        >
          全部状态
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={statusFilter === 'verified'}
          onClick={() => updateStatus('verified')}
        >
          已整理
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={statusFilter === 'needs_citation'}
          onClick={() => updateStatus('needs_citation')}
        >
          待核条目
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={statusFilter === 'stub'}
          onClick={() => updateStatus('stub')}
        >
          待补条目
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={onlyDisputes}
          onClick={() => setOnlyDisputes((v) => !v)}
        >
          仅看含设定分歧
        </button>
      </div>

      <p className="small mute">共匹配 {filtered.length} 条词条</p>

      <table className="wikitable">
        <thead>
          <tr>
            <th>词头</th>
            <th>类型</th>
            <th>简明释义</th>
            <th>视图</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((item) => (
            <tr key={item.slug}>
              <td>
                <Link to={`/wiki/${item.slug}`}>
                  <strong>{item.title}</strong>
                </Link>
                {item.title_en && <div className="mute small">{item.title_en}</div>}
              </td>
              <td style={{ whiteSpace: 'nowrap' }}>
                <span className="tag-plain">{wikiConfig.entryTypeLabels[item.entry_type] || item.entry_type}</span>
                {item.verification_status === 'needs_citation' && <span className="tag-blue">待核</span>}
                {item.verification_status === 'stub' && <span className="tag-plain">待补</span>}
                {item.has_dispute && <span className="tag-blue">分歧</span>}
              </td>
              <td>
                {item.summary.slice(0, 96)}
                {item.summary.length > 96 ? '…' : ''}
              </td>
              <td style={{ whiteSpace: 'nowrap' }}>
                <Link to={`/wiki/${item.slug}`}>百科</Link>
                {' · '}
                <Link to={`/wiki/${item.slug}?tab=dictionary`}>词典</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
