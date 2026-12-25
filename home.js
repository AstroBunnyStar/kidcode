/* home page: progress, the map, the jump option. lesson progress only. */
(function () {
  'use strict';
  var E = window.KidCodeEngine;
  var LESSONS = window.KIDCODE_LESSONS || [];
  var IDS = LESSONS.map(function (l) { return l.id; });
  var storage = E.getStorage();
  var progress = E.normalizeProgress(E.loadJSON(storage, E.PROGRESS_KEY, null), IDS);
  var toastTimer = null;

  function $(id) { return document.getElementById(id); }
  /* small inline svg tick for a done lesson. no font is needed, so it renders on every device. */
  var TICK = '<svg viewBox="0 0 12 12" width="13" height="13" aria-hidden="true" focusable="false"><path d="M1.8 6.6l2.7 2.7 5.7-6.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function save() { E.saveJSON(storage, E.PROGRESS_KEY, progress); }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function lessonHref(i) { return 'lesson.html?id=' + encodeURIComponent(IDS[i]); }

  function renderProgress() {
    var done = E.doneCount(progress, IDS);
    var start = E.pickStart(progress, IDS);
    $('progressCount').textContent = done + ' of ' + LESSONS.length + ' done';

    var pips = $('pips');
    pips.innerHTML = '';
    var label = [];
    LESSONS.forEach(function (l, i) {
      var r = progress.lessons[l.id];
      var cls = 'pip';
      var state;
      if (r.done) { cls += ' pip--done'; state = 'done'; }
      else if (!r.unlocked && !r.skipped) { cls += ' pip--locked'; state = 'locked'; }
      else if (r.skipped) { cls += ' pip--skipped'; state = 'jumped past'; }
      else { cls += ' pip--open'; state = 'open'; }
      if (i === start) cls += ' pip--next';
      var s = document.createElement('span');
      s.className = cls;
      if (r.done) { s.innerHTML = TICK; s.setAttribute('aria-hidden', 'true'); } else { s.textContent = String(i + 1); }
      pips.appendChild(s);
      label.push('lesson ' + (i + 1) + ': ' + state);
    });
    pips.setAttribute('aria-label', 'lesson progress: ' + label.join(', '));

    var startBtn = $('startBtn');
    if (start < 0) {
      startBtn.textContent = 'all done! go freestyle ->';
      startBtn.setAttribute('href', 'sandbox.html');
    } else if (start === 0) {
      startBtn.textContent = 'start lesson 1 ->';
      startBtn.setAttribute('href', lessonHref(0));
    } else {
      startBtn.textContent = 'keep going: lesson ' + (start + 1) + ' ->';
      startBtn.setAttribute('href', lessonHref(start));
    }
    return start;
  }

  function renderMap(start) {
    var grid = $('mapGrid');
    grid.innerHTML = '';
    LESSONS.forEach(function (lesson, i) {
      var r = progress.lessons[lesson.id];
      var unlocked = r.unlocked && !(!r.unlocked && r.skipped);
      var isNext = i === start;
      var art = document.createElement('article');
      art.className = 'stop card';
      if (r.done) art.classList.add('stop--done');
      if (r.skipped && !r.done) art.classList.add('stop--skipped');
      if (isNext) art.classList.add('stop--next');
      if (!unlocked && !r.done) art.classList.add('stop--locked');

      var num = document.createElement('span');
      num.className = 'stop-num';
      num.textContent = pad(i + 1) + (r.done ? ' done' : '');
      art.appendChild(num);

      var h = document.createElement('h3');
      h.className = 'stop-title';
      h.textContent = lesson.title;
      art.appendChild(h);

      var b = document.createElement('p');
      b.className = 'stop-blurb';
      b.textContent = unlocked ? lesson.blurb : 'locked for now. finish the lesson before it and this one pops open.';
      art.appendChild(b);

      var badges = document.createElement('div');
      badges.className = 'stop-badges';
      if (isNext) badges.appendChild(makeBadge('start here ->', 'here'));
      var marks = E.lessonMarks(progress, IDS, i);
      marks.forEach(function (m) { badges.appendChild(makeBadge(m.text, m.kind)); });
      if (badges.childElementCount) art.appendChild(badges);

      if (unlocked || r.done) {
        var a = document.createElement('a');
        a.className = 'btn btn--tiny' + (isNext ? ' btn--go' : '');
        a.href = lessonHref(i);
        a.textContent = r.done ? 'open again ->' : (isNext ? 'let\'s go ->' : 'open ->');
        art.appendChild(a);
      } else {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn--tiny';
        btn.setAttribute('aria-disabled', 'true');
        btn.textContent = 'locked';
        btn.addEventListener('click', function () {
          var prev = LESSONS[Math.max(0, i - 1)];
          toast('psst. lesson ' + i + ' (' + prev.title + ') comes first. or jump ahead from the box below the map.');
          art.classList.remove('wiggle');
          void art.offsetWidth;
          art.classList.add('wiggle');
        });
        art.appendChild(btn);
      }
      grid.appendChild(art);
    });
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function makeBadge(text, kind) {
    var s = document.createElement('span');
    s.className = 'badge badge--' + kind;
    s.textContent = text;
    return s;
  }

  function renderJump() {
    var row = $('jumpRow');
    row.innerHTML = '';
    LESSONS.forEach(function (lesson, i) {
      if (i === 0) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--tiny';
      btn.textContent = 'jump to ' + (i + 1) + ': ' + lesson.title;
      btn.addEventListener('click', function () {
        E.jumpTo(progress, IDS, i);
        save();
        location.href = lessonHref(i);
      });
      row.appendChild(btn);
    });
  }

  function renderAll() {
    var start = renderProgress();
    renderMap(start);
  }

  /* start over clears lesson progress only. the sandbox save (pages + planner) lives under its own key and is never touched. */
  $('resetProgress').addEventListener('click', function () {
    var ok = window.confirm('start over? this clears lesson progress only. your own site pages and planner in the sandbox stay right where they are.');
    if (!ok) return;
    progress = E.resetProgressIn(storage, IDS);
    renderAll();
    toast('fresh start. lesson 1 is open. your own site is untouched.');
  });

  renderJump();
  renderAll();
})();
