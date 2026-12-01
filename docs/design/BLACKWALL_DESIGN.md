# Blackwall design system

The installed Android and Mac apps are the intended everyday interfaces. The hosted web view is a migration aid, not the destination for future interaction design. Carry the compact workspace language across both installed apps; the Mac interface still needs its own implementation.

## Native planner direction — Nov 3, 2026, owner approved

**Palette refinement:** keep the neutral charcoal surfaces (`#28292b` ground, `#303134` panel, `#3a3b3e` raised), but replace the brown/cream control palette with distinct Material hues. Primary actions use blue 800 `#1565c0`, selection borders blue 700 `#1976d2`, readable blue text blue 300 `#64b5f6`; orange 400 `#ffa726` and green 400 `#66bb6a` retain their own identities. Backgrounds are slightly cool neutral grey, without brown date-chip fills. Blue belongs to controls and content, not a tint over every background. References are the clear blue/teal/red/amber accents on [BCnD Labs](https://bcndlabs.dev/) and [Material UI colors](https://mui.com/material-ui/customization/color/), without reproducing the website palette exactly. The intended feel is a modern personal PDA informed by Palm Pilot, Windows 95, current touch interactions, and TaskForge, without literal retro decoration.

The original TaskForge screenshots are the visual reference for the Android planner: soft charcoal surfaces, rounded controls, open task rows, and clear color within task and calendar content. Selection and controls follow the palette above. The approved calendar mockup combines a timed calendar, agenda, daily log, and notes. This direction supersedes earlier native styling for these components; the responsive web layout is unchanged.

First implementation segment: navbar option B. A compact floating capsule contains Home, Planner, Learning, Projects, and More. Only the selected segment shows its label beside its icon. Tapping animates the inner selection pill; sliding is visual feedback, not a gesture. More opens a vertical icon-and-label menu above the bar without changing the current page. The menu draws additional pages from the shared destination registry and includes Settings. Outside tap and Android Back dismiss it. Content may scroll behind the capsule, with enough bottom clearance to scroll the last item above all persistent controls. Navigation hides while the keyboard is open and respects reduced motion.

Planner behavior approved alongside the navbar:

- Compact the planner search and filters into floating controls; inactive filters have quiet filled bubbles so text underneath does not clash. Tighten task rows, consider a one-pixel font reduction, and shrink the add button.
- Keep the calendar fixed above independently scrolling content. Dragging its divider adjusts its height; it stays at the chosen height until adjusted again. Planner settings controls the visibility, order, and displayed information of the sections below it.
- Each dated daily log can have up to three custom-named sections displayed as tabs. Sections are added explicitly with +, can be renamed or changed later, and never appear from a default or template. Morning, afternoon, and evening are examples, not automatic sections.
- Daily log has an inline textbox and one + in the heading's top right. Typing nonblank text reveals Save entry and the optional Save as Note control. Saving appends an individual entry to the selected day's list and clears the composer only after a successful save. Unsaved composers survive date and Planner tab changes; typing never saves an entry automatically. The + opens a compact Quick inserts menu containing Shipped, Learned, Blocked on, Tomorrow, and Add section. Prompts insert writing into the composer; no prompt buttons appear below it. Existing main and section text remains accessible as editable entries. Optional sections group entries within that day.
- The bottom navbar is 42dp tall and at most 300dp wide. Agenda rows use compact checkboxes and minimal vertical padding. Task/Event creation uses a small anchored menu; Planner settings is a content-sized popup beside its button, split into Sections and Display tabs.
- Agenda spacing is controlled by padding, not smaller text: each row has 2dp above and below its text block, and the parent agenda section has no extra bottom padding. Task titles remain 14sp. Android font padding is disabled for the title and metadata to keep the insets even.

Native refinements approved during emulator review: top tabs are Tasks, Calendar, Log, and Notes (no separate Focus tab). The calendar's Notes section is omitted unless an item on the selected day explicitly links to a note. Standalone events share the workspace's scheduled item fields with an optional `kind: "event"`; ordinary tasks without this field retain their behavior. Events appear in the calendar and agenda, have no completion action, and are omitted from task lists. The add button offers Task and Event.

Contextual modals follow TaskForge reference example 11: the default editor is content-sized, showing an editable title, a few property chips, a small details area, and linked-record context when present. More properties and the expand button reveal the full editor on demand. Do not show the entire form by default or reserve a large empty panel. Notes and task actions use centered rounded dialogs with the underlying page visible; Planner settings and creation menus anchor beside their triggers. The create popup and editor share one native modal host to avoid Android dismissal races when switching between them. Opening a modal, expanding quick add, or choosing a template never opens the on-screen keyboard; only a tap inside a text field does.

> **Planner update (Nov 2, 2026, owner approved).** The selected calendar/reflection canvas supersedes the older Planner geometry below: a wide calendar above side-by-side Notes and Daily log, with a full-height selected-task inspector on the right. The slim date-specific focus strip sits above the canvas. Calendar has Day/Week/Month views; unscheduled work remains reachable through Tasks (Today/Next/All/Done), without a permanent backlog column. Details and Reflection are tabs. Reflection begins with only “How did it go?”; + Add reflection item reveals optional difficulty, time spent, help, outcome, next time, learned, and blocker fields. Picklists accept free text too. Reflection keystrokes stage in the shared workspace outbox immediately. No field is mandatory and completing/reopening a task is independent of reflection. Explicit Add to daily log copies the reflection once and links the log; linked records open actual notes, task/calendar items, and dated logs. Existing external document links are retained. Separate schedule fields never change the due date. Existing timed tasks remain visible; all-day deadlines have a separate row. At narrower widths panels stack/reflow, with no changes to the shared shell or dedicated mobile pages. The visual reference is the owner's Nov 2 canvas outline combining Calendar Desk and the tabbed inspector.

> **Planner month view (Nov 2026 polish).** Month shows every week of the month (four to six rows) at natural height; the grid never scrolls inside the panel. Chips are one line with an ellipsis (full title in the tooltip and the inspector). A day shows up to three chips; with more, two chips and “+N more”, which opens that day in Day view. A chip shows a start time only when there is a real one: a scheduled time, or a due-date time before 23:45. Due-date times from 23:45 on (23:55, 23:59) mean end of day and show like a deadline, with a small flag instead of a time; the week view's All-day / Due row keeps its “Due:” wording. Today is a red ring on the date, the selected day is the red date pill on the selected fill (as in the header calendar). “Log” and completed counts are a quiet chip on the date row. The add button appears on hover/focus with a pointer and only on the selected day on touch, at 32px. Below a 560px Planner width, cells show the date and up to three dots (blue open, amber overdue, green done, then +N) and the selected day's items list under the grid with an add button.

> **Current direction (Nov 2026).** The owner set aside earlier style rules except the soft dark default. New work is designed reference-first: name the kit/template a panel follows, and show the panel beside that reference before building. Home's overview panels follow: Pull requests → Devias Kit "Our subscriptions" list (content per Port's developer-homepage guidance), This week → Microsoft Fluent 2 card + agenda, Repositories → Ant Design card with Statistic row and Tiny.Column table. Shared rules: 16px panel radius; a darker, compact title bar (`--bw-titlebar`) with the panel's icon tile in the far-left corner and decorative window squares on the right; 24px between panels and ~20px inside; flat Material tonal pills (bright text on ~16% fill, no outlines); panels sized by content. GitHub accounts are one token everywhere: the color + Material Symbol (`@material-symbols/svg-400`, curated set) chosen per GitHub connection in Settings → Connections, shown as a round avatar or a chip. Any number of GitHub connections is supported; each tracked repo can be assigned to one (else the first working connection reads it) via `GET /api/github/accounts`. Customization (prefs v5, per browser): Home is one ordered list of blocks (`src/lib/home-layout.ts`) with visibility and width (narrow = 1 column, wide = 2, full = row; phones stack), edited on Home (Customize: drag, arrows, width, hide, hidden shelf) or Settings → Dashboard; v4 slot layouts migrate in order. Appearance adds accent (`html[data-accent]`, brand/action color only; errors stay red), density (`html[data-density]`) and sidebar section renaming/hiding (`useNav`). Notes, tasks/coursework and courses can carry document links (label + web or app URL such as obsidian://) that open outside Blackwall; script/data URLs are rejected. Phone layout (Settings → Appearance, prefs `layoutMode`, default responsive): on phone-sized screens only, the mobile view swaps the rail for a bottom tab bar and renders mobile pages from `MOBILE_PAGES` (src/components/layout/mobile/mobile-shell.tsx), added one at a time; routes without one fall back to the responsive page. A crash inside the mobile view shows a "Switch to responsive layout" fallback, and `?layout=responsive` on any address resets the setting. Never change the responsive layout to suit the mobile view.

