# Temporality · Lag Mirror

**NMED 3203 Interactive Media Applications · In-class assignment (make-up) · Aybüke Ulu**
**Live:** https://aybukeulu12.github.io/in-class-temporality/

## Premise

**04 Temporality:** interaction happens in time. *Design time as much as space.*

**Design decision in one line:** the reflection replays your own body three seconds late, so your past moves next to your present.

## What I made

A mirror that remembers you. Two particle figures stand side by side: **YOU / NOW** (your present self) and **ECHO** (the other you).

- **Present action:** you move by dragging inside the frame or with the arrow keys, and choose a pose with keys 0–4 (neutral, raise hand, reach up, open arms, lean).
- **Stored history:** 45 times a second the page saves a snapshot (time, position, pose) and keeps the last 4.3 seconds.
- **Replay offset:** the echo is drawn from that history, 3 seconds back.

The timing variation:
- **A · Real time:** the echo uses the present moment (0 s offset). It moves with you like a normal mirror.
- **B · Delayed:** the echo uses the snapshot from 3 seconds ago. Your past moves next to your present.

The diagram of the present action, the stored history and the replay offset is in [`diagram.svg`](diagram.svg). It opens from the **TIME DIAGRAM** button on the page.

## How to use

1. Choose **A · Real time** or **B · Delayed**. Switching starts again from the same initial state.
2. Press **Begin experience**.
3. Drag inside the frame, or use the arrow keys, to move. Keys 0–4 choose a pose.
4. **Pause** stops time, so the past does not move on. **Reset** empties the history.

No camera is needed and no data is collected. Works with mouse, touch and keyboard. The two figures are labelled in words (YOU / NOW, ECHO), not only by colour.

## Where the rule lives

`script.js`, in the order DESIGN → state → input → rule → output.

- `DESIGN.delaySeconds` (3): the replay offset in B.
- `DESIGN.memoryBufferSeconds` (4.3): how much history is kept (must be longer than the delay).
- `DESIGN.historySampleSeconds` (1/45 s): how often a snapshot is saved.
- `recordSnapshot()`: saves the present action into the history.
- `sampleHistory()` and `echoSnapshot()`: the rule. In A the echo uses now; in B it uses now − delaySeconds.

Try `delaySeconds` at 1 and at 4 and compare.

## Comparison to try (anticipation)

Ask a classmate to do the **same movement** in both conditions, for example: raise a hand (key 1), then move to the right, then open arms (key 3). First in A, then in B, then once more in B.
Watch whether they start to wait for the echo, or plan their moves so the echo "answers" them. Ask: "Did you know what the echo would do next? When did you start to expect it?"

## Test with one person

I asked a classmate to try both versions of Lag Mirror. In A, the echo followed their movements immediately, like a normal mirror. In B, the echo repeated their movements three seconds later. At first, they moved freely, but after a while they started waiting for the echo and trying to predict its next movement. This showed how changing the timing can affect the way a person interacts with the same system.

## AI note

I came up with the idea of Lag Mirror, a mirror that replays the user's movements with a time delay. I wanted to explore how changing the timing of an interaction could change the way a person experiences it. I used ChatGPT to develop and refine my idea, and Claude to implement the concept by writing the code and preparing the project structure.

- **One thing I changed:** When I checked the project against the brief, the diagram of the present action, the stored history and the replay offset was missing, and the README was too short. I added the diagram to the page and completed the README.

## Credits

Made by Aybüke Ulu. No external libraries. Course material: NMED 3203 Interactive Media Applications lab., Mert Seven, PhD. Turkish setup notes are in `README_TR.txt`.
