'use client';

import {useEffect, useLayoutEffect, useMemo, useRef, type KeyboardEvent, type ReactNode} from 'react';
import {ChevronRight, LayoutGrid, Search, X} from 'lucide-react';
import {normalizeLibraryQuery, searchLibraryApps, type LibraryApp, type LibraryGroup, type LibraryScrollMemory} from '../lib/app-library';
import {orderWebEditorialItems, presentLibraryApp} from '../lib/editorial-presentation';
import {useWebEditorial} from './use-web-editorial';
import {LauncherIconButton} from './app-icon-button';
import {useSystemBack} from './use-system-back';

export function AppLibrary<Id extends string, App extends LibraryApp<Id>>({
  apps, groups, query, onQueryChange, onOpen, onQuickActions, onClose, renderGlyph, scrollMemory,
}: {
  apps: readonly App[];
  groups: readonly LibraryGroup<Id>[];
  query: string;
  onQueryChange: (query: string) => void;
  onOpen: (id: Id) => void;
  onQuickActions: (id: Id) => void;
  onClose: () => void;
  renderGlyph: (app: App) => ReactNode;
  scrollMemory: LibraryScrollMemory;
}) {
  const root = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const releases = useWebEditorial("apps");
  const visibleApps = useMemo(() => apps.map(app => presentLibraryApp(app, releases)), [apps, releases]);
  const visibleGroups = useMemo(() => groups.map(group => ({...group, ids: orderWebEditorialItems("apps", group.ids, id => id, releases)})), [groups, releases]);
  const appById = useMemo(() => new Map(visibleApps.map(app => [app.id, app])), [visibleApps]);
  const results = useMemo(() => searchLibraryApps(visibleApps, query), [visibleApps, query]);
  const positionKey = normalizeLibraryQuery(query).replace(/\s+/g, ' ');
  const hasQuery = Boolean(positionKey);

  const rememberScroll = () => {
    if (!scroll.current) return;
    const top = Math.max(0, scroll.current.scrollTop);
    if (positionKey) scrollMemory.search = {query: positionKey, top};
    else scrollMemory.overviewTop = top;
  };
  const changeQuery = (value: string) => {rememberScroll(); onQueryChange(value);};
  const open = (id: Id) => {rememberScroll(); onOpen(id);};
  const quickActions = (id: Id) => {rememberScroll(); onQuickActions(id);};
  const close = () => {rememberScroll(); onClose();};

  useLayoutEffect(() => {
    if (!scroll.current) return;
    const top = positionKey
      ? scrollMemory.search?.query === positionKey ? scrollMemory.search.top : 0
      : scrollMemory.overviewTop;
    scroll.current.scrollTop = Math.max(0, top);
  }, [positionKey, scrollMemory]);

  const back = () => {
    if (hasQuery) { changeQuery(''); input.current?.focus(); }
    else close();
  };
  useSystemBack(root, back);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    // Focus the panel without opening the mobile keyboard.
    root.current?.focus({preventScroll: true});
    return () => { if (previous?.isConnected) previous.focus({preventScroll: true}); };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      back();
    } else if (event.key === 'Tab') {
      const controls = Array.from(root.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]),input:not([disabled]),[tabindex="0"]',
      ) || []);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === root.current)) {
        event.preventDefault(); first?.focus();
      }
    }
  };
  const appButton = (id: Id) => {
    const app = appById.get(id);
    if (!app) return null;
    return <LauncherIconButton key={id} app={app} className="app-library-app"
      onOpen={open} onQuickActions={quickActions} icon={renderGlyph(app)}/>;
  };

  return <div ref={root} tabIndex={-1} className="system-overlay app-library-overlay app-library-regroup"
    role="dialog" aria-modal="true" aria-labelledby="app-library-title" onKeyDown={onKeyDown}
    onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}>
    <div className="app-library-wallpaper" aria-hidden="true" />
    <header>
      <div><span>TOÀN BỘ MINI APP</span><h1 id="app-library-title">Thư viện ứng dụng</h1></div>
      <button type="button" onClick={close} aria-label="Đóng thư viện ứng dụng"><X size={20}/></button>
    </header>
    <form className="app-library-search" role="search" onSubmit={event => {
      event.preventDefault();
      if (hasQuery && results[0]) open(results[0].id);
    }}>
      <Search size={19} aria-hidden="true"/>
      <input ref={input} type="search" value={query} onChange={event => changeQuery(event.target.value)}
        aria-label="Tìm ứng dụng" placeholder="Tìm trong Tôi Tự Lập" autoComplete="off" enterKeyHint="search"/>
      {query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => {changeQuery(''); input.current?.focus();}}><X size={16}/></button>}
    </form>
    <div ref={scroll} onScroll={rememberScroll} className="app-library-scroll" key={hasQuery ? 'search' : 'groups'} role="region"
      aria-label={hasQuery ? 'Kết quả tìm ứng dụng' : 'Các nhóm ứng dụng'} tabIndex={0}>
      {hasQuery ? <section className="app-library-results">
        <span className="app-library-result-count" role="status">{results.length} KẾT QUẢ</span>
        {results.map(app => <LauncherIconButton key={app.id} app={app} className="app-library-result"
          onOpen={open} onQuickActions={quickActions} icon={renderGlyph(app)}>
          <div><strong>{app.title}</strong><small>{app.subtitle}</small></div><ChevronRight size={17}/>
        </LauncherIconButton>)}
        {!results.length && <div className="app-library-empty"><Search size={25}/><strong>Chưa tìm thấy ứng dụng</strong><span>Thử “giặt đồ”, “tiền” hoặc “giấy tờ”.</span></div>}
      </section> : <>
        <div className="app-library-folders">{visibleGroups.map(item => <section key={item.title}
          className={`app-library-folder library-folder-${item.tone}`} aria-label={item.title}>
          <header><div><h2>{item.title}</h2><span>{item.note}</span></div>
            <em aria-label={`${item.ids.length} ứng dụng`}>{item.ids.length}</em></header>
          <div className="app-library-app-grid" data-count={item.ids.length}>{item.ids.map(appButton)}</div>
        </section>)}</div>
        <p className="app-library-hint"><LayoutGrid size={14}/> {apps.length} ứng dụng · {groups.length} nhóm cho việc hằng ngày</p>
      </>}
    </div>
  </div>;
}
