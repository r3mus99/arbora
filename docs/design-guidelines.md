# Design guidelines

This is the single reference for how Arbora looks. Every screen is built from the same few tokens and rules; when you
add a component, pick from here instead of inventing a number. The tokens live at the top of `src/ui/styles.css`:
change a token, never a literal value in a rule.

The code follows these rules since 1.20.0 (the top bar is part of the frame since 1.21.0); section 11 lists what is still left.

## 1. Layout

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ TOP BAR   Arbora · open file │ undo redo │ save GED · PDF · SVG │ language │
├──┬───────────────┬───────────────────────────────────────────┬───────────────┤
│R │ MINI-APP      │  MAIN COMPONENT                           │  PERSON       │
│A │ PANEL         │  tree view                                │  DETAIL       │
│I │ (1/3 wide or  │  (header row: Ancestors/Descendants,      │  (340px)      │
│L │ full width)   │   generations)                            │               │
└──┴───────────────┴───────────────────────────────────────────┴───────────────┘
```

- **Top bar** (the first row of the frame, `--head-h` high, one line under it across the frame; global, not about one person): app name, the open file, the home person (`.home-chip` after the file: one click sets the selected person as home; the house button right after it appears once a home person is set and goes to that person), undo / redo, save GED, save PDF, save SVG (tree poster),
  language. Order is fixed: identity, file, history, output, preferences. Anything that changes the whole document
  or the app belongs here.
- **Rail** (left, icon column): one icon per mini-app. Opens and closes the mini-app panel.
- **Mini-app panel**: opens next to the rail. Either a *side panel* (people list, sources and notes, settings: every one exactly
  `--panel-w` = 320px wide) or a *wide panel* (file check, later: people table, editor) that replaces the tree and
  detail and takes the full width right of the rail. Only one mini-app is open at a time.
- **Main component** (centre): the tree view. It is the only thing that is always there; it is never
  squeezed below a usable width, so a side panel is hidden before the tree is.
- **Detail** (right): the selected person, read-only timeline now, editing later. Hidden by a wide panel. The **edit window** (section 7) lies over the tree and the detail without closing them.
- The frame (top bar included) has **one fixed height** (the window minus a small margin and the footer). Panels never change it; their content
  scrolls inside. Columns are divided by 1px `--border` lines, not by cards or shadows.
- **Narrow screens** (up to 900px, phones and small tablets): one screen at a time across four bottom tabs (`.tabbar`, 62px, fixed at the bottom, 24px icon and 12px label; the active one is `--accent`): **Tree** (a 3-generation card mini-tree, `MobileTree.tsx`: parents above, focus person with counts and spouses in the middle, tap-to-focus children with grandchild counts below), **Person** (detail of the selected person), **People** (searchable list with All / Favourites / Recent / Home filter chips, also available on desktop), and **More** (`.more-page`: open another file, download GEDCOM, PDF, home person, dark mode, language).
  Browsing on narrow screens starts in **read-only mode** (`mobileReadOnly`, toggled by the `.mode-btn` Read / Edit button in the top bar) so taps in the detail do not trigger inline editing or the on-screen keyboard by mistake; the edit pencil and `+` Add person buttons appear once Edit mode is unlocked. The top bar shows the logo, a compact `.mobile-file` chip, the Read / Edit toggle, and Undo / Redo only while there is edit history. The tab bar is hidden while the edit window is open, and its footer is one row: Delete and Merge as icons only (the `lbl` text is hidden), no Cancel button (the X in the heading does the same), Save on the right.

## 2. Tokens

| Token | Value | Used for |
| --- | --- | --- |
| `--panel-w` | 320px | width of every side panel of the tool bar (list of people, sources and notes, settings); one value, never a width per panel |
| `--head-h` | 52px | header row of every panel (rail first icon, search box, chart switch, person name, wide panel title); one continuous line under them across the frame |
| `--ctl-h` | 36px | square icon buttons and rail icons only |
| `--field-h` | 30px | height of every text control: inputs, selects, textareas (minimum), text buttons, switches (same height, radius and 14px text for field, button and switch) |
| `--ctl-h-sm` | 28px (new) | the one smaller control height, only for controls inside a list row or a card (chips, inline inputs, row buttons) |
| `--icon` | 18px | icons in controls, headers, rail and top bar |
| `--icon-sm` | 14px (new) | icons inside text lines, chips, badges, links |
| `--radius` | 10px | corners of controls, inputs, switches, tree selection |
| `--radius-lg` | 10px (same as `--radius`) | corners of the frame, panels, dialogs, cards, tiles |
| `--radius-pill` | 10px | chips, count badges only (the same corners as everything else, no full pills) |
| `--pad` | 14px | side padding of a panel and gap between blocks inside it |
| `--star` | #c58a12 / #e0b04a dark | the favourite star, nothing else |
| `--gap` | 8px (new) | gap between controls in a row; 4px between icon buttons in a tool group |

No other radius, height or padding number is used for a control. Dialogs use `--radius-lg`.

## 3. Typography

- Content and controls: **14px**. Small print (section titles, labels, years, hints, badges): **12px**. Nothing else
  inside the app frame. Line height 1.5 for text, controls centre their text.
- Exceptions: the app name (Spectral 28px, top bar), the person name in the detail (Spectral 19px), the large
  numbers of the overview tiles (19px, 600). The welcome screen has its own larger scale.
- Fonts: the system font stack (SF Pro on Apple devices); Spectral only for the app name and names of people used as a heading; everything else is the system font.
- Weights: 400 body, 600 for emphasis (names in the tree, active switch, section titles, buttons that act). Never 700 + 650 mixes.
- Section titles and form labels: 12px, 600, uppercase, letter-spacing .04em, `--muted`.
- Numbers (years, counts, ages) use `font-variant-numeric: tabular-nums`.
- Italic is used for places only (tree, detail) and for aka names.

## 4. Colour

- Surfaces: `--bg` for the page, rail and inputs; `--panel` for panels, dialogs and cards. `--border` for every line.
- Text: `--text`, secondary `--muted`. Never `opacity` to dim text; use `--muted`.
- `--accent` is teal (`#0f766e` light, `#4fd1c5` dark; contrast 5.5 and 9.2 against the panel; its own colour, not part of the poster palette and different from birth green) and marks the active thing (open mini-app, chosen switch, selected person, links, primary button).
  `--accent-soft` is the hover and the "on" background.
