# kidcode_

learn to code by poking at a real web page. it's a tiny, friendly learn-to-code site for kids (roughly 8 to 14), made by lunamix_ (astrobunnystar) with a warm paper zine look, a crescent moon, and zero corporate energy.

**live:** https://astrobunnystar.github.io/kidcode/

## what it is

nine short lessons that go from "what even is html?" to "i built my own site". each lesson has:

- a short, friendly read (one small idea)
- a tiny example
- a task that says what to try
- a big code editor next to a live preview (preview updates as you type, `run it` checks your code)
- kind automatic checks that say what worked and what's missing (never grades, never mean)
- a hint button, tiny steps, and an easier version of the task for when you get stuck

then there's **my own site**: a sandbox with fan page, pet page, game page and blank starters. write anything, watch it live, download it as `my-own-site.html` or copy the code.

everything runs in the browser. plain html, css and js, no build step, no accounts, no backend, no trackers. progress, drafts and your sandbox page are saved in `localStorage` on the kid's device only.

## it adapts

the site watches how a kid is doing (locally, in `localStorage` under `kidcode:v1` and `kidcode:sandbox:v1`) and adjusts:

- **first try pass:** offered a bonus challenge and the option to skip ahead one lesson.
- **two wrong runs:** the task breaks into tiny steps and extra hints open on their own.
- **three wrong runs:** an easier version of the same task appears (smaller job, smaller checks).
- **i already know this:** the home page has a jump picker. lessons you jump past get marked "jumped past". there's also a skip link on every lesson page.
- the map on the home page only opens unlocked lessons, and little badges show where the site adapted (first try, bonus done, easy path, extra help, jumped past).

## the files

```
index.html            the home page: hero, progress pips, the lesson map, jump picker
lesson.html           one lesson page (reads ?id=<lesson-id>)
sandbox.html          "my own site" sandbox
style.css             one stylesheet for all three pages
lessons.js            all nine lessons: read, example, task, starter, hints, steps, easier, bonus (and which check to use)
checks.js             the helpers + the kind automatic checks for every lesson (checksLesson1 ... checksLesson9)
engine.js             adaptive rules + progress model + preview builder (no dom, runs in node too)
home.js               home page logic
lesson.js             lesson page logic (editor, preview, checks, hints, saves)
sandbox.js            sandbox logic (templates, autosave, download, copy)
sandbox-templates.js  the four sandbox starters (full html files)
```

no dependencies. no npm install. open `index.html` and it works.

## how to add a lesson

1. open `lessons.js`. the lessons are one big list called `LESSONS`, in order. the order in the list is the order on the map.
2. copy one of the existing lesson objects and drop it at the end (or wherever you want it in the order). give it a new `id` (lowercase, dashes, no spaces).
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
  checks: 'checksMyLesson',     // a check by name from checks.js, or write a function here
  steps: ['step one', 'step two', 'step three'],            // shown after 2 wrong runs (plain text)
  hints: ['gentle nudge', 'stronger hint', 'very direct', 'basically the answer'],
  easier: {                       // optional but nice: same idea, smaller bite
    task: 'the smaller task.',
    starter: '<h2>smaller starter</h2>',
    checks: 'checksMyLessonEasy'   // the easier checks can be their own name in checks.js
  },
  bonus: {                        // offered after a first-try pass
    task: 'a small extra challenge.',
    check: 'bonusMyLesson'        // true = bonus done
  }
}
```

4. write the check functions in `checks.js` (they are all `checksLessonX` / `bonusLessonX` there) and add their names to the `return { ... }` list at the bottom of `checks.js`. if you prefer, you can skip that and write `checks: function (code) { ... }` straight into the lesson object instead. each check returns a list of `{ ok: true/false, text: 'kind, simple message' }`. the lesson passes when every item is `ok: true`. use `stripHtmlComments(code)` first so starter comments don't count, and give specific messages for common mistakes ("almost, add a closing tag. it looks like `</h1>` right after your words.").
5. that's it. the home map, progress pips, jump picker, lesson page, adaptive steps, easier mode and bonus all read from the list. nothing else to wire up.

tips:

- keep the starter failing the checks, so there is something to do.
- 3 to 4 hints works well. hint 1 is a nudge, the last one is practically the answer.
- keep the reading short. one idea per lesson.
- test with the local server (below) and try a wrong answer twice to see the steps and extra hints kick in.

## how to add a sandbox starter

open `sandbox-templates.js` and add `{ id, name, emoji, about, html }` to the list. make `html` a complete page (`<!doctype html>` and all) so the download works as-is.

## run it locally

```
python3 -m http.server 8000
```

then open http://localhost:8000/ in a browser. (opening `index.html` straight from disk works too.)

## credits

made by lunamix_ / astrobunnystar. go make something weird.

- portfolio: https://astrobunnystar.github.io/
- github: https://github.com/AstroBunnyStar
