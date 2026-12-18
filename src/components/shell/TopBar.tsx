import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { wikiConfig } from '../../../wiki.config';
import type { SearchIndexItem } from '../../../shared/types';
import { suggestEntries } from '../../lib/search';

interface TopBarProps {
  searchIndex: SearchIndexItem[];
  onToggleSidebar: () => void;
  onRandom: () => void;
  localEditable: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchIndex,
  onToggleSidebar,
  onRandom,
  localEditable,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);

  const suggestions = suggestEntries(searchIndex, query, 8);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIdx >= 0 && suggestions[activeIdx]) {
      navigate(`/wiki/${suggestions[activeIdx].slug}`);
      setOpen(false);
      setQuery('');
      return;
    }
    const q = query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(suggestions.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(-1, i - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <header className="topbar">
      <button
        type="button"
        className="menu-btn"
        onClick={onToggleSidebar}
        aria-label="切换左侧导航栏"
        title="显示/隐藏侧边栏"
      >
        ☰
      </button>

      <Link className="wordmark" to="/">
        <strong>{wikiConfig.title}</strong>
        <span>{wikiConfig.subtitle}</span>
      </Link>

      <div className="search-wrap" ref={wrapRef}>
        <form className="search-form" onSubmit={handleSubmit}>
          <input
            className="search-input"
            type="search"
            value={query}
            placeholder="搜索中文或英文词条…"
            aria-label="搜索维基词典"
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(-1);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
          />
          <button className="search-submit" type="submit">
            搜索
          </button>
        </form>

        {open && query.trim().length > 0 && (
          <div className="suggest-box" role="listbox">
            {suggestions.length > 0 ? (
              suggestions.map((item, idx) => (
                <Link
                  key={item.slug}
                  to={`/wiki/${item.slug}`}
                  className={`suggest-item${idx === activeIdx ? ' active' : ''}`}
                  onClick={() => {
                    setOpen(false);
                    setQuery('');
                  }}
                >
                  <strong>{item.title}</strong>
                  {item.title_en ? <span className="mute small"> · {item.title_en}</span> : null}
                  <small>
                    [{wikiConfig.entryTypeLabels[item.entry_type] || item.entry_type}] {item.summary}
                  </small>
                </Link>
              ))
            ) : (
              <div className="suggest-item mute small">没有直接匹配词条，按回车全文搜索“{query}”</div>
            )}
          </div>
        )}
      </div>

      <div className="top-links">
        <Link to="/categories">分类目录</Link>
        <Link to="/browse">词典索引</Link>
        <a
          href="#random"
          onClick={(e) => {
            e.preventDefault();
            onRandom();
          }}
        >
          随机条目
        </a>
        {localEditable && (
          <Link to="/new" className="btn">
            + 新建条目
          </Link>
        )}
      </div>
    </header>
  );
};
