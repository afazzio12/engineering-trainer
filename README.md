# Engineering Trainer

A personal learning app that teaches electronics through short, interactive lessons, with an explanation of *why* after every answer.

This is the **phase 2 prototype**: the lesson player and the first eight lessons (Chapter 1, sections 1.1 and 1.2). The plans it was built from are in [docs/](docs/).

## Running it on this Mac

You need to do this in the Terminal app, from this folder.

Start the app:

```bash
npm run dev
```

Then open <http://localhost:5173> in a browser. Leave the Terminal window open while you use the app. To stop it, click the Terminal window and press Control-C.

The first time on a new computer, run `npm install` once beforehand. It downloads the building blocks the app is made from.

### Trying it on your iPhone or iPad

While `npm run dev` is running, the Terminal shows a second address labelled **Network**, such as `http://192.168.1.20:5173`. Open that address in Safari on a phone or tablet that is on the same Wi-Fi.

This is fine for trying things out. Progress saved this way lives in that device's browser. Installing it properly as a home-screen app, with offline use, needs the app to be put on a web host. That is a later step.

## Checking that nothing is broken

```bash
npm run check
```

This runs two things:

- a **type check**, which catches mistakes in the code;
- the **tests**, which include a lesson checker. It reads every lesson file and fails if a lesson is put together wrongly, or if a number in a lesson disagrees with what the circuit simulator calculates.

## Where things are

| Folder | What is in it |
| --- | --- |
| `docs/` | The product plan, course map, curriculum and sample lesson from phase 1 |
| `content/electronics/` | The lessons themselves, as readable text files. `course.yaml` is the outline; `lessons/` has one file per lesson |
| `src/sim/` | The circuit simulator: works out the current in a circuit |
| `src/scenes/` | The pictures and animations: the circuit loop, bicycle chain, charges, and so on |
| `src/player/` | The lesson player: predictions, experiments, questions, feedback, recap |
| `src/state/` | Progress, XP, the streak, and the review schedule |
| `src/pages/` | The home screen, review session and settings |

## Editing a lesson

Lessons are plain text. Open a file such as `content/electronics/lessons/1.2.2.yaml` in any text editor, change the wording, and save. If the app is running it updates straight away.

Indentation matters in these files. If the app shows an error after an edit, run `npm run check`: it will name the file and the place.

## Trying out the review system

Reviews come due the day after a lesson. To see one without waiting, open **Settings** (the gear on the home screen) and use **Jump ahead one day** under Testing tools. It resets when the page is reloaded.

## Your progress

Progress is stored only in the browser you use, on that device. **Settings → Save a backup file** makes a copy you can keep or move to another device with **Restore from a file**.
