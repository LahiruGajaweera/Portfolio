import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { countVisit } from '../api';

const PUBLIC_PAGE = /^\/($|projects(\/|$)|timeline\/?$)/;

// Counts one view each time a visitor opens a public page. Filters and #links do not count.
export default function PageViewCounter() {
  const { pathname } = useLocation();
  const lastPath = useRef(null);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (PUBLIC_PAGE.test(pathname)) countVisit('page_view');
  }, [pathname]);

  return null;
}
