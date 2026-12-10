import { Timeline, lerp, window01 } from '../../../ui/hero/timeline';
import { DAG_EDGES, adjointKey } from '../model/dag';
import { DEFAULT_IV07, deriveIV07 } from '../model/iv07';

type Edge = typeof DAG_EDGES[number];
export type EdgeId = Edge['id'];
export type Node = Edge['source'] | Edge['target'];
export const INPUTS = ['x', 'w', 'b', 'y'] as const;
export const ARRIVALS = ['r_q', 's_left', 's_right'] as const;
export const EDGES = DAG_EDGES;
export const EXPLORE_START: number = DEFAULT_IV07.w;
export const WEIGHT = { min: -.5, max: .75, step: .0625 };

export function reverseRow(w: number, b: number = DEFAULT_IV07.b) {
  const result = deriveIV07({ ...DEFAULT_IV07, w, b });
  if (result.status !== 'defined') throw new Error(result.reason);
  const o = result.outputs;
  return {
    values: o,
    adjoint: (node: Node) => o[adjointKey(node)],
    edges: Object.fromEntries(EDGES.map(({ id, target }) => [id, {
      from: o[adjointKey(target)], factor: o[`local_${id}`],
      contribution: o[`contribution_${id}`], before: o[`before_${id}`], after: o[`after_${id}`],
    }])) as Record<EdgeId, { from: number; factor: number; contribution: number; before: number; after: number }>,
  };
}
export const MAIN = reverseRow(EXPLORE_START);
export const FLAT = reverseRow(0, 0);
export const CANCEL = reverseRow(-.25);
const EXPLORE_MAX = reverseRow(WEIGHT.max);
export const MAX_PIPE_WIDTH = 16;

export const TL = new Timeline([
  { id: 'forward', label: 'Fill the graph', duration: 5, caption: 'Values travel forward. Each operation waits for its inputs, then stores a value.' },
  { id: 'guess', label: 'Predict', duration: 2, caption: 'Nudge q up a tiny bit. How many times bigger is the change in loss?' },
  { id: 'seed', label: 'Send it back', duration: 5, caption: 'Start with one unit of sensitivity at loss. Each pipe multiplies the returning pulse by its own rate of change.' },
  { id: 'collect', label: 'Add at q', duration: 6, caption: 'The square reads the same value twice, so it sends back two pulses. Watch all three arrivals add at the junction.' },
  { id: 'read', label: 'Pass on the sum', duration: 4, caption: 'Only after the last arrival does the total travel farther back. The two outgoing pulses stretch by different amounts.' },
  { id: 'flat', label: 'Flat square', duration: 4.5, caption: 'At zero, the square is flat. Its two backward contributions vanish, and the sum branch still sends a pulse.' },
  { id: 'cancel', label: 'Cancel out', duration: 5, caption: 'Opposite signs can cancel at the junction. Watch the two positive arrivals shrink the negative total to zero.' },
  { id: 'explore', label: 'Explore', duration: 2.5, caption: 'Change the weight. Follow the three returns into q, then see how the four input sensitivities respond.' },
] as const);
export const STOPS = TL.beats.map(beat => TL.end(beat.id));

// Simultaneous edges are independent. The three arrivals at q follow the chapter’s declared order.
const FORWARD: readonly (readonly EdgeId[])[] = [
  ['q_w', 'q_x'], ['r_q', 'r_b', 's_left', 's_right'], ['prediction_r', 'prediction_s'], ['error_prediction', 'error_y'], ['loss_error'],
];
const DOWNSTREAM: readonly (readonly EdgeId[])[] = [['loss_error'], ['error_prediction', 'error_y'], ['prediction_r', 'prediction_s'], ['r_b']];
const UPSTREAM: readonly EdgeId[] = ['q_x', 'q_w'];
const byEdge = <T>(fn: (edge: Edge) => T) => Object.fromEntries(EDGES.map(edge => [edge.id, fn(edge)])) as Record<EdgeId, T>;

export function reverseFrame(t: number, w = EXPLORE_START) {
  const { beat, p } = TL.locate(t), id = beat.id;
  const explorable = t >= TL.total;
  const guessable = id === 'guess' && p >= 1;
  const backward = t > TL.end('guess');
  const example = id === 'flat' ? FLAT : id === 'cancel' || (id === 'explore' && !explorable) ? CANCEL : explorable ? reverseRow(w) : MAIN;
  const arrival = id === 'flat' || id === 'cancel' ? window01(p, 0, .54) : window01(TL.progress('collect', t), 0, .88);
  const upstream = id === 'flat' || id === 'cancel' ? window01(p, .55, .7) : window01(TL.progress('read', t), 0, .45);
  const seed = window01(TL.progress('seed', t), .08, .84);
  const forward = byEdge(({ id }) => {
    const i = FORWARD.findIndex(group => group.includes(id));
    return window01(TL.progress('forward', t) * 5.6, i, i + .8);
  });
  const reverse = byEdge(({ id }) => {
    const i = DOWNSTREAM.findIndex(group => group.includes(id));
    if (i >= 0) return window01(seed * 4, i, i + .9);
    const j = ARRIVALS.findIndex(edge => edge === id);
    if (j >= 0) return window01(arrival * 3, j, j + .77);
    return UPSTREAM.includes(id) ? upstream : 0;
  });
  const atRest = id === 'guess' || (id === 'forward' && forward.loss_error === 1) ||
    (id === 'seed' && (seed === 0 || seed === 1)) || (id === 'collect' && arrival === 1) ||
    (id === 'read' && upstream === 1) || ((id === 'flat' || id === 'cancel') && upstream === 1) || id === 'explore';
  // The graph uses the model's accumulator before and after each arrival. Only the bar's morph is interpolated.
  const sum = ARRIVALS.reduce((current, edge, i) => {
    const k = window01(arrival * 3, i + .70, i + .98);
    const { before, after } = example.edges[edge];
    return k > 0 ? lerp(before, after, k) : current;
  }, 0);
  return {
    id, caption: beat.caption, guessable, explorable, backward, forward, reverse, sum, atRest,
    collected: arrival === 1,
    row: atRest ? example : null, picture: example,
    // Magnify the small held cases so their relative widths stay readable.
    pipeScale: explorable ? MAX_PIPE_WIDTH / EXPLORE_MAX.adjoint('w') : id === 'flat' ? 3 : example === CANCEL ? 8 : 1.15,
    sumScale: explorable ? EXPLORE_MAX.adjoint('q') : id === 'flat' ? 1 : example === CANCEL ? .25 : MAIN.adjoint('q'),
  };
}