- `--danger` for errors, `--warn` (new token, replaces the literal `#b7791f`) for warnings and badges.
- Event and sex colours are tokens too (`--c-birth`, `--c-marr`, `--c-death`, `--c-src`, `--sex-M`, `--sex-F`
  (new), and one token per event kind). They colour icons and dates only, never backgrounds or borders.
- A literal colour in a rule is a bug. Every colour has a dark-theme value.
- **One palette for screen, PDF and poster** (`src/core/palette.ts`, named colours): birth = Forest green `#1e6b44`
  (the poster leaves are variations of it), marriage (rings, year, children of the couple on the poster) = dark Gold `#946c00` (darker than a bright gold so it reads on white paper), death and branches = Chocolate `#4e2a1a`, places and secondary text = Stone grey
  `#62675f`. `--c-birth`, `--c-marr`, `--c-death` and `--muted` of the light theme repeat these values (`poster.test.ts` keeps them equal); the dark theme
  keeps lighter variants of the same hues. A new place where birth, death or places are coloured takes these, not a new shade.
- **Theme rule:** the theme follows the system (`prefers-color-scheme`) until the user chooses with the sun/moon icon
  button in the top bar, right next to the language menu. The choice is kept in `localStorage` (`arbora-options`, key
  `theme`) and then wins over the system. It is set as `data-theme` on `<html>`; the tokens live in `:root` (light),
  `:root:not([data-theme="light"])` inside the media query, and `:root[data-theme="dark"]`. New tokens need a value in
  all three places. The button shows the theme you would switch to; its tooltip says so (`themeDark`/`themeLight`).

