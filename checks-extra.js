/* kidcode checks, part 2: the keep-it-tidy and brainstorm lessons.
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

  /* ---------- brainstorm first, then build ---------- */

  var PICK_LINE = /pick[ \t]*:[ \t]*([^\n]*)/i;
  var FIRST_LINE = /first[ \t]+version[ \t]*:[ \t]*([^\n]*)/i;

  /* the ideas in the first <ul> on the page. the untouched starter idea does not count. */
  function brainstormIdeas(html) {
    var m = html.match(/<ul[^>]*>([\s\S]*?)<\/ul>/i);
    if (!m) return null;
    var out = [], re = /<li[^>]*>([\s\S]*?)<\/li>/gi, li;
    while ((li = re.exec(m[1]))) {
      var t = reg.textOf(li[1]);
      if (!t || !realWords(t) || /^my first idea$/i.test(t)) continue;
      out.push(t);
    }
    return out;
  }

  function checksBrainstorm(code, easy) {
    var raw = String(code || '').replace(/\r\n/g, '\n');
    var html = reg.stripHtmlComments(raw);
    var r = result();
    var need = easy ? 3 : 5;

    /* step 1: lots of ideas, written down fast, no judging */
    var ideas = brainstormIdeas(html);
    if (ideas === null) {
      if (/<ul\b/i.test(html)) r.push(false, 'i found a <ul> but no closing </ul>. close the list so your ideas show up on the page.');
      else r.push(false, 'no idea list on the page yet. add a <ul> with one <li> per idea, like the starter had.');
    } else if (ideas.length < need) {
      var left = need - ideas.length;
      r.push(false, 'your list has ' + ideas.length + ' idea' + (ideas.length === 1 ? '' : 's') + '. add ' + left + ' more <li> line' + (left === 1 ? '' : 's') + '. silly ideas count. (the starter "my first idea" only counts once you change it.)');
    } else {
      r.push(true, ideas.length + ' ideas on the list. that is a real brainstorm. no judging yet.');
    }

    /* step 2: pick a favourite and shrink it to a small first version */
    var comment = firstComment(raw);
    var pickM = comment.match(PICK_LINE);
    var pick = pickM ? pickM[1].replace(/-->\s*$/, '').trim() : '';
    var firstM = comment.match(FIRST_LINE);
    var first = firstM ? firstM[1].replace(/-->\s*$/, '').trim() : '';
    var pickOk = realWords(pick), firstOk = realWords(first);

    if (!pickOk && !firstOk) {
      r.push(false, 'no pick yet. in the comment at the top, type your favourite idea after pick: and the smallest thing you could build today after first version:.');
    } else if (!pickOk) {
      r.push(false, 'almost. type your favourite idea after pick: in the comment at the top.');
    } else if (!easy && !firstOk) {
      r.push(false, 'you picked "' + pick.slice(0, 30) + '". now shrink it: type the smallest first version after first version: in the comment. like "just the heading and three facts".');
    } else {
      r.push(true, easy ? 'you picked "' + pick.slice(0, 30) + '". one idea, chosen on purpose.' : 'you picked "' + pick.slice(0, 30) + '" and shrank it to a first version. that is how big things get built.');
    }
    return r.done();
  }
  function checksBrainstormEasy(code) { return checksBrainstorm(code, true); }
  function bonusBrainstorm(code) {
    var html = reg.stripHtmlComments(code);
    var ideas = brainstormIdeas(html);
    if (!ideas || ideas.length < 5) return false;
    var m = html.match(/<ul[^>]*>([\s\S]*?)<\/ul>/i);
    var items = m[1].match(/<li[^>]*>[\s\S]*?<\/li>/gi) || [];
    return items.some(function (li) { return /<s[^>]*>\s*[^<\s][^<]*<\/s>/i.test(li); });
  }

  /* the old lesson 9 is now lesson 11 (build your own site). keep readable names for that one. */
  reg.checksTidyCode = checksTidyCode;
  reg.checksTidyCodeEasy = checksTidyCodeEasy;
  reg.bonusTidyCode = bonusTidyCode;
  reg.checksBrainstorm = checksBrainstorm;
  reg.checksBrainstormEasy = checksBrainstormEasy;
  reg.bonusBrainstorm = bonusBrainstorm;
  reg.checksBuildYourOwn = reg.checksLesson9;
  reg.checksBuildYourOwnEasy = reg.checksLesson9Easy;
  reg.bonusBuildYourOwn = reg.bonusLesson9;

  if (typeof module === 'object' && module.exports) module.exports = reg;
})(typeof globalThis !== 'undefined' ? globalThis : this);
