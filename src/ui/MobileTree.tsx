import { ArrowUp, ChevronRight, Heart, HeartCrack, Home } from "lucide-react";
import { useMemo } from "react";
import { ancestry, shortName } from "../core/ancestry";
import { ageBetween } from "../core/date";
import { formatDate } from "../core/format";
import type { GedcomData, Person } from "../core/gedcom";
import { formatAgeLong, TEXTS, type Lang } from "../core/texts";
import type { StringKey } from "./i18n";
import { NavArrows } from "./NavArrows";

interface Props {
  data: GedcomData;
  id: string;
  homeId: string | null;
  lang: Lang;
  onFocus: (id: string) => void;
  onDetail: () => void;
  onBack?: () => void;
  onForward?: () => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
}

const sexClass = (p: Person | undefined) => (p?.sex === "M" ? "sex-M" : p?.sex === "F" ? "sex-F" : "sex-U");

const childCountOf = (data: GedcomData, pid: string): number => {
  const person = data.people[pid];
  if (!person) return 0;
  let total = 0;
  for (const fid of person.fams) {
    const fam = data.families[fid];
    if (fam) total += fam.children.filter((cid) => cid in data.people).length;
  }
  return total;
};

const hasParents = (data: GedcomData, pid: string): boolean => {
  const person = data.people[pid];
  if (!person || !person.famc.length) return false;
  const fam = data.families[person.famc[0]];
  return !!(fam && ((fam.husb && fam.husb in data.people) || (fam.wife && fam.wife in data.people)));
};

