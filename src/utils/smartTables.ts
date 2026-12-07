export function parseCsv(text: string): string[][] | null {
  if (text.length > 200000) return null;
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false, closed = false;
  const push = () => { row.push(cell); cell = ''; closed = false; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i+1] === '"') { cell += '"'; i++; } else { quoted = false; closed = true; } } else cell += c; continue; }
    if (c === '"' && !cell && !closed) { quoted = true; continue; }
    if (c === ',') { push(); continue; }
    if (c === '\n' || c === '\r') { if (c === '\r' && text[i+1] === '\n') i++; push(); rows.push(row); row = []; continue; }
    if (closed || c === '"') return null;
    cell += c;
  }
  if (quoted) return null;
  if (row.length || cell || closed) { push(); rows.push(row); }
  const width = rows[0]?.length || 0;
  return rows.length >= 2 && width >= 2 && width <= 100 && rows.length <= 2000 && rows.every(r => r.length === width) ? rows : null;
}
export function parseJsonTable(text: string): string[][] | null {
  if (text.length > 200000) return null;
  try {
    const root = JSON.parse(text.trim().replace(/^\uFEFF/, ''));
    // Accept a direct array or an unambiguous nested collection; never repair invalid JSON.
    const candidates: Record<string, unknown>[][] = [];
    const visit = (value: unknown, depth: number) => {
      if (depth > 8 || candidates.length > 1 || !value || typeof value !== 'object') return;
      if (Array.isArray(value)) {
        if (value.length && value.length <= 2000 && value.every(x => x && typeof x === 'object' && !Array.isArray(x))) candidates.push(value);
        return;
      }
      for (const child of Object.values(value)) visit(child, depth + 1);
    };
    visit(root, 0);
    if (candidates.length !== 1) return null;
    const data = candidates[0];
    const keys = [...new Set(data.flatMap(x => Object.keys(x)))];
    if (!keys.length || keys.length > 100) return null;
    return [keys, ...data.map(x => keys.map(k => Object.hasOwn(x,k) ? typeof x[k] === 'string' ? x[k] as string : JSON.stringify(x[k]) : ''))];
  } catch { return null; }
}
