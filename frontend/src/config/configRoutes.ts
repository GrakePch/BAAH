import type { MainView } from './configTypes';

export function configViewPath(view: MainView, name: string, search = '') {
  return `/${view}/${encodeURIComponent(name)}${search}`;
}

export function parseAppRoute(pathname: string): { activeView: MainView; configName: string } {
  const [viewSegment, rawName] = pathname.split('/').filter(Boolean);
  const activeView: MainView = viewSegment === 'daily' || viewSegment === 'quick' ? viewSegment : 'profile';
  return {
    activeView,
    configName: rawName ? decodeURIComponent(rawName) : '',
  };
}