The running system is defined by `blackwall-admin/src/styles/theme.css` (palette and sizing) and `src/index.css` (base/component behavior) and the shared components in `src/components/common/`, `src/components/layout/` and `src/components/ui/`. The approved Option A concept sets the direction across the entire organizational dashboard: compact scale, readable hierarchy, connected context and purposeful spacing. It is a visual reference, not a feature or navigation specification. Blackwall keeps its existing modules, routes, data and integrations. Earlier Home C geometry and the fixed Home/Planner height contract have been retired with owner approval.

## Identity and themes

Dim is the default cool slate theme. Dark keeps the original near-black terminal hardware character. Both retain the red brand/action accent, mono breadcrumbs, small-caps labels and the red BW logo. Every major panel header is a window title bar, modeled on the bcndlabs.dev `preview.png` bar: a neutral raised strip (`--bw-titlebar`: Dim `#363c46`, Dark `#1f242e`) with a line below and two decorative window squares (outlined + filled) at the right. Below a 400px header width the squares are dropped instead of wrapping, and they are hidden in Settings. Titled content panels carry a category icon chip at the left, and that chip is the only place category color lives: Productivity blue `#4f9dff` (tasks, notes, calendar, daily log), Learning violet `#a57dff`, Projects pink `#f2649f`, GitHub cyan `#1fc8e0`, Website orange `#ff8a4d` (content, traffic, Cloudflare), Home and custom services neutral. The chip is a 20% wash with a 38% inset ring. Category hues stay clear of the green/amber/red status colors. Settings sections are not categories. Category colors can be disabled in Appearance; icons and labels remain. Other panels keep the `❯` prompt. Red accent colors are never small body text; use the readable light-red error tokens for error copy. White labels on primary red buttons meet AA.