## 5. Icons

- Library: lucide only, stroke icons, `aria-hidden` when decorative.
- Size: `--icon` 18px in controls and headers, `--icon-sm` 14px inline in text, chips and badges, 15px inside
  detail rows (`--d-icon-row`). The welcome drop zone icon (36px) is the only large one.
- Colour: `currentColor`; muted when idle, accent when active, event colour on timeline rows. An icon never
  has its own background circle.
- One meaning, one icon: Search = find a person, ShieldCheck / ShieldAlert = file check,
  SlidersHorizontal = settings (tool bar), FileDown = save GED, FileText = save PDF, Undo2 / Redo2 = history, X = close or remove,
  MapPin = place, Star = favourite person (the generic event in the timeline is CalendarDays). Do not reuse an icon for a different meaning (the old file-check wand and a shield
  must not be mixed).
- Icon-only buttons always have `title` (tooltip) and `aria-label` with the same text.
- A full date in the detail (day, month and year) has the weekday as its native `title` tooltip (`weekdayTip` in `core/format.ts`, language of the app); an editable date shows it instead of "Date". Years, months, "about" and ranges have none.

## 6. Controls

Text buttons and text fields are all `--field-h` high, `--radius`, 14px text, 1px `--border`, no shadows.

| Control | Rule |
| --- | --- |
| Icon button | `--ctl-h` square, no border and no fill at rest, `--muted` icon. Hover: `--accent-soft` background, `inherit` colour. On/active: `--accent-soft` + `--accent`. Disabled: 50% opacity, no hover. Used in top bar, rail, detail header. |
| Button | `--field-h`, 1px border, `--panel`. Hover: accent border. Disabled: 50% opacity. Padding `0 14px`. |
| Primary button | accent fill, `--accent-text`, 600. One per view at most (e.g. Apply in a dialog, Save in an editor). |
| Switch (segmented) | one component for Ancestors/Descendants, generations, sex choice in the editor (icons ♂ ♀ ? with a tooltip, the chosen one in the sex colour): border + `--radius`, 1px dividers, chosen segment `--accent-soft` + `--accent` + 600. |
| Input, select, textarea (edit window) | **Rows, not boxes:** every field of the edit window is a row, `min-height` 36px, the field's name in a fixed 104px column (`--lab-w`, 13px `--muted`, never uppercase; its source is the field's `data-cap`, so the placeholder is hidden), the value next to it, a 1px `--border` hairline between rows, no box and no underline. Hover tints the row (`--accent-soft` at 45%), focus fills it with `--accent-soft` and draws a 3px `--accent` bar on its left edge (`--danger` bar for a date that is not understood). A select has a small chevron at the right instead of the browser arrow; a switch row has the name left and the switch right; a text area is a taller row. Every new field in the edit window needs `data-cap` (or a first `span` for a select). "Details" is not a row: a small 12px `--muted` text with a chevron, left-aligned under the rows it belongs to. |
| Form fields outside the edit window (settings, merge) | The same rows: put the fields in a `.rows` container. A select is a row with its name in the left column; a state that turns on at once (show places) is a switch row (`label.check`, input before the name; the name starts with a capital by CSS); a field without a name column (pick a person, a spelling to find) is `label.pick` with `data-cap=""`, its placeholder stays visible and is its name. Checkboxes and radios in tables and lists keep the native control, always `accent-color: var(--accent)`; a radio next to a value in a table is a plain `label.opt`, never a box. |
| Search and filter fields (list, places, sources; `.finder`) | The same row look as the edit window: a bar the height of a head row with the magnifier or filter icon, no underline and no box; hover tints it (`--accent-soft` at 45%), focus fills it with `--accent-soft`, draws a 3px `--accent` bar on its left edge and turns the icon `--accent`. A multi-line textarea keeps a dashed box (`--radius`). |
| Checkbox / radio | 16px, `accent-color: var(--accent)`, label 14px. For a choice in a list or a table and for options of an output. |
| Switch (iOS style) | `.check` label with `role="switch"` in the edit window: 44×26px, `--accent` when on, label left, switch right. Only for a state of the person or marriage that is on or off (deceased, divorced); never for a setting or a row selection. |
| Chip / count badge | `--ctl-h-sm`, pill, 12px. Picked: accent border + `--accent-soft`. |
| Notification badge (`.badge`) | iOS-style counter on the corner of an icon or button in the top bar and rail: `--warn` pill, white 12px bold number, 17px high, 2px ring in `--bg`, pinned to the top-right corner (`top -4px, right -6px`) so it never changes the layout. Hidden at 0, "99+" above 99. Used for the number of problems (check) and of unsaved changes (GED save button); its tooltip text describes the number ("unsaved changes: 3"). |
| Tabs (vertical, in a wide panel) | rail-like rows: `--field-h`, `--radius`, active = `--accent-soft` + `--accent`. Count badge on the right (`--ctl-h-sm` pill, `--warn-soft`; grey at 0). |
| Link | `--accent`, underlined on hover only, except inside long free text (sources) where it is always underlined. A link that is a person's name is `--text`, 600, underlined on hover. Links to other sites open in a new tab with `rel="noopener noreferrer"`. A text-looking button (`button.link`) looks exactly like a link. |
| Inline edit (`.inline-value`) | In the detail, an editable value is plain text with only a faint dashed underline (`--border`, darker on hover) and a text cursor; no fill, no box. While editing, the field keeps the text's own font and size (no border, no padding, a 1px `--accent` underline, width of the text), so the line does not change size. A choice (sex) opens a small segmented-switch popover under the header that overlays instead of pushing content. Enter or leaving the field applies, Esc drops. One undo step per edit. A date shows how it is understood in a small `.inline-hint` under the field (same text as the edit window). Only short one-line values are edited inline; a note (several lines) is edited in the edit window only. |

