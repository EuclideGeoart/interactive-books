/** Display rounding with the book's convention: "=" only when the shown digits are the stored value, otherwise "≈". */
export function shown(value: number, digits = 3): { sign: '=' | '≈'; text: string } {
  const rounded = Number(value.toFixed(digits));
  return { sign: Math.abs(rounded - value) < 1e-12 ? '=' : '≈', text: String(rounded === 0 ? 0 : rounded).replace('-', '−') };
}