| Role/token | Dim | Dark |
| --- | --- | --- |
| Ground `--bw-ground` | `#1f2228` | `#0b0e14` |
| Panel `--bw-panel` | `#2a2f37` | `#161a22` |
| Raised/hover `--bw-raised` | `#323842` | `#1c212b` |
| Selected `--bw-selected` | `#3a414c` | `#232935` |
| Input well `--bw-well` | `#1c1f25` | `#0f1218` |
| Static edge `--bw-edge` | `#343a44` | `#232a35` |
| Main separator `--bw-line` | `#373d47` | `#232934` |
| Secondary separator `--bw-line-soft` | `#30353e` | `#1c2129` |
| Control boundary `--bw-border` | `#444b57` | `#2a303c` |
| Accent `--bw-red` | `#c92a2a` | `#bc1515` |
| Primary text `--bw-text` | `#e7eaee` | `#e9ecf1` |
| Secondary `--bw-text-2` | `#c8cdd4` | `#c7cdd6` |
| Muted `--bw-muted` | `#aab1bc` | `#a3abb8` |
| Faint `--bw-faint` | `#99a1ad` | `#838c9a` |

Static Dim panels have one 1px edge and no shadow. Dark uses `1px 2px 2px 1px` borders, a light static shadow, and scanlines at alpha `.006`. Overlay elevation uses the separate `--bw-shadow-float` in both themes. Dim grid alpha is `.015`; Dark retains its grid. Appearance → Retro details disables the grid and scanlines. Motion respects reduced-motion preferences.

Keep the five surface tokens, but use fewer visible layers within a section. Softer decorative edges must never replace meaningful input boundaries or focus indicators. Use `text-ink` or `text-ink-2` on selected fills: faint text on selected fails AA in both themes. Dim faint on panel is 5.16:1, on raised 4.53:1, on selected 3.95:1; muted on selected is 4.77:1. Preserve text colors and body size when reducing framing.

## Typography, shape and density

Sans is the default interface font (system stack); Appearance can select Mono. JetBrains Mono remains for terminal prompts, breadcrumbs, code, repository names and keys. Space Grotesk supplies page titles and large values; Silkscreen is reserved for the BW mark. Page titles are 22px/700 from `lg`, 24px on intermediate screens and 20px on phones, with a 26px line height. Home retains its 24px desktop greeting. Body copy is typically 12–14px; small metadata is 10–11px. `.bw-label` is 10.5px/600 with `.07em` spacing and uppercase presentation.

Panels have 8px corners, controls generally 6–8px, and small square markers 1.5–2px. Keep 12px panel gaps and 12–14px content insets. Density describes content rather than forcing every row to one height:

| Density | Minimum height | Use |
| --- | --- | --- |
| Dense | 32px | Compact controls and one-line Planner rows |
| Regular | 40px | Ordinary lists and tables |
| Two-line | 48px or more | Title with metadata, coursework and activity rows |

Shared sizing is defined once in `src/styles/theme.css`; shadcn/Radix components consume the same roles. Regular buttons, inputs, selects, toolbar links and navigation child rows are 32px. Compact buttons/icons are 28px on desktop and 32px on touch layouts; large icons and major rail rows are 40px. Segmented tracks are 32px on desktop (26px tab plus track padding/border); phone tabs retain 32px hit areas. Panel headers use a 36px minimum and may wrap for actions or source labels. Controls use a 6px radius, panels 8px. Density roles are `--bw-row-dense` (32), `--bw-row-regular` (40), and `--bw-row-two-line` (48); long content may grow. Keep typography readable rather than reducing global body size or opacity.

## Responsive workspace grid

