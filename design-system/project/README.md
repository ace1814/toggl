# Toggl

Toggl makes time tracking feel light. The website is warm and playful; the app is calm and neutral so the work stands out. This system covers both, and they are kept apart on purpose.

This is an independent study of the public product, not an official Toggl document. The name, wordmark and typefaces belong to their owners.

## Two languages

| | Website | App |
|---|---|---|
| Where | toggl.com | The signed-in product, sign-in and settings |
| Classes | `tg-…` inside a `tg` wrapper | `ta-…` inside a `ta` wrapper |
| Type | Aeonik Soft for headings, Aeonik for text | Inter everywhere; GT Haptik only on the sign-in page |
| Ground | Cream `surface` | White or near-black `background-primary` |
| Corners | Pills, 8, 12 and 16px | 4 and 8px |
| Dark mode | No. Dark sections instead | Yes, every token has a dark value |
| Accent | Pink and lime together | One product accent at a time |

Never mix them on one screen. A lime pill inside the app, or an 8px grey button on the website, is always wrong. A client-facing page shared from the app follows the app language.

## Voice

- Plain and confident, with a wink. Real headline: "The time tracker millions trust".
- Talk about the outcome before the feature: hours, margins, invoices, not modules.
- Sentence case for headings, buttons and tags. Uppercase only for the app’s 11px labels, column heads, badges and small text buttons.
- Buttons start with a verb: "Try for free", "Start 30-day trial", "Speak to sales".
- Reassure on privacy without drama: "No screenshots, no surveillance".
- Times read `0:23:09` for a running timer and `1h 24m` for a total in the app; the website writes totals as `1:24`.
- No emoji in the interface.

## Colour

**Website.** Start on cream `surface`. Headings are aubergine `onsurface`; body is `onsurface-soft`. Then two families do the work:

- Pink (`brand-primary-1` to `-3`) for actions, highlights and anything live.
- Lime (`brand-secondary-1` to `-3`) for the main call to action, icon tiles and audience cards.
- Aubergine (`brand-primary-4`, `-5`) for dark cards and the footer.

Text on a colour always comes from the same family: `brand-onsecondary` on lime, `brand-onprimary-darker` on pink. Never put pink text on lime or the reverse. Beige `surface-2` is for bands and hairlines.

**App.** Neutral greys carry the layout. The accent appears on the primary button, the active item, focus and links. The accent changes by product: `background-accent` is Toggl Focus; swap in `track-`, `plan-`, `work-` or `toggl-` tokens for the others. Each fill has `-hover`, `-active` and `-disabled` partners. Red, amber and green are for state only.

**Projects.** Each project has one of twelve picker colours (`project-red` to `project-grey`). The app then makes a dark shade for the name and for calendar entries, so white text stays readable. Teal and magenta were measured in the app: use `project-teal-*` and `project-magenta-*`. For the other ten, only the picker colour is known.

**Low-contrast pairs to avoid.** These exist in the source and fall short of 4.5:1 for normal text:

- `onsurface-weaker` on `surface` (2.7:1)
- `foreground-tertiary` on `background-primary` (2.1:1)
- `foreground-accent` on `background-muted` in light (4.2:1)
- `foreground-light` on `background-accent` in dark (2.9:1): use `foreground-inverted`

## Type

- Aeonik Soft has rounded ends, which is where the friendliness comes from. Medium (500) is the working weight; semibold (600) for section headlines and big numbers.
- Headings are tight: line height .95 to 1.15. Large sizes pull in by 1 to 2%.
- App body is Inter at 14px and weight 500, not 400.
- Timers and totals use tabular figures.
- Aeonik and GT Haptik are licensed typefaces and are not included. **Figtree is the free stand-in** shown here; its widths match Aeonik Soft closely, so layouts hold when you swap. With a licence, install the fonts and the stacks pick them up.
- The website scales its root size with the window. The sizes here are for a 1600px window. At 1440px everything is 10% smaller; at 767px and below the root is 16px.

## Space and shape

- 4px steps. Cards use 16, 24, 28, 32 or 48px padding; the page margin is 40px and the gutter 20px.
- Website sections breathe: 80 to 164px of vertical padding (`section-s` to `section-xxl`).
- Website buttons, nav and chips are full pills. Cards are 16px, panels inside them 8px.
- App controls are 36px tall in forms and headers, 32px in toolbars, menus and the sidebar, with 8px corners. Table rows are 48px, list rows 40px, and one calendar hour is 60px.
- Dialogs have 4px corners; menus and popovers have 8px.
- Depth is rare. Separate with colour and hairlines first. Shadows only lift things that float: nav, timer pill, menus, dialogs.

## Signature devices

- **Clock ticks**: short pink bars in a ring around hero and sign-up areas.
- **Crossing hairlines**: thin lines that run past the corners of lime cards and page sections, like a drawn grid.
- **Calendar language**: FAQs between hour lines, events as cards, a live timer on the page.
- **Soft glow**: a blurred lime or pink light behind a section, low opacity, never on text.
- **Tilt**: savings tags and quotes lean about 6 degrees. Nothing else does.

## Motion

- Website buttons fill from the centre in 333ms and swap label colour.
- Arrows slide 8px on hover. The live dot pulses every two seconds.
- App feedback takes 150ms. Pop-ins may overshoot slightly with `ease-out-back`.
- All of it stops when the reader asks for reduced motion.

## How an app screen is built

1. `Sidebar`, 248px, on the left. It is grey in light mode and black in dark.
2. `PageHeader`, 64px: title, tabs, then one primary button at the far right. The Timer page has `AppTimerBar` here instead.
3. `AppToolbar`, 48px: what is shown on the left, how it is shown on the right.
4. `AskAiBar`, if the page has one.
5. The content: `CalendarGrid`, `DataTable`, `EntryList`, `TaskBoard` or cards, on white.

Details open beside the work, not on a new page: `EntryEditor` for a time entry, `TaskPanel` for a task, `ProjectDialog` for a short form. Only `ConfirmDialog` interrupts.

Pink is spent carefully: the start button, one primary button, the current page and the chosen value in a filter. Everything else is grey, so project colours can be read at a glance. The sparkle icon always means Toggl AI, and the small grey star always means a paid feature.

## Icons

**App.** The AppIcons group holds the 16px line icons used in the product. They take the text colour. See the `AppIcons` component for all of them.

**Website.** Single-colour line icons on a 20px grid with rounded ends, in a filled tile: pink for features, lime for apps. The files in Icons are inked aubergine with a few accent strokes. Pair every icon with a word. Do not draw look-alikes of the wordmark: use the files in Logos.

## Building with it

Load `tokens.css`, then `components/bundle.css`, wrap the page in `<div class="tg">` or `<div class="ta">`, and copy the markup from a component’s preview. For app dark mode set `data-theme="dark"` on the wrapper.

## What is measured and what is not

The app was studied signed in, on the web, at 1440px, in light and dark. Sizes and colours come from the live page. These parts are suggestions or are missing:

- **Suggested here, not seen in the app:** the stop button, the dashed planned entry, the project bar in `PeopleTimeline`, and the filled charge rows in `InvoiceForm`.
- **Not covered:** the finished invoice and its client page, notifications and toasts, the date picker, and the phone and desktop apps.
- Names, projects and amounts in the examples are invented.
