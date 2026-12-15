# The character: asset system

Ishal appears in two forms, and both are the same character:

1. **Animated, waist-up (`anim/`)**: cut from the uploaded 10-second video. This is the version that faces you and reacts: hero, About, Interests, Projects, Workshop and Contact, plus the head icons in the header, dock and guide.
2. **Flat drawings (this folder)**: from the turnaround model sheet. Used only where the video has nothing to offer, which means the views from behind. That's the Journey walk (three-quarter back, then back, then turning to the front at "now"), the walk-off into the forest, and the 404 page.

Appearance that must not change: young man, warm medium-brown skin, thick messy dark hair, dark eyes, small smile and light beard, brown T-shirt, green watch on his **left** wrist.

> Don't mirror any image. Flipping one moves the watch to the other wrist.

## Animated gestures (anim/)

Source: the uploaded video (1280×720, 24 fps, 240 frames). It is never modified. Only the waist-up section (frames 116–240) is used. The earlier full-body section was rejected for three reasons: the white sneakers are the same colour as the paper background, the camera pushes in, and the feet leave the frame.

| Sheet | Video frames | What he does | How it returns to rest |
|---|---|---|---|
| `wave.webp` | 220–240 | Raises his left hand and waves (greeting / goodbye) | Ends on the resting pose by itself |
| `thumbs.webp` | 116–146 | Thumbs up, held | Played forward, held, then backwards to the start, then crossfade |
| `point.webp` | 149–183 | Points at you, winks, then a content smile | 140 ms crossfade |
| `clap.webp` | 184–218 | Claps, hands come down | 140 ms crossfade |

- **Sheets:** WebP with real alpha, 400×488 per frame, 6 columns, 12 fps (every second video frame), 110–190 KB each, about 620 KB for all four. A sheet loads only when its gesture is first needed. `wave` is prefetched once the page has finished loading.
- **Posters:** `pose-idle.webp` is the resting pose (video frame 240) and the only image that loads up front (11 KB). `pose-{wave,thumbs,point,clap}.webp` are the key frame of each gesture, used as stills when the visitor prefers reduced motion. Each comes in `-sm` too.
- `head-live.webp`: a 96 px head crop from frame 240.

**Not in the video, so not on the site:** thinking (hand on chin), walking, sitting, pointing sideways at content, turning round, a back view, and eyes closed. Nothing has been invented to fill these gaps. To add one, it has to be filmed or rendered of this same character on the same plain background, waist-up, with a steady camera. Then key it with `tools/character/` and add one line to `CLIPS` in `assets/clips.js`.

## How playback works (assets/clips.js)

- **One conductor for the whole page:** only one clip plays at a time, anywhere on the page.
- **Priority:** ambient 1, scene 2, your click 3. A request of equal or higher priority interrupts what's playing; a lower one is skipped.
- **Every clip ends.** That happens on its last frame, when it's interrupted, when he leaves the screen, when the tab is hidden, or by a watchdog (clip length plus 1.5 s). He always returns to `pose-idle`.
- **Events:** each `play()` resolves to `end`, `interrupted`, `skipped` or `failed`, and the figure fires `ishal:clip` with the same status.
- **Rendering:** a `<canvas>` over the resting `<img>`, crossfaded in and out. There's no `<video>` element, so there are no controls, no audio and no autoplay rules.
- **Reduced motion:** nothing animates. He holds the gesture's still for 1.5 s, then returns to rest.

## Where each gesture is used (assets/character.js)

| Moment | Gesture | Line |
|---|---|---|
| First visit (hero) | wave | "Hey! Glad you made it." |
| Hero gesture bar | wave / thumbs / point / clap | the four lines below |
| Click on him (hero) | per line | "Want to see what I've been building?" (point) · "There's more to explore." (thumbs) · "Curious about this project?" (point) · "Take your time." (thumbs) · "Let's make something interesting." (clap) |
| Click on him (other scenes) | thumbs → point → clap | that scene's own lines |
| About, last answer read | point | "Well, that's a little about the person behind all this." |
| Shelf item picked | thumbs | that item's line |
| INSIGHT opened | clap | "Three editions. One continuing journey." |
| CHELAV opened | point | "This one started with a personal problem." |
| Another project opened | thumbs | the project's line |
| Shuffle / open all | clap / thumbs | |
| Contact comes into view | point | "Got something interesting in mind?" → "Let's make something happen." |
| Heading towards the forest | wave | "Thanks for exploring my little world. See you around!" |

## Flat drawings (still used)

| File | View | Used for |
|---|---|---|
| `three-quarter-back.webp` | Three-quarter back | Journey: walking the path; 404 page |
| `back.webp` / `back-sm.webp` | Back | Journey, and the walk-off before the forest ending |
| `front.webp` | Front | Journey: turning round at "now"; social preview image |
| `three-quarter.webp`, `side.webp`, `head.webp` | | No longer shown on the home page; kept for reference |
