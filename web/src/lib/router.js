import { useEffect, useState } from 'react';
import { CFG } from './config.js';

export function pathKey(pathname = window.location.pathname) {
  const base = CFG.basePath || '';
  const rest = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  const trimmed = rest.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function usePath() {
  const [path, setPath] = useState(() => pathKey());
  useEffect(() => {
    const onChange = () => setPath(pathKey());
    window.addEventListener('popstate', onChange);
    return () => window.removeEventListener('popstate', onChange);
  }, []);
  return path;
}