States, in order of precedence: disabled > active/on > hover > rest. Focus ring is separate and always visible on keyboard focus.

## 6b. Structure and grid of the edit window

Every part of the edit window is built from the same four levels:

1. **Section** – a collapsible card (Name, Events, Occupation and facts, Family, Parents and associations, Other details). Sources and notes of a person are not in the detail; the sources and notes mini-app lists the whole file.
2. **Subsection** – a group inside a section with an icon title (`legend`, e.g. Birth, Marriage, Children, Sources). A title row is one centred flex row: icon, title, and at the right end text actions (`.head-act`, 12px accent, inside `.head-acts`), each with a small icon before its text (plus for add, magnifier for find, trash for delete, copy for copy). **Adding an item is never a title-row action any more: it is an "add row" (below).** Delete and copy stay text actions (icon + text, right-aligned in the title row of the group they belong to) — except where the same thing is an add row. **Add rows** (`.add-row`): everything that adds something is a muted row at the end of its group, with the same height as a field row, a `+` icon and a noun without the verb "Add" ("+ Source", "+ Christening", "+ Burial", "+ Residence", "+ Occupation", "+ Family", "+ Another name", "+ Person"). Where a person can be made or looked up the row is a pair (`.add-row.pair`): "+ New child" on the left, "Find" on the right. Delete family and Sort kids are rows of the same kind (trash / sort icon, no `+`). A row that needs saved data (Source, Delete family) is disabled with the tooltip "Save the changes first" while the form has unsaved changes.

**Delete** is always the trash can icon (`Trash2`), never an X; the X is only for closing windows. A **search field opened by "Find"** appears directly under the title row of its group and "Find" toggles it.

**Repeatable subsections:** the main sections are Person, Events and Family; a subsection that holds several items (Residences in Events, Marriage in Family) shows each item as an inset card (`.fam-card`: `--bg` on the `--panel` of the part, 1px `--border`, `--radius`, 12px padding) with a numbered title ("Residence 1", "Marriage 2"), so the items never merge; a single item stays without a card. Subsections with exactly one item (Birth, Death) never get a card. The add action of the subsection ("Add residence") stays in its title row.

