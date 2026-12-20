# Agency · Vowel Bells

**NMED 3203 Interactive Media Applications · In-class assignment (make-up) · Aybüke Ulu**
**Live:** https://aybukeulu12.github.io/in-class-agency/

## Premise

**01 Agency:** the user is not a spectator; their actions change the system. *Participation can be designed.*

**Design decision in one line:** the kind of letter, not the place of the key, decides which musician plays, so typing a word becomes composing a rhythm.

## What I made

A remix of **Key Orchestra**. You type (or tap) letters and a small band plays them. Every letter also drops a shape with the letter in it onto a poster, so what you play stays visible.

I changed one rule, the mapping between the key and the musician:

- **A · Orchestra rows** (the Key Orchestra idea): the **row** of the key on a Turkish Q keyboard decides who plays. Top row brass ▲, middle row strings ◆, bottom row drums ■.
- **B · Vowel Bells** (my rule): the **kind of letter** decides who plays. Vowels (a e ı i o ö u ü) ring bells ●, consonants hit drums ■.

The notes stay the same in both: every letter always plays its own fixed note.

- **A musical intention it makes possible:** spelling a rhythm. You choose a word for its sound: "AYBÜKE" plays bell, drum, drum, bell, drum, bell.
- **What the system still decides for the participant:** the note of every letter, and which instrument each kind of letter plays. The participant decides the letters, their order and their timing.

The input → rule → response diagram is built into the page, under the keyboard.

## How to use

1. Type any letter on your keyboard, or tap the keys on the screen.
2. Switch between **A · Orchestra rows** and **B · Vowel Bells**. Each switch starts with an empty poster.
3. **Reset poster** clears the poster and keeps the rule.

Sound starts with your first key (browsers ask for a key press or tap first). Holding a key plays it once. Keys that are not letters do nothing. Works with keyboard, mouse and touch. Each instrument has its own shape and label, not only its own colour.

## Where the rules live

Everything is in `script.js`, in the order DESIGN → state → input → rule → output.

- `DESIGN.rows` and `DESIGN.rowInstrument`: rule A, which keyboard row plays which instrument.
- `DESIGN.vowels`, `vowelInstrument`, `consonantInstrument`: rule B.
- `DESIGN.alphabet`, `scale`, `baseNote`, `octaves`: the fixed note of each letter.
- `instrumentFor()`: the rule itself. In A it asks `rowOf(letter)`, in B it asks whether the letter is a vowel.
- `noteFor()`: the note, the same in both rules.
- `DESIGN.showMappingOnKeys`: shows each key's instrument on the on-screen keyboard. Set it to `false` to test whether people discover the rule by ear.

## Comparison to try

Start each attempt with an empty poster. Ask a classmate to type their own name, then play freely for a minute, first with A, then with B. What changes is only the mapping; the keys, notes and poster stay the same.

Questions to ask: "Could you guess which sound the next letter would make?" "What was it based on?"

## Test with one person

I asked a classmate to type their own name in both modes and then experiment with different letters. In Orchestra Rows, they noticed that the instrument changed depending on the keyboard row. In Vowel Bells, they started paying attention to whether a letter was a vowel or a consonant. They found it easier to predict the sound in Vowel Bells after trying a few letters. This showed me how changing the input mapping can change the way a player approaches the same system.

## AI note

I wanted a simple experience where typing a word becomes a way of composing a rhythm. I took the vowel/consonant idea from the Key Orchestra remix brief and chose it among a few options. I made the main design decisions: free play without a goal, the poster of shapes that appears as you type, fixed notes for every letter, and comparing my rule with the original Key Orchestra rule.

- **ChatGPT:** I first asked it to make the Agency assignment. It made "Gravity Playground", a field of shapes you push with the pointer.
- **One thing I rejected:** I rejected Gravity Playground. When I checked it against the brief, it did not start from Key Orchestra, had no sound and no musical intention, and did not work on a phone.
- **Claude (Anthropic):** I used it to write the code.

## Credits

- Remix of **Key Orchestra** (01 Agency), Interactive Media Applications lab., Mert Seven, PhD.
- Sounds are made in code with the Web Audio API. No libraries, no external files.
- Made by Aybüke Ulu.

## Kurulum (TR)

`index.html`, `style.css` ve `script.js` aynı klasörde olmalı. `index.html` dosyasını tarayıcıda açmak yeterli; kurulum veya internet gerekmez. GitHub Pages'te `in-class-agency` klasörü olarak yayınlanır.

**Elle kontrol:** B'de "a" çan, "k" davul çalmalı. A'da "q" nefesli, "a" telli, "z" davul çalmalı. Tuşu basılı tutmak tek nota çalmalı. Reset posteri temizlemeli ama kuralı değiştirmemeli. A ile B arasında geçince poster boşalmalı.
