# Tomorrow's Front Page

*Last night, something happened at the harbour. The same event can be told in different ways by different people. So which story will make tomorrow's paper?*

**NMED 3203 Interactive Media Applications · Final Project · Aybüke Ulu**

**Live project:** https://aybukeulu12.github.io/final/

## Form

**Interactive Experience**

Tomorrow's Front Page is an interactive experience about how the news can tell the same event in different ways.

The participant frames a photo of the same night at the harbour, chooses a word to describe what happened, and selects a witness's quote and the fact the story opens with. These choices are used to create a unique headline and front page.

## Premises

### Agency

**In the experience:** The participant decides which part of the photo is shown, which word describes the event, whose voice is quoted, and which fact comes first. These choices change how the story is told and the impression it leaves on the reader.

**In the code:** In script.js, the functions setCrop(), choose(), measure() and buildEdition() process the participant's decisions. The related code is marked PREMISE · AGENCY.
### Reciprocity

**In the experience:** The work responds to the participant's choices. The front page is created live, and the words that change flash. The sound also follows what is inside the frame.

After printing, the work responds three more times: it shows the part of the photo that readers will never see, the harbour square and the witnesses one week later, and *The Evening Courier*, which tells the opposite story using the same photo.

**In the code:** The functions `render()`, `flashChanges()`, `printEdition()` and `rivalChoices()` manage the visual responses. The `apply()` function in `sound.js` controls the sound. The related code is marked `PREMISE · RECIPROCITY`.

## The Two Challenge Tests

- **Zero participation:** With no choices, the work shows an empty front page with grey lines, an empty photo box, and the message "Tomorrow's front page has not been written yet." It cannot be printed until all four choices are made.
- **Two participants:** Two people can frame the same photo differently and choose different words, witnesses and facts. This creates two front pages with different meanings and different possible futures for the harbour.

## Access

- **Keyboard:** Arrow keys move the frame. Shift with the arrow keys makes bigger steps. The + and − keys control zoom. Tab, Enter and Space can be used to reach and select the choices.
- **Reduced motion:** With `prefers-reduced-motion`, flashing and reveal animations are switched off.
- **Colour:** Meaning is never communicated through colour alone. Choices and changes are also explained with words.
- **Mobile:** The project works on mobile devices.
- **Privacy:** No personal data is collected, and nothing is saved.

## Libraries

No external JavaScript library was used. The experience is built with plain HTML, CSS and JavaScript. This allows the interactions and rules to be controlled directly in my own code.

## Credits

**Photos:** The harbour photo and the three photos showing the harbour one week later were generated with AI. Figma AI was used for the first versions, and ChatGPT was used for the final realistic versions.

**Fonts:** Playfair Display, UnifrakturMaguntia, Source Serif 4 and Libre Franklin, under the SIL Open Font License, via Fontsource.

**Sounds:**
- Harbour and waves: *0 A.D.* by Wildfire Games, CC BY-SA 3.0.
- Crowd: Ted John, OpenRCT2 OpenSoundEffects, CC BY 4.0.
- Screams: Karst van Galen Last, OpenRCT2 OpenSoundEffects, CC BY 4.0.
- Music: "El Capitan" by John Philip Sousa (public domain), from OpenRCT2 OpenMusic.
- Firework bursts: fireworks-js by Vitalij Ryndin, MIT License.
- Siren and crackle: created in code.

## AI Use Note

AI tools were used to support the development process.

- **Claude:** Used for coding, testing and sound editing.
- **Figma AI:** Used for initial visual experiments and design drafts.
- **ChatGPT:** Used to develop project ideas and generate the final realistic images.

The project concept, interaction structure and final design decisions were made by me.

## Process

The development process, interaction flow diagrams, design versions, photo alternatives and user tests are documented in `process/README.md`.
