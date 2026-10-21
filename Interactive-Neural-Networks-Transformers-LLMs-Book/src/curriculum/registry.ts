import { registerParts, plan } from './manifests.mjs';
import bookII from './book-ii.json';
import bookIII from './book-iii.json';
import { chapterHref, externalHref } from './paths.mjs';
export { plan };
const manifests = import.meta.glob('../parts/*/manifest.json', { eager: true, import: 'default' });
const lessons = import.meta.glob('../parts/*/chapters/*.mdx', { eager: true });
export const chapters = registerParts(manifests, Object.keys(lessons));
export const available = chapters.filter(c => c.status === 'source-available');
export const href = (slug: string) => chapterHref(slug, import.meta.env.BASE_URL);
export function prerequisite(id: string): {id: string; title: string; url?: string} {
  const local = chapters.find(c => c.id === id);
  if (local) return {id,title:local.title,url:local.status === 'source-available' ? href(local.slug) : undefined};
  for (const [book,base] of [[bookII,import.meta.env.PUBLIC_BOOK_II_BASE || bookII.defaultBase],[bookIII,import.meta.env.PUBLIC_BOOK_III_BASE || bookIII.defaultBase]] as const) {
    const item = (book.chapters as Record<string,{title:string;slug:string}>)[id];
    if (item) return {id,title:item.title,url:externalHref(base,item.slug)};
  }
  throw new Error(`Unknown prerequisite ${id}`);
}
export function lessonModule(chapter: {source?: string; id: string; title: string; prerequisites: string[]}) {
  if (!chapter.source) throw new Error('Planned lessons have no module.');
  const module = lessons[chapter.source] as {Content: unknown; frontmatter: {chapterId:string; title:string; prerequisites:string[]; description:string}};
  if (module.frontmatter.chapterId !== chapter.id || module.frontmatter.title !== chapter.title || JSON.stringify(module.frontmatter.prerequisites) !== JSON.stringify(chapter.prerequisites)) throw new Error(`Frontmatter differs from plan: ${chapter.id}`);
  if (typeof module.frontmatter.description !== 'string' || module.frontmatter.description.length < 20 || module.frontmatter.description.length > 300) throw new Error(`Missing chapter description: ${chapter.id}`);
  chapter.prerequisites.forEach(prerequisite);
  return module;
}
