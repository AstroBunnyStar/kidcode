/* "my own site": named pages, templates, live preview, autosave per page, planner, tidy check, download, copy.
   everything here lives under E.SANDBOX_KEY, a separate save from lesson progress.
   lesson "start over" and jumping around never read or write this save. */
(function () {
  'use strict';

  var E = window.KidCodeEngine;
  var TEMPLATES = window.KIDCODE_TEMPLATES || [];
  var storage = E.getStorage();
  var editor = document.getElementById('editor');
  var preview = document.getElementById('preview');
  var saveNote = document.getElementById('saveNote');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }

  /* small inline svg icons. no font is needed, so they render on every device. */
  var ICON = {
    pencil: '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><path d="M2.6 13.4l.9-3.5L10.9 2.5l2.6 2.6-7.4 7.4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.4 4l2.6 2.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    x: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false"><path d="M3.8 3.8l8.4 8.4M12.2 3.8l-8.4 8.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    fan: '<svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" focusable="false"><path d="M8 1.6l1.9 4 4.3.5-3.2 3 .9 4.3L8 11.2 4.1 13.4l.9-4.3-3.2-3 4.3-.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    pet: '<svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" focusable="false"><circle cx="4.6" cy="6.4" r="1.5" fill="currentColor"/><circle cx="8" cy="4.6" r="1.5" fill="currentColor"/><circle cx="11.4" cy="6.4" r="1.5" fill="currentColor"/><path d="M8 8c-2.3 0-3.9 1.7-3.9 3.3 0 1.1 1 1.8 2 1.8 .9 0 1.3-.5 1.9-.5s1 .5 1.9.5c1 0 2-.7 2-1.8C11.9 9.7 10.3 8 8 8z" fill="currentColor"/></svg>',
    game: '<svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" focusable="false"><rect x="1.4" y="4.2" width="13.2" height="7.6" rx="3.8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 8h2.4M6.2 6.8v2.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="10.6" cy="7.2" r="0.9" fill="currentColor"/><circle cx="11.8" cy="8.8" r="0.9" fill="currentColor"/></svg>',
    blank: '<svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" focusable="false"><path d="M3.6 1.8h6l2.8 2.8v9.6H3.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.5 1.8V4.7h2.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  };
  var TPL_ICONS = { fan: ICON.fan, pet: ICON.pet, game: ICON.game, blank: ICON.blank };

  function tplById(id) {
    for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i];
    return TEMPLATES[0];
  }
  function blankTemplate() {
    return tplById('blank') || TEMPLATES[TEMPLATES.length - 1] || { id: 'blank', name: 'blank page', html: '' };
  }

  /* ---------- load the sandbox save (and upgrade an old single-page save) ---------- */

  var saved = E.loadJSON(storage, E.SANDBOX_KEY, null);
  var sandbox;
  if (saved && typeof saved === 'object' && !Array.isArray(saved.pages) && (typeof saved.code === 'string' || typeof saved.template === 'string')) {
    /* old shape: one page { template, code }. turn it into a named page, keep the code. */
    var oldTpl = tplById(saved.template);
    if (!oldTpl || oldTpl.id !== saved.template) oldTpl = TEMPLATES[0] || blankTemplate();
    sandbox = E.freshSandbox();
    var oldName = oldTpl.id === 'blank' ? 'my page' : 'my ' + oldTpl.name;
    E.addPage(sandbox, oldName, oldTpl.id, typeof saved.code === 'string' ? saved.code : oldTpl.html);
  } else {
    sandbox = E.normalizeSandbox(saved);
  }
  if (!sandbox.pages.length) {
    var first = tplById('fan') || blankTemplate();
    E.addPage(sandbox, 'my page', first.id, first.html);
  }

  var timer = null;
  var planTimer = null;
  var noteTimer = null;

  function current() { return E.activePage(sandbox); }
  function save() { E.saveJSON(storage, E.SANDBOX_KEY, sandbox); }
  function updatePreview() { preview.srcdoc = E.previewDoc(editor.value); }

  function flash(msg) {
    var el = $('actionNote');
    el.textContent = msg;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { el.textContent = ''; }, 5000);
  }

  /* keep whatever is in the editor on the active page before switching away */
  function syncEditor() {
    clearTimeout(timer);
    var p = current();
    if (p) p.code = editor.value;
  }

  function showActive() {
    var p = current();
    editor.value = p ? p.code : '';
    updatePreview();
    renderPages();
    renderTemplates();
  }

  /* ---------- pages ---------- */

  function renderPages() {
    var row = $('pageTabs');
    row.innerHTML = '';
    sandbox.pages.forEach(function (p) {
      var active = p.id === sandbox.activeId;
      var tab = document.createElement('div');
      tab.className = 'page-tab' + (active ? ' page-tab--active' : '');
      tab.setAttribute('data-page', p.id);

      var name = document.createElement('button');
      name.type = 'button';
      name.className = 'page-tab-name';
      name.setAttribute('data-page-open', p.id);
      if (active) name.setAttribute('aria-current', 'true');
      name.textContent = p.name;

      var ren = document.createElement('button');
      ren.type = 'button';
      ren.className = 'page-tab-ic';
      ren.setAttribute('data-page-rename', p.id);
      ren.setAttribute('aria-label', 'rename page: ' + p.name);
      ren.title = 'rename this page';
      ren.innerHTML = ICON.pencil;

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'page-tab-ic page-tab-del';
      del.setAttribute('data-page-del', p.id);
      del.setAttribute('aria-label', 'delete page: ' + p.name);
      del.title = 'delete this page';
      del.innerHTML = ICON.x;

      tab.appendChild(name);
      tab.appendChild(ren);
      tab.appendChild(del);
      row.appendChild(tab);
    });
    $('pagesNote').textContent = sandbox.pages.length + ' of ' + E.MAX_PAGES + ' pages saved on this device.';
  }

  function switchPage(id) {
    if (id === sandbox.activeId || !E.getPage(sandbox, id)) return;
    syncEditor();
    sandbox.activeId = id;
    save();
    showActive();
    saveNote.textContent = 'saved';
    var p = current();
    flash('opened "' + p.name + '".');
    editor.scrollTop = 0;
  }

  function deletePageById(id) {
    var p = E.getPage(sandbox, id);
    if (!p) return;
    var only = sandbox.pages.length === 1;
    var msg = only
      ? 'delete "' + p.name + '"? it is your only page, so a fresh blank page takes its place. the old code is gone for good.'
      : 'delete the page "' + p.name + '"? it is gone for good. your other pages stay safe.';
    if (!window.confirm(msg)) return;
    if (id !== sandbox.activeId) syncEditor();
    E.deletePage(sandbox, id);
    if (!sandbox.pages.length) {
      var b = blankTemplate();
      E.addPage(sandbox, 'my page', b.id, b.html);
    }
    save();
    showActive();
    saveNote.textContent = 'saved';
    flash('deleted "' + p.name + '". the other pages are safe.');
  }

  function renamePageById(id) {
    var p = E.getPage(sandbox, id);
    if (!p) return;
    var name = window.prompt('what should this page be called?', p.name);
    if (name === null) return;
    if (!E.renamePage(sandbox, id, name)) { flash('a page needs a name. try again with at least one letter.'); return; }
    save();
    renderPages();
    flash('renamed to "' + E.getPage(sandbox, id).name + '".');
  }

  $('pageTabs').addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!t) return;
    if (t.hasAttribute('data-page-open')) switchPage(t.getAttribute('data-page-open'));
    else if (t.hasAttribute('data-page-rename')) renamePageById(t.getAttribute('data-page-rename'));
    else if (t.hasAttribute('data-page-del')) deletePageById(t.getAttribute('data-page-del'));
  });

  $('newPageForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = $('newPageName');
    if (sandbox.pages.length >= E.MAX_PAGES) {
      flash('you already have ' + sandbox.pages.length + ' pages. that is plenty! delete one to make room for a new one.');
      return;
    }
    syncEditor();
    var b = blankTemplate();
    var page = E.addPage(sandbox, input.value, b.id, b.html);
    if (!page) return;
    input.value = '';
    save();
    showActive();
    saveNote.textContent = 'saved';
    flash('new page "' + page.name + '". give it a starter or write your own.');
    editor.focus();
  });

  /* ---------- templates (they go into the current page) ---------- */

  function renderTemplates() {
    var row = $('tplRow');
    row.innerHTML = '';
    var p = current();
    var cur = p ? p.template : '';
    TEMPLATES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tpl' + (t.id === cur ? ' tpl--active' : '');
      b.setAttribute('data-tpl', t.id);
      b.setAttribute('aria-pressed', t.id === cur ? 'true' : 'false');
      var em = document.createElement('span');
      em.className = 'tpl-emoji';
      em.setAttribute('aria-hidden', 'true');
      em.innerHTML = TPL_ICONS[t.id] || ICON.blank;
      var name = document.createElement('strong');
      name.textContent = t.name;
      var about = document.createElement('span');
      about.textContent = t.about;
      b.appendChild(em);
      b.appendChild(name);
      b.appendChild(about);
      row.appendChild(b);
    });
  }

  function loadTemplate(id, ask) {
    var t = tplById(id);
    var p = current();
    if (!t || !p) return;
    if (ask && editor.value.trim() !== t.html.trim()) {
      var ok = window.confirm('load the "' + t.name + '" starter into "' + p.name + '"? the code on this page gets replaced.');
      if (!ok) return;
    }
    clearTimeout(timer);
    p.template = t.id;
    p.code = t.html;
    editor.value = t.html;
    save();
    updatePreview();
    renderTemplates();
    saveNote.textContent = 'saved';
    flash('loaded the ' + t.name + ' starter into "' + p.name + '". make it yours.');
    editor.scrollTop = 0;
  }

  $('tplRow').addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('button[data-tpl]') : null;
    if (!b) return;
    var id = b.getAttribute('data-tpl');
    var p = current();
    if (p && id === p.template) { flash('that starter is already loaded on this page. edit it, or pick another one.'); return; }
    loadTemplate(id, true);
  });

  /* ---------- typing, preview, save (per page) ---------- */

  editor.addEventListener('input', function () {
    clearTimeout(timer);
    saveNote.textContent = '';
    timer = setTimeout(function () {
      updatePreview();
      var p = current();
      if (p) p.code = editor.value;
      save();
      saveNote.textContent = 'saved';
    }, 320);
  });

  var escaped = false;
  editor.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { escaped = true; return; }
    if (ev.key === 'Tab' && !ev.shiftKey && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !escaped) {
      ev.preventDefault();
      var s = editor.selectionStart, e2 = editor.selectionEnd, v = editor.value;
      editor.value = v.slice(0, s) + '  ' + v.slice(e2);
      editor.selectionStart = editor.selectionEnd = s + 2;
      editor.dispatchEvent(new Event('input'));
    }
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); runNow(); }
    escaped = false;
  });
  editor.addEventListener('blur', function () { escaped = false; });

  function runNow() {
    clearTimeout(timer);
    updatePreview();
    var p = current();
    if (p) p.code = editor.value;
    save();
  }

  $('runBtn').addEventListener('click', function () {
    runNow();
    saveNote.textContent = 'saved';
    flash('preview refreshed. looking good.');
  });

  /* big bottom button on phones: same as run it, then show the preview */
  var barBtn = $('barBtn');
  if (barBtn) barBtn.addEventListener('click', function () {
    runNow();
    saveNote.textContent = 'saved';
    flash('saved. the preview shows your page.');
    preview.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  });

  $('resetBtn').addEventListener('click', function () {
    var p = current();
    if (!p) return;
    var t = tplById(p.template);
    if (!t) return;
    if (editor.value.trim() !== t.html.trim()) {
      var ok = window.confirm('put the "' + t.name + '" starter back on "' + p.name + '"? the code on this page gets replaced.');
      if (!ok) return;
    }
    loadTemplate(t.id, false);
  });

  /* ---------- download + copy ---------- */

  function downloadPage() {
    var p = current();
    var fname = E.pageFileName(p ? p.name : '');
    var html = E.fullDoc(editor.value);
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fname;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    flash('downloaded ' + fname + '. it is all yours.');
    return html.length;
  }

  $('downloadBtn').addEventListener('click', downloadPage);

  function copyPage() {
    var text = editor.value;
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      flash(ok ? 'copied. paste it anywhere.' : 'copy did not work in this browser. no worries: select the code in the editor and copy it by hand.');
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        flash('copied. paste it anywhere.');
      }, fallback);
    } else {
      fallback();
    }
  }

  $('copyBtn').addEventListener('click', copyPage);

  /* ---------- tidy check ---------- */

  $('tidyBtn').addEventListener('click', function () {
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
    $('tidyNote').textContent = tips.length
      ? 'tidy tips are just suggestions. fix one thing, then press tidy check again. nothing here is wrong, it just gets easier to read.'
      : 'ran a tidy check on your page. nothing to fix.';
    $('tidyBox').hidden = false;
    $('tidyBtn').setAttribute('aria-expanded', 'true');
    $('tidyBox').scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- project planner (saved with the sandbox, not with lesson progress) ---------- */

  var planTitleInput = $('planTitleInput');
  var planGoalInput = $('planGoalInput');
  var todoInput = $('todoInput');

  function plannerSaved() {
    clearTimeout(planTimer);
    planTimer = setTimeout(function () {
      save();
      $('planNote').textContent = 'saved';
    }, 300);
  }

  planTitleInput.addEventListener('input', function () {
    sandbox.planner.title = planTitleInput.value;
    plannerSaved();
  });
  planGoalInput.addEventListener('input', function () {
    sandbox.planner.goal = planGoalInput.value;
    plannerSaved();
  });

  $('todoForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var todo = E.addTodo(sandbox, todoInput.value);
    if (!todo) {
      flash(todoInput.value.trim()
        ? 'your to-do list is full (' + E.MAX_TODOS + ' things). tick some off or delete a few.'
        : 'type a to-do first, then press add.');
      return;
    }
    todoInput.value = '';
    save();
    renderTodos();
    $('planNote').textContent = 'added. press a box when it is done.';
    todoInput.focus();
  });

  $('todoList').addEventListener('change', function (ev) {
    var t = ev.target;
    if (t && t.hasAttribute && t.hasAttribute('data-todo-toggle')) {
      E.toggleTodo(sandbox, t.getAttribute('data-todo-toggle'));
      save();
      renderTodos();
      $('planNote').textContent = 'saved';
    }
  });

  $('todoList').addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('button[data-todo-del]') : null;
    if (!b) return;
    E.deleteTodo(sandbox, b.getAttribute('data-todo-del'));
    save();
    renderTodos();
    $('planNote').textContent = 'saved';
  });

  function renderTodos() {
    var ul = $('todoList');
    ul.innerHTML = '';
    var todos = sandbox.planner.todos;
    if (!todos.length) {
      var empty = document.createElement('li');
      empty.className = 'todo-empty';
      empty.textContent = 'nothing on the list yet. what is the first thing you need to build?';
      ul.appendChild(empty);
      return;
    }
    todos.forEach(function (t) {
      var li = document.createElement('li');
      li.className = 'todo-item' + (t.done ? ' todo--done' : '');
      var label = document.createElement('label');
      label.className = 'todo-label';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = t.done;
      cb.setAttribute('data-todo-toggle', t.id);
      var span = document.createElement('span');
      span.textContent = t.text;
      label.appendChild(cb);
      label.appendChild(span);
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn--tiny btn--quiet todo-del';
      del.setAttribute('data-todo-del', t.id);
      del.setAttribute('aria-label', 'delete to-do: ' + t.text);
      del.title = 'delete this to-do';
      del.innerHTML = ICON.x;
      li.appendChild(label);
      li.appendChild(del);
      ul.appendChild(li);
    });
  }

  /* ---------- boot ---------- */

  renderPages();
  renderTemplates();
  editor.value = current() ? current().code : '';
  updatePreview();
  planTitleInput.value = sandbox.planner.title;
  planGoalInput.value = sandbox.planner.goal;
  renderTodos();
  save();
  saveNote.textContent = 'saved on this device';
})();
