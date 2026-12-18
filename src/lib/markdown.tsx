import React from 'react';
import { Link } from 'react-router-dom';

interface InlineOptions {
  validSlugs?: Set<string>;
}

/**
 * Renders inline Wikipedia markup: [[slug|label]], [[category:slug|label]], **bold**, *italic*, [^1] footnotes
 */
export function renderInline(text: string, opts: InlineOptions = {}): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\*[^*]+\*|\[\^[^\]]+\])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];

    if (raw.startsWith('[[')) {
      const inner = raw.slice(2, -2);
      const [targetRaw, labelRaw] = inner.split('|');
      const target = targetRaw.trim();
      const label = (labelRaw || target).trim();
      if (target.startsWith('category:')) {
        const catSlug = target.slice('category:'.length);
        tokens.push(
          <Link key={`wl-${k++}`} to={`/category/${catSlug}`}>
            {label}
          </Link>
        );
      } else {
        const exists = !opts.validSlugs || opts.validSlugs.has(target);
        tokens.push(
          <Link
            key={`wl-${k++}`}
            to={`/wiki/${target}`}
            className={exists ? undefined : 'redlink'}
            title={exists ? label : `${label}（条目尚未创建）`}
          >
            {label}
          </Link>
        );
      }
    } else if (raw.startsWith('**')) {
      tokens.push(<strong key={`b-${k++}`}>{renderInline(raw.slice(2, -2), opts)}</strong>);
    } else if (raw.startsWith('*')) {
      tokens.push(<em key={`i-${k++}`}>{raw.slice(1, -1)}</em>);
    } else if (raw.startsWith('[^')) {
      const refKey = raw.slice(2, -1);
      tokens.push(
        <sup key={`ref-${k++}`} id={`cite-back-${refKey}`}>
          <a href={`#cite-ref-${refKey}`}>[{refKey}]</a>
        </sup>
      );
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function renderMarkdownBody(bodyMd: string, validSlugs?: Set<string>): React.ReactNode[] {
  const lines = bodyMd.replace(/\r\n/g, '\n').split('\n');
  const nodes: React.ReactNode[] = [];
  let h2 = 0;
  let h3 = 0;
  let listBuf: string[] = [];
  let paraBuf: string[] = [];
  let key = 0;

  const flushPara = () => {
    if (paraBuf.length === 0) return;
    const text = paraBuf.join(' ').trim();
    if (text) {
      nodes.push(<p key={`p-${key++}`}>{renderInline(text, { validSlugs })}</p>);
    }
    paraBuf = [];
  };

  const flushList = () => {
    if (listBuf.length === 0) return;
    nodes.push(
      <ul key={`ul-${key++}`}>
        {listBuf.map((item, idx) => (
          <li key={idx}>{renderInline(item, { validSlugs })}</li>
        ))}
      </ul>
    );
    listBuf = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      flushList();
      continue;
    }

    const hMatch = trimmed.match(/^(#{2,3})\s+(.+)$/);
    if (hMatch) {
      flushPara();
      flushList();
      const level = hMatch[1].length;
      if (level === 2) {
        h2 += 1;
        h3 = 0;
      } else {
        h3 += 1;
      }
      const num = level === 2 ? `${h2}` : `${h2}.${h3}`;
      const id = `sec-${num.replace(/\./g, '-')}`;
      if (level === 2) {
        nodes.push(
          <h2 key={`h-${key++}`} id={id} className="section-h2">
            {renderInline(hMatch[2], { validSlugs })}
          </h2>
        );
      } else {
        nodes.push(
          <h3 key={`h-${key++}`} id={id}>
            {renderInline(hMatch[2], { validSlugs })}
          </h3>
        );
      }
      continue;
    }

    const liMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (liMatch) {
      flushPara();
      listBuf.push(liMatch[1]);
      continue;
    }

    flushList();
    paraBuf.push(trimmed);
  }

  flushPara();
  flushList();
  return nodes;
}
