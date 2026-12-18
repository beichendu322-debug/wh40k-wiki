import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { ReferenceTableDef } from '../../../shared/types';
import { wikiApi } from '../../lib/wikiApi';

export const ReferenceTable: React.FC = () => {
  const { key } = useParams();
  const navigate = useNavigate();
  const [tables, setTables] = useState<ReferenceTableDef[]>([]);
  const [filterVal, setFilterVal] = useState('all');
  const [textFilter, setTextFilter] = useState('');

  useEffect(() => {
    wikiApi.getTables().then(setTables);
  }, []);

  useEffect(() => {
    setFilterVal('all');
    setTextFilter('');
  }, [key]);

  if (!tables.length) return <p className="mute">正在载入参考对照表…</p>;

  const active = tables.find((t) => t.key === key) || tables[0];
  const rows = active.rows.filter((r) => {
    if (filterVal !== 'all' && r.filter_value !== filterVal) return false;
    if (textFilter.trim()) {
      const q = textFilter.trim().toLowerCase();
      return Object.values(r.cells).some((v) => v.toLowerCase().includes(q));
    }
    return true;
  });

  return (
    <div>
      <h1 className="page-h1">参考对照表</h1>

      <div className="ns-tabs">
        <div className="ns-tab-group">
          {tables.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`ns-tab${t.key === active.key ? ' active' : ''}`}
              onClick={() => navigate(`/tables/${t.key}`)}
            >
              {t.title}
            </button>
          ))}
        </div>
      </div>

      <p className="mute">{active.description}</p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 10 }}>
        {active.filter_options && (
          <div className="filter-row" style={{ margin: 0 }}>
            {active.filter_options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="btn"
                aria-pressed={filterVal === opt.value}
                onClick={() => setFilterVal(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
        <input
          className="search-input"
          style={{ maxWidth: 240, borderRight: '1px solid var(--line-strong)', borderRadius: 2 }}
          placeholder="表内快速筛选…"
          value={textFilter}
          onChange={(e) => setTextFilter(e.target.value)}
        />
      </div>

      <p className="small mute">当前显示 {rows.length} / {active.rows.length} 条记录</p>

      <div style={{ overflowX: 'auto' }}>
        <table className="wikitable">
          <thead>
            <tr>
              {active.columns.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={idx}>
                {active.columns.map((c) => (
                  <td key={c.key}>
                    {c.isLink && row.slug ? (
                      <Link to={`/wiki/${row.slug}`}>
                        <strong>{row.cells[c.key]}</strong>
                      </Link>
                    ) : (
                      row.cells[c.key]
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
