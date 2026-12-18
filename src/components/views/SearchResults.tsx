import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { SearchIndexItem } from '../../../shared/types';
import { wikiConfig } from '../../../wiki.config';
import { searchEntries } from '../../lib/search';

interface SearchResultsProps {
  index: SearchIndexItem[];
  localEditable: boolean;
}

function highlight(text: string, query: string): React.ReactNode {
  const terms = query.trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return text;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp(`(${escaped})`, 'ig');
  const parts = text.split(re);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? <mark key={idx}>{part}</mark> : <React.Fragment key={idx}>{part}</React.Fragment>
  );
}

export const SearchResults: React.FC<SearchResultsProps> = ({ index, localEditable }) => {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [input, setInput] = useState(q);
  const [typeFilter, setTypeFilter] = useState('all');

  const hits = useMemo(
    () => searchEntries(index, q, { type: typeFilter }),
    [index, q, typeFilter]
  );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setParams(input.trim() ? { q: input.trim() } : {});
  };

  return (
    <div>
      <h1 className="page-h1">搜索结果</h1>
      <form onSubmit={onSubmit} style={{ display: 'flex', gap: 8, maxWidth: 520, marginBottom: 12 }}>
        <input
          className="search-input"
          style={{ borderRight: '1px solid var(--line-strong)', borderRadius: 2 }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入中文或英文关键词，支持多词空格组合…"
        />
        <button type="submit" className="btn btn-primary">
          搜索
        </button>
      </form>

      <div className="filter-row">
        <button
          type="button"
          className="btn"
          aria-pressed={typeFilter === 'all'}
          onClick={() => setTypeFilter('all')}
        >
          全部类型
        </button>
        {Object.entries(wikiConfig.entryTypeLabels).map(([k, v]) => (
          <button
            key={k}
            type="button"
            className="btn"
            aria-pressed={typeFilter === k}
            onClick={() => setTypeFilter(k)}
          >
            {v}
          </button>
        ))}
      </div>

      <p className="small mute">
        关键词“<strong>{q || '（全部）'}</strong>”共找到 <strong>{hits.length}</strong> 条结果。
      </p>

      {hits.length > 0 ? (
        hits.map(({ item, snippet }) => (
          <div key={item.slug} className="search-hit">
            <div>
              <Link to={`/wiki/${item.slug}`} style={{ fontSize: 16, fontWeight: 700 }}>
                {highlight(item.title, q)}
              </Link>
              {item.title_en && <span className="mute small"> ({highlight(item.title_en, q)})</span>}{' '}
              <span className="tag-plain">{wikiConfig.entryTypeLabels[item.entry_type] || item.entry_type}</span>
              <span className="small">
                {' · '}
                <Link to={`/wiki/${item.slug}?tab=dictionary`}>词典释义</Link>
              </span>
            </div>
            <div className="small" style={{ marginTop: 3 }}>
              {highlight(snippet, q)}
            </div>
          </div>
        ))
      ) : (
        <div className="notice-box">
          没有找到包含 “{q}” 的条目。你可以尝试英文原名、简化关键词，或浏览{' '}
          <Link to="/categories">分类目录</Link>。
          {localEditable && q.trim() && (
            <>
              {' '}
              <Link to={`/new?slug=${encodeURIComponent(q.trim().toLowerCase())}`}>+ 新建该条目</Link>
            </>
          )}
        </div>
      )}
    </div>
  );
};
