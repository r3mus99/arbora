import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { parseGedcom, readRecords } from "../core/gedcom";
import { STRINGS, type StringKey } from "./i18n";
import { MobileTree } from "./MobileTree";

const GED = `0 HEAD
0 @I1@ INDI
1 NAME Stefan /Kovac/
1 SEX M
1 BIRT
2 DATE 1846
1 FAMS @F0@
0 @I2@ INDI
1 NAME Katarina /Bielikova/
1 SEX F
1 BIRT
2 DATE 1850
1 FAMS @F0@
0 @I3@ INDI
1 NAME Jozef /Kovac/
1 SEX M
1 BIRT
2 DATE 1874
1 DEAT
2 DATE 1948
1 FAMC @F0@
1 FAMS @F1@
1 FAMS @F2@
0 @I4@ INDI
1 NAME Maria /Horvathova/
1 SEX F
1 FAMS @F1@
0 @I5@ INDI
1 NAME Zofia /Novakova/
1 SEX F
1 FAMS @F2@
0 @I6@ INDI
1 NAME Jan /Kovac/
1 SEX M
1 BIRT
2 DATE 1899
1 FAMC @F1@
1 FAMS @F3@
0 @I7@ INDI
1 NAME Anna /Kovacova/
1 SEX F
1 BIRT
2 DATE 1901
1 FAMC @F1@
0 @I8@ INDI
1 NAME Michal /Kovac/
1 SEX M
1 BIRT
2 DATE 1914
1 FAMC @F2@
0 @I9@ INDI
1 NAME Marek /Kovac/
1 SEX M
1 BIRT
2 DATE 1927
1 FAMC @F3@
0 @F0@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
0 @F1@ FAM
1 HUSB @I3@
1 WIFE @I4@
1 MARR
2 DATE 1898
1 CHIL @I6@
1 CHIL @I7@
0 @F2@ FAM
1 HUSB @I3@
1 WIFE @I5@
1 MARR
2 DATE 1913
1 CHIL @I8@
0 @F3@ FAM
1 HUSB @I6@
1 CHIL @I9@
0 TRLR
`;

const tSk = (key: StringKey, vars: Record<string, string | number> = {}) =>
  (STRINGS.sk[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));

describe("MobileTree", () => {
  test("renders parents, focus person with counts and spouses, and children grouped by marriage", () => {
    const data = readRecords(parseGedcom(GED));
    const html = renderToStaticMarkup(createElement(MobileTree, {
      data, id: "@I3@", homeId: "@I9@", lang: "sk",
      onFocus: () => {}, onDetail: () => {}, t: tSk,
    }));

    expect(html).toContain("Stefan Kovac");
    expect(html).toContain("Katarina Bielikova");
    expect(html).toContain("Dedko");
    expect(html).toContain("Jozef Kovac");
    expect(html).toContain("Manželstvá: <strong>2</strong>");
    expect(html).toContain("Deti: <strong>3</strong>");
    expect(html).toContain('class="sex-M">2♂</span>');
    expect(html).toContain('class="sex-F">1♀</span>');
    expect(html).toContain("s Maria Horvathova (2)");
    expect(html).toContain("s Zofia Novakova (1)");
    expect(html).toContain("1 dieťa");
    expect(html).toContain(">Marek</span>");
  });

  test("shows empty messages when a person has no parents or no children", () => {
    const data = readRecords(parseGedcom(GED));
    const html = renderToStaticMarkup(createElement(MobileTree, {
      data, id: "@I9@", homeId: "@I9@", lang: "sk",
      onFocus: () => {}, onDetail: () => {}, t: tSk,
    }));

    expect(html).toContain("Jan Kovac");
    expect(html).toContain("Žiadne zapísané deti.");
    expect(html).not.toContain("mtree-home");
  });
});
