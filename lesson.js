/* lesson page: editor, live preview, checks, adaptive hints, saves. */
(function () {
  'use strict';

  var E = window.KidCodeEngine;
  var LESSONS = window.KIDCODE_LESSONS || [];
  var IDS = LESSONS.map(function (l) { return l.id; });
  var storage = E.getStorage();
  var progress = E.normalizeProgress(E.loadJSON(storage, E.PROGRESS_KEY, null), IDS);
  var params = new URLSearchParams(location.search);
  var id = params.get('id');
  var index = IDS.indexOf(id);
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(elId) { return document.getElementById(elId); }

  /* inline svg marks for the check list. no font is needed, so they render on every device. */
  var MARK_OK = '<svg viewBox="0 0 12 12" width="13" height="13" aria-hidden="true" focusable="false"><path d="M1.8 6.6l2.7 2.7 5.7-6.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var MARK_NEXT = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M3.5 1.5L8.5 6l-5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  if (!id) {
    var pick = E.pickStart(progress, IDS);
    location.replace('lesson.html?id=' + encodeURIComponent(IDS[pick < 0 ? 0 : pick]));
    return;
  }
  if (index < 0) {
    showNote('hmm, i cannot find that lesson.', 'maybe the link has a typo in it. the map has all of them.', [{ label: 'open the map ->', href: 'index.html#map', cls: 'btn btn--go' }]);
    return;
  }

  var lesson = LESSONS[index];
  var rec = progress.lessons[lesson.id];

  if (!rec.unlocked && !rec.done) {
    var prev = index > 0 ? LESSONS[index - 1] : null;
    var links = [];
    if (prev) links.push({ label: 'go to lesson ' + index + ': ' + prev.title + ' ->', href: 'lesson.html?id=' + encodeURIComponent(prev.id), cls: 'btn btn--go' });
    links.push({ label: 'open the map', href: 'index.html#map', cls: 'btn btn--quiet' });
    showNote('this lesson is locked for now.', (prev ? 'lesson ' + index + ' (' + prev.title + ') comes first. finish it and this one pops open. ' : '') + 'if you already know the earlier stuff, you can jump ahead from the map.', links);
    return;
  }

  /* ---------- state ---------- */

  var mode = (rec.easy && lesson.easier) ? 'easy' : 'normal';
  var lastCheckedCode = null;
  var lastEval = null;
  var lastInfo = null;
  var timer = null;
  var escaped = false;

  var editor = $('editor');
  var preview = $('preview');
  var feedback = $('feedback');
  var hintBtn = $('hintBtn');
  var hintBox = $('hintBox');
  var saveNote = $('saveNote');
  var tidyBtn = $('tidyBtn');
  var tidyBox = $('tidyBox');
  var barBtn = $('barBtn');
  var barNext = index < LESSONS.length - 1 ? lessonHref(index + 1) : 'sandbox.html';
  var undoBtn = $('undoBtn');
  var redoBtn = $('redoBtn');
  var history = E.createHistory(200);

  function save() { E.saveJSON(storage, E.PROGRESS_KEY, progress); }
  function lessonHref(i) { return 'lesson.html?id=' + encodeURIComponent(IDS[i]); }

  function showNote(title, text, links) {
    var wrap = $('lockedNote');
    wrap.hidden = false;
    wrap.innerHTML = '';
    $('lessonBody').hidden = true;
    var h = document.createElement('h1');
    h.textContent = title;
    var p = document.createElement('p');
    p.textContent = text;
    wrap.appendChild(h);
    wrap.appendChild(p);
    var row = document.createElement('div');
    row.className = 'fb-actions';
    links.forEach(function (l) {
      var a = document.createElement('a');
      a.className = l.cls || 'btn';
      a.href = l.href;
      a.textContent = l.label;
      row.appendChild(a);
    });
    wrap.appendChild(row);
    document.title = 'kidcode';
  }

  /* ---------- static lesson text ---------- */

  function renderStatic() {
    document.title = lesson.title + ' · kidcode';
    $('lessonTitle').textContent = lesson.title;
    $('lessonBlurb').textContent = lesson.blurb;
    $('lessonCounter').textContent = 'lesson ' + (index + 1) + ' of ' + LESSONS.length;
    $('lessonRead').innerHTML = lesson.read.map(function (p) { return '<p>' + p + '</p>'; }).join('');
    $('lessonExample').textContent = lesson.example;
    $('skipLink').textContent = index < LESSONS.length - 1 ? 'i already know this one, jump to the next lesson ->' : 'i already know this one, take me to my own site ->';
  }

  function currentTaskHtml() { return (mode === 'easy' && lesson.easier) ? lesson.easier.task : lesson.task; }
  function currentStarter() { return (mode === 'easy' && lesson.easier) ? lesson.easier.starter : lesson.starter; }

  /* ---------- adaptive ui ---------- */

  function updateAdaptiveUI() {
    var tried = rec.tried;
    var total = lesson.hints.length;
    var allow = E.hintAllowance(tried, total);
    var shown = Math.min(rec.hints, total);

    $('taskText').innerHTML = currentTaskHtml();
    $('modeTag').hidden = mode !== 'easy';

    /* easy mode banner + way back */
    var easySwitch = $('easySwitch');
    if (mode === 'easy') {
      easySwitch.hidden = false;
      easySwitch.innerHTML = '<p><strong>easy mode is on.</strong> smaller task, smaller checks. <button class="btn btn--tiny" id="backToNormal" type="button">back to the normal task</button></p>';
    } else {
      easySwitch.hidden = true;
      easySwitch.innerHTML = '';
    }

    /* tiny steps after a couple of wrong runs */
    var showSteps = E.shouldShowSteps(tried);
    $('stepsBox').hidden = !showSteps;
    if (showSteps) {
      if (!rec.usedSteps) { rec.usedSteps = true; save(); }
      var ol = $('stepsList');
      if (ol.childElementCount !== lesson.steps.length) {
        ol.innerHTML = '';
        lesson.steps.forEach(function (step) {
          var li = document.createElement('li');
          li.textContent = step;
          ol.appendChild(li);
        });
      }
    }

    /* easier version after a few more wrong runs */
    $('easierOffer').hidden = !(E.shouldOfferEasier(tried) && mode !== 'easy' && lesson.easier);

    /* hints */
    var list = $('hintList');
    list.innerHTML = '';
    for (var i = 0; i < shown; i++) {
      var li = document.createElement('li');
      li.textContent = lesson.hints[i];
      list.appendChild(li);
    }
    hintBox.hidden = shown === 0 || rec.done;
    hintBtn.hidden = rec.done;
    hintBtn.setAttribute('aria-expanded', (shown > 0 && !rec.done) ? 'true' : 'false');

    var canHint = shown < allow && shown < total && !rec.done;
    hintBtn.disabled = !canHint;
    if (shown >= total) hintBtn.textContent = 'that is all the hints i have';
    else if (canHint) hintBtn.textContent = shown === 0 ? 'stuck? give me a hint' : 'give me another hint';
    else hintBtn.textContent = 'press run it once more for another hint';

    if (shown < total) {
      if (canHint) $('hintMore').textContent = (allow - shown) + ' more hint' + (allow - shown === 1 ? '' : 's') + ' ready if you need them.';
      else $('hintMore').textContent = 'want another hint? press run it once more and i will open the next one for you.';
    } else {
      $('hintMore').textContent = 'that is every hint i have for this one. you have got this.';
    }

    /* gentle try counter */
    $('runCount').textContent = (!rec.done && tried > 0) ? 'tries so far: ' + tried + '. totally normal.' : '';
  }

  /* ---------- preview + draft saving ---------- */

  function updatePreview() { preview.srcdoc = E.previewDoc(editor.value); }

  editor.addEventListener('input', function () {
    clearTimeout(timer);
    history.record(editor.value);
    updateHistoryButtons();
    saveNote.textContent = '';
    timer = setTimeout(function () {
      updatePreview();
      rec.code = editor.value;
      save();
      saveNote.textContent = 'saved';
    }, 320);
  });

  /* ---------- undo / redo: typing history for the editor ---------- */

  function updateHistoryButtons() {
    if (undoBtn) undoBtn.disabled = !history.canUndo();
    if (redoBtn) redoBtn.disabled = !history.canRedo();
  }

  /* put one history step into the editor: preview, draft and caret follow along */
  function applyHistory(next) {
    if (next === null) return;
    clearTimeout(timer);
    editor.value = next;
    updatePreview();
    rec.code = next;
    save();
    saveNote.textContent = 'saved';
    updateHistoryButtons();
    editor.focus();
    editor.selectionStart = editor.selectionEnd = next.length;
  }
  function doUndo() { applyHistory(history.undo()); }
  function doRedo() { applyHistory(history.redo()); }

  if (undoBtn) undoBtn.addEventListener('click', doUndo);
  if (redoBtn) redoBtn.addEventListener('click', doRedo);

  editor.addEventListener('keydown', function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (ev.key === 'z' || ev.key === 'Z')) { ev.preventDefault(); if (ev.shiftKey) doRedo(); else doUndo(); return; }
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && (ev.key === 'y' || ev.key === 'Y')) { ev.preventDefault(); doRedo(); return; }
    if (ev.key === 'Escape') { escaped = true; return; }
    if (ev.key === 'Tab' && !ev.shiftKey && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !escaped) {
      ev.preventDefault();
      var s = editor.selectionStart, e2 = editor.selectionEnd, v = editor.value;
      editor.value = v.slice(0, s) + '  ' + v.slice(e2);
      editor.selectionStart = editor.selectionEnd = s + 2;
      editor.dispatchEvent(new Event('input'));
    }
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); doRun(); }
    escaped = false;
  });
  editor.addEventListener('blur', function () { escaped = false; });

  /* ---------- feedback builders ---------- */

  function resultsList(results) {
    var ul = document.createElement('ul');
    ul.className = 'checks';
    results.forEach(function (r) {
      var li = document.createElement('li');
      li.className = 'check ' + (r.ok ? 'check--ok' : 'check--no');
      var mark = document.createElement('span');
      mark.className = 'check-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = r.ok ? MARK_OK : MARK_NEXT;
      var sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = r.ok ? 'done: ' : 'not yet: ';
      var txt = document.createElement('span');
      txt.textContent = r.text;
      li.appendChild(mark);
      li.appendChild(txt);
      li.insertBefore(sr, txt);
      ul.appendChild(li);
    });
    return ul;
  }

  function renderBonus(state) {
    var box = document.createElement('div');
    box.className = 'bonus-box' + (rec.bonus === 'done' ? ' bonus--done' : (state === 'tried' ? ' bonus--waiting' : ''));
    box.id = 'bonusBox';
    var h = document.createElement('h3');
    h.textContent = rec.bonus === 'done' ? 'bonus challenge done!' : 'bonus challenge';
    var p = document.createElement('p');
    p.innerHTML = lesson.bonus.task;
    box.appendChild(h);
    box.appendChild(p);
    if (rec.bonus === 'done') {
      var done = document.createElement('p');
      done.textContent = 'you went above and beyond. certified cool.';
      box.appendChild(done);
    } else if (state === 'tried') {
      var wait = document.createElement('p');
      wait.textContent = 'not yet on the bonus. you already passed the main task, so this is just for fun. tweak your code and press run it again.';
      box.appendChild(wait);
    } else {
      var go = document.createElement('p');
      go.textContent = 'optional, just for fun. edit your code, then press run it and i will check the bonus too.';
      box.appendChild(go);
    }
    return box;
  }

  function renderPass(res, info) {
    feedback.hidden = false;
    feedback.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'fb fb--pass';

    var head = document.createElement('p');
    head.className = 'fb-head';
    head.textContent = mode === 'easy' ? 'nice! easy mode cleared.' : 'nice! you did it.';

    var sub = document.createElement('p');
    sub.className = 'fb-sub';
    if (info.wasDone) sub.textContent = 'you finished this one already. replay it any time, or keep going.';
    else if (mode === 'easy') sub.textContent = 'the easy version is done. when you feel like it, come back and try the normal task from the map. no rush.';
    else if (rec.firstTry) sub.textContent = 'first try too. ok, show-off. (that is a compliment.)';
    else sub.textContent = 'that took a few tries and you kept going. that is the whole skill, honestly.';

    box.appendChild(head);
    box.appendChild(sub);
    box.appendChild(resultsList(res.results));

    if (rec.bonusShown && lesson.bonus) box.appendChild(renderBonus(info.bonusState || ''));

    var row = document.createElement('div');
    row.className = 'fb-actions';

    var main;
    if (index < LESSONS.length - 1) {
      main = document.createElement('a');
      main.className = 'btn btn--go';
      main.href = lessonHref(index + 1);
      main.textContent = 'next lesson: ' + LESSONS[index + 1].title + ' ->';
    } else {
      main = document.createElement('a');
      main.className = 'btn btn--go';
      main.href = 'sandbox.html';
      main.textContent = 'keep going in my own site ->';
    }
    row.appendChild(main);

    if (rec.firstTry && rec.bonus === 'offered' && !rec.bonusShown) {
      var bonusBtn = document.createElement('button');
      bonusBtn.type = 'button';
      bonusBtn.id = 'bonusBtn';
      bonusBtn.className = 'btn btn--moon';
      bonusBtn.textContent = 'bonus challenge';
      row.appendChild(bonusBtn);
    }

    var skipTarget = E.skipAheadTarget(IDS, index);
    if (rec.firstTry && skipTarget >= 0 && !E.isUnlocked(progress, IDS, skipTarget)) {
      var skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.id = 'skipAheadBtn';
      skipBtn.className = 'btn';
      skipBtn.textContent = 'skip ahead to lesson ' + (skipTarget + 1) + ': ' + LESSONS[skipTarget].title + ' ->';
      row.appendChild(skipBtn);
    }

    var back = document.createElement('a');
    back.className = 'btn btn--quiet';
    back.href = 'index.html#map';
    back.textContent = 'back to the map';
    row.appendChild(back);

    box.appendChild(row);
    feedback.appendChild(box);
  }

  function renderNudge(res, tried) {
    feedback.hidden = false;
    feedback.innerHTML = '';
    var anyOk = res.results.some(function (r) { return r.ok; });
    var box = document.createElement('div');
    box.className = 'fb fb--nudge';

    var head = document.createElement('p');
    head.className = 'fb-head';
    head.textContent = anyOk ? 'almost! some of it already works.' : 'not quite yet. and that is fine. code breaks all the time.';

    var sub = document.createElement('p');
    sub.className = 'fb-sub';
    sub.textContent = 'here is what i see in your code:';
    box.appendChild(head);
    box.appendChild(sub);
    box.appendChild(resultsList(res.results));

    var adapt = document.createElement('p');
    adapt.className = 'fb-adapt';
    if (E.shouldOfferEasier(tried) && mode !== 'easy' && lesson.easier) {
      adapt.textContent = 'still stuck? no big deal. i opened the tiny steps in your task box, added extra hints below, and there is an easier version of this task waiting for you there too.';
    } else if (E.shouldShowSteps(tried)) {
      adapt.textContent = 'i opened the tiny steps in your task box and dropped some extra hints below. read them, change one thing, then press run it again.';
    } else {
      adapt.textContent = 'stuck? hit the hint button. i will give you a nudge, not just the answer. (ok, maybe the answer if you ask a few times.)';
    }
    box.appendChild(adapt);
    feedback.appendChild(box);
  }

  /* ---------- the big bottom button (phone): run it now, next lesson after you pass ---------- */

  function updateBar() {
    if (!barBtn) return;
    if (rec.done) barBtn.innerHTML = (index < LESSONS.length - 1 ? 'next lesson' : 'go to my own site') + MARK_NEXT;
    else barBtn.innerHTML = 'run it' + MARK_OK;
  }

  if (barBtn) barBtn.addEventListener('click', function () {
    if (rec.done) { location.href = barNext; return; }
    doRun();
    feedback.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- run it ---------- */

  function doRun() {
    clearTimeout(timer);
    updatePreview();
    var code = editor.value;
    rec.code = code;
    saveNote.textContent = '';
    var res = E.evaluate(lesson, code, mode);

    if (res.passed) {
      var wasDone = rec.done;
      if (!wasDone) E.markDone(progress, IDS, index);

      var bonusState = '';
      if (rec.bonus === 'offered' && rec.bonusShown) {
        if (E.evaluateBonus(lesson, code)) { rec.bonus = 'done'; bonusState = 'done-now'; }
        else bonusState = 'tried';
      }
      lastCheckedCode = code;
      save();
      lastEval = res;
      lastInfo = { wasDone: wasDone, bonusState: bonusState };
      renderPass(res, lastInfo);
    } else {
      if (!rec.done && code !== lastCheckedCode) E.recordWrong(progress, IDS, index);
      lastCheckedCode = code;
      if (E.shouldAutoReveal(rec.tried)) {
        rec.hints = Math.max(rec.hints, E.autoHintCount(rec.tried, lesson.hints.length));
      }
      save();
      lastEval = res;
      lastInfo = null;
      renderNudge(res, rec.tried);
    }
    updateAdaptiveUI();
    updateBar();
  }

  /* ---------- actions ---------- */

  $('runBtn').addEventListener('click', doRun);

  hintBtn.addEventListener('click', function () {
    var allow = E.hintAllowance(rec.tried, lesson.hints.length);
    if (rec.hints >= allow || rec.hints >= lesson.hints.length) { updateAdaptiveUI(); return; }
    rec.hints += 1;
    save();
    updateAdaptiveUI();
    if (!hintBox.hidden) hintBox.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- tidy check: only on the later lessons ---------- */

  tidyBtn.hidden = !lesson.tidy;
  tidyBtn.addEventListener('click', function () {
    var tips = E.tidyTips(editor.value);
    var ul = $('tidyList');
    ul.innerHTML = '';
    if (!tips.length) {
      var okLi = document.createElement('li');
      okLi.className = 'tidy-ok';
      okLi.textContent = 'looking tidy. no mess to report. nice work.';
      ul.appendChild(okLi);
    } else {
      tips.forEach(function (tip) {
        var li = document.createElement('li');
        li.textContent = tip.text;
        ul.appendChild(li);
      });
    }
    $('tidyNote').textContent = tips.length ? 'tidy tips are just suggestions. fix one thing, then press tidy check again.' : 'ran a tidy check on your code. nothing to fix.';
    tidyBox.hidden = false;
    tidyBtn.setAttribute('aria-expanded', 'true');
    tidyBox.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  });

  $('resetBtn').addEventListener('click', function () {
    var starter = currentStarter();
    if (editor.value !== starter) {
      var ok = window.confirm('put the starter code back? anything you changed in the editor goes away.');
      if (!ok) return;
    }
    clearTimeout(timer);
    editor.value = starter;
    history.reset(starter); /* reset is a fresh start, not an undo step. you cannot undo a reset. */
    updateHistoryButtons();
    rec.code = starter;
    save();
    updatePreview();
    lastCheckedCode = null;
    saveNote.textContent = 'reset done';
    editor.focus();
  });

  function switchMode(next) {
    if (next === mode) return;
    if (next === 'easy') {
      rec.normalCode = editor.value;
      rec.usedEasier = true;
    }
    mode = next;
    rec.easy = (next === 'easy');
    clearTimeout(timer);
    editor.value = (next === 'easy') ? lesson.easier.starter : (rec.normalCode != null ? rec.normalCode : lesson.starter);
    history.reset(editor.value);
    updateHistoryButtons();
    rec.code = editor.value;
    save();
    updatePreview();
    feedback.hidden = true;
    lastCheckedCode = null;
    saveNote.textContent = next === 'easy' ? 'easy starter loaded' : 'starter loaded';
    updateAdaptiveUI();
    editor.focus();
  }

  $('easierBtn').addEventListener('click', function () { switchMode('easy'); });

  $('easySwitch').addEventListener('click', function (ev) {
    var t = ev.target;
    if (t && t.id === 'backToNormal') switchMode('normal');
  });

  feedback.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!t) return;
    if (t.id === 'bonusBtn') {
      rec.bonusShown = true;
      save();
      if (lastEval) renderPass(lastEval, lastInfo || { wasDone: rec.done, bonusState: '' });
      updateAdaptiveUI();
      var bb = $('bonusBox');
      if (bb) bb.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }
    if (t.id === 'skipAheadBtn') {
      var target = E.skipAhead(progress, IDS, index);
      if (target >= 0) {
        save();
        location.href = lessonHref(target);
      }
    }
  });

  $('skipLink').addEventListener('click', function (ev) {
    ev.preventDefault();
    if (!rec.done) {
      var next = E.skipLesson(progress, IDS, index);
      save();
      if (next >= 0) { location.href = lessonHref(next); return; }
      location.href = 'sandbox.html';
      return;
    }
    location.href = index < LESSONS.length - 1 ? lessonHref(index + 1) : 'sandbox.html';
  });

  /* ---------- boot ---------- */

  renderStatic();
  editor.value = (rec.code !== null) ? rec.code : currentStarter();
  history.reset(editor.value);
  updateHistoryButtons();
  updatePreview();
  updateAdaptiveUI();
  updateBar();
  if (rec.done) {
    lastCheckedCode = editor.value;
    doRun();
  }
})();
