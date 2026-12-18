import React from 'react';
import { Link, useParams } from 'react-router-dom';
import type { CategoryNode } from '../../../shared/types';
import { wikiConfig } from '../../../wiki.config';

interface CategoryTreePageProps {
  tree: CategoryNode[];
  bySlug: Record<string, CategoryNode>;
}

const renderSubList = (nodes: CategoryNode[]) => {
  if (!nodes.length) return null;
  return (
    <ul>
      {nodes.map((n) => (
        <li key={n.slug}>
          <Link to={`/category/${n.slug}`}>{n.name}</Link>{' '}
          <span className="mute small">({n.entry_count})</span>
          {renderSubList(n.subcategories)}
        </li>
      ))}
    </ul>
  );
};

export const CategoryTreePage: React.FC<CategoryTreePageProps> = ({ tree, bySlug }) => {
  const { slug } = useParams();

  // Root /categories overview
  if (!slug) {
    return (
      <div>
        <h1 className="page-h1">维基分类目录</h1>
        <p className="mute">
          按维基百科层级分类体系整理全站条目。点击任意父分类或子分类，可查看下属子分类与该分类下的全部条目。
        </p>

        <div className="cat-tree-grid">
          {tree.map((root) => (
            <section key={root.slug} className="cat-box">
              <h3>
                <Link to={`/category/${root.slug}`}>{root.name}</Link>{' '}
                <span className="mute small">({root.entry_count})</span>
              </h3>
              {root.description && <p className="small mute" style={{ margin: '0 0 6px' }}>{root.description}</p>}
              {renderSubList(root.subcategories)}
            </section>
          ))}
        </div>
      </div>
    );
  }

  const node = bySlug[slug];
  if (!node) {
    return (
      <div>
        <h1 className="page-h1">未找到分类：{slug}</h1>
        <Link to="/categories">← 返回完整分类目录</Link>
      </div>
    );
  }

  return (
    <div>
      <nav className="breadcrumbs" aria-label="分类层级">
        <Link to="/categories">分类目录</Link>
        {node.breadcrumbs.map((bc, idx) => (
          <React.Fragment key={bc.slug}>
            {' › '}
            {idx === node.breadcrumbs.length - 1 ? (
              <span>{bc.name}</span>
            ) : (
              <Link to={`/category/${bc.slug}`}>{bc.name}</Link>
            )}
          </React.Fragment>
        ))}
      </nav>

      <h1 className="page-h1">
        分类：{node.name}
        {node.name_en ? <span className="oed-en"> ({node.name_en})</span> : null}
      </h1>
      {node.description && <p className="mute">{node.description}</p>}

      {node.subcategories.length > 0 && (
        <section>
          <h2 className="section-h2">子分类（{node.subcategories.length}）</h2>
          <ul>
            {node.subcategories.map((sub) => (
              <li key={sub.slug} style={{ marginBottom: 4 }}>
                <Link to={`/category/${sub.slug}`}>
                  <strong>{sub.name}</strong>
                </Link>{' '}
                <span className="mute small">({sub.entry_count} 篇条目)</span>
                {sub.description && <span className="mute small"> — {sub.description}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="section-h2">
          本分类直接收录的条目（{node.entries.length}）
        </h2>
        {node.entries.length > 0 ? (
          <table className="wikitable">
            <thead>
              <tr>
                <th>词条</th>
                <th>类型</th>
                <th>概述</th>
              </tr>
            </thead>
            <tbody>
              {node.entries.map((e) => (
                <tr key={e.slug}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <Link to={`/wiki/${e.slug}`}>
                      <strong>{e.title}</strong>
                    </Link>
                    {e.title_en && <div className="mute small">{e.title_en}</div>}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className="tag-plain">{wikiConfig.entryTypeLabels[e.entry_type] || e.entry_type}</span>
                    {e.verification_status === 'needs_citation' && <span className="tag-blue">待核</span>}
                    {e.verification_status === 'stub' && <span className="tag-plain">待补</span>}
                  </td>
                  <td>
                    {e.summary.slice(0, 110)}
                    {e.summary.length > 110 ? '…' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mute">
            本分类为汇总父分类，条目已细化归入上方子分类中（共涵盖 {node.entry_count} 篇不重复条目）。
          </p>
        )}
      </section>
    </div>
  );
};
