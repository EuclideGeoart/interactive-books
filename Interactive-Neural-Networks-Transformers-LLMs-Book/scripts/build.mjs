import { spawnSync } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { normalizeBase } from '../src/curriculum/paths.mjs';
const base=normalizeBase(process.env.BOOK_BASE || '/');
const out=base==='/'?'dist':'dist-subpath';
const run=spawnSync(process.execPath,['node_modules/astro/astro.js','build','--outDir',out],{stdio:'inherit',env:{...process.env,BOOK_BASE:base}});
if(run.error)throw run.error;if(run.status!==0)process.exit(run.status ?? 1);
async function files(dir,prefix='') { const result=[];for(const entry of await readdir(dir,{withFileTypes:true})){const name=prefix+entry.name;if(entry.isDirectory())result.push(...await files(join(dir,entry.name),name+'/'));else result.push(name);}return result.sort(); }
const manifest={name:'The neural notebook — Book IV',short_name:'Neural notebook',id:base,start_url:base,scope:base,display:'standalone',background_color:'#f6f2e9',theme_color:'#12625b',icons:[{src:`${base}icon.svg`,sizes:'any',type:'image/svg+xml',purpose:'any'}]};
await writeFile(join(out,'manifest.webmanifest'),JSON.stringify(manifest));
const assets=(await files(out)).filter(p=>p!=='sw.js' && p!=='offline-inventory.json');
const hash=createHash('sha256');
for(const path of assets){hash.update(path);hash.update(await readFile(join(out,path)));}
const version=hash.digest('hex').slice(0,20);
const cachePrefix='book-iv-'+Buffer.from(base).toString('hex')+'-';
const urls=assets.map(path=>base+path.replace(/index\.html$/,''));
// Do not activate a partial cache or replace an open edition's chunk set.
const worker=`const CACHE=${JSON.stringify(cachePrefix+version)},PREFIX=${JSON.stringify(cachePrefix)},BASE=${JSON.stringify(base)},URLS=${JSON.stringify(urls)};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(URLS))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key))))));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(BASE))return;event.respondWith(caches.open(CACHE).then(async cache=>{const cached=await cache.match(event.request,{ignoreSearch:true});if(cached)return cached;try{return await fetch(event.request);}catch{if(event.request.mode==='navigate')return (await cache.match(BASE+'offline/'))||Response.error();return Response.error();}}));});`;
await writeFile(join(out,'sw.js'),worker);
await writeFile(join(out,'offline-inventory.json'),JSON.stringify({version,base,assets:urls},null,2));
