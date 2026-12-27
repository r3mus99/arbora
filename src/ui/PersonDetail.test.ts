import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { suggestions } from "../core/edit";
import { parseGedcom, readRecords } from "../core/gedcom";
import { STRINGS, type StringKey } from "./i18n";
import { formatAgeLong } from "../core/texts";
import { PersonDetail } from "./PersonDetail";

const GED = `0 HEAD
0 @I1@ INDI
1 NAME Alice /Sample/
1 SEX F
1 BIRT
2 DATE 1900
2 PLAC Brno, Czechia
1 FAMS @F1@
0 @I2@ INDI
1 NAME Bob /Sample/
1 SEX M
1 BIRT
2 DATE 1902
1 FAMS @F1@
0 @I3@ INDI
1 NAME Child /Sample/
1 BIRT
2 DATE 1920
1 FAMC @F1@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I1@
1 CHIL @I3@
1 MARR
2 DATE 1918
0 TRLR
`;

describe("person detail timeline", () => {
  test("shows marriage on the timeline and children grouped in the Marriages and children card", () => {
    const records = parseGedcom(GED);
    const data = readRecords(records);
    const recordOf = (xref: string) => records.find((r) => r.xref === xref);
    const html = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I1@", lookup: recordOf, inbound: [],
      homeId: null, lang: "en", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));

    expect(html).toContain('class="glance-chip">Marriages: <strong>1</strong></button>');
    expect(html).toContain('class="glance-chip">Children: <strong>1</strong></button>');
    expect(html).toContain('class="tl-date"><div><span>1918</span></div><div class="tl-kid"><span class="person-ref"><button class="link person" type="button">Bob Sample</button></span></div></div><div class="tl-what">Marriage<span> · at 18 y.</span></div>');
    expect(html).not.toContain("tl-child");
    expect(html).toContain("Marriages and children");
    expect(html).toContain('<span class="fam-kid-name"><span class="person-ref"><button class="link person" type="button">Child Sample</button></span></span><span class="fam-kid-meta"><span>* 1920</span><span class="muted"> · at 20 y.</span></span>');
  });

  test("parents: birth rows show date and name, then role and place; the wedding shows both spouses with ages", () => {
    const records = parseGedcom(GED);
    const data = readRecords(records);
    const html = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I3@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: null, lang: "en", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
    expect(html).toContain("<span>1900 · </span>");
    expect(html).toContain('<div class="tl-what">Mother<span> · Brno</span></div>');
    expect(html).toContain('<div class="tl-what">Father</div>');
    expect(html).toContain("Bob (16y)</button></span> &amp; <span class=\"person-ref\"><button class=\"link person\" type=\"button\">Alice (18y)</button>");
  });

  test("siblings are counted in the glance bar and listed in the Parents section", () => {
    const withSibling = GED.replace("1 CHIL @I3@\n", "1 CHIL @I3@\n1 CHIL @I4@\n").replace("0 TRLR", "0 @I4@ INDI\n1 NAME Sib /Sample/\n1 SEX M\n1 BIRT\n2 DATE 1922\n1 FAMC @F1@\n0 TRLR");
    const records = parseGedcom(withSibling);
    const data = readRecords(records);
    const html = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I3@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: null, lang: "en", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
    expect(html).toContain("Siblings: <strong>1</strong>");
    expect(html).toContain("<span>Siblings (1)</span>");
    const parentHtml = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I1@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: null, lang: "en", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
    expect(parentHtml).toContain('class="sex-M">1♂</span>');
  });

  test("the years are followed by the age at death, with ~ when a date is uncertain; no ID is shown", () => {
    const render = (ged: string) => {
      const records = parseGedcom(ged);
      return renderToStaticMarkup(createElement(PersonDetail, {
        data: readRecords(records), id: "@I1@", record: records.find((r) => r.xref === "@I1@"), lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
        homeId: null, lang: "en", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
        suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
        t: (key: StringKey) => STRINGS.en[key] ?? key,
      }));
    };
    const exact = render("0 HEAD\n0 @I1@ INDI\n1 NAME Alice /Sample/\n1 BIRT\n2 DATE 17 AUG 1887\n1 DEAT\n2 DATE 1 APR 1922\n");
    expect(exact).toContain('<span class="life-age"> · 34 years</span>');
    expect(exact).not.toContain('class="id"');
    expect(render("0 HEAD\n0 @I1@ INDI\n1 NAME Alice /Sample/\n1 BIRT\n2 DATE ABT 1518\n1 DEAT\n2 DATE 1564\n")).toContain("· abt 46 years");
    expect(render("0 HEAD\n0 @I1@ INDI\n1 NAME Alice /Sample/\n1 BIRT\n2 DATE 1575\n")).not.toContain("life-age");
    expect([1, 2, 5].map((n) => formatAgeLong({ n, unit: "y" }, "sk"))).toEqual(["1 rok", "2 roky", "5 rokov"]);
    expect(formatAgeLong({ n: 1, unit: "y" }, "en")).toBe("1 year");
    const aka = render("0 HEAD\n0 @I1@ INDI\n1 NAME Alice /Sample/\n1 NAME Ally /Sample/\n2 TYPE aka\n1 NAME Lisa /Other/\n2 TYPE aka\n");
    expect(aka.match(/class="aka"/g)?.length).toBe(2);
    expect(aka).not.toContain("aka Ally");
  });

  test("only direct ancestors of the home person are bold, and the open ancestor shows a relation badge", () => {
    const records = parseGedcom(GED);
    const data = readRecords(records);
    const html = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I1@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: "@I3@", lang: "en", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
    expect(html).toContain('class="detail-rel"');
    expect(html).toContain('>Mother</div>');
    expect(html).toContain('class="ancestor"');
    expect(html).toMatch(/title="Father(?:&#10;|\n)→ Bob Sample \(1902\)(?:&#10;|\n)→ Child Sample \(1920\)"/);
    expect(html).not.toContain("ancestor-relation");
    expect(html).toContain('class="link person" type="button">Child Sample</button>');
  });

  test("uses correct Slovak great-grandparent relationship numbering", () => {
    const records = parseGedcom(`0 HEAD
0 @I1@ INDI
1 NAME Home /Person/
1 SEX F
1 BIRT
2 DATE 2000
1 FAMC @F1@
0 @I2@ INDI
1 NAME Parent /Person/
1 SEX M
1 FAMS @F1@
1 FAMC @F2@
0 @I3@ INDI
1 NAME Grandparent /Person/
1 SEX F
1 FAMS @F2@
1 FAMC @F3@
0 @I4@ INDI
1 NAME Great-grandparent /Person/
1 SEX F
1 FAMS @F3@
1 FAMC @F4@
0 @I5@ INDI
1 NAME Ancestor /Person/
1 SEX M
1 FAMS @F4@
1 FAMC @F5@
0 @I6@ INDI
1 NAME Distant ancestor /Person/
1 SEX F
1 FAMS @F5@
0 @I7@ INDI
1 NAME Another ancestor /Person/
1 SEX F
1 FAMS @F4@
1 FAMC @F6@
0 @I9@ INDI
1 NAME More distant ancestor /Person/
1 SEX M
1 FAMS @F6@
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
0 @F2@ FAM
1 WIFE @I3@
1 CHIL @I2@
0 @F3@ FAM
1 HUSB @I4@
1 CHIL @I3@
0 @F4@ FAM
1 HUSB @I5@
1 WIFE @I7@
1 CHIL @I4@
0 @F5@ FAM
1 WIFE @I6@
1 CHIL @I5@
0 @F6@ FAM
1 HUSB @I9@
1 CHIL @I7@
0 TRLR
`);
    const data = readRecords(records);
    const html = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I5@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: "@I1@", lang: "sk", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.sk[key] ?? key,
    }));
    expect(html).toMatch(/title="Prababka(?:&#10;|\n)→ Great-grandparent Person(?:&#10;|\n)→ Grandparent Person(?:&#10;|\n)→ Parent Person(?:&#10;|\n)→ Home Person \(2000\)"/);
    const secondGreatGrandmotherHtml = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I9@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: "@I1@", lang: "sk", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.sk[key] ?? key,
    }));
    expect(secondGreatGrandmotherHtml).toMatch(/title="2\. prababka(?:&#10;|\n)→ Another ancestor Person(?:&#10;|\n)→ Great-grandparent Person(?:&#10;|\n)→ Grandparent Person(?:&#10;|\n)→ Parent Person(?:&#10;|\n)→ Home Person \(2000\)"/);
    const distantHtml = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I6@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: "@I1@", lang: "sk", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.sk[key] ?? key,
    }));
    expect(distantHtml).toMatch(/title="2\. pradedko(?:&#10;|\n)→ Ancestor Person(?:&#10;|\n)→ Great-grandparent Person(?:&#10;|\n)→ Grandparent Person(?:&#10;|\n)→ Parent Person(?:&#10;|\n)→ Home Person \(2000\)"/);
  });

  test("a full date has the weekday as its tooltip, a year has none", () => {
    const records = parseGedcom(GED.replace("2 DATE 1918", "2 DATE 3 MAR 1918"));
    const data = readRecords(records);
    const html = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I1@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: null, lang: "en", labels: "symbols" as const, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
    expect(html).toMatch(/title="Sunday, [^"]*1918"/);
    expect(html).not.toMatch(/title="[A-Z][a-z]+day, [^"]*1900"/);
  });
});