**Row actions:** the title row of a group holds only "Add" (text, accent) and the trash at the far right. A shortcut that fills a field ("Copy from birth", "Copy from parents") is a small accent link inside the field row it fills, at its right end (`.row-act`).

**Inline form for a new person** (child, spouse, parent): an inset card (`.new-child`: `--bg` on the `--panel` of the part, 1px `--border`, `--radius`, 12px padding) with an icon title row, the fields and a Cancel / Add footer.
3. **Fields** – the values that are always shown.
4. **Optional fields** – a field that only some events have (a note) is a normal row that is always visible (the note of an event or a marriage); there are no hidden blocks behind a "Details" button. A switch (deceased, divorced) is a row of its own: the name in the label column, the switch in the value column.

Grid: a subsection is a grid with a 100px first column (dates, ages) and a flexible second column (place, cause); the three-field row (`.trio`) is `100px 1fr 1fr`, so Age sits under Date and Cause under Place. Name-like pairs (given name and surname, page and quality) are two equal columns. Do not position fields with margins; put them in a grid cell.

## 7. Panels, headers, lists

- Every panel starts with a header row: `--head-h`, `0 var(--pad)`, bottom border, title in the same font as the person's name in the detail (Spectral 19px 600; the chart bar has its "Family tree" title the same way) (or the control
  that lives there). No panel has a heading style of its own.
- **Tool panel titles use the `PanelHead` component** (`src/ui/PanelHead.tsx`): fixed at the top of the panel, it never
  scrolls (only the `.panel-body` below it does), exactly `--head-h` high, so its line runs level with the chart bar
  and the person detail header. Never write a title row, a title size or a sticky header of your own; the
  panel is `.panel-col` = `PanelHead` + `.panel-body`.
- Body padding `--pad`; blocks inside are separated by a 1px line with `--pad` above and below, not by margins alone.
- List rows (people, rankings): 14px, padding `3px 10px`, hover `--accent-soft`, selected = accent fill with
  `--accent-text`. Secondary text on the row is 12px `--muted`.
