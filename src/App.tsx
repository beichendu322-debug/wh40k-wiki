import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import type { CategoryNode, SearchIndexItem, TocItem } from '../shared/types';
import { wikiConfig } from '../wiki.config';
import { wikiApi } from './lib/wikiApi';
import { TopBar } from './components/shell/TopBar';
import { LeftSidebar } from './components/shell/LeftSidebar';
import { MainPage } from './components/mainpage/MainPage';
import { EntryPage } from './components/entry/EntryPage';
import { CategoryTreePage } from './components/views/CategoryTreePage';
import { BrowseAZ } from './components/views/BrowseAZ';
import { SearchResults } from './components/views/SearchResults';
import { TimelinePage } from './components/views/TimelinePage';
import { ReferenceTable } from './components/views/ReferenceTable';
import { RelationGraph } from './components/views/RelationGraph';
import { DisputesPage } from './components/views/DisputesPage';
import { NewEntryPage } from './components/views/NewEntryPage';

const ShellApp: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchIndex, setSearchIndex] = useState<SearchIndexItem[]>([]);
  const [catTree, setCatTree] = useState<CategoryNode[]>([]);
  const [catBySlug, setCatBySlug] = useState<Record<string, CategoryNode>>({});
  const [toc, setToc] = useState<TocItem[]>([]);
  const [localEditable, setLocalEditable] = useState(false);

  const loadGlobals = useCallback(() => {
    wikiApi.getSearchIndex().then(setSearchIndex).catch(console.error);
    wikiApi
      .getCategories()
      .then((c) => {
        setCatTree(c.tree);
        setCatBySlug(c.by_slug);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    loadGlobals();
    wikiApi.isLocalEditable().then(setLocalEditable);
  }, [loadGlobals]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const validSlugs = useMemo(() => new Set(searchIndex.map((i) => i.slug)), [searchIndex]);
  const titleBySlug = useMemo(() => {
    const m: Record<string, string> = {};
    for (const item of searchIndex) m[item.slug] = item.title;
    return m;
  }, [searchIndex]);

  const handleRandom = useCallback(() => {
    if (!searchIndex.length) return;
    const pick = searchIndex[Math.floor(Math.random() * searchIndex.length)];
    navigate(`/wiki/${pick.slug}`);
  }, [navigate, searchIndex]);

  return (
    <>
      <TopBar
        searchIndex={searchIndex}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onRandom={handleRandom}
        localEditable={localEditable}
      />

      <div className={`shell${sidebarOpen ? '' : ' sidebar-closed'}`}>
        {sidebarOpen && (
          <LeftSidebar rootCategories={catTree} toc={toc} onRandom={handleRandom} />
        )}

        <main className="main-col">
          <Routes>
            <Route path="/" element={<MainPage />} />
            <Route
              path="/wiki/:slug"
              element={
                <EntryPage
                  categoriesBySlug={catBySlug}
                  validSlugs={validSlugs}
                  localEditable={localEditable}
                  onTocChange={setToc}
                  onDataMutated={loadGlobals}
                />
              }
            />
            <Route
              path="/categories"
              element={<CategoryTreePage tree={catTree} bySlug={catBySlug} />}
            />
            <Route
              path="/category/:slug"
              element={<CategoryTreePage tree={catTree} bySlug={catBySlug} />}
            />
            <Route path="/browse" element={<BrowseAZ index={searchIndex} />} />
            <Route
              path="/search"
              element={<SearchResults index={searchIndex} localEditable={localEditable} />}
            />
            <Route path="/timeline" element={<TimelinePage titleBySlug={titleBySlug} />} />
            <Route path="/tables" element={<Navigate to={`/tables/${wikiConfig.defaultTableKey}`} replace />} />
            <Route path="/tables/:key" element={<ReferenceTable />} />
            <Route path="/graph" element={<RelationGraph />} />
            <Route path="/disputes" element={<DisputesPage />} />
            <Route
              path="/new"
              element={
                <NewEntryPage
                  categoriesBySlug={catBySlug}
                  validSlugs={validSlugs}
                  localEditable={localEditable}
                  onDataMutated={loadGlobals}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          <footer className="site-footer">
            <div>{wikiConfig.disclaimer}</div>
            <div style={{ marginTop: 6 }}>
              <a href={wikiConfig.repoUrl} target="_blank" rel="noreferrer">
                GitHub 仓库 ↗
              </a>
              {' · '}
              <a href={`${wikiConfig.repoUrl}/issues`} target="_blank" rel="noreferrer">
                反馈勘误 ↗
              </a>
              {' · '}
              <a
                href={import.meta.env.DEV ? wikiConfig.sisterWiki.localUrl : wikiConfig.sisterWiki.url}
                target="_blank"
                rel="noreferrer"
              >
                姊妹维基：{wikiConfig.sisterWiki.title} ↗
              </a>
            </div>
          </footer>
        </main>
      </div>
    </>
  );
};

export const App: React.FC = () => (
  <HashRouter>
    <ShellApp />
  </HashRouter>
);

export default App;
