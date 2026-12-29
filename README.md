# Extra work: a concept for Toggl

A clickable prototype of one idea for freelancers who use Toggl. A client asks for something new, the freelancer marks it as included or extra, asks for approval or just adds it, and it lands on the invoice. One link shows the client how the project is going, and a log records every decision.

**Try it:** https://extra-work-concept.reacharpit1801.workers.dev

This is an unofficial concept by a designer. It isn't made or endorsed by Toggl. The Toggl name, logos and icons belong to Toggl. The people, prices and dates are made up, and nothing you do in the prototype is sent anywhere.

## Where it sits in Toggl

Extra work copies how Expenses already works, so there is no new kind of page to learn.

- **Bill, Extra work:** every request from every client in one list, one step before Invoices.
- **Project, Billable:** the price stays where Toggl already keeps it, as an hourly rate or a fixed fee.
- **Project, Milestones:** Toggl's name and due date, plus an optional amount and a switch that marks a milestone as extra work. A limit on rounds of changes is under More options, off by default. Several can be added at once, and each gets its own colour.
- **Project, Tasks:** each milestone shows here as soon as it's created, with its tasks folded inside.
- **Extra work:** it becomes a milestone tagged Extra, or a task tagged Extra in a project without milestones. Its price goes on top of the fee. Approval is a choice each time.
- **Project, Timeline, Log:** every decision, date and amount, with who and when. Private entries are marked, and the client sees only the shared ones.
- **Late warnings:** only the freelancer is told. A date can be updated, sent for approval, or kept private.
- **Complete project:** always done by hand, after a short check of what is still open.
- **Project, Settings:** "Add extra work" sits under "Add expense".
- **Project header:** a Client page button beside Invite. The page shows progress from finished tasks, and there is nothing to sign.
- **Invoices, Uninvoiced work:** finished milestones, approved extras and gifts wait here. The fee is charged by ticking milestones.

Two ways of working are built: a project with milestones (the café website) and a small job without them (the spring sale flyer). Hourly projects and monthly retainers come later.

Press "Show what's new" in the prototype to see these parts outlined.

## What's here

| Folder | What it is |
|---|---|
| `prototype/` | The web app: plain HTML, CSS and JavaScript, with no build step. This folder is the live site. |
| `design-system/` | A study of Toggl's website and app: colours, type, icons and 83 components. The result is in `project/`. |
| `tests/` | Scripts that click through the whole story in a real browser. |

In `prototype/js`, `state.js` holds the data and rules, `screens.js` draws the screens and `main.js` handles clicks.

## Run it

Open `prototype/index.html` in a browser.

## Test it

The tests use Brave on a Mac.

```bash
npm ci --prefix design-system
npm test
```

To test the live site instead:

```bash
SITE=https://extra-work-concept.reacharpit1801.workers.dev/ npm test
```

## Put a new version online

```bash
npm ci
npm run deploy
```

Pushing to GitHub doesn't update the live site, so run this as well.

## Rebuild the design system

`python3 design-system/build_components.py` rebuilds the components. `build_tokens.py` also needs copies of Toggl's own stylesheets, which aren't in this repo.