describe("children in the Marriages and children card", () => {
  const render = (childLines: string, labels: "symbols" | "abbr" = "symbols") => {
    const records = parseGedcom(GED.replace("1 BIRT\n2 DATE 1920\n", `1 BIRT\n2 DATE 1920\n${childLines}`));
    const data = readRecords(records);
    return renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I1@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: null, lang: "en", labels, onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
  };
  test("a child with a death date shows it muted after the birth", () => {
    expect(render("1 DEAT\n2 DATE 1925\n")).toContain('<span>* 1920</span><span class="muted"> † 1925</span>');
  });
  test("a death without a date shows a question mark; no death shows none", () => {
    expect(render("1 DEAT\n2 PLAC Brno\n")).toContain('<span class="muted"> † ?</span>');
    expect(render("")).not.toContain("†");
  });
  test("a child without dates shows a muted question mark beside the birth mark", () => {
    const records = parseGedcom(GED.replace("1 BIRT\n2 DATE 1920\n", ""));
    const data = readRecords(records);
    const bare = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I1@", lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: null, lang: "en", labels: "symbols", onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
    expect(bare).toContain('<span>* <span class="muted">?</span></span>');
    expect(bare).toContain('class="fam-kid-name"');
  });
  test("the marks follow the abbreviations setting", () => {
    expect(render("1 DEAT\n2 DATE 1925\n", "abbr")).toContain('<span>b. 1920</span><span class="muted"> d. 1925</span>');
  });

  test("readOnly disables inline editing and hides the edit button", () => {
    const records = parseGedcom(GED);
    const data = readRecords(records);
    const rec = records.find((r) => r.xref === "@I1@");
    const editableHtml = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I1@", record: rec, lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: null, lang: "en", labels: "symbols", onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {},
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
    const readOnlyHtml = renderToStaticMarkup(createElement(PersonDetail, {
      data, id: "@I1@", record: rec, lookup: (x: string) => records.find((r) => r.xref === x), inbound: [],
      homeId: null, lang: "en", labels: "symbols", onFocus: () => {}, onChange: () => {},
      suggest: suggestions(records), onEdit: () => {}, onSource: () => {}, readOnly: true,
      t: (key: StringKey) => STRINGS.en[key] ?? key,
    }));
    expect(editableHtml).toContain('class="inline-value"');
    expect(editableHtml).toContain('aria-label="Edit"');
    expect(readOnlyHtml).not.toContain('class="inline-value"');
    expect(readOnlyHtml).not.toContain('aria-label="Edit"');
  });
});
