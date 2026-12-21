# Aybüke Ulu — My Digital Space

Personal website for NMED 3203 Interactive Media Applications, Assignment 2.
A 3D studio by the sea that introduces me and brings together the work I made in this course.

**Live site:** https://aybukeulu12.github.io/

## Interaction promise

Stay a while: the day in my studio moves with you. Visitors walk through the room, look around and choose an object. Every corner they explore carries the light one step from morning towards sunset, and the rest of the site takes on the colour of that hour.

## Premises

| Premise | In the experience | In the code |
|---|---|---|
| **Agency** | Visitors walk through the room (W A S D / arrow keys, or a joystick on phones), choose where to look and which object or menu item to open, in any order. Small hidden details (a camera, a notebook, badges) show a note when you walk close. Clicking an object dives into it and opens its section; coming back puts you where you stood. | `assets/room.js`: walking (`walk`, `stepWalk`, `blockers` for walls and furniture), the hidden details (`secret`), choosing an object and the dive (`VIEWS` with `via`, `glideTo`). `assets/site.js`: `explore()`, the three inputs and the `WALK_…` / `NOTE_DISTANCE` rules in `CONFIG`. |
| **Temporality** | The day has four stages (Morning, Afternoon, Golden hour, Sunset). It moves forward only when a corner is explored. | `assets/site.js`: `CONFIG.STAGES`, `stageIndex()`, `applyStage()`. `assets/room.js`: `setGoal()` and `applyLight()`. |

The two depend on each other: a choice (Agency) is what moves time (Temporality).
All rules and numbers are in the `CONFIG` object at the top of `assets/site.js`.

## Library

- **Atlas cluster I started from:** 3D & Scenes.
- **Library I chose:** [Three.js](https://threejs.org/). My project needed a custom 3D room that visitors can look around and interact with: a camera, lights, objects and materials, built in code.
- **Library I considered but did not use:** Babylon.js. It is a more complete 3D engine with integrated tools such as physics, an inspector and a material editor. I did not need those features, so Three.js suited the scale and visual direction of my site better.

## Alternative input and access

- Every object in the room is also a labelled link, reachable with Tab and Enter and by touch.
- The menu reaches every section without using the room.
- Progress is shown with a tick and a counter ("Morning · 1/4"), not with colour alone.
- Animations are reduced when the visitor's system asks for reduced motion.

## Course projects

| Project | Address |
|---|---|
| Frozen Lake (Assignment 1) | https://aybukeulu12.github.io/frozenlake/ |
| Lost Connection | https://aybukeulu12.github.io/lostconnection/ |
| Frequency 404 | https://aybukeulu12.github.io/feedback/ |
| Lag Mirror | https://aybukeulu12.github.io/LAG_MIRROR_BODY_MEMORY/lag-mirror-body-memory/ |
| Nail Studio | https://aybukeulu12.github.io/nailstudio/ |
| Build Your City | https://aybukeulu12.github.io/build-your-city/ |

## Files

- `index.html` — the page and its content
- `assets/style.css` — the look
- `assets/site.js` — rules: stages of the day, menu, sideways rails, project choice
- `assets/room.js` — the 3D studio
- `PROJECT-NOTE.md` — the short project note
- `process/` — plans and sketches of the studio and the interaction flow

## Credits

- 3D: [Three.js](https://threejs.org/) (MIT licence), loaded from jsDelivr.
- Typefaces: Antonio, Instrument Serif and Manrope, from Google Fonts (SIL Open Font Licence).
- Visual language inspired by Hisami Kurita's portfolio (hsmkrt1996.com) and Mert Seven's site (mertseven.com). Nothing was copied from them.
- Internship work shown in "Selected work" was made during my internship at Ziplab, for Ziplab and its clients.
- Photographs in the Gallery are my own.
- Course material: NMED 3203 Interactive Media Applications lab, by Mert Seven.

## AI note

- **Claude (Anthropic):** I used it to write and revise the HTML, CSS and JavaScript of this site, including the Three.js room, and to tidy the wording of my texts. The concept, the content, the choices and the revisions are mine.
- **Canva:** I used its image generator once, to try a picture of the room.
- **One thing I rejected:** that generated picture of the studio was going to be the hero. Its quality was too low and it did not feel like mine, so I dropped it and had the room built as a real 3D scene instead. I also rejected the first 3D version, which looked too simple and showed almost no sea.