`WorkspaceGrid` and `GridItem` in `src/components/common/workspace-grid.tsx` replace page-specific maximum widths and arbitrary proportions. The outer region is a CSS query container: available widths below 560px use one column; 560px uses two; 848px uses three; 1136px uses four. These thresholds measure actual space after the sidebar, so expanding navigation reflows the page automatically. The shared workspace maximum is 1440px, with 12px gaps. `bw-card-grid` uses the same column thresholds for CMS, Media and Learning collections within their own region.

| Grid role | Behavior |
| --- | --- |
| `span={1\|2\|3\|4}` | Equal column units, clamped to the available columns |
| `span="full"` | Full grid width, for toolbars and summary bands |
| `rows={1}` | One 320px preview unit on multi-column layouts |
| `rows={2}` | Two units plus the 12px gutter: 652px |
| No row size | Content height, for full lists, collections, forms and editors |

Preview bodies scroll within their unit, and links open complete destinations. Phones use content height and a single column; no fixed row unit clips mobile content. Collection cards keep consistent widths and aligned rows while their text determines their height. A long editor retains a readable line length. Changing a role in the theme updates every consumer; do not add another page-specific width to approximate the same unit.

## Panel, section and control hierarchy

- **Major panel — `Panel` / `.bw-panel`:** one outer surface, a readable 13px semibold `title` with a small red `❯`, optional source badge, and right-aligned actions. Headers have a 36px minimum and grow for controls or wrapping. The original `tool`/`command` remains in the heading tooltip; callers without a title retain the mono prompt. Every panel has a generated heading ID for its accessible name, unless an explicit label is supplied. Body padding is caller-controlled; list rows carry their own insets.
- **Section:** a plain small-caps heading and related content within the shared surface. Avoid repeating prompts, shadows, filled wells and bottom rules for every subsection. Project repositories/drafts share one panel. Analytics top pages/referrers share one breakdown panel.
- **Control:** distinct input boundary, clear focus, hover and selected state. `SegmentedTabs` has a recessed track, selected fill without shadow and neutral counts. Track height is 32px desktop; phone tab buttons remain 32px. Arrow/Home/End keys select tabs.
- **Overlay — `.bw-float`:** calendar, notifications, dialogs and menus retain elevation and focus behavior. Unconnected Notifications is content-sized at 260px; populated feeds can use the available viewport height.
- **Empty content — `EmptyState`:** icon, title, optional hint and one action, with `py-4`. `roomy` uses left-aligned `py-5` first-use guidance. First-use project/course/repository surfaces use two grid columns; disconnected analytics/media surfaces also use two grid columns. `NoSignal` uses an explicit source badge, “Connection needed”, useful guidance and a connection action; it is distinct from empty local records.

Settings stays a modal capped at 960px, with a 208px desktop section menu, search and a phone section selector. Its cards have quiet 1px boundaries, no static shadow or bottom ledge, plain headers without another separator or repeated red prompt. Each `SettingRow` pairs a title/description and a control. Sidebar and content surfaces remain theme-aware.

## Header and navigation

The header and main content share a centered 1440px maximum width (`--bw-page-max`). The header is a quiet ground-level bar with one bottom separator; the rail also uses the ground surface with a soft right separator. `PageHeader` sends its title, badge, optional subtitle and actions to `usePageHead`; the app header owns the page's single h1. There are no duplicated in-page title blocks. Phone actions render in a row just below the app header. Breadcrumbs remain mono and provide links to parent destinations.

Search yields space to titles: at 768–1023px it is an icon; at 1024–1279px it is 160px on simple pages and an icon on pages with actions. Action pages get 160px search at 1280px, 220px from 1536px; simple pages get 220px from 1280px. The accessible search name and ⌘K shortcut remain available. Optional subtitles wait until 1536px, course status until 1280px. Global + New uses ghost styling on pages with actions so the page's primary action has clear priority.

The 60px icon rail remains the desktop default. The BW mark toggles the saved 220px full tree; Settings opens from the bottom gear. Rail flyouts work with hover and keyboard focus and overlay the page without moving it. Phones use a navigation sheet. Keep the current navigation: Home; Productivity (Planner, Projects, Learning, Activity insights); GitHub activity; Website (Posts & pages, Media library, Website traffic). Existing routes remain unchanged. `SectionNav` exposes the existing sibling destinations below the header in Productivity and CMS, including active state for detail routes. It uses real links, wraps on phones and does not create duplicate features or pages.

## Home overview and Planner workspace

Layout follows shadcn's `dashboard-01` block: equal KPI cards first, then content-sized sections; full width only for genuinely wide content. No surface has a fixed height. Cards in the same row share the tallest card's height, and long content scrolls inside a card (Home modules cap at 24rem from two columns up; phones use content height).

