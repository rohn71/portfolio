# Rohhun Laiju — portfolio

A one-page portfolio built around a single collectible card. As you scroll, the card flips,
turns and zooms through five sections: Hero, About, Skills, Resume and Connect.

Built with React 18 (Create React App), GSAP ScrollTrigger for the scroll-driven card,
and Lenis for smooth scrolling.

## Run it

```bash
npm install
npm start        # dev server on http://localhost:3000
npm run build    # production build in build/
```

## Where things live

```
src/
  constants.js            all the content: name, bio, skills, experience, projects, links
  App.css                 design tokens (colours, type, spacing) and light/dark mode
  components/
    card/CardStage.js     the card: its pose per section, the scroll timeline, the flips,
                          nav jumps and the doodle print on each face
    card/HeroFront.js     the card's front (Hero)
    card/*Back.js         the card's back for About, Skills, Resume and Connect
    Navbar.js             the pill nav that drops in after the hero
    ModeToggle.js         light/dark toggle (light 6 am to 6 pm by default)
    obese/                the cursor-reactive Obese Type name and titles
  hooks/useActiveSection.js   which section is active; nav clicks
  lib/
    doodle.js             the generated Doodle Wall print on the card stock
    imagePrint.js         turns a line-art image into the card print
    smoothScroll.js       Lenis setup and paced scrolling for nav jumps
public/
  Rohhun_Laiju_Resume.pdf the file behind "Download CV"
  images/                 profile photo and logo
docs/                     notes and a viewer for the Doodle Wall print
```

## Notes

- To update the resume, replace `public/Rohhun_Laiju_Resume.pdf` (keep the name) and edit
  `EXPERIENCE_TIMELINE` in `src/constants.js`.
- The card print is `public/images/card-print-external.jpg`, a borrowed doodle illustration
  (from https://www.pinterest.com/pin/321092648455122463/, credited in the footer);
  if it fails to load, the card falls back to the generated Doodle Wall (`src/lib/doodle.js`).
- The name is set in Obese Type by Zane Chen (MIT, github.com/czl9707/weird-type). The
  renderer and glyph data in `src/components/obese/` are his code, used under the MIT licence
  in `src/components/obese/LICENSE`.
