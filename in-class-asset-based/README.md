# Asset Based · Island Portraits

**NMED 3203 Interactive Media Applications · In-class assignment (make-up) · Aybüke Ulu**
**Live:** https://aybukeulu12.github.io/in-class-asset-based/

## Premise

**02 Reciprocity:** design the dialogue, not the message.

**Design decision in one line:** a portrait only works when the islander has answered you first, so the photographer has to wait for a reply instead of clicking fast.

## What I made

You are the island photographer on a small beach studio. Five islanders are looking around. Point your camera at one and it slowly **notices you and turns to pose**. Snap too early and you only get the back of a head. Each good portrait is printed on your contact sheet, the islander answers with a line, and it **remembers you**: its next portrait takes longer (it gets shyer).

How it uses and transforms the island's assets:

- **Characters (used):** Baker, Fox, Frog, Postie and Party Cone from the islanders of Interaction Island.
- **A new character (combined):** the Photographer is built from four lab characters: the Traveler's body and scarf, the Detective's wink, the Librarian's beret, with new colours, arms forward and a camera I made from simple parts.
- **A new place (combined):** "Portrait Beach" joins the Beach (sand, sea, umbrella, deck chair) with a small copy of the Lighthouse, and adds a new striped studio backdrop and a flower bucket.
- **A new interaction:** framing, noticing, posing, the shutter, printed photos and the islanders' memory are all new. In the original island these characters only stand and idle.

## How to use

1. Press **CLICK TO START**.
2. Tap an islander (or press **1–5**, or ← →) to point your camera at it. A ring appears under it.
3. Wait until the label says **ready, snap!** and the ring turns green, then press **SNAP**, **space**, or tap the islander again.
4. Get a good portrait of all five. **RESTART** starts again. **NIGHT** switches the light.

Works with mouse, touch and keyboard.

## Where the rules live

All rules and numbers are at the top of `script.js` in `design` and `knobs`, and can be tried live in the **CODE** tab:

- `noticeSec`: seconds an islander needs to notice the camera and turn to you (the reply).
- `forgetSec`: how fast it forgets you when you look away.
- `shyness`: the memory. Each good portrait multiplies the next waiting time by (1 + shyness × portraits).
- `wander`, `turnAway`, `sayThanks`: how the islanders behave before and after the reply.

The rule itself is in `update()` (ready goes up only while framed) and `snap()` (a portrait is good only if ready has reached 1).

The new character is at the top of `script.js` (`char.photographer`), the new place right after it (`place.portraits`).

## Test with one person

[Write here: who tried it, what they did when an islander was still looking away, and one thing you noticed.]

## AI note

- **Claude (Anthropic):** I used it to write the code of this piece on top of the lab engine (the new character, the new place and the portrait rules) and this README.
- **One thing I corrected or rejected:** [write one real example, e.g. a layout, character choice or rule you changed after trying it.]

## Credits

- **Assets:** Interactive Media Applications lab., Mert Seven, PhD
- Engine and shell files from the lab's starter package: `engine.js`, `shell.js`, `runner.js` (one change: the renderer keeps its last picture so photos can be copied from it), `style.css` (with a short block at the end for the SNAP button and contact sheet), `fonts/`, `vendor/`.
- three.js (MIT) and fonts (their own open licences), see `licenses/`.
