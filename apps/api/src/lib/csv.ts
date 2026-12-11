// RFC 4180 CSV, opened safely by spreadsheets.

type Cell = string | number | boolean | null | undefined;

/** Cells starting like a formula are prefixed with `'` so a spreadsheet never runs them. */
const FORMULA = /^[=+\-@\t\r]/;

export function csvCell(value: Cell): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && FORMULA.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Header + rows, CRLF line endings, with a UTF-8 BOM so Excel reads accents. */
export function toCsv(header: string[], rows: Cell[][]): string {
  return `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
