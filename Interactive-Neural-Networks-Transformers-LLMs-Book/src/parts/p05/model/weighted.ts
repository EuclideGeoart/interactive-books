import { finite, tensor } from '../../../platform/numerics';
import type { AttentionTrace, normalize, project } from './attention';

export function mixValues(s: Record<string, number>, projection: ReturnType<typeof project>, normalized: ReturnType<typeof normalize>, trace: AttentionTrace) {
  const O: number[] = [], aliases: Record<string, number> = {};
  for (let b = 0; b < s.B; b++) for (let i = 0; i < s.T; i++) for (let f = 0; f < s.Dv; f++) {
    const inputs: Record<string, number> = { b, i, f }, products: Record<string, number> = {}, running: Record<string, number> = {};
    let value = 0;
    for (let j = 0; j < s.T; j++) {
      const p = normalized.probabilities[(b * s.T + i) * s.T + j], v = projection.V[(b * s.T + j) * s.Dv + f];
      inputs[`p${j}`] = p; inputs[`v${j}`] = v;
      products[`product${j}`] = finite(p * v, `O[${b},${i},${f}] key ${j} product`);
      value = finite(value + products[`product${j}`], `O[${b},${i},${f}] running sum through key ${j}`);
      running[`running${j}`] = value;
    }
    O.push(value); aliases[`o${b}${i}${f}`] = value;
    trace.add(`mix_${b}_${i}_${f}`, `O[${b},${i},${f}]: weighted value coordinate`, 'product_j=p_j*v_j; running starts at 0; running_j=previous+product_j; value=last running sum',
      'Use the saved probability row and the same value feature across all keys in this batch. Each product is computed before its running sum in ascending key order, including actual 0 times V for forbidden keys. There is no extra division by T or Dv. Value coordinates and the output may be signed.',
      inputs, { ...products, ...running, value });
  }
  return { O, aliases, tensors: [
    tensor('O', [s.B, s.T, s.Dv], ['B', 'Query', 'Dv'], O, 'O=PV: one weighted sum over keys per query and value feature, with every product and sequential running sum recorded.'),
  ] };
}
