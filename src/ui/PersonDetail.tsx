import {
  Baby, Briefcase, ChevronDown, Church, Cross, Droplets, Flower2, Handshake, HeartHandshake, History, Heart, HeartCrack, Home, Pencil,
  StickyNote, Users, type LucideIcon,
} from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { applyEventLine, applyEventNode, applyFamily, applyPerson, dateInput, familyFields, parseDate, personFields, type EventFields, type PersonFields, type Suggestions } from "../core/edit";
import { associationsOf, type Association } from "../core/associations";
import { recordInfo } from "../core/info";
import { municipality } from "../core/places";
import { nameDetails } from "../core/names";
import { ageBetween, dateParts, formatAge, yearsBetween } from "../core/date";
import { eventMark, fmt, formatDate, weekdayTip, type ChartOptions } from "../core/format";
import { ancestry } from "../core/ancestry";
import { childOf, childrenOf, type GedNode, type GedcomData, type Person } from "../core/gedcom";
import { formatAgeLong, TEXTS, type Lang } from "../core/texts";
import { annotations, eventAnnotations, marriageAnnotations, mergeAnnotations, type Lookup } from "../core/sources";
import { timeline, type TimelineItem, type TimelineKind } from "../core/timeline";
import type { StringKey } from "./i18n";
import { dateHint, givenList, PLACES, RELIGIONS, surnameList, SuggestLists } from "./PersonEditor";
import { InlineName, InlineText } from "./Inline";
import { Row, Section } from "./Section";
import { NavArrows } from "./NavArrows";
import { EventSources, Linked } from "./Sources";

interface Props {
  data: GedcomData;
  id: string;
  /** the person's GEDCOM record, read the same way as the edit form reads it */
  record?: GedNode;
  /** the record behind an xref, for the sources and notes it points to */
  lookup: Lookup;
  /** the people whose ASSO lines name this person */
  inbound: Association[];
  /** the home person: the people on the way from them to this one are marked */
  homeId: string | null;
  lang: Lang;
  /** birth and death marks: symbols or abbreviations (the Settings choice) */
  labels: ChartOptions["labels"];
  onFocus: (id: string) => void;
  /** inline edits: the changed records, one undo step each */
  onChange: (changed: GedNode[]) => void;
  /** surnames and places in the file, offered while typing */
  suggest: Suggestions;
  /** opens the edit window */
  onEdit: () => void;
  /** opens a source of an event (its xref, or its text) in the Sources panel */
  onSource: (key: string) => void;
  /** back / forward arrows in the heading, given only on a narrow screen (else they are above the chart); undefined when there is none */
  onBack?: () => void;
  onForward?: () => void;
  /** when true (mobile read-only mode), disables inline editing and hides the Edit pencil button */
  readOnly?: boolean;
  /** back to the list of people, shown only on a narrow screen */
  t: (key: StringKey) => string;
}

/** one fact (employment, religion, …): a section with the common title and the value in the text column */
function Fact({ icon, label, children }: { icon: LucideIcon; label: string; children?: ReactNode }) {
  return <Section icon={icon} title={label}>{children}</Section>;
}

const DETAIL_KEYS = { cause: "detCause", address: "detAddress" } as const;

const ICONS: Record<TimelineKind, LucideIcon> = {
  birth: Baby, christening: Droplets, residence: Home, famEvent: Heart, marriage: Heart, child: Baby, death: Cross, burial: Flower2,
};

/** a residence tells its address on the date line, next to the date and place, like the birth tells its place */
const besideDate = (e: TimelineItem) => e.kind === "residence" && !!e.detail;

