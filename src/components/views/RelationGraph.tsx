import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { GraphData } from '../../../shared/types';
import { wikiApi } from '../../lib/wikiApi';

export const RelationGraph: React.FC = () => {
  const navigate = useNavigate();
  const [graph, setGraph] = useState<GraphData | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    wikiApi.getGraph().then(setGraph);
  }, []);

  const layout = useMemo(() => {
    if (!graph) return null;
    const sorted = [...graph.nodes].sort((a, b) => a.group.localeCompare(b.group));
    const cx = 460;
    const cy = 440;
    const R = 320;
    const pos: Record<string, { x: number; y: number; angle: number }> = {};
    sorted.forEach((n, idx) => {
      const angle = -Math.PI / 2 + (idx / Math.max(sorted.length, 1)) * Math.PI * 2;
      pos[n.slug] = {
        x: cx + R * Math.cos(angle),
        y: cy + R * Math.sin(angle),
        angle,
      };
    });
    return { sorted, pos };
  }, [graph]);

  if (!graph || !layout) return <p className="mute">正在载入实体关系图…</p>;

  const neighborSet = new Set<string>();
  const selectedEdges = selected
    ? graph.edges.filter((e) => e.source === selected || e.target === selected)
    : [];
  if (selected) {
    neighborSet.add(selected);
    for (const e of selectedEdges) {
      neighborSet.add(e.source);
      neighborSet.add(e.target);
    }
  }

  const nodeMap = new Map(graph.nodes.map((n) => [n.slug, n]));

  return (
    <div>
      <h1 className="page-h1">实体关系图</h1>
      <p className="mute">
        点击任意节点高亮其直接关联与关系说明，再次点击进入对应条目（虚线表示关系待核）。共 {graph.nodes.length} 个核心节点、{graph.edges.length} 条关系边。
      </p>

      {selected && nodeMap.has(selected) && (
        <div className="notice-box" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <strong>已选节点：</strong>
            <Link to={`/wiki/${selected}`}>{nodeMap.get(selected)!.title}</Link>（{selectedEdges.length} 条关联）
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link to={`/wiki/${selected}`} className="btn btn-primary">
              打开条目
            </Link>
            <button type="button" className="btn" onClick={() => setSelected(null)}>
              清除选中
            </button>
          </div>
        </div>
      )}

      <svg className="graph-svg" viewBox="0 0 920 880" role="img" aria-label="维基实体关系图">
        <g>
          {graph.edges.map((e, idx) => {
            const a = layout.pos[e.source];
            const b = layout.pos[e.target];
            if (!a || !b) return null;
            const isHl = selected !== null && (e.source === selected || e.target === selected);
            return (
              <line
                key={idx}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isHl ? '#0645ad' : '#c8ccd1'}
                strokeWidth={isHl ? 2.2 : 1.1}
                strokeDasharray={e.needs_verification ? '5 4' : undefined}
                opacity={selected && !isHl ? 0.25 : 1}
              />
            );
          })}
        </g>

        <g>
          {layout.sorted.map((node) => {
            const p = layout.pos[node.slug];
            const isSel = selected === node.slug;
            const isDim = selected !== null && !neighborSet.has(node.slug);
            const rightSide = Math.cos(p.angle) >= 0;
            const lx = p.x + Math.cos(p.angle) * 20;
            const ly = p.y + Math.sin(p.angle) * 20 + 4;
            const shortTitle = node.title.split('·')[0].trim();
            return (
              <g
                key={node.slug}
                style={{ cursor: 'pointer', opacity: isDim ? 0.25 : 1 }}
                onClick={() => {
                  if (selected === node.slug) navigate(`/wiki/${node.slug}`);
                  else setSelected(node.slug);
                }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSel ? 11 : 8}
                  fill={isSel ? '#0645ad' : '#ffffff'}
                  stroke="#0645ad"
                  strokeWidth={isSel ? 3 : 2}
                />
                <text
                  x={lx}
                  y={ly}
                  fontSize={12}
                  fontWeight={isSel ? 700 : 400}
                  fill="#202122"
                  textAnchor={Math.abs(Math.cos(p.angle)) < 0.15 ? 'middle' : rightSide ? 'start' : 'end'}
                >
                  {shortTitle}
                </text>
              </g>
            );
          })}
        </g>

        {selected && (
          <g>
            {selectedEdges.map((e, idx) => {
              const a = layout.pos[e.source];
              const b = layout.pos[e.target];
              if (!a || !b) return null;
              return (
                <text
                  key={idx}
                  x={(a.x + b.x) / 2}
                  y={(a.y + b.y) / 2 - 4}
                  fontSize={11}
                  fill="#0645ad"
                  textAnchor="middle"
                  style={{ pointerEvents: 'none' }}
                >
                  {e.label}
                </text>
              );
            })}
          </g>
        )}
      </svg>

      {selected && selectedEdges.length > 0 && (
        <section style={{ marginTop: 16 }}>
          <h2 className="section-h2">选中节点的关系清单</h2>
          <table className="wikitable">
            <thead>
              <tr>
                <th>关联条目</th>
                <th>关系说明</th>
              </tr>
            </thead>
            <tbody>
              {selectedEdges.map((e, idx) => {
                const otherSlug = e.source === selected ? e.target : e.source;
                const other = nodeMap.get(otherSlug);
                return (
                  <tr key={idx}>
                    <td>
                      <Link to={`/wiki/${otherSlug}`}>{other ? other.title : otherSlug}</Link>
                    </td>
                    <td>
                      {e.label}
                      {e.needs_verification ? ' [待核]' : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};
