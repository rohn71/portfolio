# Design — "Issued to Rohhun"

Source of truth for visual decisions (doubles as genjutsu MASTER). Tokens: `src/styles/tokens.css`.

## Visual thesis
A personal desk of identity objects: warm paper and ink by day, near-black by night, and the logo's yellow as the single accent. The yellow is a fill or highlighter in light mode (text on it is ink) and may be text colour in dark mode. Code is shown in Martian Mono only where the content is code (tokens, JSON, Markdown source). Everything else is Familjen Grotesk.

## Interaction thesis
Each interaction is a real piece of Rohhun's work, with one line saying so: the access card tilts toward the cursor and flips to a decodable JWT; the bio switches between Rendered and Markdown; the AI Form Builder replays a prompt into a streamed schema and a validated form; the contact composer pre-fills an email. Motion is short and quiet: press scale 0.97, UI transitions 150–250 ms with `cubic-bezier(0.23,1,0.32,1)`, card flip 600 ms `cubic-bezier(0.77,0,0.175,1)` (rare, deliberate), one rise-and-fade reveal. Forbidden: glow, gradient text, parallax, scroll-jacking, bouncing chrome.

## 3D
One fixed, click-through WebGL canvas draws drei Views placed in the DOM; all 3D is one lazy chunk and only loads where WebGL works (else the CSS card and plain cards remain).
- Hero card: extruded rounded card with a yellow edge. The front is painted onto a canvas texture from the same layout as the HTML card and rendered unlit (true colours), with a tilt shade and a pointer-following glare. Flip turns the card over; the interactive token panel then fades in as HTML over the back face.
- Project thumbnails: coin stacks (GetLance) and a point cloud with flagged outliers (Fraud Detection) on a hover turntable, ±0.7 rad, 0.58 rad/s, shortest-path return, plus a turn button.
- Material colours (`--m-*` tokens) stay the same in both themes.

## Palette (light / dark)
| token | light | dark | use |
|---|---|---|---|
| `--c-bg` | #F5F2EA | #111214 | page |
| `--c-surface` | #FFFDF7 | #1A1B1F | cards |
| `--c-surface-2` | #ECE7DA | #24252A | raised, code panels |
| `--c-ink` | #17181C | #F0EDE5 | text |
| `--c-ink-2` | #57585D | #A4A29C | secondary text |
| `--c-rule` | #DAD4C5 | #2E2F35 | hairlines |
| `--c-accent` | #FFD84D | #FFD84D | logo yellow, fills |
| `--c-on-accent` | #17181C | #17181C | text on yellow |
| `--c-accent-text` | #7A5D00 | #FFD84D | yellow-family text |
| `--c-clay` | #B8431C | #F0784A | token header |
| `--c-teal` | #1B6B64 | #5CC2B5 | token signature |

## Type
Familjen Grotesk 400–700 (display 700, tight tracking; body 400 at 17px / 1.6). Martian Mono 400–500 for code only. Labels sentence case, untracked.

## Shape
Radius 16px cards, 10px controls, 999px for segmented controls and chips.
