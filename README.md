# kidcode_

learn to code by poking at a real web page. it's a tiny, friendly learn-to-code site for kids (roughly 8 to 14), made by lunamix_ (astrobunnystar) with a warm paper zine look, a crescent moon, and zero corporate energy.

**live:** https://astrobunnystar.github.io/kidcode/

## what it is

eleven short lessons that go from "what even is html?" to "i brainstormed it, tidied it, and built my own site". each lesson has:

- a short, friendly read (one small idea)
- a tiny example
- a task that says what to try
- a big code editor next to a live preview (preview updates as you type, `run it` checks your code), with **undo** and **redo** buttons for your typing (and ctrl/cmd + z, ctrl/cmd + shift + z)
- kind automatic checks that say what worked and what's missing (never grades, never mean)
- a hint button, tiny steps, and an easier version of the task for when you get stuck

then there's **my own site**: a sandbox with fan page, pet page, game page and blank starters. a kid can keep up to 8 named pages ("my pet page", "my game"), switch between them, rename them, delete one, and each page autosaves on its own. the editor has undo and redo buttons (typing bursts count as one step, reset is a fresh start and not an undo step), and every page can be downloaded as a real `.html` file (named after the page) or copied.

code gets messy as it grows, so the last lessons teach the habits: give things clear names, add comments, keep the page in sections, pull repeated styles into one css class, and brainstorm an idea before building it (lots of ideas fast, write first and judge later, pick a favourite, shrink it to a small first version). the sandbox has the same tidy tool:

- **tidy check:** a friendly button that looks for common mess (long unclosed tags, lots of empty lines, repeated blocks, no comments in a bigger project) and gives kind tips. it is on the sandbox page and on the last three lessons.

everything runs in the browser. plain html, css and js, no build step, no accounts, no backend, no trackers.

## where things are saved

two separate saves in `localStorage`, so one never wipes the other:

- `kidcode:v1` holds lesson progress and lesson drafts only.
- `kidcode:sandbox:v1` holds the kid's own pages. lesson "start over" (labelled "start over (lessons only)"), the jump picker and "i already know this" never read or write this key.

the sandbox does not touch lesson progress, and lesson reset does not touch the sandbox. old single-page sandbox saves are upgraded to a named page automatically, and old saves that still hold the removed planner data load fine and quietly drop it.

## it adapts

the site watches how a kid is doing (locally, in `localStorage`) and adjusts:

- **first try pass:** offered a bonus challenge and the option to skip ahead one lesson.
- **two wrong runs:** the task breaks into tiny steps and extra hints open on their own.
- **three wrong runs:** an easier version of the same task appears (smaller job, smaller checks).
- **i already know this:** the home page has a jump picker. lessons you jump past get marked "jumped past". there's also a skip link on every lesson page.
- the map on the home page only opens unlocked lessons, and little badges show where the site adapted (first try, bonus done, easy path, extra help, jumped past).
- if an older save has a later lesson open (from before the tidy and brainstorm lessons existed), the lessons before it open too. an older save that finished the old "plan first, then build" lesson counts it as the new "brainstorm first, then build" lesson (the draft code starts fresh).

## the files

```
index.html            the home page: hero, progress pips, the lesson map, jump picker
lesson.html           one lesson page (reads ?id=<lesson-id>)
sandbox.html          "my own site" sandbox: pages, editor, preview, undo/redo, tidy check
style.css             the main stylesheet for all three pages
extra.css             the my-pages, undo/redo and tidy-check pieces (all three pages)
lessons.js            all eleven lessons: read, example, task, starter, hints, steps, easier, bonus (and which check to use)
checks.js             the helpers + the kind automatic checks for lessons 1 to 8 (checksLesson1 ... checksLesson9, old numbering)
checks-extra.js       the checks for keep-it-tidy and brainstorm, plus tidy names for build-your-own (plugs into the same registry)
engine.js             adaptive rules + progress model + sandbox pages + editor undo/redo history + tidy helper + preview builder (no dom, runs in node too)
home.js               home page logic
lesson.js             lesson page logic (editor, preview, checks, hints, tidy check, saves)
sandbox.js            sandbox logic (pages, templates, autosave, undo/redo, tidy check, download, copy)
sandbox-templates.js  the four sandbox starters (full html files)
tests/unit.test.cjs   node tests for the checks, adaptive rules, sandbox storage and tidy helper (not needed to run the site)
```