/** Facts and close family of one person, with their life as a timeline; relatives are links. */
export function PersonDetail({ data, id, record, lookup, inbound, homeId, lang, labels, onFocus, onChange, suggest, onEdit, onSource, onBack, onForward, readOnly, t }: Props) {
  const [siblingsOpen, setSiblingsOpen] = useState(false);
  const parentsRef = useRef<HTMLElement>(null);
  const familyRef = useRef<HTMLElement>(null);
  const p = data.people[id];
  const homeAncestors = useMemo(() => ancestry(data, homeId), [data, homeId]);
  const ancestorTitle = (personId: string) => {
    const generation = homeAncestors.generations.get(personId);
    if (!generation) return undefined;
    const sex = data.people[personId]?.sex;
    const key: StringKey = generation === 1
      ? sex === "F" ? "ancestorMother" : sex === "M" ? "ancestorFather" : "ancestorUnknown"
      : generation === 2
        ? sex === "F" ? "ancestorGrandmother" : sex === "M" ? "ancestorGrandfather" : "ancestorUnknown"
        : generation === 3
          ? sex === "F" ? "ancestorGreatGrandmother" : sex === "M" ? "ancestorGreatGrandfather" : "ancestorUnknown"
          : sex === "F" ? "ancestorNthGreatGrandmother" : sex === "M" ? "ancestorNthGreatGrandfather" : "ancestorUnknown";
    return t(key).replace("{n}", String(generation - 2));
  };
  const ancestorTooltip = (personId: string) => {
    const relationship = ancestorTitle(personId);
    const path = homeAncestors.paths.get(personId);
    if (!relationship || !path) return undefined;
    const line = (ancestorId: string) => {
      const person = data.people[ancestorId];
      const birthYear = person?.birth ? formatDate(person.birth.date, false, lang) : "";
      return `→ ${person?.name || "?"}${birthYear ? ` (${birthYear})` : ""}`;
    };
    return `${relationship}\n${path.map(line).join("\n")}`;
  };
  if (!p) return null;
  const f = record ? personFields(record) : null;
  /** an inline edit: the fields that changed, applied the same way as the form applies them */
  const change = (patch: Partial<PersonFields>) => {
    if (!record || !f) return;
    const next = applyPerson(record, f, { ...f, ...patch });
    if (next !== record) onChange([next]);
  };
  const live = !!record && !readOnly;
  /** a changed date or place of a timeline event, written to the record that holds the event */
  const changeEvent = (e: TimelineItem, patch: Partial<EventFields>) => {
    const before = { date: e.date, place: e.place };
    const after = { ...before, ...patch };
    if (e.kind === "birth" || e.kind === "christening" || e.kind === "death" || e.kind === "burial") {
      change({ [e.kind]: after });
    } else if (e.kind === "marriage") {
      const fam = lookup(e.key);
      if (!fam) return;
      const ff = familyFields(fam);
      const next = applyFamily(fam, ff, { ...ff, marriage: after });
      if (next !== fam) onChange([next]);
    } else if (e.node) {
      const owner = e.family ? lookup(e.family) : record;
      const next = owner && applyEventNode(owner, e.node, before, after);
      if (next && next !== owner) onChange([next]);
    }
  };
  /** whether the date and place of a timeline item can be edited here */
  const editable = (e: TimelineItem) => live && e.kind !== "child" && (e.kind === "marriage" ? !!lookup(e.key)
    : e.kind === "residence" || e.kind === "famEvent" ? !!e.node && (!e.family || !!lookup(e.family)) : true);
  /** a date as text; its tooltip is the weekday of an exact day */
  const dated = (stored: string) => {
    const tip = weekdayTip(stored, lang), text = formatDate(stored, true, lang);
    return tip ? <span title={tip}>{text}</span> : text;
  };
  /** a date shown as text that can be changed in place; `set` gets the new date as GEDCOM */
  const dateInline = (stored: string, set: (date: string) => void) => {
    const shown = dateInput(stored, lang);
    return <InlineText value={shown} label={t("date")} restTip={weekdayTip(stored, lang)} tip={t("dateHint")} hint={(typed) => dateHint(typed, shown, lang, t)} onCommit={(v) => { if (v !== shown) set(parseDate(v, lang).value); }}>
      {formatDate(stored, true, lang)}</InlineText>;
  };
  const placeInline = (stored: string, set: (place: string) => void) =>
    <InlineText value={stored} label={t("place")} list={PLACES} onCommit={(v) => { if (v !== stored) set(v); }}>
      {municipality(stored)}</InlineText>;
  const dateField = (e: TimelineItem) => dateInline(e.date, (date) => changeEvent(e, { date }));
  const placeField = (e: TimelineItem) => placeInline(e.place, (place) => changeEvent(e, { place }));
  /** the event line of a timeline item and the record it is in, for its sub-lines (AGE, CAUS, AGNC) */
  const eventLine = (e: TimelineItem): { owner: GedNode; node: GedNode } | null => {
    if (e.kind === "birth" || e.kind === "christening" || e.kind === "death" || e.kind === "burial") {
      const node = record && childOf(record, EVENT_TAG[e.kind]!);
      return record && node ? { owner: record, node } : null;
    }
    if (e.kind === "marriage") {
      const fam = lookup(e.key), node = fam && childOf(fam, "MARR");
      return fam && node ? { owner: fam, node } : null;
    }
    const owner = e.family ? lookup(e.family) : record;
    return owner && e.node ? { owner, node: e.node } : null;
  };
  /** date and place of a fact; with `set` (and an open detail) they can be changed in place */
  const when = (e: EventFields | null, set?: (patch: Partial<EventFields>) => void) => e && (e.date || e.place) ? <div className="fact-value">
    {e.date && <span>{live && set ? dateInline(e.date, (date) => set({ date })) : dated(e.date)}</span>}
    {e.place && <span className="place">{live && set ? placeInline(e.place, (place) => set({ place })) : municipality(e.place)}</span>}
  </div> : null;
  const years = (q: Person) => {
    const b = q.birth ? formatDate(q.birth.date, false, lang) : "";
    const d = q.death ? formatDate(q.death.date, false, lang) : "";
    return d ? `${b}–${d}` : b;
  };
  /** age at death shown after the years; "abt" / "cca" in front when a date is uncertain */
  const lifeAge = (() => {
    if (!p.birth?.date || !p.death?.date) return "";
    const age = ageBetween(p.birth.date, p.death.date);
    if (!age) return "";
    const uncertain = /\b(ABT|CAL|EST|BEF|AFT|BET|FROM|TO)\b/i.test(`${p.birth.date} ${p.death.date}`);
    const text = formatAgeLong(age, lang);
    return uncertain ? TEXTS[lang].qual.ABT.replace("{d}", text) : text;
  })();
  /** a reference to a person: name, optionally followed by birth year and municipality */
  const link = (pid: string | null, withDetails = true) => {
    const q = pid ? data.people[pid] : null;
    if (!q) return <span className="muted">?</span>;
    const year = withDetails && q.birth ? formatDate(q.birth.date, false, lang) : "";
    const place = withDetails && q.birth ? municipality(q.birth.place) : "";
    return <span className="person-ref">
      <button className="link person" type="button" title={ancestorTooltip(q.id)} onClick={() => onFocus(q.id)}>
        {homeAncestors.generations.has(q.id) ? <span className="ancestor">{q.name || "?"}</span> : (q.name || "?")}
        {(year || place) && <> (<span className="s-birt">{year}</span>{year && place && " "}<span className="s-place">{place}</span>)</>}
      </button>
    </span>;
  };

  const birthDate = f ? f.birth.date : p.birth?.date || "";
  const birthFam = p.famc.length ? data.families[p.famc[0]] : null;
  /** a spouse of the parents' marriage: given name and age on the wedding day, when known */
  const spouseAtWedding = (x: string | null | undefined) => {
    const q = x ? data.people[x] : null;
    if (!q) return null;
    const age = yearsBetween(q.birth?.date, birthFam?.marriage?.date);
    return <span className="person-ref">
      <button className="link person" type="button" onClick={() => onFocus(q.id)}>
        {q.given || q.name || "?"}{age !== null && ` (${age}${t("yearsShort")})`}
      </button>
    </span>;
  };
  const parents = birthFam ? [birthFam.husb, birthFam.wife].filter((x): x is string => !!x) : [];
  const siblings = birthFam ? birthFam.children.filter((cid) => cid !== id && cid in data.people) : [];
  const families = p.fams
    .map((fid) => {
      const fam = data.families[fid];
      if (!fam) return null;
      const spouseId = fam.husb === id ? fam.wife : fam.husb;
      const spouse = spouseId && spouseId in data.people ? spouseId : null;
      const kids = fam.children.filter((cid) => cid in data.people);
      return { id: fid, fam, spouse, kids };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  const allKids = families.flatMap((x) => x.kids);
  const totalKids = allKids.length;
  const sons = allKids.filter((cid) => data.people[cid]?.sex === "M").length;
  const daughters = allKids.filter((cid) => data.people[cid]?.sex === "F").length;
  const selfRelation = homeId && homeId !== id ? ancestorTitle(id) : undefined;
  const ownLife = timeline(data, id, f, record, lookup).filter((e) => e.kind !== "child");
  // the tag of the person's own line, or the marriage family, that a timeline item shows
  const EVENT_TAG: Partial<Record<TimelineKind, string>> = { birth: "BIRT", christening: "CHR", death: "DEAT", burial: "BURI" };
  const extras = (kind: TimelineKind, key: string, node?: GedNode) => {
    if (node) return annotations(node, lookup);
    if (kind === "marriage") { const fam = lookup(key); return fam ? marriageAnnotations(fam, lookup) : null; }
    const tag = EVENT_TAG[kind];
    return record && tag ? eventAnnotations(record, tag, lookup) : null;
  };
  /** a child's birth and christening sources, shown on the child row in the Marriages and children card */
  const childSources = (cid: string) => {
    const kid = lookup(cid);
    if (!kid) return null;
    const sources = mergeAnnotations(eventAnnotations(kid, "CHR", lookup), eventAnnotations(kid, "BIRT", lookup)).sources;
    return sources.length > 0 ? { sources, notes: [] } : null;
  };
  /** compact person row used for children and siblings: sex accent bar, name link, birth/death marks and optional parent age */
  const relativeRow = (pid: string, showParentAge: boolean) => {
    const q = data.people[pid];
    if (!q) return null;
    const bDate = q.birth?.date || "";
    const dDate = q.death ? q.death.date : null;
    const parentAge = showParentAge && birthDate && bDate ? ageBetween(birthDate, bDate) : null;
    const src = showParentAge ? childSources(pid) : null;
    const sexCls = q.sex === "M" || q.sex === "F" ? `fam-kid-${q.sex}` : "fam-kid-U";
    return <li key={pid} className={`fam-kid ${sexCls}`}>
      <div className="fam-kid-row">
        <span className="fam-kid-name">{link(pid, false)}</span>
        <span className="fam-kid-meta">
          <span>{eventMark("birt", labels, lang).trim()} {bDate ? dated(bDate) : <span className="muted">?</span>}</span>
          {dDate !== null && <span className="muted"> {eventMark("deat", labels, lang).trim()} {dDate ? dated(dDate) : "?"}</span>}
          {parentAge !== null && <span className="muted"> · {fmt(t("ageAt"), { n: formatAge(parentAge, TEXTS[lang].ageUnits) })}</span>}
        </span>
      </div>
      {src && <EventSources a={src} onSource={onSource} t={t} />}
    </li>;
  };
  const label = (kind: TimelineKind, dated: boolean, other: string | null, tag = "") => {
    const sex = other ? data.people[other]?.sex : "";
    switch (kind) {
      case "birth": return t("thBirth");
      case "christening": return t("christening");
      case "marriage": return t("marriage");
      case "child": return t(sex === "M" ? "childBornM" : sex === "F" ? "childBornF" : "childBorn");
      case "burial": return t("burial");
      case "residence": return t("residence");
      case "famEvent": return tag ? t(`ev${tag}` as StringKey) : t("event");
      case "death": return dated ? t("thDeath") : t(p.sex === "M" ? "deceasedM" : p.sex === "F" ? "deceasedF" : "deceased");
    }
  };
  const scrollTo = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: "smooth", block: "nearest" });

  return (
    <aside className="detail" aria-live="polite">
      <div className="detail-head">
        {(onBack || onForward) && <NavArrows onBack={onBack} onForward={onForward} t={t} />}
        <div className="detail-name">
        <h3><span className="detail-title">
          {live && f ? <InlineName key={`${id}|${f.given}|${f.surname}`} given={f.given} surname={f.surname} label={t("edit")}
                                   givenLabel={t("givenName")} surnameLabel={t("surname")} givens={givenList(f.sex)} surnames={surnameList(f.sex)}
                                   onCommit={(given, surname) => change({ given, surname })}><span className="name-text">{p.name || "?"}</span></InlineName>
            : <>{p.name || "?"}</>}</span>
        </h3>
        </div>
        {!readOnly && <div className="tools">
          <button type="button" className="icon-btn" onClick={onEdit} title={t("edit")} aria-label={t("edit")}>
            <Pencil className="icon" aria-hidden="true" /></button>
        </div>}
      </div>
      {live && <SuggestLists suggest={suggest} lang={lang} />}
      {(years(p) || lifeAge) && <p className="life">
        {years(p) && <span className="lifespan">{years(p)}</span>}
        {lifeAge && <span className="life-age"> · {lifeAge}</span>}</p>}
      {f && f.aliases.length > 0 && <div className="id">
        {/* other forms of the name, quietly under the years, one per line */}
        {f && f.aliases.map((a) => {
          const text = [a.given, a.surname].filter(Boolean).join(" ");
          return <div key={a.origin} className="aka" title={t("aka")}>{live ? <InlineName key={`${id}|${a.given}|${a.surname}`} given={a.given}
            surname={a.surname} label={t("aka")} givenLabel={t("givenName")} surnameLabel={t("surname")} givens={givenList(f.sex)} surnames={surnameList(f.sex)}
            onCommit={(given, surname) => change({ aliases: f.aliases.map((x) => (x === a ? { ...x, given, surname } : x)) })}>{text}</InlineName>
            : text}</div>;
        })}</div>}
      {selfRelation && <div className="detail-rel" title={ancestorTooltip(id)}>{selfRelation}</div>}
      {(families.length > 0 || totalKids > 0 || siblings.length > 0) && <div className="glance">
        {families.length > 0 && <button type="button" className="glance-chip" onClick={() => scrollTo(familyRef.current)}>
          {t("spouses")}: <strong>{families.length}</strong>
        </button>}
        {totalKids > 0 && <button type="button" className="glance-chip" onClick={() => scrollTo(familyRef.current)}>
          {t("children")}: <strong>{totalKids}</strong>
          {(sons > 0 || daughters > 0) && <span className="glance-sex">
            {sons > 0 && <span className="sex-M">{sons}♂</span>}
            {daughters > 0 && <span className="sex-F">{daughters}♀</span>}
          </span>}
        </button>}
        {siblings.length > 0 && <button type="button" className={`glance-chip${siblingsOpen ? " on" : ""}`}
          aria-expanded={parents.length > 0 ? siblingsOpen : true}
          onClick={() => {
            const next = !siblingsOpen;
            setSiblingsOpen(next);
            if (next) scrollTo(parentsRef.current);
          }}>
          {t("siblings")}: <strong>{siblings.length}</strong>
          {parents.length > 0 && <ChevronDown className={`icon-sm chev${siblingsOpen ? " open" : ""}`} aria-hidden="true" />}
        </button>}
      </div>}
      <div className="facts">
        {(() => {
          const names = record ? nameDetails(record) : null;
          
          return names && (names.parts.length > 0 || names.others.length > 0) && <div className="name-parts">
            {names.parts.map((n, i) => <div key={i}><span>{t("calledName")}:</span> {n.value}</div>)}
            {names.others.map((n, i) => <div key={`o${i}`}><span>{t("otherName")}{n.type ? ` (${n.type})` : ""}:</span> {n.name}</div>)}
          </div>;
        })()}
        {(parents.length > 0 || siblings.length > 0) && <Section sectionRef={parentsRef} icon={Users}
          title={parents.length > 0 ? t("parents") : t("siblings")} rows className={parents.length > 0 ? "timeline" : "family"}
          footer={siblings.length > 0 ? <div className={parents.length > 0 ? "fam-sibs" : "fam-sibs bare"}>
            {parents.length > 0 && <button type="button" className="sibs-toggle" aria-expanded={siblingsOpen}
              onClick={() => setSiblingsOpen((v) => !v)}>
              <span>{t("siblings")} ({siblings.length})</span>
              <ChevronDown className={`icon-sm chev${siblingsOpen ? " open" : ""}`} aria-hidden="true" />
            </button>}
            {(parents.length === 0 || siblingsOpen) && <ul className="fam-kids">
              {siblings.map((sid) => relativeRow(sid, false))}
            </ul>}
          </div> : undefined}>
          {parents.length > 0 ? <>
            {/* a small timeline: the parent born first, the other parent, the wedding last */}
            {[...parents].sort((x, y) => {
              const key = (pid: string) => { const d = dateParts(data.people[pid]?.birth?.date); return d ? d.y * 10000 + d.m * 100 + d.d : Infinity; };
              return key(x) === key(y) ? 0 : key(x) < key(y) ? -1 : 1;
            }).map((pid) => {
              const q = data.people[pid];
              return <Row key={pid} icon={Baby} tone={q?.sex ? `tl-birth tl-sex-${q.sex}` : "tl-birth"}>
                <div className="tl-date">
                  {q?.birth?.date && <span>{dated(q.birth.date)} · </span>}{link(pid, false)}</div>
                <div className="tl-what">{t(pid === birthFam?.husb ? "birthGroom" : "birthBride")}
                  {q?.birth?.place && <span> · {municipality(q.birth.place)}</span>}</div>
              </Row>;
            })}
            {birthFam?.marriage && (birthFam.marriage.date || birthFam.marriage.place) && <Row icon={Heart} tone="tl-marriage">
              <div className="tl-date">
                {birthFam.marriage.date && <span>{dated(birthFam.marriage.date)} · </span>}
                {spouseAtWedding(birthFam.husb)}
                {birthFam.husb && birthFam.wife && " & "}
                {spouseAtWedding(birthFam.wife)}</div>
              <div className="tl-what">{t("marriage")}
                {birthFam.marriage.place && <span> · {municipality(birthFam.marriage.place)}</span>}</div>
            </Row>}
          </> : undefined}
        </Section>}
        {families.length > 0 && <Section sectionRef={familyRef} icon={HeartHandshake} title={totalKids > 0 ? t("familyTitle") : t("spouses")}
          extra={families.length > 1 && totalKids > 0 ? String(totalKids) : undefined} rows className="family">
          {families.map(({ id: fid, fam, spouse, kids }) => {
            const MarrIcon = fam.divorced ? HeartCrack : Heart;
            const mDate = fam.marriage?.date || "";
            const mPlace = fam.marriage?.place ? municipality(fam.marriage.place) : "";
            return <div key={fid} className="fam-group">
              <div className="fam-head">
                <span className="row-icon"><MarrIcon className="icon" aria-hidden="true" /></span>
                <span className="fam-spouse">{spouse ? link(spouse, false) : <span className="muted">{t("spouseUnknown")}</span>}</span>
                {kids.length > 0 && <span className="fam-count" title={`${t("children")}: ${kids.length}`}>{kids.length}</span>}
              </div>
              {(mDate || mPlace || fam.divorced) && <div className="fam-meta">
                {mDate && <span>{dated(mDate)}</span>}
                {mPlace && <span className="place">{mDate ? " · " : ""}{mPlace}</span>}
                {fam.divorced && <span>{(mDate || mPlace) ? " · " : ""}{TEXTS[lang].divorced}</span>}
              </div>}
              {kids.length > 0 && <ul className="fam-kids">
                {kids.map((cid) => relativeRow(cid, true))}
              </ul>}
            </div>;
          })}
        </Section>}
        {ownLife.length > 0 && <Section icon={History} title={t("timeline")} rows className="timeline">
          {ownLife.map((e) => {
            const Icon = e.tag === "DIV" ? HeartCrack : ICONS[e.kind];
            const found = extras(e.kind, e.key, e.node);
            const src = found && found.sources.length > 0 ? found : null;
            return <Row key={e.key} icon={Icon} tone={`tl-${e.kind}`}>
              <div className={`tl-body${src ? " has-src" : ""}`}>
                {/* Line 1: when and who/where; line 2: what happened, age and extras. */}
                {e.date || e.other || e.place || besideDate(e) ? <div className="tl-date">
                  {e.other ? <>
                    {/* a line with a person: the date on the first line, the name on the second */}
                    <div>{e.date ? <span>{editable(e) ? dateField(e) : dated(e.date)}</span> : <span className="muted">?</span>}</div>
                    <div className="tl-kid">{link(e.other, false)}</div>
                  </> : <>
                    {e.date && <span>{editable(e) ? dateField(e) : dated(e.date)}</span>}
                    {e.place && <span className="muted">{e.date && " · "}{editable(e) ? placeField(e) : municipality(e.place)}</span>}
                    {besideDate(e) && <span className="muted">{(e.date || e.place) && " · "}{e.detail}</span>}
                  </>}
                </div> : null}
                <div className="tl-what">
                  {label(e.kind, !!e.date, e.other, e.tag)}
                  {e.age !== null && <span> · {fmt(t("ageAt"), { n: formatAge(e.age, TEXTS[lang].ageUnits) })}</span>}
                  {e.detail && !besideDate(e) && <> · {e.detail}</>}
                  {e.divorced && <span className="muted"> · {TEXTS[lang].divorced}</span>}
                </div>
                {e.details && <div className="tl-details">{e.details.map((d) => {
                  const line = live && d.key === "cause" ? eventLine(e) : null;
                  return <div key={d.key}><span>{t(DETAIL_KEYS[d.key])}:</span>{" "}
                    {line ? <InlineText value={d.value} label={t(DETAIL_KEYS[d.key])} onCommit={(v) => {
                      const next = applyEventLine(line.owner, line.node, "CAUS", d.value, v);
                      if (next !== line.owner) onChange([next]);
                    }}>{d.value}</InlineText> : d.value}</div>;
                })}</div>}
                {e.note && <div className="tl-details tl-note"><Linked text={e.note} /></div>}
                {src && <EventSources a={src} onSource={onSource} t={t} />}
              </div>
            </Row>;
          })}
        </Section>}
        {p.religion && <Fact icon={Church} label={t("religion")}><div className="fact-value">
          {live && f ? <InlineText value={f.religion} label={t("religion")} list={RELIGIONS}
                                   onCommit={(v) => { if (v.trim() !== f.religion) change({ religion: v }); }}>{p.religion}</InlineText>
            : p.religion}</div>
          {record && <EventSources a={eventAnnotations(record, "RELI", lookup)} onSource={onSource} t={t} />}</Fact>}
        {f && f.occupations.length > 0 && <Fact icon={Briefcase} label={t("occupation")}>
          {f.occupations.map((o) => <div key={o.origin}>
            <div className="fact-value">{live ? <InlineText value={o.value} label={t("occupation")}
              onCommit={(v) => { if (v.trim() !== o.value) change({ occupations: f.occupations.map((x) => (x === o ? { ...x, value: v } : x)) }); }}>
              {o.value}</InlineText> : o.value}</div>
            {when(o, (patch) => change({ occupations: f.occupations.map((x) => (x === o ? { ...x, ...patch } : x)) }))}
            {record && <EventSources a={annotations(childrenOf(record, "OCCU")[o.origin], lookup)} onSource={onSource} t={t} />}
          </div>)}
        </Fact>}
        {!f && p.occupation && <Fact icon={Briefcase} label={t("occupation")}>
          <div className="fact-value">{p.occupation}</div></Fact>}
        {(() => {
          const roleText = (r: string) => r === "godparent" ? t("roleGodparent") : r === "witness" ? t("roleWitness")
            : r ? r[0].toUpperCase() + r.slice(1) : t("associations");
          const rows = [...(record ? associationsOf(record) : []).map((a) => ({ ...a, inbound: false })),
                        ...inbound.map((a) => ({ ...a, inbound: true }))].filter((a) => a.id in data.people);
          return rows.length > 0 && <Fact icon={Handshake} label={t("associations")}>
            <ul>{rows.map((a, i) => <li key={i}>
              <span className="muted">{roleText(a.role)}{a.inbound ? ` ${t("assocFor")}` : ""}:</span> {link(a.id)}
            </li>)}</ul>
          </Fact>;
        })()}
        {f?.note && <Section icon={StickyNote} title={t("note")}><div className="note-text"><Linked text={f.note} /></div></Section>}
        {(() => {
          const info = record ? recordInfo(record) : [];
          const KEYS = { changed: "infoChanged", recordId: "infoRecordId", uid: "infoUid",
                         media: "infoMedia" } as const;
          return info.length > 0 && <details className="record-info">
            <summary>{t("recordInfo")}</summary>
            {info.map((l, i) => <div key={i}><span>{t(KEYS[l.key])}:</span> {l.value}</div>)}
          </details>;
        })()}
      </div>
    </aside>
  );
}

