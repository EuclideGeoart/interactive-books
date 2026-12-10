// Lesson tables without an authored wrapper get the same named, keyboard-scrollable region.
const classOf = node => [node.properties?.className, node.attributes?.find(a => a.name === 'class' || a.name === 'className')?.value].flat().join(' ');
const textOf = node => node.type === 'text' ? node.value : /\bkatex-mathml\b/.test(classOf(node)) ? '' : (node.children || []).map(textOf).join('');

export default function scrollableTables() {
  return function transform(tree) {
    let heading = 'Lesson', count = 0;
    function visit(node) {
      if (/\btable-scroll\b/.test(classOf(node))) return;
      if (/^h[1-6]$/.test(node.tagName || '')) heading = textOf(node).replace(/\s+/g, ' ').trim() || heading;
      if (!node.children) return;
      node.children = node.children.map(child => {
        if ((child.tagName || child.name) !== 'table') { visit(child); return child; }
        return { type: 'element', tagName: 'div', properties: { className: ['table-scroll'], role: 'region', ariaLabel: `${heading}, table ${++count}`, tabIndex: 0 }, children: [child] };
      });
    }
    visit(tree);
  };
}
