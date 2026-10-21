import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { embeddingState, embeddingTrace } from './embedding';

export const DEFAULT_IV17 = Object.freeze({ a0: 1, a1: 0, b0: 1, b1: 1 });

export function deriveIV17(state: Record<string, number>): NumericalResult {
  try {
    const s = embeddingState(state, DEFAULT_IV17, { a0: [-4, 4], a1: [-4, 4], b0: [-4, 4], b1: [-4, 4] });
    const { outputs, steps, add } = embeddingTrace();
    add('coordinates', 'Actual editable feature coordinates', 'A=[a0,a1]; B=[b0,b1]', 'These are the model coordinates used by every geometric quantity and by the draggable plane.', s, s);
    const product0 = finite(s.a0 * s.b0, 'product0'), product1 = finite(s.a1 * s.b1, 'product1');
    const dot = finite(product0 + product1, 'dot');
    add('dot', 'Dot product', 'dot=a0*b0+a1*b1', 'Signed component products add; increasing a vector length can increase dot without changing its direction.', s, { product0, product1, dot });
    const normA = finite(Math.hypot(s.a0, s.a1), 'normA'), normB = finite(Math.hypot(s.b0, s.b1), 'normB');
    add('norms', 'Vector lengths', 'normA=hypot(a0,a1); normB=hypot(b0,b1)', 'Hypot evaluates Euclidean length without first squaring tiny coordinates.', s, { normA, normB });
    const difference0 = finite(s.a0 - s.b0, 'difference0'), difference1 = finite(s.a1 - s.b1, 'difference1');
    const distance = finite(Math.hypot(difference0, difference1), 'distance');
    add('distance', 'Euclidean distance between endpoints', 'distance=hypot(a0-b0,a1-b1)', 'Subtract corresponding coordinates, then take the length of the difference vector.', s, { difference0, difference1, distance });
    if (normA === 0 || normB === 0) {
      add('cosine', 'Cosine unavailable: a zero vector has no direction', 'cosine unavailable when normA==0 or normB==0', 'Dot and distance remain defined. No cosine value is supplied; unavailable does not mean orthogonal.', { normA, normB }, { cosineAvailable: 0 });
    } else {
      const scaleA = Math.max(Math.abs(s.a0), Math.abs(s.a1)), scaleB = Math.max(Math.abs(s.b0), Math.abs(s.b1));
      const scaledA0 = finite(s.a0 / scaleA, 'scaledA0'), scaledA1 = finite(s.a1 / scaleA, 'scaledA1');
      const scaledB0 = finite(s.b0 / scaleB, 'scaledB0'), scaledB1 = finite(s.b1 / scaleB, 'scaledB1');
      const scaledNormA = finite(Math.hypot(scaledA0, scaledA1), 'scaledNormA'), scaledNormB = finite(Math.hypot(scaledB0, scaledB1), 'scaledNormB');
      const unitA0 = finite(scaledA0 / scaledNormA, 'unitA0'), unitA1 = finite(scaledA1 / scaledNormA, 'unitA1');
      const unitB0 = finite(scaledB0 / scaledNormB, 'unitB0'), unitB1 = finite(scaledB1 / scaledNormB, 'unitB1');
      const cosine = finite(finite(unitA0 * unitB0, 'normalized product0') + finite(unitA1 * unitB1, 'normalized product1'), 'cosine');
      add('cosine', 'Cosine of nonzero directions', 'scale=max(abs(coords)); scaled=coords/scale; unit=scaled/hypot(scaled); cosine=unitA0*unitB0+unitA1*unitB1', 'Scale before normalization: raw hypot may round severely for subnormal coordinates, and multiplying raw norms may underflow. Displayed dot and lengths retain their actual binary64 values; cosine uses these scaled unit components, without clipping or an angle API.', { normA, normB, scaleA, scaleB, scaledA0, scaledA1, scaledB0, scaledB1, scaledNormA, scaledNormB, unitA0, unitA1, unitB0, unitB1 }, { cosineAvailable: 1, cosine });
    }
    return { status: 'defined', outputs: { dot, distance, normA, normB, ...outputs }, steps, tensors: [
      tensor('A', [2], ['D'], [s.a0, s.a1], 'Actual first editable vector; components are projections onto these fixed axes.'),
      tensor('B', [2], ['D'], [s.b0, s.b1], 'Actual second editable vector; toy coordinates are not learned semantic evidence.'),
    ] };
  } catch (error) { return unavailable(error); }
}
