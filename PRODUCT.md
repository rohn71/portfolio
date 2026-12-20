# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- Recruiters and hiring managers: need role, current employer (Ping Identity), experience, and the CV within seconds.
- Fellow developers and peers: explore the interactive pieces and judge craft.
Both audiences weigh equally.

## Product Purpose
Personal portfolio for Rohhun Laiju, Software Engineer II at Ping Identity (AI Agents & Marketplace team), Bangalore. Success: a visitor understands who Rohhun is and what he builds, remembers the site, and reaches out or downloads the CV.

## Positioning
The interactive parts are built from Rohhun's real work, not decoration: identity (an access card whose token decodes into his profile), the dual-mode Lexical editor (a Rendered/Markdown bio), and his hackathon AI Form Builder (a playable, clearly labelled replay). Personal over gimmicky.

## Operating Context
Visited from LinkedIn, GitHub, X, resumes and job applications, on desktop and phone.

## Capabilities and Constraints
- Create React App (react-scripts 5), React 18, react-icons. Content lives in `src/constants.js`.
- three.js used sparingly (user request): the hero access card and two project thumbnails only, in one lazily loaded chunk with HTML fallbacks. No smooth-scroll library. The off-hours section stays 2D (user reverted its 3D).
- Light and dark themes, defaulting to the system setting, with a toggle.
- Must honor `prefers-reduced-motion` and work on phones.

## Brand Commitments
- Keep `public/images/logo.png` (yellow "rl") and `public/images/profile.jpg`.
- Voice: casual, first person ("Hey, I'm Rohhun").

## Evidence on Hand
- Experience, projects, education, skills, handles: `src/constants.js`. CV: `public/Rohhun_Laiju_Resume.pdf`.
- Hobbies: FIFA, badminton, cycling, tennis (currently learning).
- The form-builder demo uses saved responses, not a live LLM; it must say so. The token signature is not real; it must say so.
- No testimonials, press or metrics beyond constants; do not invent any.

## Product Principles
1. Every interaction is a piece of real work, explained in one line.
2. Facts stay readable without touching anything.
3. Personal before clever.
4. Honest labels on every demo.

## Accessibility & Inclusion
Keyboard access to every interaction (card flip, token segments, toggles, demo form), visible focus, reduced-motion fallbacks, AA contrast in both themes.
