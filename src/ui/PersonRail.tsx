import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { Clock, Home, Plus, Search, Star } from "lucide-react";
import { shortName } from "../core/ancestry";
import { findPeople, matchedAka, type Person } from "../core/gedcom";
import { compareByListName } from "../core/listName";
import type { Lang } from "../core/texts";
import type { StringKey } from "./i18n";
import { PanelHead } from "./PanelHead";
import { PersonRow } from "./PersonRow";

type ListFilter = "all" | "fav" | "recent";

interface Props {
  people: Record<string, Person>;
  lang: Lang;
  /** the person shown in the detail */
  selectedId: string | null;
  favourites: ReadonlySet<string>;
  /** recently opened person IDs, newest first */
  recentIds: readonly string[];
  /** the home person of the open file, if set */
  homeId: string | null;
  /** when true (mobile read-only mode), hides the Add person button */
  readOnly?: boolean;
  onStar: (id: string) => void;
  /** bump to scroll the selected row into view */
  scrollKey: number;
  /** search text: name, place or year */
  query: string;
  onQuery: (query: string) => void;
  onSelect: (id: string) => void;
  /** adds a new person and opens the edit window for them */
  onAdd: () => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
}

/** Compact always-visible list of everybody: sex, name, years; search box and quick filter chips above it. */
export const PersonRail = forwardRef<HTMLInputElement, Props>(function PersonRail(
  { people, lang, selectedId, favourites, recentIds, homeId, readOnly, onStar, scrollKey, query, onQuery, onSelect, onAdd, t }, finderRef) {
  const list = useRef<HTMLUListElement>(null);
  const [filter, setFilter] = useState<ListFilter>("all");

  const recentPeople = useMemo(
    () => recentIds.map((id) => people[id]).filter((p): p is Person => !!p),
    [recentIds, people],
  );
  const favCount = useMemo(
    () => [...favourites].filter((id) => id in people).length,
    [favourites, people],
  );
  const homePerson = homeId ? people[homeId] : null;

  const sorted = useMemo(() => {
    const q = query.trim();
    if (filter === "recent") {
      if (!q) return recentPeople;
      const subset = Object.fromEntries(recentPeople.map((p) => [p.id, p]));
      const matched = new Set(findPeople(q, subset).map((p) => p.id));
      return recentPeople.filter((p) => matched.has(p.id));
    }
    const base = filter === "fav"
      ? Object.values(people).filter((p) => favourites.has(p.id))
      : Object.values(people);
    const found = q ? findPeople(q, Object.fromEntries(base.map((p) => [p.id, p]))) : base;
    return found.sort(compareByListName);
  }, [people, query, filter, favourites, recentPeople]);

  useEffect(() => {
    if (scrollKey) list.current?.querySelector("li.sel")?.scrollIntoView({ block: "nearest" });
  }, [scrollKey]);

  const emptyText = query.trim()
    ? t("noneFound")
    : filter === "fav" ? t("noFavourites")
      : filter === "recent" ? t("noRecent")
        : t("noneFound");

  return (
    <>
      <PanelHead title={t("ovPeople")}>
        {!readOnly && <div className="tools">
          <button type="button" className="icon-btn" onClick={onAdd} title={t("addPerson")} aria-label={t("addPerson")}>
            <Plus className="icon" aria-hidden="true" /></button>
        </div>}
      </PanelHead>
      <div className="finder">
        <Search className="icon" aria-hidden="true" />
        <input ref={finderRef} type="search" placeholder={t("search")} autoComplete="off" value={query}
               onChange={(e) => onQuery(e.target.value)}
               onKeyDown={(e) => { if (e.key === "Escape") onQuery(""); }} />
      </div>
      <div className="rail-filters" role="group" aria-label={t("ovPeople")}>
        <button type="button" className={`rail-chip${filter === "all" ? " on" : ""}`} aria-pressed={filter === "all"}
                onClick={() => setFilter("all")}>{t("filterAll")}</button>
        <button type="button" className={`rail-chip${filter === "fav" ? " on" : ""}`} aria-pressed={filter === "fav"}
                onClick={() => setFilter("fav")}>
          <Star className="icon-sm chip-star" aria-hidden="true" />
          <span>{t("filterFav")}</span>
          {favCount > 0 && <span className="chip-n">{favCount}</span>}
        </button>
        <button type="button" className={`rail-chip${filter === "recent" ? " on" : ""}`} aria-pressed={filter === "recent"}
                onClick={() => setFilter("recent")}>
          <Clock className="icon-sm" aria-hidden="true" />
          <span>{t("filterRecent")}</span>
          {recentPeople.length > 0 && <span className="chip-n">{recentPeople.length}</span>}
        </button>
        {homePerson && homeId && (
          <button type="button" className={`rail-chip rail-home${selectedId === homeId ? " on" : ""}`}
                  title={t("returnHome", { name: homePerson.name || "?" })}
                  onClick={() => onSelect(homeId)}>
            <Home className="icon-sm" aria-hidden="true" />
            <span>{shortName(homePerson)}</span>
          </button>
        )}
      </div>
      <ul className="rail panel-body" ref={list}>
        {sorted.map((p) => (
          <PersonRow key={p.id} person={p} lang={lang} selected={p.id === selectedId} favourite={favourites.has(p.id)}
                     aka={query.trim() ? matchedAka(query, p) || undefined : undefined}
                     onSelect={onSelect} onStar={onStar} t={t} />
        ))}
        {!sorted.length && <li className="none">{emptyText}</li>}
      </ul>
    </>
  );
});