Home: four KPI cards (Open tasks, Coursework this week, Open pull requests, Visitors · 30 days), each linking to its page; external numbers keep their source badge and show a dash when unavailable. Then the four chosen modules as a bento in a 1/2/3-column container grid: positions 1 and 4 wide (two columns), 2 and 3 narrow, so rows fill as 2+1 and 1+2. A closing row holds Projects, Daily log and Linked services (each connection with its status pill; links to Settings → Connections). Customize dashboard and Settings → Dashboard choose and swap modules; the old Fit content / Equal height setting is retired.

The shared `WorkspaceGrid` row units (`rows={1|2}`) are ceilings (`max-height`), not fixed heights, and grid rows stretch so row-mates align.

Planner keeps its owner-approved arrangement and matches the rendered Ant Design reference's proportions (do not enlarge): content | 380px columns, 16px gap; the left card's title bar is the selected day with ‹ Today ›; inside it a 240px divided notes list beside "Due this day" and a daily log that starts at 10 rows and grows as you type; the card is as tall as the longer of the notes list and the log, capped at the bottom of the Tasks card (side by side), after which the notes list and the log scroll on their own; the calendar card holds year/month selects in its title bar and a six-week grid (outside days faded, 24px day pills across the full width, dots for log/due/overdue, arrow-key navigation); Tasks has one primary + Task, a full-width segmented filter and titles that wrap to two lines. Phones stack, calendar and Tasks first.

Ordinary dates are unfilled, day buttons stay 32px, and week gaps are 4px. A six-week month fits in the calendar unit without shrinking dates; its body can scroll if content or text settings need more space. The legacy shared `--bw-slot-h` and exact Home/Planner viewport-edge contract are retired; alignment now comes from shared column and row units.

## Title bars, header and settings (Nov 2026 review)

- A panel title bar holds only the category icon tile and the title (36px bar, 24px tile, 16px title). Subtitles, badges, counts, selectors and buttons go in one slim toolbar row under it. Floating cards (calendar, notifications, log) follow the same rule.
- The app header shows the page title with the section tabs under it; no breadcrumb, no "Saved on server" line. Detail pages get a back arrow. Save status is an icon in the rail above Settings (check / spinner / cross), in the header on phones.
- One red button per page, in the header. "+ New" is always quiet. Panel-level adds are icon buttons.
- Home uses masonry rows (4px units) so short panels don't leave holes; order is still yours.
- Settings is a normal settings menu: General · Appearance · Home · Sidebar · Notifications · Connections · Data & storage · Server & backups · Keyboard shortcuts · About. Groups are a small caption over compact rows (label + one-line description + control).
- Kept on purpose despite the review: the Planner calendar's 25px inset and Comfortable as the default density.

## Shared polish rules (Nov 2026 UI polish)

- **Panel footer:** every panel footer is `PanelFooter` (`src/components/common/panel.tsx`, `.bw-panel-footer` in theme.css): a full-width soft separator, the panel header height (36px), the panel inset, an optional muted note on the left and one `bw-action-link` (13px, 32px target) with an arrow icon on the right. No page-specific footer rows.
- **Inputs:** every text/search input uses the 6px control radius (`--bw-control-radius`), a visible control border (`border-rim`) and a visible focus ring; no borderless `outline-none` fields. Compact inputs and chips use `--bw-control-sm` (28px desktop, 32px touch), never a fixed `h-7`.
- **Content-sized placeholders:** the Planner inspector with nothing selected sizes to its hint (a selected task keeps the full-height column). The Planner daily log starts at about four lines and grows with its text up to 60vh.
- **Filters:** segmented filters in page toolbars are content-width (as on Projects), not stretched across the row.
- **Two-line titles:** coursework row titles wrap to two lines on word boundaries before an ellipsis.

## Mikoshi launcher

- Mikoshi is its own sidebar section in the homelab's phosphor green (#28b845), with tabs Launcher, Status (Uptime Kuma, next) and Storage (Nextcloud).
- Layout chosen by Blake: a row of big pinned tiles (Homarr-style) above compact grouped tiles (logo, name, what it is, port), Ant card-grid reference.
- Tiles are workspace records (`services`), synced across devices. Logos come from dashboard-icons (homarr-labs, Apache-2.0); the server fetches each once and keeps a copy (`/api/icons/<slug>`), so tiles keep logos offline. No logo → a Material icon in Mikoshi green.
- Any tile can use an uploaded logo instead (PNG/JPG/WebP/GIF scaled to 128px, or SVG; stored on the tile, shown only through <img>).
- Rows (default) or an icon grid, per browser (`launcherView`).
- Up/down comes from the Blackwall server checking each address every minute (`POST /api/services/status`): any HTTP answer counts as up, timeouts, connection errors and 5xx as down. Uptime Kuma replaces it once connected.
- Storage (Nextcloud) uses an app password over WebDAV through the server; deletes go to Nextcloud's trash; text files under 2 MB edit in place with etag conflict checks; office files open in Nextcloud.
- Status dots stay off until Uptime Kuma is connected; nothing pretends to know a service's state.

