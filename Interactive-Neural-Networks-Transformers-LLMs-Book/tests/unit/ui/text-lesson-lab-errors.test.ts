// SOURCE ONLY — component/hook execution and assertions are UNRUN.
import { expect, it, vi } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import TextLessonLab from '../../../src/parts/p09/TextLessonLab';
import { CapstoneFault } from '../../../src/parts/p15/model/capstone';
import { DEFAULT_IV66, deriveIV66 } from '../../../src/parts/p15/model/iv66';

// This boundary test needs synchronous initial hooks; it does not simulate edits or a browser.
vi.mock('preact/hooks', () => ({
  useState(initial: unknown) { return [typeof initial === 'function' ? initial() : initial, () => {}]; },
  useMemo(factory: () => unknown) { return factory(); },
}));
function nodes(value: unknown): Array<{ type: unknown; props: Record<string, unknown> }> {
  if (Array.isArray(value)) return value.flatMap(nodes);
  if (!value || typeof value !== 'object' || !('props' in value)) return [];
  const node = value as { type: unknown; props: Record<string, unknown> };
  return [node, ...nodes(node.props.children)];
}
function props(error: unknown) {
  return {
    id: 'boundary', title: 'Boundary fixture', initial: { x: 1 }, controls: [], textControls: [], intro: 'Boundary fixture.',
    derive: vi.fn(() => { throw error; }), exercises: vi.fn(() => []), projection: vi.fn(() => null),
  };
}
it('shows a known numerical fault and withholds calculations and questions — SOURCE ONLY, UNRUN', () => {
  const fixture = props(new NumericalFault('FULLY_MASKED_ROW', 'No eligible keys.'));
  const rendered = nodes(TextLessonLab(fixture));
  const alerts = rendered.filter(node => node.props.role === 'alert');
  expect(alerts.length).toBe(1); expect(alerts[0].props.children).toBe('FULLY_MASKED_ROW: No eligible keys.');
  expect(fixture.derive).toHaveBeenCalledTimes(1);
  expect(fixture.exercises).not.toHaveBeenCalled(); expect(fixture.projection).not.toHaveBeenCalled();
  expect(rendered.some(node => node.props.class === 'tensor-inspector')).toBe(false);
});
it('rethrows unexpected derive failures with their original identity — SOURCE ONLY, UNRUN', () => {
  for (const marker of [new Error('programmer sentinel'), new TypeError('native sentinel'), new RangeError('resource sentinel')]) {
    const fixture = props(marker);
    try { TextLessonLab(fixture); } catch (error) {
      expect(error).toBe(marker); expect(fixture.derive).toHaveBeenCalledTimes(1);
      expect(fixture.exercises).not.toHaveBeenCalled(); expect(fixture.projection).not.toHaveBeenCalled();
      continue;
    }
    throw new Error('Unexpected failures must not become numerical UNAVAILABLE records.');
  }
});

it('preserves every escaping numerical object when the chapter owns modeled fault admission — SOURCE ONLY, UNRUN', () => {
  class Subtype extends NumericalFault {}
  const unknown = new CapstoneFault('INVALID_INPUT', 'unknown code'); Object.assign(unknown, {code: 'UNKNOWN'});
  const malformed = new CapstoneFault('INVALID_INPUT', 'non-string message'); Object.defineProperty(malformed, 'message', {value: 0});
  for (const marker of [new NumericalFault('NONFINITE', 'Escaped kernel fault.'), new Subtype('INVALID_INPUT', 'Subtype'), unknown, malformed, new CapstoneFault('UNAVAILABLE', ''), new RangeError('resource sentinel')]) {
    const fixture = {...props(marker), catchNumericalFaults: false};
    try { TextLessonLab(fixture); } catch (error) {
      expect(error).toBe(marker); expect(fixture.derive).toHaveBeenCalledTimes(1);
      expect(fixture.exercises).not.toHaveBeenCalled(); expect(fixture.projection).not.toHaveBeenCalled(); continue;
    }
    throw new Error('The strict chapter boundary must preserve SAME escaping error.');
  }
});
it('renders a genuine IV66 modeled fault record with strict propagation enabled — SOURCE ONLY, UNRUN', () => {
  const fixture = {...props(null), catchNumericalFaults: false, derive: vi.fn(() => deriveIV66({...DEFAULT_IV66, text: ''}))};
  const rendered = nodes(TextLessonLab(fixture)), alerts = rendered.filter(node => node.props.role === 'alert');
  expect(alerts.length).toBe(1); expect(alerts[0].props.children).toBe('UNAVAILABLE: A nonempty prompt is required for the first observed row.');
  expect(fixture.derive).toHaveBeenCalledTimes(1); expect(fixture.exercises).not.toHaveBeenCalled(); expect(fixture.projection).not.toHaveBeenCalled();
  expect(rendered.some(node => node.props.class === 'tensor-inspector')).toBe(false);
});
