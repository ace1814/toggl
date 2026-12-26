# Extra work: a concept for Toggl

A clickable prototype of one idea for freelancers who use Toggl. A client asks for something new, the freelancer marks it as included or extra, the client says yes from a link, and the approved work lands on the invoice.

**Try it:** https://extra-work-concept.reacharpit1801.workers.dev

This is an unofficial concept by a designer. It isn't made or endorsed by Toggl. The Toggl name, logos and icons belong to Toggl. The people, prices and dates are made up, and nothing you do in the prototype is sent anywhere.

## Where it sits in Toggl

Extra work copies how Expenses already works, so there is no new kind of page to learn.

- **Bill, Extra work:** every request from every client in one list, one step before Invoices.
- **Project, Billable:** the price stays where Toggl already keeps it, as an hourly rate or a fixed fee.
- **Project, Milestones:** Toggl's name and due date, plus two new optional fields, rounds of changes and amount. A request belongs to a milestone, and its rounds say what is included.
- **After a yes:** the extra becomes a milestone tagged Extra, with its own task. Its price goes on top of the fee.
- **Project, Settings:** "Add extra work" sits under "Add expense".
- **Project header:** a Client page button beside Invite.
- **Invoices, Uninvoiced work:** finished milestones, approved extras and gifts wait here. The fee is charged by ticking milestones.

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
