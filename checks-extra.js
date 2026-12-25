/* kidcode checks, part 2: the keep-it-tidy and plan-first lessons.
   they plug into the same KidCodeChecks registry as checks.js, so load this file after checks.js. */

(function (root) {
  'use strict';
  var reg = (root && root.KidCodeChecks) || (typeof require === 'function' ? require('./checks.js') : null);
  if (!reg) return;

  function result() {
    var list = [];
    return { list: list, push: function (ok, text) { list.push({ ok: !!ok, text: text }); }, done: function () { return list; } };
  }
  function words(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function realWords(s) { return words(s).replace(/[.\u2026\-_\s]+/g, '').length >= 2; }
  function classesOf(html) {
    var out = {}, re = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, m;
    while ((m = re.exec(html))) {
      String(m[1] || m[2] || '').split(/\s+/).forEach(function (c) { if (c) out[c] = (out[c] || 0) + 1; });
    }
    return out;
  }
  function countInlineStyles(html) {
    var m = html.match(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*')/gi);
    return m ? m.length : 0;
  }
  function firstComment(code) { var m = String(code || '').match(/<!--([\s\S]*?)-->/); return m ? m[1] : ''; }

  /* ---------- keep it tidy: names, comments, sections ---------- */

  function checksTidyCode(code, easy) {
    var raw = String(code || '').replace(/\r\n/g, '\n');
    var html = reg.stripHtmlComments(raw);
    var css = reg.styleBlocks(raw);
    var r = result();

    /* the wall is still a wall: heading + three stickers */
    var heading = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (!heading || !reg.textOf(heading[1])) r.push(false, 'keep the <h1> heading on the page with words in it. tidy code should still be the same page.');
    else r.push(true, 'heading still there. the wall did not fall down.');

    var ps = 0, m, re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    while ((m = re.exec(html))) { if (reg.textOf(m[1])) ps++; }
    if (ps < 3) r.push(false, 'you have ' + ps + ' sticker paragraph' + (ps === 1 ? '' : 's') + ' with words. keep all three stickers on the page.');
    else r.push(true, 'three stickers, still on the wall.');

    /* one shared class in <style>, used on two or more tags */
    var classes = classesOf(html);
    var classRules = reg.cssRulesFor(css, function (s) { return /\.[a-z][\w-]*/i.test(s); });
    var shared = null;
    Object.keys(classes).forEach(function (name) {
      if (classes[name] < 2 || shared) return;
      var safe = name.replace(/[^\w-]/g, '');
      if (!safe) return;
      var usedInCss = classRules.some(function (rule) { return new RegExp('\\.' + safe + '(?![\\w-])', 'i').test(rule.sel); });
      if (usedInCss) shared = name;
    });
    var inline = countInlineStyles(html);

    if (!shared) {
      r.push(false, 'no shared class yet. add a rule in <style> like .sticker { background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e; } and put class="sticker" on each <p>.');
    } else {
      r.push(true, 'one class, "' + shared + '", used on ' + classes[shared] + ' tags. repeated bits pulled into one place.');
    }

    if (easy) {
      if (shared && classes[shared] >= 3 && inline === 0) r.push(true, 'no style="..." copies left on the stickers. the class does the job now.');
      else if (shared && classes[shared] >= 3) r.push(false, 'almost, there ' + (inline === 1 ? 'is still 1 style="..." copy' : 'are still ' + inline + ' style="..." copies') + ' on your tags. delete them, the class does that job now.');
      else r.push(false, 'put class="sticker" on all three <p> tags so all three stickers get the class.');
      return r.done();
    }

    /* comments for humans */
    var htmlComments = raw.match(/<!--[\s\S]*?-->/g) || [];
    var hasHtmlNote = htmlComments.some(function (c) { return words(c.replace(/^<!--|-->$/g, '')).length > 2; });
    var hasCssNote = /\/\*[\s\S]*?\*\//.test(raw);
    if (hasHtmlNote) r.push(true, 'an html comment. the browser skips it, future you will thank you.');
    else r.push(false, 'add a short html comment that says what a part is, like <!-- the sticker wall -->.');
    if (hasCssNote) r.push(true, 'a css comment too. very professional.');
    else r.push(false, 'add a short css comment inside <style>, like /* sticker styles */.');

    /* the repeated style="..." copies are gone */
    if (inline === 0) r.push(true, 'no style="..." copies left on the stickers. the class does the job now.');
    else if (inline === 1) r.push(true, 'just one style="..." left. good enough, but the class does the job now.');
    else r.push(false, 'there are still ' + inline + ' style="..." copies in your html. delete them from the tags, the class in <style> does that job now.');
    return r.done();
  }
  function checksTidyCodeEasy(code) { return checksTidyCode(code, true); }
  function bonusTidyCode(code) {
    return /^\s*<!--[\s\S]*?-->/.test(String(code || ''));
  }

  /* ---------- plan first, then build ---------- */

  var PLAN_LINES = [
    { key: 'what it is', re: /what\s+it\s+is[ \t]*:[ \t]*([^\n]*)/i },
    { key: 'who it is for', re: /who\s+it\s+is\s+for[ \t]*:[ \t]*([^\n]*)/i },
    { key: 'what it needs', re: /what\s+it\s+needs[ \t]*:[ \t]*([^\n]*)/i },
    { key: 'build first', re: /build\s+first[ \t]*:[ \t]*([^\n]*)/i }
  ];

  function planState(raw) {
    var block = firstComment(raw);
    return PLAN_LINES.map(function (line) {
      var m = block.match(line.re);
      var val = m ? m[1].replace(/-->\s*$/, '').trim() : '';
      return { key: line.key, value: val, filled: realWords(val) };
    });
  }

  function checksPlanFirst(code, easy) {
    var raw = String(code || '').replace(/\r\n/g, '\n');
    var html = reg.stripHtmlComments(raw);
    var r = result();
    var plan = planState(raw);
    var need = easy ? ['what it is', 'build first'] : ['what it is', 'who it is for', 'what it needs', 'build first'];
    var missing = plan.filter(function (p) { return need.indexOf(p.key) >= 0 && !p.filled; }).map(function (p) { return p.key; });
    if (!plan.some(function (p) { return p.filled; })) {
      r.push(false, 'your plan is still all "...". edit the comment at the top: replace the ... after each label with your own words.');
    } else if (missing.length) {
      r.push(false, 'nice start on the plan. still empty: ' + missing.join(', ') + '. fill ' + (missing.length === 1 ? 'that line' : 'those lines') + ' in with your own words.');
    } else {
      r.push(true, 'plan filled in: ' + need.join(', ') + '.');
    }

    var h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (!h1 || !reg.textOf(h1[1])) r.push(false, 'keep an <h1> heading with words in it. that is the name of your project.');
    else if (/^my project$/i.test(reg.textOf(h1[1]))) r.push(false, 'change the heading from "my project" to the name of your actual thing.');
    else r.push(true, 'heading set: "' + reg.textOf(h1[1]).slice(0, 34) + '".');

    var ps = 0, m, re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    while ((m = re.exec(html))) { if (reg.textOf(m[1])) ps++; }
    if (ps < 1) r.push(false, 'now start building. add a <p> with your first sentence under the heading.');
    else r.push(true, 'first paragraph written. you started.');

    if (easy) return r.done();

    /* one more thing from the plan: a list, a link, a button, or a picture */
    var liOpen = reg.count(/<li(\s[^>]*)?>/gi, html), liClose = reg.count(/<\/li>/gi, html);
    var ulOpen = reg.count(/<ul(\s[^>]*)?>/gi, html), ulClose = reg.count(/<\/ul>/gi, html);
    var listOk = ulOpen > 0 && ulClose > 0 && liOpen >= 2 && liClose > 0;
    var linkOk = /<a\s[^>]*href\s*=\s*["'][^"']+["'][^>]*>[\s\S]*?<\/a>/i.test(html);
    var btnOk = /<button\b[^>]*>[\s\S]*?\S[\s\S]*?<\/button>/i.test(html);
    var imgOk = /<img\b[^>]*\bsrc\s*=\s*["'][^"']+["'][^>]*>/i.test(html);
    if (listOk) r.push(true, 'a list on the page. that is a real build.');
    else if (linkOk) r.push(true, 'a working link on the page. nice.');
    else if (btnOk) r.push(true, 'a button on the page. nice.');
    else if (imgOk) r.push(true, 'a picture on the page. nice.');
    else r.push(false, 'add one more thing from your plan: a list (<ul> with two or more <li> items), a link, a button, or a picture.');
    return r.done();
  }
  function checksPlanFirstEasy(code) { return checksPlanFirst(code, true); }
  function bonusPlanFirst(code) {
    var html = reg.stripHtmlComments(code);
    var m = html.match(/<ul[^>]*>([\s\S]*?)<\/ul>/i);
    if (!m) return false;
    var items = m[1].match(/<li[^>]*>[\s\S]*?<\/li>/gi) || [];
    if (items.length < 2) return false;
    return /<s[^>]*>\s*[^<\s][^<]*<\/s>/i.test(m[1]);
  }

  /* the old lesson 9 is now lesson 11 (build your own site). keep readable names for that one. */
  reg.checksTidyCode = checksTidyCode;
  reg.checksTidyCodeEasy = checksTidyCodeEasy;
  reg.bonusTidyCode = bonusTidyCode;
  reg.checksPlanFirst = checksPlanFirst;
  reg.checksPlanFirstEasy = checksPlanFirstEasy;
  reg.bonusPlanFirst = bonusPlanFirst;
  reg.checksBuildYourOwn = reg.checksLesson9;
  reg.checksBuildYourOwnEasy = reg.checksLesson9Easy;
  reg.bonusBuildYourOwn = reg.bonusLesson9;

  if (typeof module === 'object' && module.exports) module.exports = reg;
})(typeof globalThis !== 'undefined' ? globalThis : this);
