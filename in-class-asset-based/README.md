# Asset Based · Island Portraits

**NMED 3203 Interactive Media Applications · In-class assignment (make-up) · Aybüke Ulu**
**Live:** https://aybukeulu12.github.io/in-class-asset-based/

## Premise

**02 Reciprocity:** design the dialogue, not the message.

**Design decision in one line:** a portrait only works when the islander has answered you first, so the photographer has to wait for a reply instead of clicking fast.

## What I made

You are the island photographer on a small beach studio. Five islanders are looking around. Point your camera at one and it slowly **notices you and turns to pose**. When it is ready, snap: the portrait is printed on your contact sheet and the islander answers with a line.

You have **8 frames of film for 5 portraits**. Snap too early and you only get the back of a head: the frame is wasted, and the islander **feels rushed 😒 and remembers it**, so it turns to you more slowly next time. Run out of film before you have all five portraits and the shoot is over.

How it uses and transforms the island's assets:

- **Characters (used):** Baker, Fox, Frog, Postie and Party Cone from the islanders of Interaction Island.
- **A new character (combined):** the Photographer is built from four lab characters: the Traveler's body and scarf, the Detective's wink, the Librarian's beret, with new colours, arms forward and a camera I made from simple parts.
- **A new place (combined):** "Portrait Beach" joins the Beach (sand, sea, umbrella, deck chair) with a small copy of the Lighthouse, and adds a new striped studio backdrop and a flower bucket.
- **A new interaction:** framing, noticing, posing, the shutter, the film limit, printed photos and the islanders' memory of being rushed are all new. In the original island these characters only stand and idle.

## How to use

1. Press **CLICK TO START**.
2. Tap an islander (or press **1–5**, or ← →) to point your camera at it. A ring appears under it.
3. Wait until the label says **ready, snap!** and the ring turns green, then press **SNAP**, **space**, or tap the islander again.
4. Get a good portrait of all five before the film (●●●●●●●● at the top) runs out. **RESTART** starts again. **NIGHT** switches the light.

Works with mouse, touch and keyboard.

## Where the rules live

All rules and numbers are at the top of `script.js` in `design` and `knobs`, and can be tried live in the **CODE** tab:

- `noticeSec`: seconds an islander needs to notice the camera and turn to you (the reply).
- `forgetSec`: how fast it forgets you when you look away.
- `film`: frames for the whole shoot (8).
- `hurt`: the memory. Each rushed photo multiplies that islander's waiting time by (1 + hurt × 😒).
- `wander`, `turnAway`, `sayThanks`: how the islanders behave before and after the reply.

The rules themselves are in `update()` (ready goes up only while framed, slower for a hurt islander) and `snap()` (uses a frame; a portrait is good only if ready has reached 1, otherwise the islander gets 😒; the shoot ends when all five are done or the film runs out).

The new character is at the top of `script.js` (`char.photographer`), the new place right after it (`place.portraits`).

## Test with one person

I asked a friend to try the game without explaining the rules first. They initially tried taking photos as soon as they selected a character, but after getting a rushed portrait, they started waiting for the islanders to turn and become ready. They paid more attention to the characters' reactions and tried to manage the remaining film carefully. This showed me that the waiting mechanic made the interaction more meaningful and encouraged the player to be more patient.

## AI note

I used Claude (Anthropic) to help with the concept and the code. Claude suggested the starting idea (an island photographer) and wrote most of the code on top of the lab engine. I chose this idea, tested the game, and made the decisions about how it should play.

**One thing I rejected:** The first version had a "shyness" rule: after each good portrait, the islander turned more slowly. When I played it, the game felt too simple, and the rule was almost invisible because you only photograph each islander once. I rejected it and chose a rule the player can see instead: 8 frames of film, and islanders who feel rushed (😒) when you snap too early and turn more slowly after that.

## Credits

- **Assets:** Interactive Media Applications lab., Mert Seven, PhD
- Engine and shell files from the lab's starter package: `engine.js`, `shell.js`, `runner.js` (one change: the renderer keeps its last picture so photos can be copied from it), `style.css` (with a short block at the end for the SNAP button and contact sheet), `fonts/`, `vendor/`.
- three.js (MIT) and fonts (their own open licences), see `licenses/`.
