# Feedback · Frequency 404

**NMED 3203 Interactive Media Applications · In-class assignment (make-up) · Aybüke Ulu**
**Live:** https://aybukeulu12.github.io/in-class-feedback/

## Premise

**03 Feedback:** the system's state must be understandable. *Design the feedback loop, not the outcome.*

**Design decision in one line:** the same radio is shown twice, with and without a strength meter, so the only difference is whether the hidden signal strength can be read.

## What I made

A retro radio receiver. A lost broadcast is hiding at one fixed frequency (101.7 MHz). The hidden state is the **signal strength**: how close your dial is to that station.

- **A · Basic:** the frequency, a waveform that gets calmer near the station, static that turns into the broadcast, and "SIGNAL LOCKED" only at 99 % or more. You guess the direction by ear and by the waveform.
- **B · Enhanced:** everything in A, plus a strength meter, a percentage (0–100 %), a word (WEAK, MODERATE, STRONG) and a status line. The hidden state becomes readable at every step.

The rule is the same in both: `strength = 1 − |frequency − 101.7| / 5`. Only the feedback changes.

## Annotated comparison

The annotated comparison of what participants can infer before (A) and after (B) is in [`diagram.svg`](diagram.svg). It opens from the **A / B COMPARISON** button on the page.

**Which state remains understandable when a channel is removed:**
- **Sound off** (SOUND OFF button): in B the strength stays fully readable through the meter, the number and the word. In A only the waveform is left, so the state is much harder to read.
- **Listening only** (not watching the screen): A and B become the same. The extra feedback in B is visual only; by ear you only hear static turning into the broadcast.

## How to use

1. Choose **A · Basic** or **B · Enhanced**. Each switch starts again from 96.5 MHz.
2. Press **START RECEIVER** (sound starts after this click, as browsers require).
3. Drag the big dial sideways, or focus it and use the arrow keys (Home / End jump to the ends). **+** and **−** also work.
4. **PAUSE**, **RESET** and **SOUND ON / OFF** are under the receiver.

Works with mouse, touch and keyboard. The signal state is written in words, not shown only by colour.

## Where the rule lives

`script.js`, in the order DESIGN → state → rule → output → input.

- `DESIGN.hiddenFrequency` (101.7), `receptionRadius` (5 MHz), `lockThreshold` (99 %), `startFrequency` (96.5), `broadcastAudibleFrom`.
- `calculateStrength()`: the rule, the same in A and B.
- `signalWord()`: WEAK below 40 %, MODERATE from 40 %, STRONG from 80 %.
- `render()`: shows the strength meter only when the condition is B.

A smaller `receptionRadius` makes the station harder to find.

## Comparison to try

Start each attempt at 96.5 MHz. Ask a classmate to find the station, first in A, then in B. Then try B once more with the sound off.
Questions to ask: "How did you know which way to turn?" "When were you sure you had found it?"

## Test with one person

I asked a classmate to try both versions of the radio. In A, they used the sound and waveform to guess how close they were to the station. In B, they found it easier to understand their progress because the signal meter and percentage showed the strength clearly. They said the enhanced version made finding the station easier. This helped me see how feedback can make a system more understandable without changing its main rule.

## AI note

I came up with the Frequency 404 concept and designed the interaction around finding a hidden radio signal. My idea was to create two versions of the same radio to show how feedback changes the user's understanding of a system. I planned the hidden signal strength, the frequency dial, and the difference between the basic and enhanced versions. I used AI tools to help develop my idea, implement the code, and organize the README.

- **Tools:** ChatGPT helped me develop the idea and write the code of the game. Claude (Anthropic) helped me add the annotated comparison and this README.
- **One thing I changed:** When I checked the project against the brief, the annotated comparison and an English README were missing, and the Turkish notes file in the folder belonged to another project (Nail Studio). I added the comparison and replaced the notes with the right ones.

## Credits

Made by Aybüke Ulu. No external libraries. Sound: `broadcast.wav`, an English announcement and a retro melody generated with AI-written code for this project. Course material: NMED 3203 Interactive Media Applications lab., Mert Seven, PhD. Turkish setup notes are in `README_TR.txt`.
