export function currentPage(pages, url) {
  const [path] = String(url || '').split('?');
  return (pages || [])
    .filter((p) => (p.path.includes('?')
      ? p.path === url
      : path === p.path || path.startsWith(`${p.path}/`)))
    .sort((a, b) => b.path.length - a.path.length)[0];
}

export function homePathOf(basePath = '') {
  return `${String(basePath).replace(/\/+$/, '')}/`;
}

export function toneOf(pages, url) {
  const list = pages || [];
  const here = currentPage(list, url);
  const owner = here && here.parent ? list.find((p) => p.path === here.parent) : here;
  return (owner && owner.tone) || '';
}
