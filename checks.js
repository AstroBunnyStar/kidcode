/* kidcode checks: the little helpers and the kind automatic checks for every lesson.
   lessons.js points at these by name. to add a lesson, add a check function here
   (or write the function straight into your lesson object in lessons.js). */

(function (root, factory) {
  var reg = factory();
  if (typeof module === 'object' && module.exports) module.exports = reg;
  if (root) root.KidCodeChecks = reg;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------- tiny helpers ---------- */

  function stripHtmlComments(code) { return String(code || '').replace(/<!--[\s\S]*?-->/g, ''); }
  function stripCssComments(code) { return String(code || '').replace(/\/\*[\s\S]*?\*\//g, ''); }
  function stripJsComments(code) {
    return String(code || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
  }
  function styleBlocks(code) {
    var out = '', re = /<style[^>]*>([\s\S]*?)<\/style>/gi, m;
    while ((m = re.exec(String(code || '')))) out += '\n' + m[1];
    return stripCssComments(out);
  }
  function scriptBlocks(code) {
    var out = '', re = /<script[^>]*>([\s\S]*?)<\/script>/gi, m;
    while ((m = re.exec(String(code || '')))) out += '\n' + m[1];
    return stripJsComments(out);
  }
  function count(re, code) { var m = String(code || '').match(re); return m ? m.length : 0; }

  /* the insides of every onclick="..." or onclick='...' attribute, both quote styles */
  function inlineOnclick(html) {
    var out = '', re = /\bonclick\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, m;
    while ((m = re.exec(String(html || '')))) out += ' ' + (m[1] || m[2] || '');
    return out;
  }

  function textOf(html) {
    return String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function first(re, code) { var m = String(code || '').match(re); return m ? m[1] : null; }

  /* a real web address: starts with http(s):// and has a dot after it, or a plain domain like example.com */
  function looksLikeUrl(v) {
    v = String(v || '').trim();
    if (/^javascript:/i.test(v)) return false;
    if (/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(v)) return true;
    return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v);
  }

  /* find all "selector { body }" pairs in a style block (flat rules only, which is all we teach) */
  function cssRules(css) {
    var out = [], re = /([^{}]+)\{([^{}]*)\}/g, m;
    while ((m = re.exec(css))) out.push({ sel: m[1].trim().toLowerCase().replace(/\s+/g, ' '), body: m[2] });
    return out;
  }
  function cssRulesFor(css, test) { return cssRules(css).filter(function (r) { return test(r.sel); }); }
  function prop(rules, name) {
    /* name: 'color' | 'background' | 'padding' | ... ; returns first value found or null.
       for 'background', background-color counts too. */
    var re = new RegExp('(?:^|[;{\\s])' + name + (name === 'background' ? '(?:-color)?' : '') + '\\s*:\\s*([^;}]+)', 'i');
    for (var i = 0; i < rules.length; i++) {
      var m = rules[i].body.match(re);
      if (m) return m[1].trim();
    }
    return null;
  }
  function isZero(v) { return !v || /^0+(px|em|rem|%|vh|vw)?(\s+0+(px|em|rem|%)?)*$/i.test(v.trim()); }
  function isOff(v) { return !v || /^(none|0+(px|em|rem)?|hidden)\b/i.test(v.trim()); }

  function h1Check(c, push) {
    var open = /<h1(\s[^>]*)?>/i.test(c), close = /<\/h1>/i.test(c);
    if (!open) { push(false, 'there is no <h1> heading yet. change the h2 into an h1.'); return; }
    if (!close) { push(false, 'almost, add a closing tag. it looks like </h1> right after your words.'); return; }
    var words = textOf(first(/<h1[^>]*>([\s\S]*?)<\/h1>/i, c) || '');
    if (!words) { push(false, 'your <h1> is empty. put some words in between the tags.'); return; }
    push(true, 'there is an <h1> heading with words in it. yes!');
  }
  function paraCheck(c, push, goal) {
    var opened = count(/<p(\s[^>]*)?>/gi, c), closed = count(/<\/p>/gi, c);
    if (opened === 0) { push(false, 'there is no <p> paragraph yet. a paragraph looks like <p>some words</p>.'); return; }
    if (opened > closed) { push(false, 'you opened ' + opened + ' <p> tag(s) but closed ' + closed + '. every <p> needs a </p> to go with it.'); return; }
    var done = 0, re = /<p[^>]*>([\s\S]*?)<\/p>/gi, m;
    while ((m = re.exec(c))) { if (textOf(m[1])) done++; }
    if (done < goal) {
      var have = done === 0 ? 'none of your paragraphs have words in them yet' : 'you have ' + done + ' with words in it';
      push(false, have + '. the goal is ' + goal + '. add ' + (goal - done) + ' more <p>...</p> paragraph(s).');
      return;
    }
    push(true, goal + ' paragraphs, each with words. look at all that lovely space between them.');
  }

  var EMOJI_RE;
  try { EMOJI_RE = new RegExp('[\\p{Extended_Pictographic}]', 'u'); }
  catch (e) { EMOJI_RE = /[\u2600-\u27bf]|[\ud83c-\ud83e][\udc00-\udfff]/; }

  function result() {
    var list = [];
    return { list: list, push: function (ok, text) { list.push({ ok: !!ok, text: text }); }, done: function () { return list; } };
  }

  /* ---------- lesson 1 ---------- */

  function checksLesson1(code) {
    var c = stripHtmlComments(code), r = result();
    h1Check(c, r.push);
    return r.done();
  }
  function bonusLesson1(code) {
    var c = stripHtmlComments(code);
    var m = c.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    return !!(m && textOf(m[1]));
  }

  /* ---------- lesson 2 ---------- */

  function checksLesson2(code) {
    var c = stripHtmlComments(code), r = result();
    h1Check(c, r.push);
    paraCheck(c, r.push, 3);
    return r.done();
  }
  function bonusLesson2(code) {
    var c = stripHtmlComments(code);
    return /<strong[^>]*>\s*[^<\s][^<]*<\/strong>/i.test(c);
  }

  /* ---------- lesson 3 ---------- */

  function checksLesson3(code) {
    var c = stripHtmlComments(code), r = result();
    var ulOpen = count(/<ul(\s[^>]*)?>/gi, c), ulClose = count(/<\/ul>/gi, c);
    if (ulOpen === 0) {
      r.push(false, 'there is no <ul> list. a list looks like <ul> ... </ul> with <li> items inside.');
    } else if (ulOpen > ulClose) {
      r.push(false, 'you opened a <ul> but there is no </ul>. close the list after the last </li>.');
    } else {
      var liOpen = count(/<li(\s[^>]*)?>/gi, c), liClose = count(/<\/li>/gi, c);
      if (liOpen > liClose) {
        r.push(false, 'you opened ' + liOpen + ' <li> item(s) but only closed ' + liClose + '. each bullet needs </li> at the end.');
      } else {
        var items = 0, m, re = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        while ((m = re.exec(c))) { if (textOf(m[1])) items++; }
        if (items < 3) {
          r.push(false, 'your list has ' + items + ' thing' + (items === 1 ? '' : 's') + ' in it. add ' + (3 - items) + ' more <li> so there are at least three.');
        } else {
          r.push(true, 'a list with ' + items + ' bullets. nice.');
        }
      }
    }
    /* the link */
    if (!/<a(\s[^>]*)?>/i.test(c)) {
      r.push(false, 'there is no link. a link looks like <a href="https://example.com">name of site</a>.');
    } else if (count(/<a(\s[^>]*)?>/gi, c) > count(/<\/a>/gi, c)) {
      r.push(false, 'almost, add </a> after the words people click.');
    } else {
      var a = c.match(/<a\s([^>]*)>([\s\S]*?)<\/a>/i);
      var attrs = a ? a[1] : '';
      var href = first(/\bhref\s*=\s*["']([^"']*)["']/i, attrs);
      var words = a ? textOf(a[2]) : '';
      if (href === null) {
        r.push(false, 'your <a> needs an href with a web address, like <a href="https://example.com">cool site</a>.');
      } else if (href.trim() === '' || href.trim() === '#') {
        r.push(false, 'almost, href="#" is a placeholder. it points at nowhere. put a real address there, like https://example.com.');
      } else if (!looksLikeUrl(href)) {
        r.push(false, 'almost, "' + href.trim().slice(0, 30) + '" does not look like a web address yet. it should start with https:// and look like https://example.com.');
      } else if (!words) {
        r.push(false, 'your link needs some words between <a ...> and </a> so people know what they are clicking.');
      } else {
        r.push(true, 'a working link. now it goes somewhere!');
      }
    }
    return r.done();
  }
  function bonusLesson3(code) {
    var c = stripHtmlComments(code);
    return /<li[^>]*>[\s\S]*?<a\s[^>]*href\s*=\s*["']https?:\/\/[^"']+["'][^>]*>[^<]*\S[^<]*<\/a>[\s\S]*?<\/li>/i.test(c);
  }

  /* ---------- lesson 4 ---------- */

  function checksLesson4(code, easy) {
    var c = stripHtmlComments(code), r = result();
    var imgs = c.match(/<img\b[^>]*>/gi) || [];
    if (!imgs.length) {
      r.push(false, 'there is no <img> tag anymore. it looks like <img src="..." alt="...">. remember, no closing tag.');
      return r.done();
    }
    var tag = imgs[0];
    var src = first(/\bsrc\s*=\s*["']([^"']*)["']/i, tag);
    if (src && src.trim()) r.push(true, 'the img tag still has a picture in it (src).');
    else r.push(false, 'your <img> lost its src. put the picture address back between src=" and ". (the moon one is a long blob of data.)');

    var alt = first(/\balt\s*=\s*["']([^"']*)["']/i, tag);
    if (alt === null) {
      r.push(false, 'your <img> has no alt. add alt="a few words about the picture" inside the tag.');
    } else if (!alt.trim()) {
      r.push(false, 'almost, your alt is empty. write a few words between the quotes, like alt="a sleepy purple moon".');
    } else {
      r.push(true, 'alt filled in: "' + alt.trim().slice(0, 40) + '". screen readers say thank you.');
    }

    if (!easy) {
      /* only a real width attribute, not the width inside stroke-width='5' */
      var width = first(/(?:^|\s)width\s*=\s*["']?([^"'\s>]+)/i, tag);
      if (!width) {
        r.push(false, 'the moon is still full size. add width="160" inside the <img> tag, just before the last >.');
      } else if (!/^\d+$/.test(width) || parseInt(width, 10) <= 0) {
        r.push(false, 'width should be a number of pixels, with no "px" and no quotes needed inside: width="160".');
      } else {
        r.push(true, 'width set to ' + width + ' pixels. look at that reasonable little moon.');
      }
    }
    return r.done();
  }
  function checksLesson4Easy(code) { return checksLesson4(code, true); }
  function bonusLesson4(code) {
    var c = stripHtmlComments(code);
    var re = /<img\b[^>]*>/gi, m, good = 0, total = 0;
    while ((m = re.exec(c))) {
      total++;
      if (/\bsrc\s*=\s*["'][^"']+["']/i.test(m[0]) && /\balt\s*=\s*["'][^"']*\S[^"']*["']/i.test(m[0])) good++;
    }
    return total >= 2 && good >= 2;
  }

  /* ---------- lesson 5 ---------- */

  function checksLesson5(code, easy) {
    var css = styleBlocks(code), r = result();
    if (!css.trim()) {
      r.push(false, 'there is no css in a <style> box. put your css back between <style> and </style>.');
      return r.done();
    }
    var h1s = cssRulesFor(css, function (s) { return /\bh1\b/.test(s) && !/:hover/.test(s); });
    var bodies = cssRulesFor(css, function (s) { return /\bbody\b/.test(s) && !/:hover/.test(s); });
    var col = prop(h1s, 'color');
    if (!col) {
      r.push(false, 'add a color to the h1 rule, like h1 { color: tomato; }.');
    } else if (/^(#1a1a1e|#000000|#000|black)$/i.test(col)) {
      r.push(false, 'your heading is still the starter ink color. pick a new one, like color: #6a3d9a; or color: tomato;');
    } else {
      r.push(true, 'new heading color (' + col + '). the mood is shifting already.');
    }
    if (easy) return r.done();
    var bg = prop(bodies, 'background');
    if (!bg) {
      r.push(false, 'add a background to the body rule, like body { background: #fdf6d8; }.');
    } else if (/^(#fffdf8|#ffffff|#fff|white)$/i.test(bg)) {
      r.push(false, 'your page background is still the starter one. change it to something else, like #fdf6d8; or lavender;');
    } else {
      r.push(true, 'new page background (' + bg + '). the whole page changed.');
    }
    if (!prop(bodies, 'font-family')) {
      r.push(false, 'almost, add font-family: Georgia, serif; (or another font) inside the body rule.');
    } else {
      r.push(true, 'and a font-family too. fancy letters.');
    }
    return r.done();
  }
  function checksLesson5Easy(code) { return checksLesson5(code, true); }
  function bonusLesson5(code) {
    var rules = cssRulesFor(styleBlocks(code), function (s) { return /\bh1\b/.test(s) && !/:hover/.test(s); });
    return !isOff(prop(rules, 'background')) && !isZero(prop(rules, 'padding'));
  }

  /* ---------- lesson 6 ---------- */

  function checksLesson6(code, easy) {
    var css = styleBlocks(code), r = result();
    var cards = cssRulesFor(css, function (s) { return /\.card\b/.test(s); });
    if (!cards.length) {
      r.push(false, 'there is no .card rule in your <style> box. the dot is important: .card { ... }');
      return r.done();
    }
    var pad = prop(cards, 'padding');
    if (isZero(pad)) {
      r.push(false, 'add padding: 16px; inside the .card rule. that is breathing room inside the box.');
    } else {
      r.push(true, 'padding: the boxes can breathe now.');
    }
    if (easy) return r.done();
    var border = prop(cards, 'border');
    if (!border) {
      r.push(false, 'add border: 3px solid #1a1a1e; inside .card. that is the line around the box.');
    } else if (isOff(border)) {
      r.push(false, 'your border is turned off. give it a width and a style, like border: 3px solid #1a1a1e;');
    } else {
      r.push(true, 'border: crisp little outlines. very zine.');
    }
    return r.done();
  }
  function checksLesson6Easy(code) { return checksLesson6(code, true); }
  function bonusLesson6(code) {
    var rules = cssRulesFor(styleBlocks(code), function (s) { return /\.card\b/.test(s); });
    return !isZero(prop(rules, 'border-radius')) && !isZero(prop(rules, 'margin'));
  }

  /* ---------- lesson 7 ---------- */

  function checksLesson7(code, easy) {
    var html = stripHtmlComments(code), css = styleBlocks(code), r = result();
    var btn = html.match(/<button\b[^>]*>([\s\S]*?)<\/button>/i);
    var open = /<button\b/i.test(html);
    if (!open) {
      r.push(false, 'there is no <button> tag. put your button back under the heading.');
    } else if (!btn) {
      r.push(false, 'almost, add </button> after the words on your button.');
    } else {
      var words = textOf(btn[1]);
      if (!words) {
        r.push(false, 'your button has no words on it. put some words between <button> and </button>.');
      } else if (/^press me$/i.test(words)) {
        r.push(false, 'change the words between <button> and </button> to something you pick. go on, be silly.');
      } else {
        r.push(true, 'a button that says "' + words.slice(0, 30) + '". excellent.');
      }
    }
    var base = cssRulesFor(css, function (s) { return /\bbutton\b/.test(s) && !/:hover/.test(s) && !/:active/.test(s) && !/:focus/.test(s); });
    if (!base.length) {
      r.push(false, 'the button { ... } rule is missing from your <style> box. put it back.');
    } else {
      var bg = prop(base, 'background'), pad = prop(base, 'padding');
      if (!bg && isZero(pad)) {
        r.push(false, 'add background: #c9c3f2; and padding: 10px 18px; inside the button rule.');
      } else if (!bg) {
        r.push(false, 'almost, the button rule still needs a background color. try background: #c9c3f2;');
      } else if (isZero(pad)) {
        r.push(false, 'almost, the button rule needs padding, like padding: 10px 18px;');
      } else {
        r.push(true, 'chunky button with a background. very pressable.');
      }
    }
    if (easy) return r.done();
    var hover = cssRulesFor(css, function (s) { return /\bbutton\b/.test(s) && /:hover/.test(s); });
    if (!hover.length) {
      r.push(false, 'no hover rule yet. add button:hover { background: #6a3d9a; } under the button rule.');
    } else if (!hover.some(function (x) { return /[a-z-]+\s*:\s*[^;}]+/i.test(x.body); })) {
      r.push(false, 'your button:hover rule is empty. give it something to change, like background: #6a3d9a;');
    } else {
      r.push(true, 'hover rule found. go hover over the button in the preview.');
    }
    return r.done();
  }
  function checksLesson7Easy(code) { return checksLesson7(code, true); }
  function bonusLesson7(code) {
    var rules = cssRulesFor(styleBlocks(code), function (s) { return /\bbutton\b/.test(s) && !/:hover/.test(s) && !/:active/.test(s); });
    return !isZero(prop(rules, 'border-radius')) && /pointer/i.test(prop(rules, 'cursor') || '');
  }

  /* ---------- lesson 8 ---------- */

  function checksLesson8(code, easy) {
    var html = stripHtmlComments(code), js = scriptBlocks(code), r = result();
    var inline = inlineOnclick(html);
    if (!/<script\b/i.test(html) && !inline.trim()) {
      r.push(false, 'there is no <script> box. javascript goes between <script> and </script>.');
      return r.done();
    }
    if (!js.trim() && !inline.trim()) {
      r.push(false, 'your <script> box has no javascript in it yet. write some code between the tags.');
      return r.done();
    }
    var usesAttr = /<button[^>]*\bonclick\s*=\s*(?:"[^"]+"|'[^']+')/i.test(html);
    var hooked = usesAttr || (/\bmagic\b/.test(js) && /(addEventListener\s*\(\s*['"]click['"]|\.onclick\s*=|querySelector\s*\(\s*['"]#magic['"]\s*\)\s*\.\s*onclick)/i.test(js));
    if (!hooked) {
      r.push(false, 'nothing is listening for a click on the button yet. try document.getElementById(\'magic\').onclick = function() { ... };');
    } else {
      r.push(true, 'the button has a click job now.');
    }
    var all = js + ' ' + inline;
    var changes = /(textContent|innerText|innerHTML)\s*\+?=/.test(all);
    var onMessage = /\bmessage\b/.test(all);
    if (easy && /textContent\s*=\s*["']PUT NEW WORDS HERE["']/i.test(all)) {
      r.push(false, 'almost, the button still says PUT NEW WORDS HERE. swap those words for your own, between the quotes.');
    } else if (!changes) {
      r.push(false, 'almost, nothing changes the words yet. inside the click function, try document.getElementById(\'message\').textContent = \'new words\';');
    } else if (!onMessage) {
      r.push(false, 'you are changing some text, but not the #message heading. find it with document.getElementById(\'message\').');
    } else {
      r.push(true, 'the click changes the words in #message. you wrote real javascript.');
    }
    return r.done();
  }
  function checksLesson8Easy(code) { return checksLesson8(code, true); }
  function bonusLesson8(code) {
    var html = stripHtmlComments(code), js = scriptBlocks(code);
    var inline = inlineOnclick(html);
    return /\.style\.color\s*=(?!=)/.test(js + ' ' + inline);
  }

  /* ---------- lesson 9 ---------- */

  function checksLesson9(code, easy) {
    var c = stripHtmlComments(code), css = styleBlocks(code), r = result();
    /* 1. h1 with words */
    var h1 = c.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (!/<h1(\s[^>]*)?>/i.test(c)) r.push(false, 'add an <h1> heading at the top with your page title.');
    else if (!/<\/h1>/i.test(c)) r.push(false, 'almost, your <h1> needs a closing </h1> tag.');
    else if (!textOf(h1 ? h1[1] : '')) r.push(false, 'your <h1> is empty. give your page a title.');
    else r.push(true, 'big heading: "' + textOf(h1[1]).slice(0, 36) + '". good title.');
    /* 2. two paragraphs */
    var opened = count(/<p(\s[^>]*)?>/gi, c), closed = count(/<\/p>/gi, c);
    if (opened > closed) {
      r.push(false, 'you opened ' + opened + ' <p> tag(s) but closed ' + closed + '. add the missing </p>.');
    } else {
      var ps = 0, m, re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
      while ((m = re.exec(c))) { if (textOf(m[1])) ps++; }
      if (ps < 2) r.push(false, 'you have ' + ps + ' <p> paragraph' + (ps === 1 ? '' : 's') + ' with words. add ' + (2 - ps) + ' more so there are at least two.');
      else r.push(true, ps + ' paragraphs of your own words.');
    }
    /* 3. list (2+ items) or real link */
    var listOk = false, lm, lre = /<li[^>]*>([\s\S]*?)<\/li>/gi, items = 0;
    while ((lm = lre.exec(c))) { if (textOf(lm[1])) items++; }
    if (/<ul(\s[^>]*)?>/i.test(c) && /<\/ul>/i.test(c) && items >= 2) listOk = true;
    var linkOk = false, am = c.match(/<a\s[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (am && am[1].trim() !== '#' && textOf(am[2])) linkOk = true;
    if (listOk || linkOk) r.push(true, listOk ? 'a list with ' + items + ' things in it.' : 'a real link that goes somewhere.');
    else r.push(false, 'add a list (<ul> with two or more <li> items) or a link (<a href="https://...">words</a>).');
    /* 4. picture or emoji (normal mode only) */
    if (!easy) {
      var imgOk = /<img\b[^>]*\bsrc\s*=\s*["'][^"']+["'][^>]*>/i.test(c);
      var emojiOk = EMOJI_RE.test(textOf(c));
      if (imgOk || emojiOk) r.push(true, imgOk ? 'a picture on the page.' : 'a big emoji. the page has a face now.');
      else r.push(false, 'add a picture (<img src="..." alt="...">) or drop an emoji like a frog or a moon into a paragraph.');
    }
    /* 5. css rules */
    var need = easy ? 1 : 2;
    var n = cssRules(css).length;
    if (n >= need) r.push(true, n + ' css rules in your style box. the page has style.');
    else r.push(false, 'your <style> box has ' + n + ' css rule' + (n === 1 ? '' : 's') + '. add ' + (need - n) + ' more, like p { font-size: 18px; }.');
    return r.done();
  }
  function checksLesson9Easy(code) { return checksLesson9(code, true); }
  function bonusLesson9(code) {
    var html = stripHtmlComments(code), js = scriptBlocks(code);
    var inline = inlineOnclick(html);
    var all = js + ' ' + inline;
    var hooked = /<button[^>]*\bonclick\s*=\s*(?:"[^"]+"|'[^']+')/i.test(html) || /(addEventListener\s*\(\s*['"]click['"]|\.onclick\s*=)/i.test(all);
    return hooked && /(textContent|innerText|innerHTML)\s*\+?=/.test(all);
  }

  return {
    stripHtmlComments: stripHtmlComments,
    stripCssComments: stripCssComments,
    stripJsComments: stripJsComments,
    styleBlocks: styleBlocks,
    scriptBlocks: scriptBlocks,
    count: count,
    inlineOnclick: inlineOnclick,
    textOf: textOf,
    first: first,
    cssRules: cssRules,
    cssRulesFor: cssRulesFor,
    prop: prop,
    isZero: isZero,
    isOff: isOff,
    checksLesson1: checksLesson1,
    checksLesson2: checksLesson2,
    checksLesson3: checksLesson3,
    checksLesson4: checksLesson4,
    checksLesson4Easy: checksLesson4Easy,
    checksLesson5: checksLesson5,
    checksLesson5Easy: checksLesson5Easy,
    checksLesson6: checksLesson6,
    checksLesson6Easy: checksLesson6Easy,
    checksLesson7: checksLesson7,
    checksLesson7Easy: checksLesson7Easy,
    checksLesson8: checksLesson8,
    checksLesson8Easy: checksLesson8Easy,
    checksLesson9: checksLesson9,
    checksLesson9Easy: checksLesson9Easy,
    bonusLesson1: bonusLesson1,
    bonusLesson2: bonusLesson2,
    bonusLesson3: bonusLesson3,
    bonusLesson4: bonusLesson4,
    bonusLesson5: bonusLesson5,
    bonusLesson6: bonusLesson6,
    bonusLesson7: bonusLesson7,
    bonusLesson8: bonusLesson8,
    bonusLesson9: bonusLesson9
  };
});