no dependencies. no npm install. open `index.html` and it works.

ui icons (pencil, x, tick, star, paw, play, page, undo, redo, and the arrows in buttons) are small inline svg or plain words, so they never turn into empty boxes when a device is missing a symbol font. arrows in running text are written as `->`.

## how to add a lesson

1. open `lessons.js`. the lessons are one big list called `LESSONS`, in order. the order in the list is the order on the map.
2. copy one of the existing lesson objects and drop it where you want it in the order. give it a new `id` (lowercase, dashes, no spaces).
3. fill in the fields:

```js
{
  id: 'my-new-lesson',            // used in the url: lesson.html?id=my-new-lesson
  title: 'do the thing',
  blurb: 'one line for the map card.',
  read: [                         // short paragraphs, html allowed (<code>, <strong>, links)
    'one small idea per paragraph. keep it friendly.',
    'second paragraph.'
  ],
  example: '<h1>a tiny example</h1>',   // shown as plain text in the "tiny example" box
  task: 'what to try. <code>&lt;code&gt;</code> works here too.',
  starter: '<h2>starter code the lesson opens with</h2>',   // must FAIL the checks at first
  checks: 'checksMyLesson',     // a check by name from checks.js / checks-extra.js, or write a function here
  steps: ['step one', 'step two', 'step three'],            // shown after 2 wrong runs (plain text)
  hints: ['gentle nudge', 'stronger hint', 'very direct', 'basically the answer'],
  easier: {                       // optional but nice: same idea, smaller bite
    task: 'the smaller task.',
    starter: '<h2>smaller starter</h2>',
    checks: 'checksMyLessonEasy'   // the easier checks can be their own name
  },
  bonus: {                        // offered after a first-try pass
    task: 'a small extra challenge.',
    check: 'bonusMyLesson'        // true = bonus done
  },
  tidy: true                      // optional: show the tidy check button on this lesson
}
```

4. write the check functions in `checks.js` (or `checks-extra.js` for newer ones, like the tidy and brainstorm lessons) and add their names to the registry at the bottom of that file. if you prefer, you can skip that and write `checks: function (code) { ... }` straight into the lesson object instead. each check returns a list of `{ ok: true/false, text: 'kind, simple message' }`. the lesson passes when every item is `ok: true`. use `stripHtmlComments(code)` first so starter comments don't count, and give specific messages for common mistakes ("almost, add a closing tag. it looks like `</h1>` right after your words.").
5. that's it. the home map, progress pips, jump picker, lesson page, adaptive steps, easier mode, bonus and tidy check button all read from the list. nothing else to wire up.

tips:

- keep the starter failing the checks, so there is something to do.
- 3 to 4 hints works well. hint 1 is a nudge, the last one is practically the answer.
- keep the reading short. one idea per lesson.
- test with the local server (below) and try a wrong answer twice to see the steps and extra hints kick in.

## how to add a sandbox starter

open `sandbox-templates.js` and add `{ id, name, about, html }` to the list. make `html` a complete page (`<!doctype html>` and all) so the download works as-is. the picker icon comes from `id` in `sandbox.js` (`fan`, `pet`, `game`, `blank`); any other id gets the blank page icon.

## tests

```
node tests/unit.test.cjs
```

covers every lesson check (pass, fail, easier mode, bonus), the adaptive rules, the progress model, sandbox pages, the editor undo/redo history, the tidy tips, old saves with dropped planner data, and that "start over" leaves the sandbox save alone.

## run it locally

```
python3 -m http.server 8000
```

then open http://localhost:8000/ in a browser. (opening `index.html` straight from disk works too.)

## credits

made by lunamix_ / astrobunnystar. go make something weird.

- portfolio: https://astrobunnystar.github.io/
- github: https://github.com/AstroBunnyStar
