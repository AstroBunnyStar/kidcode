/* kidcode engine: the adaptive rules, the progress model, the sandbox pages, the editor history, the tidy helper and the preview builder.
   no dom here on purpose, so the same file runs in the browser and in tests. */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KidCodeEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PROGRESS_KEY = 'kidcode:v1';          /* lesson progress only */
  var SANDBOX_KEY = 'kidcode:sandbox:v1';   /* the kid's own pages. never touched by lesson resets. */
  var STEPS_AT = 2;   /* wrong tries before we show tiny steps + extra hints */
  var EASIER_AT = 3;  /* wrong tries before we offer the easier task */
  var MAX_PAGES = 8;  /* sandbox pages a kid can keep at once */
  var LESSON_ALIASES = { 'brainstorm': 'plan-first' }; /* new lesson id -> old lesson id, so saved progress from the old lesson still counts */

  /* ---------- progress records ---------- */

  function freshRecord(unlocked) {
    return {
      unlocked: !!unlocked,
      done: false,
      skipped: false,
      tried: 0,
      passedTries: null,
      firstTry: false,
      hints: 0,
      usedSteps: false,
      easy: false,
      usedEasier: false,
      normalCode: null,
      bonus: 'none',      /* none | offered | done */
      bonusShown: false,
      code: null
    };
  }

  function freshProgress(ids) {
    var p = { v: 1, lessons: {}, last: null };
    ids.forEach(function (id, i) { p.lessons[id] = freshRecord(i === 0); });
    return p;
  }

  function num(v, fallback) {
    return (typeof v === 'number' && isFinite(v) && v >= 0) ? Math.floor(v) : fallback;
  }

  /* take whatever was in localStorage and make it safe to use */
  function normalizeProgress(raw, ids) {
    var p = freshProgress(ids);
    if (!raw || typeof raw !== 'object') return p;
    var src = (raw.lessons && typeof raw.lessons === 'object') ? raw.lessons : {};
    ids.forEach(function (id) {
      var old = false;
      var r = src[id];
      if (!r && LESSON_ALIASES[id] && src[LESSON_ALIASES[id]]) { r = src[LESSON_ALIASES[id]]; old = true; }
      if (!r || typeof r !== 'object') return;
      var d = p.lessons[id];
      d.unlocked = r.unlocked === true;
      d.done = r.done === true;
      d.skipped = !d.done && r.skipped === true;
      d.tried = Math.min(999, num(r.tried, 0));
      d.passedTries = typeof r.passedTries === 'number' ? r.passedTries : null;
      d.firstTry = r.firstTry === true;
      d.hints = Math.min(99, num(r.hints, 0));
      d.usedSteps = r.usedSteps === true;
      d.easy = r.easy === true;
      d.usedEasier = r.usedEasier === true;
      d.normalCode = typeof r.normalCode === 'string' ? r.normalCode : null;
      d.bonus = (r.bonus === 'done' || r.bonus === 'offered') ? r.bonus : 'none';
      d.bonusShown = r.bonusShown === true;
      d.code = (!old && typeof r.code === 'string') ? r.code : null; /* the reworked lesson gets a fresh starter */
    });
    /* if a later lesson is open in this save (for example from before the newer lessons existed),
       the lessons before it are open too */
    var hi = -1;
    ids.forEach(function (id, i) {
      var e = p.lessons[id];
      if (e.unlocked || e.done || e.skipped) hi = i;
    });
    for (var j = 0; j < hi; j++) p.lessons[ids[j]].unlocked = true;
    p.last = typeof raw.last === 'string' ? raw.last : null;
    if (ids.length) p.lessons[ids[0]].unlocked = true;
    return p;
  }

  /* ---------- storage (never throws) ---------- */

  function getStorage() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        var k = '__kidcode_probe__';
        localStorage.setItem(k, '1');
        localStorage.removeItem(k);
        return localStorage;
      }
    } catch (e) { /* private mode or blocked */ }
    var mem = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      setItem: function (k, v) { mem[k] = String(v); },
      removeItem: function (k) { delete mem[k]; }
    };
  }

  function loadJSON(storage, key, fallback) {
    try {
      var raw = storage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  }

  function saveJSON(storage, key, value) {
    try { storage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  /* ---------- my own site: pages (its own save, never touched by lesson stuff) ---------- */

  function freshSandbox() {
    return { v: 2, activeId: null, pages: [] };
  }

  function nextPageId(s) {
    var used = {};
    s.pages.forEach(function (p) { used[p.id] = true; });
    var n = 1;
    while (used['p' + n]) n++;
    return 'p' + n;
  }

  /* take whatever was in localStorage and make it safe to use */
  function normalizeSandbox(raw) {
    var s = freshSandbox();
    if (!raw || typeof raw !== 'object') return s;
    var seen = {};
    (Array.isArray(raw.pages) ? raw.pages : []).forEach(function (p) {
      if (!p || typeof p !== 'object' || s.pages.length >= MAX_PAGES) return;
      var id = (typeof p.id === 'string' && p.id) ? p.id : nextPageId(s);
      if (seen[id]) id = nextPageId(s);
      seen[id] = true;
      var name = (typeof p.name === 'string' && p.name.trim()) ? p.name.trim().slice(0, 40) : 'my page';
      s.pages.push({
        id: id,
        name: name,
        template: (typeof p.template === 'string' && p.template) ? p.template : 'blank',
        code: (typeof p.code === 'string') ? p.code : ''
      });
    });
    s.activeId = null;
    if (typeof raw.activeId === 'string') {
      for (var i = 0; i < s.pages.length; i++) if (s.pages[i].id === raw.activeId) { s.activeId = raw.activeId; break; }
    }
    if (!s.activeId && s.pages.length) s.activeId = s.pages[0].id;
    /* anything else in an old save (like the removed planner data) is quietly dropped */
    return s;
  }

  function getPage(s, id) {
    for (var i = 0; i < s.pages.length; i++) if (s.pages[i].id === id) return s.pages[i];
    return null;
  }
  function activePage(s) { return getPage(s, s.activeId) || s.pages[0] || null; }

  function addPage(s, name, template, code) {
    if (!s || !Array.isArray(s.pages) || s.pages.length >= MAX_PAGES) return null;
    var clean = (typeof name === 'string' ? name.trim() : '').slice(0, 40);
    if (!clean) clean = 'my page ' + (s.pages.length + 1);
    var page = {
      id: nextPageId(s),
      name: clean,
      template: (typeof template === 'string' && template) ? template : 'blank',
      code: typeof code === 'string' ? code : ''
    };
    s.pages.push(page);
    s.activeId = page.id;
    return page;
  }

  function deletePage(s, id) {
    var idx = -1;
    for (var i = 0; i < s.pages.length; i++) if (s.pages[i].id === id) idx = i;
    if (idx < 0) return false;
    s.pages.splice(idx, 1);
    if (s.activeId === id) s.activeId = s.pages.length ? s.pages[Math.min(idx, s.pages.length - 1)].id : null;
    return true;
  }

  function renamePage(s, id, name) {
    var p = getPage(s, id);
    var clean = (typeof name === 'string' ? name.trim() : '').slice(0, 40);
    if (!p || !clean) return false;
    p.name = clean;
    return true;
  }

  /* file name for "download my page": "my pet page" becomes my-pet-page.html */
  function pageFileName(name) {
    var slug = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
    return (slug || 'my-own-site') + '.html';
  }

  /* "start over" on the home page: clears lesson progress only.
     the sandbox key is never read or written here, so their own pages stay put. */
  function resetProgressIn(storage, ids) {
    var p = freshProgress(ids);
    saveJSON(storage, PROGRESS_KEY, p);
    return p;
  }

  /* ---------- editor history: undo and redo for the code editor ----------
     a small snapshot stack. quick typing is grouped into one undo step, so one press of undo
     takes back a burst of typing, not a single letter. pure logic, so the tests can drive it. */

  var HISTORY_LIMIT = 200;
  var TYPING_GAP = 700; /* ms: typing faster than this counts as one step */

  function createHistory(limit) {
    limit = (typeof limit === 'number' && limit > 0) ? Math.floor(limit) : HISTORY_LIMIT;
    var past = [], future = [], current = '', lastAt = -Infinity;

    function reset(text) {
      past = []; future = []; current = String(text == null ? '' : text); lastAt = -Infinity;
    }
    /* call on every edit with the new editor text */
    function record(next, now) {
      next = String(next == null ? '' : next);
      if (next === current) return false;
      now = (typeof now === 'number') ? now : Date.now();
      if (!(past.length && (now - lastAt) < TYPING_GAP)) past.push(current);
      future = [];
      current = next; lastAt = now;
      if (past.length > limit) past.shift();
      return true;
    }
    function canUndo() { return past.length > 0; }
    function canRedo() { return future.length > 0; }
    function undo() {
      if (!past.length) return null;
      future.push(current);
      current = past.pop();
      lastAt = -Infinity;
      return current;
    }
    function redo() {
      if (!future.length) return null;
      past.push(current);
      current = future.pop();
      lastAt = -Infinity;
      return current;
    }
    function value() { return current; }
    return { reset: reset, record: record, undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, value: value };
  }

  /* ---------- tidy helper: friendly tips about messy code ---------- */

  var TIDY_TAGS = ['p', 'div', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'a', 'button', 'strong', 'em', 'span', 'style', 'script', 'section', 'label'];

  function tidyTips(code) {
    code = String(code == null ? '' : code);
    var tips = [];
    var noComments = code.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');

    /* 1. long unclosed tags: opened more than closed */
    var worst = null;
    TIDY_TAGS.forEach(function (tag) {
      var open = (noComments.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>', 'gi')) || []).length;
      var selfClose = (noComments.match(new RegExp('<' + tag + '(?:\\s[^>]*)?/>', 'gi')) || []).length;
      var close = (noComments.match(new RegExp('</' + tag + '\\s*>', 'gi')) || []).length;
      var diff = open - selfClose - close;
      if (diff > 0 && (!worst || diff > worst.diff)) worst = { tag: tag, diff: diff };
    });
    if (worst) {
      tips.push({ kind: 'unclosed', text: 'you opened ' + worst.diff + ' more <' + worst.tag + '> than you closed. every <' + worst.tag + '> needs a </' + worst.tag + '> to go with it. long pages hide missing tags fast.' });
    }

    /* 2. lots of empty lines */
    var gaps = code.match(/\n[ \t]*\n(?:[ \t]*\n)+/g) || [];
    var huge = gaps.some(function (g) { return g.length >= 5; });
    if (gaps.length >= 2 || huge) {
      tips.push({ kind: 'blank', text: 'lots of empty lines: your code has ' + gaps.length + ' big gap' + (gaps.length === 1 ? '' : 's') + '. delete a few so it is easier to scroll and read.' });
    }

    /* 3. repeated blocks: the same long line shows up 3 or more times */
    var counts = {}, order = [];
    code.split(/\r?\n/).forEach(function (line) {
      var l = line.trim();
      if (l.length < 12) return;
      if (/^(<!--|\/\/|\/\*|\*)/.test(l)) return;
      if (!counts[l]) { counts[l] = 0; order.push(l); }
      counts[l] += 1;
    });
    var repeat = null;
    order.forEach(function (l) { if (counts[l] >= 3 && (!repeat || counts[l] > counts[repeat])) repeat = l; });
    if (repeat) {
      var short = repeat.length > 44 ? repeat.slice(0, 44) + '...' : repeat;
      tips.push({ kind: 'repeat', text: 'the line "' + short + '" shows up ' + counts[repeat] + ' times. that is a copy-paste habit. pull it into one place (a css class, or one script) and use it from the rest.' });
    } else {
      /* the same inline style pasted on several tags */
      var styles = {}, styleRepeat = null;
      var re = /\bstyle\s*=\s*"([^"]{10,})"/gi, m;
      while ((m = re.exec(noComments))) {
        var v = m[1].trim();
        styles[v] = (styles[v] || 0) + 1;
        if (styles[v] >= 3 && !styleRepeat) styleRepeat = v;
      }
      if (styleRepeat) {
        tips.push({ kind: 'repeat', text: 'the same style="..." is pasted on ' + styles[styleRepeat] + ' tags. put it in one css class in <style> and add class="box" (or any name) to each tag instead.' });
      }
    }

    /* 4. no comments at all in a project of any size */
    if (code.trim().length > 100) {
      var hasComment = /<!--[\s\S]*?-->/.test(code) || /\/\*[\s\S]*?\*\//.test(code) || /(^|[^:])\/\/[^\n]*/.test(code);
      if (!hasComment) {
        tips.push({ kind: 'comment', text: 'no comments yet. add a short note with <!-- ... --> in html or /* ... */ in css so future you knows what each part is for.' });
      }
    }
    return tips;
  }

  /* ---------- the map: unlock, done, skip, jump ---------- */

  function isUnlocked(progress, ids, index) {
    var id = ids[index];
    return !!(id && progress.lessons[id] && progress.lessons[id].unlocked);
  }

  function isDone(progress, ids, index) {
    var id = ids[index];
    return !!(id && progress.lessons[id] && progress.lessons[id].done);
  }

  /* where should the "keep going" button point? */
  function pickStart(progress, ids) {
    var i, r;
    for (i = 0; i < ids.length; i++) {
      r = progress.lessons[ids[i]];
      if (r && r.unlocked && !r.done && !r.skipped) return i;
    }
    for (i = 0; i < ids.length; i++) {
      r = progress.lessons[ids[i]];
      if (r && r.unlocked && !r.done) return i;
    }
    return -1; /* everything unlocked is done */
  }

  function doneCount(progress, ids) {
    return ids.filter(function (id) { return progress.lessons[id] && progress.lessons[id].done; }).length;
  }

  function unlockNext(progress, ids, index) {
    var next = ids[index + 1];
    if (next) progress.lessons[next].unlocked = true;
    return next || null;
  }

  /* first-try pass: unlocks the next lesson, offers the bonus, and opens the skip-ahead door */
  function markDone(progress, ids, index) {
    var r = progress.lessons[ids[index]];
    r.firstTry = r.tried === 0 && !r.usedEasier;
    r.passedTries = r.tried;
    r.done = true;
    r.skipped = false;
    if (r.firstTry) r.bonus = 'offered';
    unlockNext(progress, ids, index);
    progress.last = ids[index];
    return r;
  }

  /* count a wrong run. a finished lesson never loses its done mark or its first-try badge. */
  function recordWrong(progress, ids, index) {
    var r = progress.lessons[ids[index]];
    if (!r.done) r.tried += 1;
    return r.tried;
  }

  /* "i already know this": mark this one skipped and open the next. returns next index or -1. */
  function skipLesson(progress, ids, index) {
    var r = progress.lessons[ids[index]];
    if (!r.done) r.skipped = true;
    var next = index + 1;
    if (next < ids.length) {
      progress.lessons[ids[next]].unlocked = true;
      return next;
    }
    return -1;
  }

  /* after a first-try pass: jump over the next lesson to the one after it. returns target index or -1. */
  function skipAheadTarget(ids, index) { return (index + 2 < ids.length) ? index + 2 : -1; }

  function skipAhead(progress, ids, index) {
    var target = skipAheadTarget(ids, index);
    if (target < 0) return -1;
    var mid = progress.lessons[ids[index + 1]];
    if (!mid.done) { mid.skipped = true; mid.unlocked = true; }
    progress.lessons[ids[target]].unlocked = true;
    return target;
  }

  /* home page jump: open everything up to and including index. the ones before get marked skipped. */
  function jumpTo(progress, ids, index) {
    if (!ids.length) return -1;
    index = Math.max(0, Math.min(ids.length - 1, index));
    for (var i = 0; i < index; i++) {
      var r = progress.lessons[ids[i]];
      if (!r.done) { r.skipped = true; r.unlocked = true; }
    }
    progress.lessons[ids[index]].unlocked = true;
    progress.lessons[ids[index]].skipped = false;
    progress.last = ids[index];
    return index;
  }

  /* ---------- adaptive hints ---------- */

  function hintAllowance(tried, totalHints) {
    return Math.max(0, Math.min(totalHints, 1 + Math.max(0, tried)));
  }
  function shouldShowSteps(tried) { return tried >= STEPS_AT; }
  function shouldOfferEasier(tried) { return tried >= EASIER_AT; }
  function shouldAutoReveal(tried) { return tried >= STEPS_AT; }

  /* hints revealed automatically after wrong runs: 2 at two tries, 3 at three tries, all after that */
  function autoHintCount(tried, totalHints) {
    if (!shouldAutoReveal(tried)) return 0;
    return Math.min(totalHints, hintAllowance(tried, totalHints), 2 + (tried - STEPS_AT));
  }

  /* little badges for the map: how did the site adapt for this kid on this lesson? */
  function lessonMarks(progress, ids, index) {
    var r = progress.lessons[ids[index]], marks = [];
    if (!r) return marks;
    if (r.skipped) marks.push({ kind: 'skip', text: 'jumped past' });
    if (r.done && r.firstTry && r.bonus === 'done') marks.push({ kind: 'bonus', text: '* bonus done' });
    else if (r.done && r.firstTry) marks.push({ kind: 'first', text: '* first try' });
    if (r.usedEasier) marks.push({ kind: 'easy', text: 'easy path' });
    else if (!r.skipped && (r.hints > 0 || r.tried >= STEPS_AT || r.usedSteps)) marks.push({ kind: 'help', text: 'extra help' });
    return marks;
  }

  /* ---------- evaluating code ---------- */

  function evaluate(lesson, code, mode) {
    var useEasy = mode === 'easy' && lesson.easier && typeof lesson.easier.checks === 'function';
    var fn = useEasy ? lesson.easier.checks : lesson.checks;
    try {
      var results = fn(String(code == null ? '' : code)) || [];
      var passed = results.length > 0 && results.every(function (r) { return r.ok; });
      return { passed: passed, results: results, mode: useEasy ? 'easy' : 'normal' };
    } catch (e) {
      return {
        passed: false,
        mode: useEasy ? 'easy' : 'normal',
        results: [{ ok: false, text: 'oops, my checker tripped on something in your code. press run again, or grab a hint.' }]
      };
    }
  }

  function evaluateBonus(lesson, code) {
    if (!lesson.bonus || typeof lesson.bonus.check !== 'function') return false;
    try { return !!lesson.bonus.check(String(code == null ? '' : code)); }
    catch (e) { return false; }
  }

  /* ---------- preview + export ---------- */

  var BASE_CSS = 'body{margin:16px;font-family:Georgia,"Times New Roman",Times,serif;color:#1a1a1e;line-height:1.5;background:#fffdf8}img{max-width:100%;height:auto}';
  var ERROR_HOOK = '<scr' + 'ipt>window.onerror=function(m){try{var p=document.getElementById("__oops");if(!p){p=document.createElement("pre");p.id="__oops";p.style.cssText="margin:0;padding:8px 12px;font:13px ui-monospace,Consolas,monospace;background:#fbe8e0;color:#7a2f1f;border-bottom:2px dashed #7a2f1f;white-space:pre-wrap";document.documentElement.insertBefore(p,document.documentElement.firstChild);}p.textContent="oops, your javascript said: "+m;}catch(e){}};</scr' + 'ipt>';

  function isFullDoc(code) { return /<!doctype|<html[\s>]/i.test(String(code || '')); }

  /* the finished file a kid downloads or copies: keep a full page as it is, wrap a snippet in a real page */
  function fullDoc(code) {
    code = String(code == null ? '' : code);
    if (isFullDoc(code)) return code;
    return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>my own site</title>\n<style>\n  ' + BASE_CSS.replace(/}/g, '}\n  ') + '\n</style>\n</head>\n<body>\n' + code + '\n</body>\n</html>\n';
  }

  /* the html that goes into the preview iframe */
  function previewDoc(code) {
    code = String(code == null ? '' : code);
    if (isFullDoc(code)) {
      if (/<head[^>]*>/i.test(code)) return code.replace(/<head[^>]*>/i, function (m) { return m + '<base target="_blank">' + ERROR_HOOK; });
      return ERROR_HOOK + code;
    }
    return '<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>' + BASE_CSS + '</style>' + ERROR_HOOK + '</head><body>' + code + '</body></html>';
  }

  return {
    PROGRESS_KEY: PROGRESS_KEY,
    SANDBOX_KEY: SANDBOX_KEY,
    STEPS_AT: STEPS_AT,
    EASIER_AT: EASIER_AT,
    MAX_PAGES: MAX_PAGES,
    freshRecord: freshRecord,
    freshProgress: freshProgress,
    normalizeProgress: normalizeProgress,
    getStorage: getStorage,
    loadJSON: loadJSON,
    saveJSON: saveJSON,
    freshSandbox: freshSandbox,
    normalizeSandbox: normalizeSandbox,
    nextPageId: nextPageId,
    getPage: getPage,
    activePage: activePage,
    addPage: addPage,
    deletePage: deletePage,
    renamePage: renamePage,
    pageFileName: pageFileName,
    resetProgressIn: resetProgressIn,
    createHistory: createHistory,
    tidyTips: tidyTips,
    isUnlocked: isUnlocked,
    isDone: isDone,
    pickStart: pickStart,
    doneCount: doneCount,
    unlockNext: unlockNext,
    markDone: markDone,
    recordWrong: recordWrong,
    skipLesson: skipLesson,
    skipAheadTarget: skipAheadTarget,
    skipAhead: skipAhead,
    jumpTo: jumpTo,
    hintAllowance: hintAllowance,
    shouldShowSteps: shouldShowSteps,
    shouldOfferEasier: shouldOfferEasier,
    shouldAutoReveal: shouldAutoReveal,
    autoHintCount: autoHintCount,
    lessonMarks: lessonMarks,
    evaluate: evaluate,
    evaluateBonus: evaluateBonus,
    isFullDoc: isFullDoc,
    fullDoc: fullDoc,
    previewDoc: previewDoc
  };
});
