// Only successful defined DOM captures call this; the fixture owns the Map.
export async function admitDefinedCapture(
  receipts: Map<string, string>, wire: string,
  submit: (wire: string) => Promise<string>, assertCapture: (report: string) => void,
): Promise<void> {
  const report = receipts.get(wire) ?? await submit(wire);
  // Recheck the entire fresh capture even on a hit; never retain parsed records.
  assertCapture(report);
  receipts.set(wire, report);
}
