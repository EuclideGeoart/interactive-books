export function normalizeBase(base) {
  if (typeof base !== 'string' || !/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*\/?$/.test(base)) throw new Error('BOOK_BASE must be an absolute safe path.');
  return base === '/' ? '/' : base.replace(/\/$/,'') + '/';
}
export function chapterHref(slug, base = '/') {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid chapter slug.');
  return `${normalizeBase(base)}chapters/${slug}/`;
}
export function externalHref(base, slug) {
  const url = new URL(base);
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('External book base must be a credential-free HTTP(S) URL.');
  url.pathname = normalizeBase(url.pathname);
  return new URL(chapterHref(slug).slice(1),url).href;
}