## Notifications

- The Blackwall server produces notifications (so pushes and emails arrive with Blackwall closed): service down/back (two failed checks in a row), backup failed/overdue, connection started failing, update available, GitHub review requested / CI failed / PR merged, a morning summary of due and overdue work, certification exam in 7 days and 1 day, scheduled post published/failed.
- First sight of anything is recorded quietly, so a restart never floods you.
- Channels per event (Settings → Notifications): Bell (the header feed), Phone (ntfy connection: server + topic + optional token) and Email (SMTP connection via nodemailer). Each event has defaults; your choices are stored on the server (`app_state`), along with the feed (last 200) and the engine's memory.
- The summary goes out at a chosen hour in a chosen time zone (defaults to the device's).

## Native panel kit and quick add (Nov 2026, owner approved)

The Android app reads as a compact pocket-PC tool, not a stock mobile app. Native screens share one kit in `mobile/src/native/kit/`; reuse it rather than adding page-specific widths, chips or charts.

- **Panels.** `WorkspaceSection` is a bordered panel with a darker title bar: a small icon tile in the page's hue (Productivity blue, Learning violet, Projects pink, Website orange), a mono uppercase title, a count, and an optional collapse chevron. `flush` removes the body padding so table rows run edge to edge.
- **Rows.** Lists are tables with a small column header (TITLE / DUE / TAG). The first tap selects a row (blue bar, highlighted fill, detail underneath); a second tap or "Open" opens the editor.
- **Property chips.** `PropChip` shows an optional darker KEY half over the value (Due, Time, Course, Focus, Source, Status…). Tones: date amber, overdue red, course violet, tag blue, project pink, status green, neutral grey. A property always says what it is.
- **Charts.** Rings, sparklines, mini bars, stacked bars, week bars (with the daily average), a streak strip and a 5-week heat grid, all from `kit/charts.tsx`. Numbers come from `kit/stats.ts`, which is pure and tested. Dates use the phone's local day.
- **Data honesty.** A chart appears only when the saved records can back it: a ring needs something to count, and project cards show no task progress because tasks are not linked to projects. Empty states say so plainly.
- **One look across pages.** Planner, Learning and Journal use the same pieces as Home: `Tabs` (`kit/Tabs.tsx`) for every tab bar, `WorkspaceSection` panels for every group of rows, `PropChip` for every property (Due, Time, Course, Type, Score…), blocky `Pill` filters and date blocks. Page-specific controls keep their content and behaviour. The Planner calendar grid and its resize handle keep their approved geometry; only the panels below it were restyled. The daily log is headed "Log" everywhere.
- **Navigation.** The floating pill sits left of the quick-add button (`nav/layout.ts`), so the two never overlap.
- **Quick add.** One round **+** at the bottom right, styled like the nav pill (panel fill, thin line, accent icon, the same height), replaces every screen's top-right **+**. Its menu is not tied to the open screen: Task, Event, Note, Learning item, Add reflection, Reflect on…, Project, Website draft, Site, Tool. Each opens the same editor its own screen uses, so saved records are identical. The one exception is the Planner, which tells quick add which day it is showing so a new task or event starts on that day. **Add reflection** opens the Learning reflection sheet to write one now; **Reflect on…** lets you search open tasks, events, learning items and finished work, then opens the same sheet linked to the pick. A reflection can link to a task alone (a task that is not part of a learning item).
- **Journal.** A day has three check-ins: Morning, Afternoon and Evening. Each is a full-width button that turns green with a check once saved, shows a one-line summary, and marks the current time of day with a NOW chip. The forms are taps, not typing: 1 to 5 scales (mood, energy, sleep, focus, stress, how the day went), pick-one lists (top priority from today's open tasks, pace, main thing done), and tick lists (plan, what slowed me down, what I did, gratitude). The only typing is one optional line. Answers are saved as readable lines (`Mood: 4/5`, `Plan: Learning, Exercise`) under their own id (`journal-daily-<day>-<slot>`), so the web and Mac apps can show them. A check-in saved before slots existed appears as one "Earlier check-in" row and stays editable. Weekly, Monthly and Yearly keep one written review each. For typing at any time there is the **Log** panel (the daily log, headed "Log" here). The Daily tab has one date navigator, then Check-ins, then Log.
- **Planner tabs** are Tasks and Calendar. The old Planner Notes tab is gone; Notes has its own page, and the calendar still lists notes linked to the selected day.
- Buttons inside a page that add something specific to that page (a course's "+ Add" for typed work, "+ Task" / "+ Session" in Learning Today, a draft for one site) stay where they are.

## Learning

- Learning is general learning, not only school. Five kinds share one record type (`Course` with `kind`): Course, Certification, Self-paced, Skill, Reading. Older records with no kind are courses.
- Each kind relabels the shared fields (instructor → vendor, platform or author; end date → exam date, target finish or finished on) and its item types (a certification's milestones are exam domains, its exams are practice tests with a score).
- Every item is still a task, so it shows in Tasks, the Planner calendar and Upcoming. Certification exam dates show in Upcoming as their own rows.
- Each kind has one flat Material hue (`[data-category="kind-*"]`): Course blue, Certification green, Self-paced teal, Skill violet, Reading orange. Cards show the kind's own progress: done count, domain ring + best practice score, sections, resources + milestones, pages.
- No study-session log or study-hours stat yet (held by Blake's choice). If school ever needs more than this, it moves to its own Academics section rather than growing here.

## Data honesty and content patterns

Every external feed retains a readable `SourceBadge`: Connected, Sample data, Not connected, Error or Loading. Connected means a successful fetch, not ongoing monitoring. Labels use sentence case at medium weight with a small square; source state must remain explicit rather than color-only. Tasks, notes and logs use the shared workspace save indicator rather than external-service badges. Never fabricate totals or decorative charts. Publishing also shows its website connection state explicitly. Home Website content and Website traffic are independent panel choices with independent badges. GitHub and analytics badges include the selected connection label where space allows; tooltips retain the complete source name.

Development keeps full repository cards and history on tablet/desktop. Below 640px, stats compact into a 100px strip with five items; repo summaries retain name/link, branch, status, PR/issue counts and last push. Details reveals description, languages, sparks and extra links. Project labels in repository summaries link to the actual project workspace and have a 32px phone target. Repository previews use one column/row; commit history, attention and activity use two-column row units. Preview bodies scroll as needed when more repositories occupy additional rows. When no repositories are tracked, a bounded first-use card takes precedence over empty stats and duplicate connection panels. History and Recent commits have visible disclosures; review requests and failed runs stay near the first screen. These disclosures reset on navigation and do not add persisted fields.

Phone Development history initially shows 12 recent weeks; Insights shows eight weeks with 32px clickable log dates. Expand history reveals all 26/52 weeks and wraps on phones. Desktop retains full history. Range labels explain what is shown; no mandatory sideways phone interaction is needed. Clicking a log date opens that Planner day. A fresh Insights workspace shows compact guidance linking to Planner until there are tasks or written logs, rather than a full dashboard of zero-valued charts.

CMS grids have no extra outer panel around individual cards. All covers and missing-cover placeholders share a 2:1 area so rows stay even; real images and live page previews remain visible. Missing covers use a quiet solid surface and initials. The editor uses three grid columns beside a one-column publishing/details region, a 76ch writing area and 352px starting body height. Its header says Post editor or Page draft; the editable title appears once in the document. A missing cover uses a compact action rather than a large placeholder, real covers remain visible, and a footer keeps word count and workspace save status visible at every width. Publishing and connections are unaffected by these presentation patterns.

Site analytics leads with Visitors and Pageviews. Days with visits and Busiest day are under Details; range, source, absolute counts and zero days remain visible. Daily visitor bars use an integer axis in a fixed 144px figure, avoiding grid stretch. Top pages and Referrers are sections of one panel.

## Interaction and accessibility checks

Use real buttons, links and inputs, accessible names for icon actions, visible focus, labelled tabs and `aria-expanded` for disclosure. Preserve keyboard date navigation, reduced motion, selection and error states. Phone pages must fit 390px without horizontal document scrolling. Check 32px phone hit areas, long titles and wrapping with actual content. Test Dim and Dark separately and include a six-week month in Planner checks. Source labels must belong to the numbers they qualify.

## Workspace persistence

All authenticated devices share one installation workspace in PostgreSQL. The versioned browser store is a cache/outbox, while appearance and Home module preferences remain device-specific. Startup gates records behind session verification. A compact status line distinguishes server saves, pending changes and offline device-only saves. Browser storage failures explicitly ask the user to keep the tab open or export unsynced edits.

First connection migrates existing browser records and retains a recovery copy. Atomic revision checks reject stale writes; independent records merge, while competing edits/deletions require review. The conflict dialog provides an export and an explicit choice of device or server edits, merging other records. Logs and drafts stage keystrokes immediately; only network saves are debounced, so incoming changes update open editors safely. Import/Clear in Settings affect every signed-in device, and UI copy states this scope. Recovery export remains device-local. No publishing or provider operation is triggered by migration.


## Connection setup and source control

Settings → Connections shows every service exactly once. A summary line counts linked services and connection health (connected, need attention, not tested or link only). **Linked** lists services that have at least one connection, each with what it feeds and one row per connection: status pill, display name, account, last check, Test/Edit/Remove, an always-visible error message when failing, and a Details disclosure for provider summaries. **Available to link** lists the rest with Set up. Connection-record status uses the SourceBadge styling: Connected (last test passed), Error, Not tested, Link only (custom service without an endpoint).

Provider setup uses Prepare → Details & test → Result, with focus moved to each step heading. The preparation page names actual outcomes and prerequisites. Optional publishing branch/folder configuration stays under Advanced settings. A failed test retains the saved record and credentials so a retry updates it. Success offers tracking a repository or opening the appropriate website page. Custom services store details and optionally run a manual HTTP check; they do not imply automatic monitoring or a metrics integration. Legacy account-only custom records remain editable.

Settings → Dashboard chooses explicit GitHub/analytics sources for this browser, or Automatic. Explicit missing/failed choices must show an actionable error and Choose data source, never silently select a different account or substitute sample data. Requests include the chosen connection ID, checked server-side for provider and usable status. Publishing and schedules retain their existing installation-wide source behavior. All layout/appearance/source choices remain per browser, separate from shared workspace records.


## Mac windows (Nov 2026 polish)

The Mac workspace's windows keep the compact density and the Graphite theme; this pass only helps reading and makes them behave like app windows.

- **Front and back.** The window used last (`data-front`) has the full title bar and a deep shadow (no tinted edge); the others have a flat title bar, muted title and a light shadow. A minimized window keeps its normal look. Window corners are 10px, matching the panels inside.
- **Titles and labels.** Panel titles inside windows are sans, sentence case, 13.5px/650 (not mono capitals). Micro labels keep small caps but use the interface font.
- **Reading floor.** Inside windows text from 10 to 11.5px goes up by one pixel (to 11 and 12px); secondary and faint text are a step brighter in dark themes. Row heights, gaps and the 30px title bar are unchanged.
- **Sidebar.** The rail follows the Android launcher's groups with a thin line between them, and related pages share one window as tabs: Daily (Home with an Insights tab, Learning, Journal, Notes, Mail), Build (Projects with a GitHub activity tab; Publish, which holds Websites, Social and Assets), the Mac's own group (Files, Docs, Browser) and Homelab (Mikoshi). A merged window is titled with the app's name; the tab names the page (`APP_TABS` in `src/mac/desktop-workspace.tsx`, and a path no tab matches shows the first tab). Where a page has its own section links (Websites: All sites, Pages, Posts), a thin line separates them from the app's tabs. Journal uses the same amber as on Android; Learning keeps violet.
- **Tighter.** Same density, less empty space: inside windows the panel gap is 8px (was 12), panel titles are 26px tall with a 20px icon (was 32 and 24), the row under a title (counts, filters) is 26px (was 36), panel bodies have less padding, the section list is 132px wide, the strip under the title bar is 28px, its buttons are one line tall, and the Morning/Afternoon/Evening check-ins are small pills that are only as wide as their words.
- **Side by side.** Pages that used to stack a wide panel over a half-empty row use the width: Journal's Daily view is two columns that end together, the log on the left and This day over Recent entries on the right (`.mac-journal-day`; one column when the window is narrow).
- **Windows fit their content.** Windows made of panels and lists (Home, Journal, Learning, Projects, Mikoshi; the `FIT` set in `src/mac/desktop-workspace.tsx`) open as tall as their content, up to the screen. Dragging an edge sets `sized`: from then on the window keeps that size, through minimizing and restoring and across restarts. Closing a window clears it and puts the window back to its default size and to fitting its content. Editors, the browser and file views (Publish, Files, Docs, Mail, Browser, Planner) fill a fixed default size instead.
- **Fewer frames.** A window is the one frame. Inside it, tool windows (Learning, Journal) show their section list as a sidebar running edge to edge with one line beside it; panels sit on the window by fill with only a soft edge; groups inside panels and panel header bands have no line of their own. From a text box to the window edge that is three visible borders (text box, panel, window) instead of five.

- **Docs is its own app.** Docs (documents) sits beside Files (all files) with its own rail icon and window; Files hands documents to it. Docs opens on a start screen (New, Find, Recent) with a Start tab left of the document tabs. Office files open in Nextcloud Office when it is set up, with an Edit / Quick view switch; the quick viewer is labelled "layout may differ" because it is drawn in the app. PDFs use the built-in PDF viewer.

Open parity gaps with the Android screens (content, not styling): Home, Insights and Projects show different panels than Android's; Social has no "Posted" list.