- Tiles / cards (overview, variant groups): `--radius-lg`, 1px border, `--bg` fill, padding `10px 12px`.
- Lists of records with a count line (sources, notes, places) are `.sp-list` rows: a 14px icon in `--c-src`, title 600, one 12px `--muted` line ("People: n · Events: m"); a click on a note opens the row and shows its people as links (`People` component), a second click closes it; a click on a source opens it in the source window (the row stays marked while it is open). Above the list sits the same search box (`.finder`) as the people list; it is the only filter the user sets (text). The one exception is the scope row under it: the source button of an event shows only that person's sources (`.sp-scope`: 12px `--accent` 600 "Sources of <name>" on `--accent-soft`, a × button clears it).
- The source window (`SourceWindow`) is built from collapsible parts like the person edit window, in two parts without headings or extra lines between them: the source itself (one Source part: Title, Author, Publication, then a Link row and a Note row for every address and note of the record, each with a trash button; "Add link" and "Add note" are text actions in the part header) and its citations (Citations: one "Citations" part where each citation is a block of field rows with a caption on the left (Person, Event, Link; Person is read-only in 600 and a click on the name selects that person in the detail on the right (`button.link.person`; a family shows both spouses, each one a link), Event is read-only, Link is the address written in that citation, an empty row when it has none), with a trash button at the right end of the Person row that removes the citation. There is no divider inside a block; one divider separates a citation from the next. Typing an address writes it into the citation's page line, clearing one takes it out. A part with an empty list shows only its header, with no divider and no space below.
- **Favourite star** (`--star`, always a filled glyph): the toggle is an icon button (`.star-btn`, `--ctl-h`, `aria-pressed`, `title` = `aria-label`, hover `--accent-soft`), in the people list (the detail header has no star any more); in a list row it is the `--ctl-h-sm` `.row-star` at the row's right end; where it only shows the state (the tree, after the name) it is a plain 14px `.star` icon. The star is on-screen only: it never reaches the PDF.
- **Person rows** (`PersonRow`, `.rail`): every list of people in the tool bar (People) uses this one row: sex dot, name, years and the row star, `--ctl-h-sm` high, so the lists never differ in spacing. A click on the selected person deselects it and closes the detail; the same click works on a name in the chart.
- **Notice strip** (`.notice`): a one-line message about something the app did on its own (e.g. restored unsaved edits) under the frame bar, `--warn-soft` / `--warn-text`, 13px; at the right at most one text button for the way back and a dismiss X (`icon-btn`, `title` = `aria-label`). It stays until dismissed or the situation ends; it is never a dialog.
- **Changes panel** (`ChangesPanel`, rail icon with a count badge, only while there are unsaved changes): `.sp-list` rows, one per record; the title is a link for a person, `--muted` 12px label for the changed field, old value struck through (`del`, `--muted`), new value in `--accent` 600 (`ins`) after an arrow.
- **Edit window** (`EditWindow`, opened by the pencil icon button in the detail header; small fields still edit inline in the detail): a window for editing one person that lies over the tree and the detail, right of the tool bar, which stays visible. It is one fixed width (`--edit-w`, 520px; never wider than the area it lies over), so the tree stays visible on the left (a 1px `--border` line between, no shadow); there is no second width. Build: `PanelHead` with the person's name (Spectral 19px) and the close X icon button, a scrolling `.panel-body` made of collapsible parts (`details.section.collapsible`, the title row is the `summary` with a chevron after the title), each a card (`--panel` fill, 1px `--border`, `--radius`) on the `--bg` of the window, 10px apart, ordered by how often they are edited, Person and Events always open at the start, every other part open when it already holds data and collapsed when it is empty (the same icons as the detail uses for the same things, kept in `editSections.ts`); the fields of a part sit in the text column (`.sec-fields`, 16px gap) and use the controls of section 6, and a fixed footer (`.edit-foot.stacked`): the "unsaved changes (n)" text on its own row, right-aligned, only while something changed; below it "Delete" (danger) and "Merge" on the left, a normal Cancel button and the one primary Save button on the right (Save is disabled while nothing changed). Esc, the X and Cancel close it; when something changed they ask `discard` first. It stays on its person while other people are shown and is hidden (not closed) while a wide tool panel is open. The title of a group inside a part (`legend`, the children label) starts with a 14px `--c-src` icon, the same icon the detail uses for it. A helper action of one field group, such as taking the christening date and place from the birth, is a small bare icon button (24px, accent-coloured icon without border or fill, tooltip and `aria-label` with the text) right after the group's title, never a text button of its own row. Where a date and a place stand side by side the date column is the narrow one (a fixed 100px), and of age, cause and agency the age is (80px). The rows of a list (`.item`) have no border or fill, only a 16px gap between them. **A text field or textarea has no label above it: its name is its `placeholder` and its `aria-label` (so a filled field shows only the value), and the tooltip carries the explanation. Selects keep the small label above, because they have no placeholder. A date, a place and a given name or surname, which are easily confused once filled, keep their name as a small 12px `--muted` caption (`data-cap` on the `label`, drawn by CSS) above the value as soon as the field is filled.** **A note of an event is always a visible row; nothing hides behind a "Details" button.** **Every field has a tooltip.** An explanation of a field is never shown as text under it; it is the `title` of the field or of the label around it, so it appears on hover and focus, and the visible labels stay short. A text field, select, checkbox or picker added to the edit window must get one (a `tip…` text, written in both languages (Slovak and English)) or the test `editorTips.test.ts` fails; `PersonPick` takes it as the required `tip` prop.
- **Source window** (`SourceWindow`): the one place where a source is edited, added or deleted. The "+" icon button in the head of the Sources panel opens it for a new source, and a click on a source row opens it for that source; both are disabled while the edit window of a person is open, so the two never lie over each other. It lies in the middle column in place of the tree (`.edit-layer.centre`), the person's detail stays at the right; opening another source with unsaved changes asks first. It is built like the edit window (same `edit-layer`, `PanelHead` with the source's title and the X, "Delete source" as a danger button at the left of the footer, collapsible parts with the same rows, fixed footer with the unsaved count, Cancel and the one primary Save), in four parts: Source (title with a magic-wand icon button at the right end of its row, which writes the title generated from a citation, preferring a citation of a concrete event; author, publication), Links, Notes and Citations. Links and notes are lists whose rows are a field and a trash icon; their "Add link" / "Add note" text actions sit at the right end of the part's header and open the part. "Citations" lists the people and events (a marriage or divorce shows both spouses) with a trash icon each, and its "Add" opens the inline card (`.new-child`) with a person finder, the event (person, birth, christening, death, burial, marriage, divorce, residence) and, for a marriage or divorce, the family. Nothing reaches the file before Save, and Save is one undo step; deleting asks first and says how many citations go with the source, and people and events stay. The person's edit window does not list sources at all.
- Empty state: one line of `--muted` text, centred in the panel.
- Dialogs: `--radius-lg`, header row as in a panel with a close X, footer with buttons on the right,
  backdrop dimmed; Esc and the X close it.
