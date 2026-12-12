# Field notes: design research, direction and system

## 1. Research (December 2026)

I looked at these live portfolios in a real browser, not through screenshot round-ups: ITom (itomdev.com), Andy Reff ("A portfolio that talks back"), Lynn Fisher, Josh W. Comeau, Cassie Evans, Robin Noguier, Rauno Freiberg, Dennis Snellenberg, Brittany Chiang, Emil Kowalski, Aristide Benoist, Olivier Larose, and the Awwwards portfolio collection. Jhey Tompkins, Paco Coursey and Bruno Simon loaded but couldn't be captured, so they're left out.

What makes the strong ones feel art-directed:

- **One metaphor, used everywhere.** Andy Reff's site is a golf course, and every label follows it (hole, par, caddie, pre-shot routine). Lynn Fisher's navigation is a book's table of contents. The vocabulary *is* the design system.
- **The character lives in the same medium as the world.** ITom's cat, tree, door and UI are all the same pencil drawing on crumpled paper. Nothing looks pasted on.
- **Restraint.** Rauno uses one sentence and one shape. Emil uses a plain list. Robin Noguier gives each project one word. Confidence comes from leaving things out.
- **Type does the work.** Olivier Larose runs a publication-style masthead ("Edition 26"). Robin pairs a large serif with photographs.
- **Projects get a thesis, not a feature list.** Andy Reff: "Ask first. Shop second." "The clever idea wasn't the right one."

Common mistakes (and why the previous version felt template-made):

- The same skeleton in all seven sections: label, giant headline, grey paragraph, character on the right.
- Pills and rounded cards everywhere (status chip, filters, tags, edition chips, cards, panel).
- The most fashionable font pairing of the moment (Bricolage Grotesque + Instrument Sans), plus fake handwriting in neo-brutalist speech bubbles.
- One flat colour block per section, which reads as a landing page.
- A full-colour character pasted onto flat backgrounds like a sticker.
- Projects with no images.
- The two-column "sticky name on the left" layout (Brittany Chiang's site is the most-copied developer template).

## 2. Direction: a field notebook

The character came from a **turnaround model sheet**, so the site is drawn like one: warm paper, graphite rules, figure labels and annotations. He's the subject of the notebook, not a mascot pasted onto it.

- **Cover:** the model sheet. A masthead, one sentence about Ishal, and the character on the sheet's guide lines. You can turn him through all five real views: hover across him, click the view labels, use the arrow keys or swipe.
- **His speech:** thin model-sheet callouts (a mono label, a 1px leader line ending in a dot), not cartoon bubbles.
- **About:** an interview in four questions. Large serif answers, with the questions as numbered labels.
- **Interests:** a specimen drawer. Each object is a numbered specimen (No. 01 to No. 06) that lifts when picked.
- **Projects:** two plates (INSIGHT, CHELAV) laid out asymmetrically with real screenshots, then an editorial index of every project. Filters are text tabs, not pills.
- **Field work:** the Google Business listings as notes with a stamped "verified" mark.
- **Journey:** a dotted trail. The character walks away from you, then turns round at "now".
- **Method:** the workshop desk, five numbered steps and the tools list.
- **Contact:** a letter, on ink. The address lines are the largest type in the section.
- **Ending:** the forest photo stays as the last page. The footer becomes a colophon.

## 3. System

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | #f3f1ea | #151513 | page |
| `--sheet` | #ebe7dc | #1b1b18 | drawer and workshop pages |
| `--ink` | #1c1b18 | #ebe7de | text, rules, primary buttons |
| `--graphite` | #5f5b53 | #a39e93 | secondary text (meets WCAG AA) |
| `--rule` / `--rule-2` | #d6d1c4 / #bdb7a8 | #302e29 / #46433c | hairlines |
| `--green` | #3b5a37 | #9cc192 | the only accent (from his watch): active, hover, live |
| `--tee` | #5b3424 | #d2a47c | rare warm highlight (from his T-shirt) |

- **Type:** Newsreader (an optical-size serif) for reading and headlines. IBM Plex Mono for labels, annotations and UI. No third family.
- **Scale:** labels 0.72rem · small 0.86rem · body 1.08rem · lead 1.22rem · h3 clamp(1.3rem–1.55rem) · h2 clamp(2.1rem–3.5rem) · cover sentence clamp(1.85rem–3.2rem).
- **Space:** a 4px base (4, 8, 12, 16, 24, 32, 48, 72, 110). Section padding is clamp(80px–150px).
- **Layout:** 1200px container. Each section uses its own split (4/8 interview, 7/5 plates, 5/7 field work, list + 220px margin figure).
- **Surfaces:** square corners and 1px rules. Rounded shapes are kept for things that are round: the avatar, the dock button and the back-to-top dial.
- **Motion:** 160ms for UI feedback, 320ms for state changes, 700ms for reveals. Easing is cubic-bezier(.2,.7,.2,1), or (.65,0,.35,1) for sways. Everything is off with `prefers-reduced-motion`.
- **Breakpoints:** 1080, 1000, 980, 900, 820, 640, 560, 420 and 370px, each set where that layout breaks rather than at device sizes.

## 4. QA checklist (run before each release)

- [ ] No horizontal overflow at 320, 375, 414, 768, 1024, 1366, 1920 and 2560px, or at 844×390 (phone turned sideways)
- [ ] No annotation leaves the viewport. No character covers text or controls.
- [ ] Every character returns to idle within 1.6s of a reaction
- [ ] Contents links set the active state. The mobile Contents menu opens, closes with Esc and closes on outside click.
- [ ] Turnaround works by hover, click, arrow keys and swipe
- [ ] Filters, shuffle, open all and the R/E keys work. The INSIGHT plate follows the filter.
- [ ] Guide panel: every option reaches real content. Esc closes it and focus returns to where it came from.
- [ ] Keyboard: skip link, visible focus everywhere, sensible tab order
- [ ] Reduced motion: no transforms or animations, all content visible
- [ ] System dark, chosen dark and chosen light: text contrast ≥ 4.5:1
- [ ] Without JavaScript: all content readable; no 404 or loader text on the page
- [ ] `404.html` for bad URLs (Netlify serves it automatically)
- [ ] No console errors; no failed local asset requests
