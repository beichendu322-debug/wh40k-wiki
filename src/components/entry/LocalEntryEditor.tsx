import React, { useState } from 'react';
import type { CategoryNode, CompiledEntry, VerificationStatus } from '../../../shared/types';
import { wikiConfig } from '../../../wiki.config';
import { wikiApi } from '../../lib/wikiApi';
import { renderMarkdownBody } from '../../lib/markdown';

interface LocalEntryEditorProps {
  initial?: CompiledEntry | null;
  categoriesBySlug: Record<string, CategoryNode>;
  validSlugs: Set<string>;
  onSaved: (slug: string) => void;
  onCancel: () => void;
}

export const LocalEntryEditor: React.FC<LocalEntryEditorProps> = ({
  initial,
  categoriesBySlug,
  validSlugs,
  onSaved,
  onCancel,
}) => {
  const [slug, setSlug] = useState(initial?.slug || '');
  const [title, setTitle] = useState(initial?.title || '');
  const [titleEn, setTitleEn] = useState(initial?.title_en || '');
  const [aliasesText, setAliasesText] = useState((initial?.aliases || []).join(', '));
  const [entryType, setEntryType] = useState(initial?.entry_type || Object.keys(wikiConfig.entryTypeLabels)[0] || 'article');
  const [status, setStatus] = useState<VerificationStatus>(initial?.verification_status || 'verified');
  const [selectedCats, setSelectedCats] = useState<string[]>(initial?.categories || []);
  const [infoboxText, setInfoboxText] = useState(
    (initial?.infobox || []).map((r) => `${r.label}: ${r.value}`).join('\n')
  );
  const [sensesText, setSensesText] = useState(
    (initial?.senses || []).map((s) => `${s.label} | ${s.era || ''} | ${s.definition}`).join('\n')
  );
  const [bodyMd, setBodyMd] = useState(initial?.body_md || '在此输入条目概述。\n\n## 背景与详情\n\n使用 [[slug|显示名]] 添加站内维基链接。');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const allCats = Object.values(categoriesBySlug).sort((a, b) => a.sort_order - b.sort_order);

  const toggleCat = (catSlug: string) => {
    setSelectedCats((prev) =>
      prev.includes(catSlug) ? prev.filter((c) => c !== catSlug) : [...prev, catSlug]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const infobox = infoboxText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const idx = line.indexOf(':');
          if (idx < 0) return { label: '信息', value: line };
          return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
        });

      const senses = sensesText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line, i) => {
          const parts = line.split('|').map((p) => p.trim());
          return {
            number: String(i + 1),
            label: parts[0] || `释义 ${i + 1}`,
            era: parts[1] || undefined,
            definition: parts.slice(2).join(' | ') || parts[0] || '',
          };
        });

      const aliases = aliasesText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const frontmatter = {
        ...(initial
          ? {
              era: initial.era,
              navbox_group: initial.navbox_group,
              is_featured: initial.is_featured,
              sort_key: initial.sort_key,
              image: initial.image,
              image_caption: initial.image_caption,
              citations: initial.citations || [],
              meta: initial.meta,
            }
          : {}),
        slug: slug.trim(),
        title: title.trim(),
        title_en: titleEn.trim() || undefined,
        aliases,
        entry_type: entryType,
        categories: selectedCats.length ? selectedCats : [allCats[0]?.slug || 'factions'],
        verification_status: status,
        infobox,
        senses,
      };

      const res = await wikiApi.saveLocalEntry({
        frontmatter,
        body_md: bodyMd,
      });
      onSaved(res.slug);
    } catch (err: any) {
      setError(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave}>
      <div className="notice-box">
        <strong>本地维护者编辑器（仅在 npm run dev 下可用）</strong>：保存后会直接写入{' '}
        <span className="mono">{initial?.file_path || `content/entries/${entryType}/${slug || '<slug>'}.md`}</span>{' '}
        并立即重建静态数据。提交推送到 GitHub 后，GitHub Actions 会自动更新线上 GitHub Pages。
      </div>

      {error && (
        <div className="notice-box" style={{ borderLeftColor: 'var(--redlink)' }}>
          错误：{error}
        </div>
      )}

      <div className="editor-grid">
        <div>
          <div className="field">
            <label>条目 Slug（英文短链，唯一）</label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              disabled={Boolean(initial)}
              placeholder="例如：faction-taixu"
              required
            />
          </div>
          <div className="field">
            <label>中文标题（词头）</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="field">
            <label>英文标准名</label>
            <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
          </div>
          <div className="field">
            <label>别名（用逗号分隔）</label>
            <input value={aliasesText} onChange={(e) => setAliasesText(e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <label>条目类型</label>
              <select value={entryType} onChange={(e) => setEntryType(e.target.value)}>
                {Object.entries(wikiConfig.entryTypeLabels).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v} ({k})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>核验状态</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as VerificationStatus)}>
                <option value="verified">已核实</option>
                <option value="needs_citation">待核（需补充出处）</option>
                <option value="stub">待补（正文不完整）</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <div className="field">
            <label>所属分类（多选）</label>
            <div
              style={{
                maxHeight: 150,
                overflowY: 'auto',
                border: '1px solid var(--line-strong)',
                padding: 8,
                background: 'var(--surface)',
                fontSize: 13,
              }}
            >
              {allCats.map((c) => (
                <label key={c.slug} style={{ display: 'block', fontWeight: 400, marginBottom: 3 }}>
                  <input
                    type="checkbox"
                    checked={selectedCats.includes(c.slug)}
                    onChange={() => toggleCat(c.slug)}
                    style={{ width: 'auto', marginRight: 6 }}
                  />
                  {c.parent ? '↳ ' : ''}
                  {c.name} <span className="mute">({c.slug})</span>
                </label>
              ))}
            </div>
          </div>
          <div className="field">
            <label>信息框字段（每行：字段名: 内容，支持 [[slug|文字]]）</label>
            <textarea rows={4} value={infoboxText} onChange={(e) => setInfoboxText(e.target.value)} />
          </div>
          <div className="field">
            <label>词典释义（每行：导引词 | 时期 | 简明释义）</label>
            <textarea rows={3} value={sensesText} onChange={(e) => setSensesText(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="editor-grid" style={{ marginTop: 8 }}>
        <div className="field">
          <label>正文 Markdown（支持 ## 二级标题、[[slug|链接]]、**加粗**）</label>
          <textarea
            rows={14}
            className="mono"
            value={bodyMd}
            onChange={(e) => setBodyMd(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label>实时预览</label>
          <div
            className="article-body"
            style={{
              border: '1px solid var(--line)',
              padding: '10px 14px',
              minHeight: 280,
              maxHeight: 360,
              overflowY: 'auto',
              background: 'var(--bg)',
            }}
          >
            {renderMarkdownBody(bodyMd, validSlugs)}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? '正在保存并重建…' : '保存到 Markdown 文件'}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          取消
        </button>
      </div>
    </form>
  );
};
