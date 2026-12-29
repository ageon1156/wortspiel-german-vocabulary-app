# Wortspiel

A German vocabulary game for one learner, with separate A2 and B1 modes (300 words each). It runs in the browser, works offline once
installed, and saves progress only on your device.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

| Command | What it does |
|---|---|
| `npm test` | Runs the tests |
| `npm run build` | Builds the finished app into `dist/` |
| `npm run preview` | Serves the finished app, including offline support |

## Open it on your phone

**To install it and use it offline**, the app needs a secure address (https), such as GitHub Pages.
On GitHub's free plan, Pages only works if the repository is public. The published site itself is
normally public too, even from a private repository on a paid plan.

1. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Open the **Actions** tab, choose **Deploy** and press **Run workflow**.
3. Repeat step 2 whenever you want to publish a newer version.
4. Open the address it shows on your phone.
   - **iPhone (Safari):** Share → Add to Home Screen.
   - **Android (Chrome):** menu ⋮ → Install app, or Add to Home screen.

Your progress is never uploaded. It stays on your phone.

**For a quick look** with phone and computer on the same Wi-Fi, run `npm run dev` and open the
"Network" address it prints. Installing and offline use don't work this way.

**Sound** needs a German (de-DE) voice on the device. Without one you see only the written
pronunciation. Phones usually let you add voices in the text-to-speech settings.

## Back up your progress

Settings → **Export file** saves everything as JSON, and **Import file** loads it on another device.
Do this now and then: clearing your browser data also clears your progress.

## Add words

Add an entry to `data/words.json`:

```json
{
  "id": "teller",
  "level": "A2",
  "german": "Teller",
  "article": "der",
  "plural": "Teller",
  "wordType": "noun",
  "english": "plate",
  "pronunciation": "TEL-er",
  "example": "Ich brauche noch einen Teller.",
  "exampleEnglish": "I need one more plate.",
  "topic": "Essen",
  "image": null
}
```

- `id` must be unique. Never change it later, because your progress is stored under it.
- `level` is `"A2"` or `"B1"`: the mode the word appears in.
- `article` is `null` for words that aren't nouns. `plural` is `null` if there isn't one.
- `english` must differ from every other word, because Type It asks for it.
- `image` is an emoji, `"icon:name"` for the file `src/assets/icons/name.svg`, or `null` if the word is hard to picture.
- A new `topic` appears by itself in the mode its words belong to. The tests expect at least 10 words per topic and
  300 per mode, so update that number in `src/lib/modes.test.ts` when you add words.
- A game is switched off for a topic that has fewer than 3 words for it, such as Picture Match for "Kleine Wörter".

### Add a story chapter

Chapters are in `data/stories.json`. Put the vocabulary in square brackets, and add the word's `id` if the
form is different: `Sie braucht [Butter] und drei [Eier|ei].` Each chapter needs at least 10 marked words from
its own mode, and three questions. The tests check this, and expect one chapter for each of the first five topics in each mode.

### Helper files

Four helper files are optional:

| File | Use it when |
|---|---|
| `data/picture-conflicts.json` | Two pictures could be mixed up. They then never share a round. |
| `data/synonyms.json` | Another German word is also right. Type It then asks for a different one instead of marking it wrong. |
| `data/word-order.json` | The example sentence has other correct word orders. |
| `data/ein-sentences.json` | You want more sentences for ein/eine/einen. Examples with "ein/eine/einen + word" are used automatically. |

Run `npm test` afterwards. It catches missing fields, duplicates and helper entries that don't fit.

## How learning works

- **A2 and B1** are separate: each has its own words, boxes, topic bars, daily session and boss. XP, level,
  streak and best scores are shared.
- **Boxes:** words come back after 1, 2, 4, 8 and 16 days. A right answer moves a due word up one box, at
  most once a day. A wrong answer sends it back to box 1.
- **"Almost"** (capitals or umlauts) keeps the word in its box and earns half the XP.
- **der/die/das Race** can move a word down but not up, because it only tests the article.
- **Stories:** the word questions count like the other games. The questions about what happened only earn XP.
- **Memory Pairs, Sentence Builder and ein/eine/einen** earn XP but don't move words, because they
  test memory and grammar rather than the word itself.
- **New words** come from the daily session and from the questions after a story, up to 10 a day in each mode
  altogether.
- **XP** never goes down. Three or more right answers in a row earn a combo bonus.
- **Boss Round** takes the 10 weakest words you have met. 8 right answers win.

## Code

- `src/lib/`: answer checking, spaced repetition, sessions and saving, with tests alongside
- `src/modes/`: one file per game
- `data/`: all vocabulary

## Pictures, font and licences

- **Icons** in `src/assets/icons/` are from [Material Design Icons](https://pictogrammers.com/library/mdi/)
  by Pictogrammers (`@mdi/svg` 7.4.47), under the Apache License 2.0. The licence is in the same folder.
- **Emoji** are drawn by your own device, so nothing is bundled.
- **Font:** Atkinson Hyperlegible Next, under the SIL Open Font License 1.1, from `@fontsource-variable`.
