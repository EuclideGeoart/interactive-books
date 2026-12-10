import { expect, it } from 'vitest';
import scrollableTables from '../../../src/ui/scrollable-tables.mjs';
const el = (tagName: string, children: any[] = [], properties: any = {}) => ({ type: 'element', tagName, properties, children });
it('gives bare lesson tables uniquely named scroll regions and leaves authored regions alone', () => {
  const first = el('table'), nested = el('table'), authored = el('table');
  const wrapper = { type: 'mdxJsxFlowElement', name: 'div', attributes: [{ type: 'mdxJsxAttribute', name: 'class', value: 'table-scroll' }], children: [authored] };
  const math = el('span', [el('span', [{ type: 'text', value: 'x' }], { className: ['katex-mathml'] }), el('span', [{ type: 'text', value: 'x' }], { className: ['katex-html'] })]);
  const tree: any = { type: 'root', children: [el('h2', [{ type: 'text', value: 'Shapes of ' }, math]), first, wrapper, el('details', [nested])] };
  scrollableTables()(tree);
  expect(tree.children[1]).toMatchObject({ tagName: 'div', properties: { className: ['table-scroll'], role: 'region', ariaLabel: 'Shapes of x, table 1', tabIndex: 0 } });
  expect(tree.children[1].children[0]).toBe(first);
  expect(tree.children[2]).toBe(wrapper); expect(wrapper.children).toEqual([authored]);
  expect(tree.children[3].children[0].properties.ariaLabel).toBe('Shapes of x, table 2');
  expect(tree.children[3].children[0].children[0]).toBe(nested);
});
