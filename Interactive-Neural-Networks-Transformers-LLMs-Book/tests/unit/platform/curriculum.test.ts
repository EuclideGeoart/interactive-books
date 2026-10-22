import { describe,it,expect } from 'vitest';
import { registerParts,plan } from '../../../src/curriculum/manifests.mjs';
import { normalizeBase,chapterHref,externalHref } from '../../../src/curriculum/paths.mjs';
describe('physical ownership for all fifteen Parts',()=>{
  it.each(['p10','p15'])('registers %s with an actual bound path',part=>{
    const c=plan.chapters.find(c=>c.part===part)!;
    const path=`../parts/${part}/chapters/${c.slug}.mdx`;
    const result=registerParts({[`../parts/${part}/manifest.json`]:{part,chapters:[{id:c.id,title:c.title,slug:c.slug}]}},[path]);
    expect(result.find(row=>row.id===c.id)?.status).toBe('source-available');
    expect(()=>registerParts({[`../parts/p01/manifest.json`]:{part,chapters:[c]}},[path])).toThrow();
  });
  it('rejects ghost pages, cross-Part and curriculum identity changes',()=>{
    expect(()=>registerParts({},['../parts/p15/chapters/ghost.mdx'])).toThrow();
    const c=plan.chapters[0];expect(()=>registerParts({'../parts/p01/manifest.json':{part:'p01',chapters:[{...c,title:'Changed'}]}},[])).toThrow();
  });
  it('separates own base from absolute external bases and rejects escapes',()=>{
    expect(chapterHref('chain-rule','/neural-networks/')).toBe('/neural-networks/chapters/chain-rule/');
    expect(externalHref('https://interactive-math-foundations.pages.dev/','chain-rule')).toBe('https://interactive-math-foundations.pages.dev/chapters/chain-rule/');
    expect(externalHref('https://example.test/math/','chain-rule')).toBe('https://example.test/math/chapters/chain-rule/');
    for(const base of ['../','//evil.example/','/a/../b/'])expect(()=>normalizeBase(base)).toThrow();
    expect(()=>chapterHref('../escape')).toThrow();expect(()=>externalHref('javascript:alert(1)','x')).toThrow();
  });
});
