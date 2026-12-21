# Reciprocity · Nail Studio

**NMED 3203 Interactive Media Applications · In-class assignment (make-up) · Aybüke Ulu**
**Live:** https://aybukeulu12.github.io/in-class-reciprocity/

## Premise

**02 Reciprocity:** every action expects a response. *Design the dialogue, not the message.*

**Design decision in one line:** the nail artist remembers every colour you say no to, so each answer depends on the turns before it.

## What I made

A virtual nail salon where you paint your nails together with a nail artist.

1. **Paint a nail:** tap a nail, then a colour.
2. **The artist answers:** she suggests a colour for the next nail.
3. **Say yes or no:** "Yes, paint it" or "No, something else".

In rule **B · She remembers**, every no is kept. She never suggests a refused colour again, she changes direction, and her face changes. In rule **A · She forgets**, every reply starts from zero: you can say no again and again and she keeps suggesting the same colour.

## The new response state

**"Curious, trying a new direction"**

- **Entry rule:** you say no in rule B. The colour is stored in her memory and your no-streak goes up.
- **Visible behaviour:** she tilts her head with a "?", says how many times you said no, jumps further along the palette and never suggests a refused colour again. Refused colours are crossed out in the palette and listed under "She remembers you said no to".
- **Possible next turn:** yes → she is delighted and paints it · no → she stays curious and jumps further · you paint your own colour → she is friendly again (the memory of your no's stays).

## A three-turn sequence (rule B)

| Turn | You | She answers | Her mood | She remembers |
|---|---|---|---|---|
| 1 | Paint the Thumb Bubblegum | "Lovely, Bubblegum on your Thumb! Shall I paint Ballet Pink on your Index?" | ☺ Friendly | nothing yet |
| 2 | "No, something else" | "Hmm, you said no once. Let's try something different: Lavender on your Index?" | 🤔 Curious | Ballet Pink |
| 3 | "Yes, paint it" | "Yay! Lavender on your Index. Paint another nail and I'll suggest again." | ✨ Delighted | Ballet Pink |

In rule A the same moves get "How about Ballet Pink on your Index?" every time, with a neutral face.

**What the system remembers:** only the colours you refused and how many no's in a row.
**What the participant reads as an attitude:** her face and words, friendly, curious, delighted. She seems to listen and care, but the rule only counts no's.

The diagram is in [`diagram.svg`](diagram.svg) and linked at the bottom of the page.

## How to use

- Tap a nail, then a colour. Answer with **Yes, paint it** / **No, something else**, or the **Y** / **N** keys.
- **Compare:** switch between **A · She forgets** and **B · She remembers**. Each switch starts fresh.
- **Extras:** change the shape or tap a charm to add it to the selected nail (up to 3).
- **Reset** clears the nails and the conversation and keeps the rule.

Works with mouse, touch and keyboard. Moods are shown with a face and a written label, not only colour.

## Where the rules live

`script.js`, in the order DESIGN → state → input → rule → output.

- `DESIGN.consultant`: `suggestedOffset`, `rejectionStep` (how far she jumps after each no), `curiousAfter`, `delightedMs`.
- `DESIGN.moods`: the faces and labels.
- `state.consultant.rejected` (her memory) and `streak` (no's in a row).
- `makeSuggestion()`: chooses the next colour; in B it skips refused colours and jumps further.
- `paint()`, `sayYes()`, `sayNo()`: the three moves.

## Test with one person

I asked a classmate to try both rules. In A, the artist kept suggesting the same colour even after several no's. In B, she remembered the refused colours and suggested different ones. My classmate noticed the difference and understood that the artist was responding to previous choices. This showed how changing one rule could make the interaction feel more like a conversation.

## AI note

I came up with the Nail Studio idea to explore how an interactive system can respond to a person's choices and remember previous answers. I wanted to create a virtual nail salon where the artist reacts differently depending on whether the user accepts or refuses a suggestion. AI tools helped me develop the idea, write the code, and organize the README. I decided on the two rules, the memory system, the mood changes, and how the artist's responses would change throughout the interaction.

- **Tools:** Claude (Anthropic) wrote the code of this version.
- **One thing I changed:** The first version felt too complicated: the artist was a small text box at the bottom of the page, with no face. I asked for a simpler page where her face and mood are visible, and chose the "Nail Artist" design among three options.

## Credits

Made by Aybüke Ulu. No external libraries. Course material: NMED 3203 Interactive Media Applications lab., Mert Seven, PhD. Turkish setup notes are in `README_TR.txt`.
