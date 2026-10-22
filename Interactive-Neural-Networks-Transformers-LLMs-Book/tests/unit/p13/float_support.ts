// Test-only helpers for guarded finite public records; SOURCE ONLY, UNRUN.
export const clone=<T>(value:T):T=>structuredClone(value); // JSON cloning erases signed zero.
// Both JSON.stringify(-0) and Python's integer parsing of '-0' lose the sign.
// '-0.0' preserves finite-double evidence through both strict JSON parsers.
export function transport(value:unknown):string{
  if(typeof value==='number'){
    if(!Number.isFinite(value))throw new TypeError('Transport requires finite JSON numbers.');
    return Object.is(value,-0)?'-0.0':String(value);
  }
  if(value===null||typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
  if(Array.isArray(value))return '['+value.map(transport).join(',')+']';
  if(typeof value==='object')return '{'+Object.entries(value).map(([k,v])=>JSON.stringify(k)+':'+transport(v)).join(',')+'}';
  throw new TypeError('Unsupported witness transport value.');
}
