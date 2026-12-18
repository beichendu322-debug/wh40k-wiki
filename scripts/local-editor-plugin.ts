import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import YAML from 'yaml';
import { buildWiki, parseMarkdownFile } from './build-wiki';
import type { EntryFrontmatter } from '../shared/types';

function findEntryFile(rootDir: string, slug: string): string | null {
  const entriesDir = path.join(rootDir, 'content', 'entries');
  if (!fs.existsSync(entriesDir)) return null;
  const stack = [entriesDir];
  while (stack.length) {
    const dir = stack.pop()!;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.isFile() && ent.name === `${slug}.md`) return full;
    }
  }
  return null;
}

export function localEditorPlugin(): Plugin {
  return {
    name: 'wiki-local-editor',
    apply: 'serve',
    configureServer(server) {
      const rootDir = server.config.root;
      const contentDir = path.join(rootDir, 'content');

      // Watch content/*.md and *.yaml changes from VS Code / Obsidian
      server.watcher.add(contentDir);
      let rebuildTimer: NodeJS.Timeout | null = null;
      server.watcher.on('change', (file) => {
        if (file.startsWith(contentDir)) {
          if (rebuildTimer) clearTimeout(rebuildTimer);
          rebuildTimer = setTimeout(() => {
            try {
              buildWiki(rootDir);
              server.ws.send({ type: 'full-reload' });
            } catch (err) {
              console.error('[wiki-local-editor] rebuild failed:', err);
            }
          }, 150);
        }
      });

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/__local_api/')) return next();

        res.setHeader('Content-Type', 'application/json; charset=utf-8');

        if (req.method === 'GET' && req.url === '/__local_api/status') {
          res.end(JSON.stringify({ editable: true }));
          return;
        }

        const rawMatch = req.url.match(/^\/__local_api\/raw\/([a-zA-Z0-9_-]+)$/);
        if (req.method === 'GET' && rawMatch) {
          const slug = rawMatch[1];
          const found = findEntryFile(rootDir, slug);
          if (!found) {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: 'Entry not found' }));
            return;
          }
          const parsed = parseMarkdownFile(found);
          res.end(JSON.stringify({ frontmatter: parsed.fm, body_md: parsed.body, file: path.relative(rootDir, found) }));
          return;
        }

        if (req.method === 'POST' && req.url === '/__local_api/entry') {
          let rawBody = '';
          for await (const chunk of req) rawBody += chunk;
          try {
            const payload = JSON.parse(rawBody) as {
              frontmatter: EntryFrontmatter;
              body_md: string;
              folder?: string;
            };
            const slug = String(payload.frontmatter?.slug || '')
              .toLowerCase()
              .replace(/[^a-z0-9_-]+/g, '-')
              .replace(/^-|-$/g, '');
            if (!slug || !payload.frontmatter?.title) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Missing required slug or title' }));
              return;
            }
            payload.frontmatter.slug = slug;
            const existing = findEntryFile(rootDir, slug);
            const folder = payload.folder || payload.frontmatter.entry_type || 'articles';
            const targetFile = existing || path.join(rootDir, 'content', 'entries', folder, `${slug}.md`);
            fs.mkdirSync(path.dirname(targetFile), { recursive: true });
            const yamlText = YAML.stringify(payload.frontmatter, { lineWidth: 100 }).trim();
            const mdText = `---\n${yamlText}\n---\n\n${(payload.body_md || '').trim()}\n`;
            fs.writeFileSync(targetFile, mdText, 'utf8');
            buildWiki(rootDir);
            res.end(JSON.stringify({ ok: true, slug, file: path.relative(rootDir, targetFile) }));
          } catch (err: any) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err?.message || 'Save failed' }));
          }
          return;
        }

        next();
      });
    },
  };
}
