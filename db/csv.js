// Shared by db/generate-seed.js and the tests.

// Split one CSV line into fields, honoring "quoted, fields" and "" escapes (standard CSV).
export function parseCsvLine(line) {
  const fields = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { field += '"'; i++; } // "" inside quotes = one "
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === ',') { fields.push(field); field = ''; }
    else field += ch;
  }
  if (quoted) throw new Error(`unclosed quote in: ${line}`);
  fields.push(field);
  return fields;
}

// Read a game CSV into rows of { location, type, name, hint, verified }.
export function readGameCsv(text) {
  const [, ...lines] = text.trim().split(/\r?\n/);
  return lines.map((line) => {
    const [location, type, name, hint, verified] = parseCsvLine(line);
    return { location, type, name, hint, verified };
  });
}
