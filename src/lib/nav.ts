import { FEATURES, NAV } from '../config';

export type ResolvedNavItem = { label: string; href: string; current: boolean };

/**
 * Nav items for the current page. On the home page section links are plain
 * anchors (#manifesto); elsewhere they become absolute (/#manifesto).
 */
export function resolveNav(pathname: string): ResolvedNavItem[] {
  const onHome = pathname === '/' || pathname === '/index.html';
  return NAV.filter((item) => !item.feature || FEATURES[item.feature]).map((item) => {
    const href = item.id ? (onHome ? `#${item.id}` : `/#${item.id}`) : (item.href ?? '/');
    const current = !item.id && !!item.href && pathname.startsWith(item.href);
    return { label: item.label, href, current };
  });
}