/** Compact 3-generation card tree for narrow screens: parents above, active person in the middle, children below. */
export function MobileTree({ data, id, homeId, lang, onFocus, onDetail, onBack, onForward, t }: Props) {
  const p = data.people[id];
  const homeAncestors = useMemo(() => ancestry(data, homeId), [data, homeId]);
  if (!p) return null;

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
    return t(key, { n: generation - 2 });
  };

  const years = (q: Person) => {
    const b = q.birth ? formatDate(q.birth.date, false, lang) : "";
    const d = q.death ? formatDate(q.death.date, false, lang) : "";
    return d ? `${b}–${d}` : b;
  };

  const lifeAge = (() => {
    if (!p.birth?.date || !p.death?.date) return "";
    const age = ageBetween(p.birth.date, p.death.date);
    if (!age) return "";
    const uncertain = /\b(ABT|CAL|EST|BEF|AFT|BET|FROM|TO)\b/i.test(`${p.birth.date} ${p.death.date}`);
    const text = formatAgeLong(age, lang);
    return uncertain ? TEXTS[lang].qual.ABT.replace("{d}", text) : text;
  })();

  const kidsWord = (n: number) => t(n === 1 ? "childOne" : n >= 2 && n <= 4 ? "childFew" : "childMany");

  const birthFam = p.famc.length ? data.families[p.famc[0]] : null;
  const parents = birthFam
    ? ([
      birthFam.husb && birthFam.husb in data.people ? { id: birthFam.husb, role: t("birthGroom") } : null,
      birthFam.wife && birthFam.wife in data.people ? { id: birthFam.wife, role: t("birthBride") } : null,
    ].filter((x): x is { id: string; role: string } => !!x))
    : [];
  const siblingsCount = birthFam ? birthFam.children.filter((cid) => cid !== id && cid in data.people).length : 0;

  const families = p.fams
    .map((fid) => {
      const fam = data.families[fid];
      if (!fam) return null;
      const spouseId = fam.husb === id ? fam.wife : fam.husb;
      const spouse = spouseId && spouseId in data.people ? data.people[spouseId] : null;
      const kids = fam.children.filter((cid) => cid in data.people);
      return { id: fid, fam, spouse, kids };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  const allKids = families.flatMap((x) => x.kids);
  const totalKids = allKids.length;
  const sons = allKids.filter((cid) => data.people[cid]?.sex === "M").length;
  const daughters = allKids.filter((cid) => data.people[cid]?.sex === "F").length;
  const selfRelation = homeId && homeId !== id ? ancestorTitle(id) : undefined;
  const homePerson = homeId ? data.people[homeId] : null;

  return (
    <section className="mtree" aria-label={t("treeTitle")}>
      <div className="mtree-head">
        <NavArrows onBack={onBack} onForward={onForward} t={t} />
        <h2>{t("treeTitle")}</h2>
        {homePerson && homeId && homeId !== id && (
          <button type="button" className="mtree-home" onClick={() => onFocus(homeId)}
            title={t("returnHome", { name: homePerson.name || "?" })}
            aria-label={t("returnHome", { name: homePerson.name || "?" })}>
            <Home className="icon-sm" aria-hidden="true" />
            <span>{shortName(homePerson)}</span>
          </button>
        )}
      </div>

      <div className="mtree-body">
        {/* Level 1: Parents */}
        <div className="mtree-level">
          <div className="mtree-label">{t("parents")}</div>
          {parents.length > 0 ? (
            <div className={`mtree-parents${parents.length === 1 ? " single" : ""}`}>
              {parents.map(({ id: pid, role }) => {
                const par = data.people[pid];
                const up = hasParents(data, pid);
                return (
                  <button key={pid} type="button" className={`mtree-card mtree-parent ${sexClass(par)}`} onClick={() => onFocus(pid)}>
                    <div className="mtree-card-top">
                      <span className="mtree-role">{role}</span>
                      {up && <ArrowUp className="icon-sm mtree-up" aria-hidden="true" />}
                    </div>
                    <div className={`mtree-name${homeAncestors.generations.has(pid) ? " ancestor" : ""}`}>{par.name || "?"}</div>
                    {years(par) && <div className="mtree-years">{years(par)}</div>}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mtree-empty">{t("noParents")}</div>
          )}
        </div>

        <div className="mtree-conn" aria-hidden="true" />

        {/* Level 2: Focus person */}
        <div className={`mtree-focus ${sexClass(p)}`}>
          <div className="mtree-focus-head">
            <div className="mtree-focus-title">
              {selfRelation && <div className="detail-rel">{selfRelation}</div>}
              <h3>{p.name || "?"}</h3>
              {(years(p) || lifeAge) && (
                <div className="mtree-years">
                  {years(p) && <strong>{years(p)}</strong>}
                  {lifeAge && <span> · {lifeAge}</span>}
                </div>
              )}
            </div>
            <button type="button" className="primary mtree-detail-btn" onClick={onDetail}>
              <span>{t("openDetail")}</span>
              <ChevronRight className="icon-sm" aria-hidden="true" />
            </button>
          </div>

          {(families.length > 0 || totalKids > 0 || siblingsCount > 0) && (
            <div className="mtree-stats">
              {families.length > 0 && <span className="mtree-stat">{t("spouses")}: <strong>{families.length}</strong></span>}
              {totalKids > 0 && (
                <span className="mtree-stat">
                  {t("children")}: <strong>{totalKids}</strong>
                  {(sons > 0 || daughters > 0) && (
                    <span className="glance-sex">
                      {sons > 0 && <span className="sex-M">{sons}♂</span>}
                      {daughters > 0 && <span className="sex-F">{daughters}♀</span>}
                    </span>
                  )}
                </span>
              )}
              {siblingsCount > 0 && <span className="mtree-stat">{t("siblings")}: <strong>{siblingsCount}</strong></span>}
            </div>
          )}

          {families.length > 0 && (
            <div className="mtree-spouses">
              {families.map(({ id: fid, fam, spouse }) => {
                const MarrIcon = fam.divorced ? HeartCrack : Heart;
                const mYear = fam.marriage?.date ? formatDate(fam.marriage.date, false, lang) : "";
                return (
                  <div key={fid} className="mtree-spouse-row">
                    <MarrIcon className="icon-sm fam-marr-icon" aria-hidden="true" />
                    {mYear && <span className="mtree-marr-year">{mYear}</span>}
                    {spouse ? (
                      <button type="button" className="link person mtree-spouse-link" onClick={() => onFocus(spouse.id)}>
                        {spouse.name || "?"}
                      </button>
                    ) : (
                      <span className="muted">{t("spouseUnknown")}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mtree-conn" aria-hidden="true" />

        {/* Level 3: Children */}
        <div className="mtree-level">
          <div className="mtree-label">
            {t("children")}{totalKids > 0 ? ` (${totalKids})` : ""}
          </div>
          {totalKids > 0 ? (
            <div className="mtree-children-groups">
              {families.filter((x) => x.kids.length > 0).map(({ id: fid, spouse, kids }) => (
                <div key={fid} className="mtree-child-group">
                  {families.length > 1 && (
                    <div className="mtree-subhead">
                      {t("withSpouse", { name: spouse?.name || t("spouseUnknown") })} ({kids.length})
                    </div>
                  )}
                  <div className="mtree-children">
                    {kids.map((cid) => {
                      const kid = data.people[cid];
                      const grandKids = childCountOf(data, cid);
                      return (
                        <button key={cid} type="button" className={`mtree-card mtree-child ${sexClass(kid)}`} onClick={() => onFocus(cid)}>
                          <div className="mtree-child-main">
                            <div className={`mtree-name${homeAncestors.generations.has(cid) ? " ancestor" : ""}`}>{kid.name || "?"}</div>
                            {years(kid) && <div className="mtree-years">{years(kid)}</div>}
                          </div>
                          <span className="mtree-child-next">
                            {grandKids > 0 && <span className="mtree-grand">{grandKids} {kidsWord(grandKids)}</span>}
                            <ChevronRight className="icon-sm" aria-hidden="true" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mtree-empty">{t("noChildren")}</div>
          )}
        </div>
      </div>
    </section>
  );
}
