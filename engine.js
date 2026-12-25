/* kidcode engine: the adaptive rules, the progress model and the preview builder.
   no dom here on purpose, so the same file runs in the browser and in tests. */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KidCodeEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PROGRESS_KEY = 'kidcode:v1';
  var SANDBOX_KEY = 'kidcode:sandbox:v1';
  var STEPS_AT = 2;   /* wrong tries before we show tiny steps + extra hints */
  var EASIER_AT = 3;  /* wrong tries before we offer the easier task */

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
      var r = src[id];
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
      d.code = typeof r.code === 'string' ? r.code : null;
    });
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
    if (r.done && r.firstTry && r.bonus === 'done') marks.push({ kind: 'bonus', text: '⭐ bonus done' });
    else if (r.done && r.firstTry) marks.push({ kind: 'first', text: '⭐ first try' });
    if (r.usedEasier) marks.push({ kind: 'easy', text: '🌱 easy path' });
    else if (!r.skipped && (r.hints > 0 || r.tried >= STEPS_AT || r.usedSteps)) marks.push({ kind: 'help', text: '🩹 extra help' });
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
    freshRecord: freshRecord,
    freshProgress: freshProgress,
    normalizeProgress: normalizeProgress,
    getStorage: getStorage,
    loadJSON: loadJSON,
    saveJSON: saveJSON,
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
