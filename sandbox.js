/* "my own site": templates, live preview, autosave, download, copy. */
(function () {
  'use strict';

  var E = window.KidCodeEngine;
  var TEMPLATES = window.KIDCODE_TEMPLATES || [];
  var storage = E.getStorage();
  var editor = document.getElementById('editor');
  var preview = document.getElementById('preview');
  var saveNote = document.getElementById('saveNote');
  var actionNote = document.getElementById('actionNote');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tplById(id) {
    for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i];
    return TEMPLATES[0];
  }

  var saved = E.loadJSON(storage, E.SANDBOX_KEY, null);
  var state = {
    template: (saved && typeof saved.template === 'string' && tplById(saved.template)) ? saved.template : (TEMPLATES[0] ? TEMPLATES[0].id : 'blank'),
    code: (saved && typeof saved.code === 'string') ? saved.code : null
  };
  if (state.code === null) state.code = tplById(state.template).html;

  var timer = null;
  var noteTimer = null;

  function save() { E.saveJSON(storage, E.SANDBOX_KEY, state); }
  function updatePreview() { preview.srcdoc = E.previewDoc(editor.value); }

  function flash(msg) {
    var el = document.getElementById('actionNote');
    el.textContent = msg;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { el.textContent = ''; }, 5000);
  }

  /* ---------- templates ---------- */

  function renderTemplates() {
    var row = document.getElementById('tplRow');
    row.innerHTML = '';
    TEMPLATES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tpl' + (t.id === state.template ? ' tpl--active' : '');
      b.setAttribute('data-tpl', t.id);
      b.setAttribute('aria-pressed', t.id === state.template ? 'true' : 'false');
      var em = document.createElement('span');
      em.className = 'tpl-emoji';
      em.setAttribute('aria-hidden', 'true');
      em.textContent = t.emoji;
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
    if (!t) return;
    if (ask && editor.value.trim() !== t.html.trim()) {
      var ok = window.confirm('load the "' + t.name + '" starter? your current code gets replaced.');
      if (!ok) return;
    }
    clearTimeout(timer);
    state.template = t.id;
    state.code = t.html;
    editor.value = t.html;
    save();
    updatePreview();
    renderTemplates();
    saveNote.textContent = 'saved ✓';
    flash('loaded the ' + t.name + ' starter. make it yours.');
    editor.scrollTop = 0;
  }

  document.getElementById('tplRow').addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('button[data-tpl]') : null;
    if (!b) return;
    var id = b.getAttribute('data-tpl');
    if (id === state.template) { flash('that starter is already loaded. edit it, or pick another one.'); return; }
    loadTemplate(id, true);
  });

  /* ---------- typing, preview, save ---------- */

  editor.addEventListener('input', function () {
    clearTimeout(timer);
    saveNote.textContent = '';
    timer = setTimeout(function () {
      updatePreview();
      state.code = editor.value;
      save();
      saveNote.textContent = 'saved ✓';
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
    state.code = editor.value;
    save();
  }

  document.getElementById('runBtn').addEventListener('click', function () {
    runNow();
    saveNote.textContent = 'saved ✓';
    flash('preview refreshed. looking good.');
  });

  document.getElementById('resetBtn').addEventListener('click', function () {
    var t = tplById(state.template);
    if (!t) return;
    if (editor.value.trim() !== t.html.trim()) {
      var ok = window.confirm('put the "' + t.name + '" starter back? your current code gets replaced.');
      if (!ok) return;
    }
    loadTemplate(t.id, false);
  });

  /* ---------- download + copy ---------- */

  function downloadPage() {
    var html = E.fullDoc(editor.value);
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'my-own-site.html';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    flash('downloaded my-own-site.html. it is all yours. ✓');
    return html.length;
  }

  document.getElementById('downloadBtn').addEventListener('click', downloadPage);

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
      flash(ok ? 'copied. paste it anywhere. ✓' : 'copy did not work in this browser. no worries: select the code in the editor and copy it by hand.');
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        flash('copied. paste it anywhere. ✓');
      }, fallback);
    } else {
      fallback();
    }
  }

  document.getElementById('copyBtn').addEventListener('click', copyPage);

  /* ---------- boot ---------- */

  renderTemplates();
  editor.value = state.code;
  updatePreview();
  saveNote.textContent = 'saved on this device ✓';
})();