- Scrollbars are the thin global ones.

- **Settings panel** (`SettingsPanel`): one `.set-group` on the `--bg` panel body, no headings and no legend: every setting applies to the chart on the screen, the PDF and the SVG poster alike, so none says where it applies. Order: the Ancestors / Descendants switch (`.chart-switch.set-kind`), the generations (segmented 3 to 10 and "all", `.set-gens`, with a one-line `.set-hint` that the poster draws at most 10), then the numbering (it depends on the chart kind), labels, dates and the places checkbox. A choice of a few numbers is the segmented switch, not a select. A checkbox label is a short phrase; its explanation is the tooltip. The tree toolbar above the chart has no controls of its own, only `.chart-summary` ("Ancestors · 4 generations", `--radius-pill`, a sliders icon) which opens the Settings panel. Options that only make sense for a bigger poster (end the branch at a repeated person, corner lists: five generations or more) are hidden below that, and ignored there.
- **Tree poster**: not a mini-app. Its download is the SVG button in the top bar after GED and PDF (same `.icon-btn.save-btn`, a file-image icon, tooltip = title plus hint). Its few settings (generations, end branch at a repeated person, corner lists) are the last group of the settings panel; every click draws new branches.

### The relation bar

Under the chart sits one bar (`.relation-bar`, `RelationBar.tsx`): Back and Forward, the home person as a chip (a click returns to them),
for an ancestor of the home person the line from them down to the open person (short names, the open one in bold, a long line shows
`…` in the middle), and a small user button that makes the open person the home person. The home person is not set anywhere else on
the desktop layout. A narrow screen has no chart and keeps the old chip in the top bar.

## 7b. Motion

- **Motion** is short and only helps the eye follow what changed: a tool panel slides in from the left, the edit window and the wide tool panels from the right, the detail fades in when another person is chosen (`--motion`, .16 s, opacity and a few pixels of movement). Never animate the width of a column or the rows of the tree and the lists. Every animation uses `--motion`, and under `prefers-reduced-motion: reduce` the token is 0 and the animations are off. The busy spinner keeps turning, because it says "working".
- **No keyboard shortcuts**. Every action is a visible button; the browser keeps its own keys (Ctrl+Z in a text field, Ctrl+S, Ctrl+F).

## 8. Tree view and detail

