import { expect, it } from 'vitest';
import focusableMath from '../../../src/ui/focusable-math.mjs';
it('makes nested display math keyboard-scrollable while preserving inline math and MathML', () => {
  const mathml = { type: 'element', tagName: 'math', properties: {}, children: [{ type: 'text', value: 'x' }] };
  const display = { type: 'element', tagName: 'span', properties: { className: ['katex-display'] }, children: [mathml] };
  const inline = { type: 'element', tagName: 'span', properties: { className: ['katex'] }, children: [] };
  const tree = { type: 'root', children: [{ type: 'element', tagName: 'p', children: [display, inline] }] };
  focusableMath()(tree);
  expect(display.properties).toEqual({ className: ['katex-display'], tabIndex: 0 });
  expect(inline.properties).toEqual({ className: ['katex'] });
  expect(display.children[0]).toBe(mathml);
  expect(mathml.children[0].value).toBe('x');
});
