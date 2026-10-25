// Display equations scroll independently, including with a keyboard in Safari.
export default function focusableMath() {
  return function visit(node) {
    if (node.type === 'element' && node.properties?.className?.includes('katex-display')) {
      node.properties.tabIndex = 0;
    }
    for (const child of node.children || []) visit(child);
  };
}