- Tree rows are 24px with zebra tint; name 600, spouse `--muted`; event letters coloured with the event tokens; selection = accent fill on the name only.
- **Back / Forward** (`NavArrows`, `.nav-arrows`): two `.tools .icon-btn` (ChevronLeft, ChevronRight) at the left of the chart heading, before "Family tree"; they step through the people opened before, disabled (35% opacity) when there is none. On a narrow screen, where there is no chart, they sit at the left of the detail heading instead. A click on a relative opens a person and adds a step; going back and forward does not.
- Fold control: − only on hover, + always with the hidden count.
- Timeline rows: only the person's own life events (birth, christening, residences, marriages, divorces, death, burial). Line 1 is the date, then the place (the person or the address for a residence) separated by " · "; line 2 is what happened and the age. A residence puts its address on line 1 beside the date, never on line 2. The source count icon stays at the right.
- Glance header (`.detail-rel`, `.glance`): directly under the person's lifespan, shows the relationship badge to the home person when applicable and compact count chips (marriages, children with sex split, siblings) that jump to or toggle the matching card.
- Marriages & children card (`.section.family`): sits between Parents and Timeline; groups marriages by spouse with date/place and child count, and lists children as compact rows with a 2px sex-coloured left border, name link, birth/death dates, parent's age, and birth/christening sources. Siblings appear as a collapsible footer inside the Parents card (`.fam-sibs`).
- The sections of the detail are inset cards (`.facts > .section`: `--bg` fill on the `--panel`, 1px `--border`, `--radius-lg`, padding `10px 12px`, 10px apart), like the parts of the edit window; the icons that cut the timeline line use `--bg` too.
- Detail is built from `Section` and `Row` (`src/ui/Section.tsx`): section title 12px uppercase, icon column `--d-col`, one coloured icon per event. Detail layout tokens (`--d-icon`, `--d-icon-row`, `--d-col`, `--d-gap`, `--d-section-gap`) stay as documented in `styles.css`.

## 9. Adding a new mini-app

1. Add one icon button to the rail (`.toolbar`), in the order of use (find, check, then new ones). Pick a lucide icon that is not used yet; add a `title` + `aria-label`; a status badge uses `--warn`.
2. Decide the width: **side panel** (always `--panel-w` = 320px, never its own width, opens between rail and tree; the tree stays visible) if it works next to the tree, otherwise **wide panel** (full width right of the rail; tree and detail are hidden).
3. Build it as a component with a `PanelHead` (fixed, section 7) and a scrolling `.panel-body`; use only the controls from section 6.
4. State: `on` on the rail icon while open; clicking it again closes it; opening another mini-app closes this one.
5. Put new tokens in `:root` with a dark value; add a line to this document; strings go to `src/ui/i18n.ts` in both languages (Slovak and English).
6. Check light and dark theme, keyboard focus, and the tooltip text before opening a PR. Screenshots in a PR use the Habsburg sample and the English UI.

## 10. The welcome screen

The welcome screen is the same frame: the top bar (app name, language) and below it one centred column of at most 520px: the short description (14px, muted), the drop zone (dashed `--border`, `--radius-lg`, one 36px icon, accent on hover and while dragging), the privacy note (12px, muted) and a centred row of two regular buttons: "Start a new family tree" (`FilePlus` icon; opens a tree with one nameless person in the edit window, kept in the browser as `new-family-tree.ged`) and the sample. No other large type or colour is used.

When the browser holds a remembered file (IndexedDB, only in this browser; the app opens it at start), the welcome screen shows, above the drop zone, one row: a `primary` button "Continue with <name>" with the `History` icon and a `.icon-btn` with the `Trash2` icon (`title` = `aria-label` "Forget this file") that deletes the remembered file. The app name in the top bar is a button (`.home`, looks like the heading, accent on hover) that returns to this screen; it asks `discard` first when there are unsaved changes and keeps the remembered file.

## 11. Still open

- The language button shows a flag (flags are the only way to recognise a language); it follows the icon-button size and hover.
- Tooltips and `aria-label` of GED / PDF differ slightly (the tooltip carries the hint text).
- The overview tiles keep their 28–34px circular icons.
