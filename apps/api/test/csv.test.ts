import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "../src/lib/csv.js";

describe("csv", () => {
  it("quotes separators, quotes and line breaks", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("x\ny")).toBe('"x\ny"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(-3)).toBe("-3");
  });

  it("neutralises formulas", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("@cmd")).toBe("'@cmd");
  });

  it("adds a BOM and CRLF", () => {
    expect(toCsv(["a", "b"], [[1, true]])).toBe("\uFEFFa,b\r\n1,true\r\n");
  });
});
