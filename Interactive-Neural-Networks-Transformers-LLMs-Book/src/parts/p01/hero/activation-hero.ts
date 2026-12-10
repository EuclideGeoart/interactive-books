import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV03, deriveIV03 } from '../model/iv03';

export const ACTIVATIONS = { tanh: 'Tanh', sigmoid: 'Sigmoid', relu: 'ReLU' } as const;
export type Activation = keyof typeof ACTIVATIONS;
export const INPUT = { min: -3, max: 3, step: .125 };
export interface Explore { activation: Activation; z: number }
export const EXPLORE_START: Explore = { activation: 'tanh', z: .875 };

export function activationRow(activation: Activation, z: number) {
  const result = deriveIV03({ ...DEFAULT_IV03, z });
  if (result.status !== 'defined') throw new Error(result.reason);
  return { activation, z, output: result.outputs[activation], slope: result.outputs[`${activation}Slope`], kink: activation === 'relu' && z === 0 };
}

// The paths and the moving dot both sample the chapter model over the same plot window.
const Z_LIMIT = 3.5;
export const CURVES = (Object.keys(ACTIVATIONS) as Activation[]).map(activation => ({
  activation,
  points: Array.from({ length: 113 }, (_, i) => activationRow(activation, lerp(-Z_LIMIT, Z_LIMIT, i / 112))),
}));
export const RIGHT = activationRow('tanh', INPUT.max);
export const TL = new Timeline([
  { id: 'curve', label: 'Follow the curve', duration: 4, caption: 'During training, a message travels back through the neuron to guide how much to change. The slope decides how much of that message gets through.' },
  { id: 'guess', label: 'Predict', duration: 2.5, caption: 'Imagine the dot far to the right. How much of the backward signal will get through?' },
  { id: 'slide', label: 'Into the tail', duration: 6, caption: 'Watch the dot climb as the little line flattens. Its slope sets how much of the backward signal gets through.' },
  { id: 'read', label: 'Read the signal', duration: 4, caption: 'The neuron’s output is high and the backward signal is tiny. A flat stretch of a squashing curve is called saturation.' },
  { id: 'compare', label: 'Same input', duration: 8, caption: 'Keep the input fixed and change the activation.' },
  { id: 'negative', label: 'Go left', duration: 4.5, caption: 'Move ReLU to the left. On the flat negative side, the backward signal disappears.' },
  { id: 'kink', label: 'The corner', duration: 4, caption: 'At the corner, the two sides meet with different slopes. The book’s backward rule uses zero there.' },
  { id: 'explore', label: 'Explore', duration: 2, caption: 'Choose an activation and move its input. Compare how high the dot sits with how much signal makes it through.' },
] as const);
export const SIGMOID_STOP = TL.start('compare') + 3;
export const STOPS = TL.beats.flatMap(({ id }) => id === 'compare' ? [SIGMOID_STOP, TL.end(id)] : [TL.end(id)]);

export function activationFrame(t: number, explore: Explore = EXPLORE_START) {
  const { beat, p } = TL.locate(t), id = beat.id;
  const explorable = t >= TL.total;
  let activation: Activation = 'tanh', z = 0, atRest = true, caption: string = beat.caption;
  if (id === 'curve') {
    z = lerp(-1.5, 0, ease(window01(p, 0, .7)));
    atRest = z === 0;
  }
  if (id === 'slide' || id === 'read') {
    z = lerp(0, INPUT.max, ease(window01(TL.progress('slide', t), 0, .85)));
    atRest = z === INPUT.max;
  }
  if (id === 'compare') {
    z = INPUT.max;
    activation = p < .5 ? 'sigmoid' : 'relu';
    caption = activation === 'sigmoid' ? 'At the same input, sigmoid also flattens. Its high output carries only a small backward signal.'
      : 'At the same input, ReLU is still climbing. Its straight slope lets the whole backward signal through.';
  }
  if (id === 'negative' || id === 'kink') {
    activation = 'relu';
    const end = id === 'negative' ? INPUT.min : 0;
    z = lerp(id === 'negative' ? INPUT.max : INPUT.min, end, ease(window01(p, 0, .66)));
    atRest = z === end;
  }
  if (id === 'explore') {
    activation = explorable ? explore.activation : 'relu';
    z = explorable ? explore.z : 0;
  }
  const picture = activationRow(activation, z);
  return { id, caption, atRest, explorable, guessable: id === 'guess' && p >= 1, picture, row: atRest ? picture : null };
}
