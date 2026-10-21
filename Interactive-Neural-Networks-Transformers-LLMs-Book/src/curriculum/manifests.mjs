import plan from './plan.json' with { type: 'json' };
export { plan };
export function registerParts(manifests, physicalPaths) {
  const registered = new Map(); const slugs = new Set(); const paths = new Set(physicalPaths);
  for (const [path,manifest] of Object.entries(manifests)) {
    const owner = path.match(/^\.\.\/parts\/(p(?:0[1-9]|1[0-5]))\/manifest\.json$/)?.[1];
    if (!owner || manifest.part !== owner || !Array.isArray(manifest.chapters)) throw new Error(`Invalid manifest ownership: ${path}`);
    for (const row of manifest.chapters) {
      const expected = plan.chapters.find(c => c.id === row.id && c.part === owner);
      if (!expected || row.slug !== expected.slug || row.title !== expected.title) throw new Error(`Registration differs from curriculum: ${row.id}`);
      if (registered.has(row.id) || slugs.has(row.slug)) throw new Error(`Duplicate chapter: ${row.id}`);
      const source = `../parts/${owner}/chapters/${row.slug}.mdx`;
      if (!paths.has(source)) throw new Error(`Missing physical source: ${source}`);
      registered.set(row.id,{...expected,source}); slugs.add(row.slug);
    }
  }
  for (const path of paths) if (![...registered.values()].some(c => c.source === path)) throw new Error(`Unregistered physical chapter: ${path}`);
  return plan.chapters.map(c => ({...c,status:registered.has(c.id)?'source-available':'planned',source:registered.get(c.id)?.source}));
}
