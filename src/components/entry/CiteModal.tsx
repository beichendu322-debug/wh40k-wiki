import React, { useState } from 'react';
import type { CompiledEntry } from '../../../shared/types';
import { wikiConfig } from '../../../wiki.config';

interface CiteModalProps {
  entry: CompiledEntry;
  onClose: () => void;
}

export const CiteModal: React.FC<CiteModalProps> = ({ entry, onClose }) => {
  const [copied, setCopied] = useState('');
  const pageUrl = window.location.href;
  const today = new Date().toISOString().slice(0, 10);

  const formats = [
    {
      id: 'wiki',
      label: '站内维基链接 (Wikilink)',
      text: `[[${entry.slug}|${entry.title}]]`,
    },
    {
      id: 'md',
      label: 'Markdown 引用',
      text: `[${entry.title}](${pageUrl}) — ${wikiConfig.title}`,
    },
    {
      id: 'academic',
      label: '参考格式 (Chicago / Wiki)',
      text: `“${entry.title}${entry.title_en ? ` (${entry.title_en})` : ''}.” ${wikiConfig.title}. 访问日期 ${today}. ${pageUrl}`,
    },
    {
      id: 'bibtex',
      label: 'BibTeX',
      text: `@misc{${entry.slug.replace(/[^a-zA-Z0-9]/g, '_')},\n  title = {${entry.title}},\n  howpublished = {${wikiConfig.title}},\n  url = {${pageUrl}},\n  note = {Accessed: ${today}}\n}`,
    },
  ];

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      setCopied('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="引用本条目">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>引用条目：{entry.title}</h3>
          <button type="button" className="btn" onClick={onClose}>
            关闭
          </button>
        </div>
        {formats.map((f) => (
          <div key={f.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong className="small">{f.label}</strong>
              <button type="button" className="btn" onClick={() => copyText(f.id, f.text)}>
                {copied === f.id ? '已复制' : '复制'}
              </button>
            </div>
            <pre className="cite-block">{f.text}</pre>
          </div>
        ))}
      </div>
    </div>
  );
};
