import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { CategoryNode, TocItem } from '../../../shared/types';
import { wikiConfig } from '../../../wiki.config';

interface LeftSidebarProps {
  rootCategories: CategoryNode[];
  toc: TocItem[];
  onRandom: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({ rootCategories, toc, onRandom }) => {
  const { pathname } = useLocation();

  return (
    <aside className="sidebar" aria-label="维基导航与目录">
      <div className="sidebar-inner">
        {toc.length > 0 && (
          <div className="side-group">
            <div className="side-title">本页目录</div>
            <ul className="toc-list">
              <li>
                <a
                  href="#top"
                  onClick={(e) => {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  （序言）
                </a>
              </li>
              {toc.map((item) => (
                <li key={item.id} className={`lvl-${item.level}`}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <span className="toc-num">{item.number}</span>
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="side-group">
          <div className="side-title">导航</div>
          <ul className="side-list">
            <li>
              <Link to="/" className={pathname === '/' ? 'current' : undefined}>
                首页
              </Link>
            </li>
            <li>
              <Link to="/categories" className={pathname.startsWith('/categor') ? 'current' : undefined}>
                分类目录
              </Link>
            </li>
            <li>
              <Link to="/browse" className={pathname === '/browse' ? 'current' : undefined}>
                词典 A–Z 索引
              </Link>
            </li>
            <li>
              <Link to="/timeline" className={pathname === '/timeline' ? 'current' : undefined}>
                编年时间线
              </Link>
            </li>
            <li>
              <Link
                to={`/tables/${wikiConfig.defaultTableKey}`}
                className={pathname.startsWith('/tables') ? 'current' : undefined}
              >
                参考对照表
              </Link>
            </li>
            {wikiConfig.hasRelationGraph && (
              <li>
                <Link to="/graph" className={pathname === '/graph' ? 'current' : undefined}>
                  实体关系图
                </Link>
              </li>
            )}
            <li>
              <Link to="/disputes" className={pathname === '/disputes' ? 'current' : undefined}>
                设定分歧与考据
              </Link>
            </li>
            <li>
              <a
                href="#random"
                onClick={(e) => {
                  e.preventDefault();
                  onRandom();
                }}
              >
                随机条目
              </a>
            </li>
          </ul>
        </div>

        <div className="side-group">
          <div className="side-title">分类体系</div>
          <ul className="side-list">
            {rootCategories.map((cat) => (
              <li key={cat.slug}>
                <Link
                  to={`/category/${cat.slug}`}
                  className={pathname === `/category/${cat.slug}` ? 'current' : undefined}
                >
                  <span>{cat.name}</span>
                  <span className="side-count">{cat.entry_count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="side-group">
          <div className="side-title">姊妹维基</div>
          <ul className="side-list">
            <li>
              <a
                href={import.meta.env.DEV ? wikiConfig.sisterWiki.localUrl : wikiConfig.sisterWiki.url}
                target="_blank"
                rel="noreferrer"
              >
                {wikiConfig.sisterWiki.title} ↗
              </a>
            </li>
          </ul>
        </div>
      </div>
    </aside>
  );
};
