import { Timeline, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV62, deriveIV62 } from '../model/iv62';

export const EXPLORE_START = { x: DEFAULT_IV62.x20, topK: DEFAULT_IV62.topK };
export const TOKEN_RANGE = { min: -2, max: 2, step: .25 };
export type Explore = { x: number; topK: number };
export const EXPERTS = [0, 1, 2] as const;
export const GUESSES = ['0 and 1', '0 and 2', '1 and 2'] as const;

// The chapter's r2 = −1 worksheet admits different pairs and then drops one route.
export function moeCase(explore: Explore = EXPLORE_START, capacity: number = DEFAULT_IV62.capacity) {
  const result = deriveIV62({ ...DEFAULT_IV62, r2: -1, x20: explore.x, topK: explore.topK, capacity });
  if (result.status !== 'defined') throw new Error(result.reason);
  const values = (suffix: string) => result.tensors.find(tensor => tensor.id === `moe_${suffix}`)!.values as number[];
  const X = values('X'), scores = values('Logits'), Y = values('Y'), selected = values('SelectedExperts');
  const accepted = values('TokenAccepted'), gates = values('Gates'), admitted = values('Admitted');
  const slots = values('Slots'), loads = values('Loads'), messages = values('GatedContributions');
  const { topK, experts, acceptedAssignments, droppedAssignments } = result.outputs;
  const dispatchSteps = result.steps.filter(step => step.id.startsWith('moe_dispatch_'));
  const tokens = EXPERTS.map(token => {
    const routes = Array.from({ length: topK }, (_, rank) => {
      const i = token * topK + rank, expert = selected[i], kept = admitted[i] === 1;
      const dispatch = result.steps.find(step => step.id === `moe_dispatch_${token}_${rank}`)!;
      return { expert, gate: gates[i], kept, countBefore: dispatch.inputs.countBefore,
        output: kept ? values(`t${token}_r${rank}_e${expert}_s${slots[i]}_PostGain`) : null,
        message: messages.slice(2 * i, 2 * i + 2) };
    });
    const occupied = EXPERTS.map(expert => dispatchSteps.filter(step => step.inputs.t <= token && step.inputs.expert === expert).at(-1)?.outputs.countAfter ?? 0);
    return { token, occupied, input: X.slice(2 * token, 2 * token + 2), scores: scores.slice(3 * token, 3 * token + 3),
      used: accepted[token], routes, output: Y.slice(2 * token, 2 * token + 2) };
  });
  return { tokens, experts, capacity, topK, loads, acceptedAssignments, droppedAssignments };
}
export const MAIN = moeCase();
export const ROOM = moeCase(EXPLORE_START, 3);
export const ANSWER = MAIN.tokens[0].routes.map(route => route.expert).join(' and ');

export const TL = new Timeline([
  { id: 'arrive', label: 'Score each expert', duration: 4, caption: 'A token reaches the router. The router gives every expert a score before any expert runs.' },
  { id: 'guess', label: 'Predict', duration: 2.5, caption: 'The router keeps the two highest scores. Which two experts will run for Token 0?' },
  { id: 'route', label: 'Send and add', duration: 5.5, caption: 'The router sends the token down both chosen paths. Each expert returns two numbers, and the join weights and adds the two returns.' },
  { id: 'read', label: 'Read the join', duration: 3.5, caption: 'Equal scores give these two experts equal weights. Pipe width shows how much weight each return gets at the join.' },
  { id: 'second', label: 'Next token', duration: 5, caption: 'A different token gets different scores and lights up a different pair. Each admitted token takes a slot in its expert.' },
  { id: 'full', label: 'Expert is full', duration: 6, caption: 'Earlier tokens filled Expert 2. The router drops this route, and the surviving route keeps its original weight.' },
  { id: 'room', label: 'Add a slot', duration: 4, caption: 'Give each expert one more slot. The scores stay the same, and both selected returns now reach the join.' },
  { id: 'explore', label: 'Explore', duration: 2.5, caption: 'Change Token 2 or how many experts the router keeps. Watch the scores and which experts actually run.' },
] as const);
export const STOPS = TL.beats.map(beat => TL.end(beat.id));

export function moeFrame(t: number, explore: Explore = EXPLORE_START) {
  const { beat, p } = TL.locate(t), id = beat.id;
  const explorable = t >= TL.total;
  const demo = explorable ? moeCase(explore) : id === 'room' || id === 'explore' ? ROOM : MAIN;
  const row = demo.tokens[id === 'second' ? 1 : id === 'full' || id === 'room' || id === 'explore' ? 2 : 0];
  const routing = id === 'route' || id === 'second' || id === 'full' || id === 'room';
  const intro = id === 'arrive' || id === 'second' || id === 'full';
  const arrive = intro ? window01(p, 0, .23) : 1;
  const score = intro ? window01(p, .23, .42) : 1;
  const routeTime = routing ? window01(p, intro ? .42 : 0, .78) : id === 'arrive' || id === 'guess' ? 0 : 1;
  const dispatch = window01(routeTime, 0, .46), compute = window01(routeTime, .46, .65), join = window01(routeTime, .65, 1);
  const atRest = routing ? join === 1 : score === 1;
  return { id, caption: beat.caption, demo, row, explorable, guessable: id === 'guess' && p === 1, atRest, arrive, score, dispatch, compute, join };
}
