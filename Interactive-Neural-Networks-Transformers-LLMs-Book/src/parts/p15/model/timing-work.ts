import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';

export interface ToyInspection {
  algorithm: string; rows: number;
  X: number[]; W1: number[]; W2: number[];
  affine1: number[]; hiddenLinear: number[]; hidden: number[];
  affine2: number[]; Y: number[]; checksumFolds: number[]; checksum: number;
  productsPerRow: number; additionsPerRow: number; reluPerRow: number;
}
export interface ToyWork { readonly rows: number; run(): number; inspect(): ToyInspection }

export function createToyWork(rows: number): ToyWork {
  if (typeof rows !== 'number' || !Number.isFinite(rows))
    throw new NumericalFault('NONFINITE', 'rows must be an actual finite number.');
  if (rows !== 1 && rows !== 3) throw new NumericalFault('INVALID_INPUT', 'rows must be exactly 1 or 3.');
  const X = new Float64Array(rows === 1 ? [1, 0] : [1, 0, 0, 1, 1, 1]);
  const W1 = new Float64Array([1, -1, 1, 1]), W2 = new Float64Array([1, 2, -1, 1]);
  const affine1 = new Float64Array(rows * 20), affine2 = new Float64Array(rows * 20);
  const hiddenLinear = new Float64Array(rows * 2), hidden = new Float64Array(rows * 2), Y = new Float64Array(rows * 2);
  const checksumFolds = new Float64Array(rows * 6);
  let completed = false, checksum = 0;
  function run(): number {
    completed = false;
    checksum = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        let sum = 0;
        for (let k = 0; k < 2; k++) {
          const left = X[2 * r + k], right = W1[2 * k + c];
          const product = left * right, previous = sum;
          sum = previous + product;
          const offset = ((r * 2 + c) * 2 + k) * 5;
          affine1[offset] = left; affine1[offset + 1] = right; affine1[offset + 2] = product;
          affine1[offset + 3] = previous; affine1[offset + 4] = sum;
        }
        hiddenLinear[2 * r + c] = sum;
        hidden[2 * r + c] = sum > 0 ? sum : 0;
      }
      for (let c = 0; c < 2; c++) {
        let sum = 0;
        for (let k = 0; k < 2; k++) {
          const left = hidden[2 * r + k], right = W2[2 * k + c];
          const product = left * right, previous = sum;
          sum = previous + product;
          const offset = ((r * 2 + c) * 2 + k) * 5;
          affine2[offset] = left; affine2[offset + 1] = right; affine2[offset + 2] = product;
          affine2[offset + 3] = previous; affine2[offset + 4] = sum;
        }
        Y[2 * r + c] = sum;
      }
      for (let c = 0; c < 2; c++) {
        const previous = checksum, value = Y[2 * r + c];
        checksum = previous + value;
        const offset = (2 * r + c) * 3;
        checksumFolds[offset] = previous; checksumFolds[offset + 1] = value; checksumFolds[offset + 2] = checksum;
      }
    }
    completed = true;
    return checksum;
  }
  function inspect(): ToyInspection {
    if (!completed) throw new NumericalFault('UNAVAILABLE', 'Toy evidence is unavailable before a completed run.');
    return snapshot({ algorithm: 'iv64-mlp-ordered-fold-v1', rows,
      X: Array.from(X), W1: Array.from(W1), W2: Array.from(W2),
      affine1: Array.from(affine1), hiddenLinear: Array.from(hiddenLinear), hidden: Array.from(hidden),
      affine2: Array.from(affine2), Y: Array.from(Y), checksumFolds: Array.from(checksumFolds), checksum,
      productsPerRow: 8, additionsPerRow: 8, reluPerRow: 2 });
  }
  return Object.freeze({ rows, run, inspect });
}
