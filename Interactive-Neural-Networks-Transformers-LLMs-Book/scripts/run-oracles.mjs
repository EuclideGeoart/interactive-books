import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
for(const part of (await readdir('oracle')).filter(p=>/^p(?:0[1-9]|1[0-5])$/.test(p)).sort()){
  const manifest=JSON.parse(await readFile(`oracle/${part}/manifest.json`,'utf8'));
  if(manifest.part!==part || !Array.isArray(manifest.entries))throw new Error(`Invalid oracle manifest ${part}`);
  for(const entry of manifest.entries){
    if(!new RegExp(`^oracle/${part}/[a-zA-Z0-9_-]+\\.py$`).test(entry.script))throw new Error('Unsafe oracle entrypoint');
    // Ignore PYTHONOPTIMIZE so assertion-based mathematical authorities stay active.
    const run=spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',entry.script],{stdio:'inherit'});
    if(run.error)throw run.error;if(run.status!==0)process.exit(run.status ?? 1);
  }
}
