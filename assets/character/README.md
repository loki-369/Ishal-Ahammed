# The character: asset system

Every pose of illustrated Ishal on the site comes from one source: the character turnaround model sheet (front, three-quarter front, side profile, three-quarter back, back). Nothing is redrawn or generated, so he looks the same everywhere.

Appearance that must not change: young man, warm medium-brown skin, thick messy dark hair, dark eyes, small smile and light beard, brown oversized T-shirt, black trousers, white sneakers, green watch on his **left** wrist.

> Don't mirror the images. Flipping one moves the watch to the other wrist.

## Files

Each pose comes in two sizes: `*.webp` (1000 px tall) and `*-sm.webp` (560 px tall, used on phones through `srcset`). All are transparent WebP, cut out from the sheet with the guide lines and floor shadows removed. The site draws its own soft floor shadow.

| File | View | Used for (state) |
|---|---|---|
| `front.webp` | Front | Arrival / greeting (hero), farewell (contact) |
| `three-quarter.webp` | Three-quarter front, facing left | Explaining (About), introducing projects (Projects), working (Workshop) |
| `side.webp` | Side profile, facing left | Exploring / looking at the shelf (Interests) |
| `three-quarter-back.webp` | Three-quarter back | Walking the path (Journey) |
| `back.webp` | Back | Walking off towards the forest ending |
| `head.webp` | Head crop from front | Header logo, small guide on phones, loader and 404 screen |

Only `front.webp` loads straight away. Every other pose is lazy-loaded.

## The interactive system (assets/character.js)

Each scene character is a `<figure data-cast="…" data-home="…">` holding a button. One controller per character takes care of these:

- **State:** `idle`, `greeting`, `curious`, `thinking`, `looking`, `excited`, `celebrating` or `goodbye`. Each has a priority and a timeout, so a reaction can't get stuck and a lower-priority reaction can't interrupt a higher one.
- **Pose swaps** between the five real drawings. They're preloaded and cross-faded.
- **Speech:** short lines with cooldowns. A line can be dismissed, and lines you trigger by clicking are announced to screen readers.
- **Layers:** the entrance animation, scroll lean, state motion and breathing each sit on their own element, so they never animate the same property.

What he can do with the current art: turn (front ↔ three-quarter ↔ back), lean, bob, hop, sway and breathe.
What he can't do yet: wave, point, sit, walk, follow the cursor with his head or eyes, sleep. These need new drawings (listed below). For head or eye tracking, the head also has to be a separate layer from the body.

## How states work

- **Idle:** a very small breathing animation in CSS (`.breathe`). It's turned off when someone prefers reduced motion.
- **Greeting / explaining / introducing / farewell:** a real pose plus a speech bubble. The bubble text changes with what you click (Interests shelf, Projects).
- **Big pose changes** use a different image, never CSS distortion.

## Poses still needed (from the same model sheet)

The brief asks for states the sheet doesn't have. To add them, have them drawn from this exact character (same proportions, outfit and line style), export them as transparent PNG or WebP at 1000 px tall with his feet at the bottom edge, and drop them in here with these names:

| File to add | State | Where it will go |
|---|---|---|
| `wave.webp` | Greeting: waving, smiling | Hero, replacing `front.webp` |
| `thinking.webp` | Looking up, hand near chin | About |
| `pointing.webp` | Pointing to his left (viewer's left) | Interests, replacing `side.webp` |
| `working.webp` | Sitting at a desk with a laptop (desk not needed) | Workshop |
| `celebrating.webp` | Excited, arms up | Projects, when a project opens |
| `walk-1.webp` … `walk-4.webp` | Walking cycle, side view | Journey |
| `farewell.webp` | Waving goodbye | Contact |
| `head-*.webp` + `body.webp` | Head drawn separately from the body, in 3 to 5 small turns | Cursor-aware head tracking in the hero |
| `eyes-closed.webp` | Same front pose with eyes closed | Blinking and a "sleeping" idle state |

Each one swaps in by changing one `src`/`srcset` in `index.html`. Nothing else needs to change.
