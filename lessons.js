/* kidcode lessons. one big list, in order.
   to add a lesson: copy one of these objects, change the fields, drop it at the end of the list.
   the home map and the lesson page read everything from here.
   checks live in checks.js / checks-extra.js and are looked up by name (or you can put a function right on the lesson). */

(function (root) {
  'use strict';

  /* ---------- shared bits ---------- */

  var MOON_IMG = '<img src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Ccircle cx=\'50\' cy=\'50\' r=\'44\' fill=\'%23c9c3f2\' stroke=\'%231a1a1e\' stroke-width=\'5\'/%3E%3Ccircle cx=\'68\' cy=\'38\' r=\'36\' fill=\'%23fffdf8\'/%3E%3Ccircle cx=\'40\' cy=\'62\' r=\'4\' fill=\'%231a1a1e\'/%3E%3Cpath d=\'M34 74q7 6 14 0\' fill=\'none\' stroke=\'%231a1a1e\' stroke-width=\'4\' stroke-linecap=\'round\'/%3E%3C/svg%3E" alt="">';

  var S5 = `<style>
  h1 { color: #1a1a1e; }
  body { background: #fffdf8; }
</style>

<h1>mood of the day</h1>
<p>today feels like a purple smoothie with extra stars.</p>`;

  var S6 = `<style>
  .row { display: flex; gap: 12px; }
  .card { background: #f2b705; }
</style>

<h2>my three favourite things</h2>
<div class="row">
  <div class="card">moon</div>
  <div class="card">the color purple</div>
  <div class="card">snacks</div>
</div>`;

  var S7 = `<style>
  body { background: #f5f0e6; font-family: Georgia, serif; }
  button { font-size: 18px; }
</style>

<h1>the big button</h1>
<button>press me</button>`;

  /* ---------- the lessons ---------- */

  var LESSONS = [

    /* 1 */
    {
      id: 'what-is-html',
      title: 'what even is html?',
      blurb: 'tags are little labels in angle brackets. learn the one that makes a big heading.',
      read: [
        'a web page is a plain text file with labels in it. the labels are called <strong>tags</strong>. they hide inside angle brackets, like <code>&lt;h1&gt;</code>.',
        'most tags come in pairs. <code>&lt;h1&gt;</code> opens the label. <code>&lt;/h1&gt;</code> closes it. the little slash means "done".',
        '<code>&lt;h1&gt;</code> means "the biggest heading on this page". you write labels, the browser does the art.',
        'tiny tip: write tags in lowercase. the browser does not care, but tidy code is easier to read.'
      ],
      example: '<h1>hello, internet!</h1>',
      task: 'the starter page uses an <code>&lt;h2&gt;</code>, a medium heading. change it into an <code>&lt;h1&gt;</code>, the big one. then put your own words inside.',
      starter: `<!-- tags in angle brackets tell the browser what to draw.
     this one is an h2: a medium heading. -->

<h2>hi, i'm a web page!</h2>`,
      steps: [
        'find the <h2> and the </h2> in your code.',
        'change both of them to h1. yes, both. closing tags need it too.',
        'replace the words in the middle with something you would shout from a rooftop.'
      ],
      hints: [
        'look at the tag on the last line. it says h2. you want h1.',
        'change the opening tag to <h1> and the closing tag to </h1>. keep the slash on the closing one.',
        'it should look like this: <h1>your words here</h1>',
        'for real, type <h1>i made a web page</h1> and swap in your own words.'
      ],
      checks: 'checksLesson1',
      easier: {
        task: 'change the <code>h2</code> into an <code>h1</code>. just the opening tag and the closing tag. keep the words as they are if you want.',
        starter: '<h2>hi, i\'m a web page!</h2>',
        checks: 'checksLesson1'
      },
      bonus: {
        task: 'add a smaller heading under your big one. use <code>&lt;h2&gt;</code> and write a subtitle for your page.',
        check: 'bonusLesson1'
      }
    },

    /* 2 */
    {
      id: 'headings-and-paragraphs',
      title: 'headings and paragraphs',
      blurb: 'one big heading, lots of little paragraphs. the classic combo.',
      read: [
        '<code>&lt;h1&gt;</code> is the title of the page. you get one. the browser is watching. (not really. but one is a good habit.)',
        '<code>&lt;p&gt;</code> means paragraph. every chunk of normal writing goes in its own <code>&lt;p&gt;...&lt;/p&gt;</code>.',
        '<code>&lt;h2&gt;</code> is a smaller heading for a new section. headings go big to small: h1, h2, h3.',
        'browsers squish text together unless you wrap it. a <code>&lt;p&gt;</code> tag is you saying "this is one thought, leave it alone".'
      ],
      example: '<h1>my cat, biscuit</h1>\n<p>biscuit sleeps 19 hours a day.</p>\n<p>the other 5 hours are for yelling.</p>',
      task: 'the starter page has one heading and one paragraph. add at least two more <code>&lt;p&gt;</code> paragraphs. write about your day, a pet, a game, or a very small dragon.',
      starter: `<h1>my day</h1>

<p>i woke up. i ate cereal. the cereal was mid.</p>`,
      steps: [
        'keep the <h1> and its words as they are.',
        'under the first paragraph, add <p>your next sentence</p>.',
        'do it one more time. three paragraphs in total. make sure each one ends with </p>.'
      ],
      hints: [
        'you have one <p> so far. the goal is three.',
        'copy the whole <p>...</p> line, paste it below, and change the words inside.',
        'each paragraph needs its own opening <p> and closing </p>. one pair per paragraph.',
        'a finished page could look like: <h1>my day</h1> then three separate <p>...</p> lines.'
      ],
      checks: 'checksLesson2',
      easier: {
        task: 'add two more <code>&lt;p&gt;</code> paragraphs under the first one. any words will do, even "blah blah blah".',
        starter: '<h1>my day</h1>\n\n<p>i woke up. i ate cereal.</p>',
        checks: 'checksLesson2'
      },
      bonus: {
        task: 'make one word shout. wrap it in <code>&lt;strong&gt;</code>, like <code>&lt;strong&gt;BOOM&lt;/strong&gt;</code>. it makes the word bold.',
        check: 'bonusLesson2'
      }
    },

    /* 3 */
    {
      id: 'lists-and-links',
      title: 'lists and links',
      blurb: 'bullet points and clicky things. the internet is built from these.',
      read: [
        '<code>&lt;ul&gt;</code> starts a bulleted list (ul = unordered list). every bullet inside it is an <code>&lt;li&gt;</code> (list item).',
        'a link is an <code>&lt;a&gt;</code> tag. the web address goes in <code>href="..."</code>, and the words people click go in the middle.',
        'links are how you get from one page to another. without them the web is just a very long diary.',
        'a fake link looks like <code>href="#"</code>. the <code>#</code> means "nowhere". real links start with <code>https://</code>.'
      ],
      example: '<h2>my favourite snacks</h2>\n<ul>\n  <li>mango</li>\n  <li>toast with way too much butter</li>\n</ul>\n<a href="https://example.com">a cool site</a>',
      task: 'the starter list has two things in it, and the link goes nowhere. add a third <code>&lt;li&gt;</code> to the list. then give the link a real web address in <code>href</code>, like <code>https://...</code>.',
      starter: `<h2>things i would take to space</h2>
<ul>
  <li>my headphones</li>
  <li>a very large blanket</li>
</ul>

<p>a site i like: <a href="#">click here</a></p>`,
      steps: [
        'find the list. add one more line like <li>your thing</li> just before </ul>.',
        'find href="#". the # is a fake address. put a real one there instead.',
        'a real address starts with https://. keep the quotes around it.'
      ],
      hints: [
        'a list with three bullets needs three <li> tags.',
        'for the link: leave href=" alone, and type your address between the quotes.',
        'the link should look like <a href="https://example.com">the words</a>. any real site works.',
        'add <li>a telescope</li> before </ul>, and change href="#" to href="https://example.com" (or a site you actually like).'
      ],
      checks: 'checksLesson3',
      easier: {
        task: 'add one more <code>&lt;li&gt;</code> so the list has three bullets. then replace the <code>#</code> in <code>href="#"</code> with <code>https://example.com</code>.',
        starter: `<h2>things i would take to space</h2>
<ul>
  <li>my headphones</li>
  <li>a very large blanket</li>
</ul>

<p>a site i like: <a href="#">click here</a></p>`,
        checks: 'checksLesson3'
      },
      bonus: {
        task: 'turn one list item into a link. put an <code>&lt;a href="https://..."&gt;</code> inside one of your <code>&lt;li&gt;</code> items.',
        check: 'bonusLesson3'
      }
    },

    /* 4 */
    {
      id: 'images',
      title: 'pictures: the img tag',
      blurb: 'one tag, no closing tag, plus a few words for when the picture breaks.',
      read: [
        '<code>&lt;img&gt;</code> puts a picture on the page. it has no closing tag. it is a lone wolf.',
        '<code>src="..."</code> is where the picture lives. it can be a web address, or a blob of data like the moon below.',
        '<code>alt="..."</code> is words that describe the picture. screen readers read it out loud, and it shows up if the image is slow or broken. it is the polite thing to do.',
        '<code>width="160"</code> makes the picture 160 pixels wide.'
      ],
      example: '<img src="https://picsum.photos/200/150" alt="a random photo from the internet" width="200">',
      task: 'the moon picture has an empty <code>alt=""</code>. fill it in with a few words that describe the moon. then make the moon smaller by adding <code>width="160"</code> to the <code>&lt;img&gt;</code> tag.',
      starter: `<h2>look at this moon</h2>
<p>i drew it with math. ok, with a tiny bit of math.</p>

<!-- the alt="" is empty. that is the part you fix. -->
` + MOON_IMG,
      steps: [
        'find alt="" inside the <img> tag.',
        'type a few words between those quotes, like alt="a sleepy crescent moon".',
        'find the very end of the <img> tag. just before the last > add  width="160".'
      ],
      hints: [
        'your alt lives inside the <img> tag, after the long src="...".',
        'an alt with words looks like alt="a smiling moon". quotes on both sides.',
        'add width="160" right before the > that ends the <img> tag.',
        'the end of the tag should look like: alt="a purple moon with a face" width="160">'
      ],
      checks: 'checksLesson4',
      easier: {
        task: 'fill in the <code>alt</code> with any words that describe the moon, like <code>alt="a moon"</code>. that is the whole easy task. the width part comes back in the normal one.',
        starter: `<h2>look at this moon</h2>
<p>i drew it with math. ok, with a tiny bit of math.</p>

` + MOON_IMG,
        checks: 'checksLesson4Easy'
      },
      bonus: {
        task: 'add a second picture. use an address like <code>https://picsum.photos/200/150</code>, or any web address that ends in .jpg, .png, .gif or .svg. give it an <code>alt</code> too.',
        check: 'bonusLesson4'
      }
    },

    /* 5 */
    {
      id: 'css-colors-fonts',
      title: 'colors and fonts (css)',
      blurb: 'css is the paint. pick a color, pick a font, watch the page change its mood.',
      read: [
        'html is the stuff on the page. css is how it looks. css lives inside <code>&lt;style&gt;...&lt;/style&gt;</code>.',
        'a css rule picks something and gives it orders: <code>h1 { color: purple; }</code> means "every h1, be purple".',
        '<code>color</code> changes text. <code>background</code> changes the stuff behind it. <code>font-family</code> changes the shape of the letters.',
        'colors can be names (<code>tomato</code>, <code>rebeccapurple</code>, <code>gold</code>) or codes like <code>#6a3d9a</code>. go wild, but please not neon green on neon green.'
      ],
      example: '<style>\n  body { background: #fdf6d8; font-family: Georgia, serif; }\n  h1 { color: #2f2bc7; }\n</style>',
      task: 'change the <code>color</code> of the <code>h1</code> to something new. change the <code>background</code> of the <code>body</code> to something new too. then add a <code>font-family</code> to the <code>body</code> rule. try <code>Georgia, serif</code> or <code>Courier New, monospace</code>.',
      starter: S5,
      steps: [
        'in the h1 rule, replace #1a1a1e with a color name like tomato or a code like #6a3d9a.',
        'in the body rule, replace #fffdf8 with a different color, like #fdf6d8 or lavender.',
        'inside the body braces, add font-family: Georgia, serif; on its own line.'
      ],
      hints: [
        'the color after "h1 { color:" is the starter ink color. swap it for anything else.',
        'background goes in the body rule. color goes in the h1 rule.',
        'a font-family line looks like font-family: Courier New, monospace; and it lives inside body { ... }.',
        'your style box could look like: h1 { color: tomato; } and body { background: #fdf6d8; font-family: Georgia, serif; }'
      ],
      checks: 'checksLesson5',
      easier: {
        task: 'change the value after <code>color:</code> in the <code>h1</code> rule to any color name, like <code>tomato</code>. that is the whole easy task. the background and font come back in the normal one.',
        starter: S5,
        checks: 'checksLesson5Easy'
      },
      bonus: {
        task: 'give the <code>h1</code> a <code>background</code> color and some <code>padding</code>, like <code>padding: 6px 12px;</code>. now it is a highlighted sticker.',
        check: 'bonusLesson5'
      }
    },

    /* 6 */
    {
      id: 'boxes-and-layout',
      title: 'boxes and layout',
      blurb: 'padding, border, margin. the three layers of every box on the web.',
      read: [
        'every element on a page is secretly a box. even words. even pictures. spooky.',
        '<code>padding</code> is space inside the box, between the edge and the words. <code>border</code> is the line around the edge. <code>margin</code> is space outside, pushing other boxes away.',
        '<code>display: flex</code> on a parent puts its children in a row. <code>gap</code> adds space between them.',
        '<code>class="card"</code> labels an element so css can find it with a dot: <code>.card { ... }</code>.'
      ],
      example: '<style>\n  .row { display: flex; gap: 10px; }\n  .card { background: gold; padding: 14px; border: 3px solid black; }\n</style>\n<div class="row">\n  <div class="card">one</div>\n  <div class="card">two</div>\n</div>',
      task: 'three yellow boxes are squished together. open the <code>.card { }</code> rule and add <code>padding</code> (try <code>16px</code>) and a <code>border</code> (try <code>3px solid #1a1a1e</code>). make them look like real cards.',
      starter: S6,
      steps: [
        'find the line that starts with .card.',
        'inside the { } after the background, add padding: 16px;',
        'before the closing } add border: 3px solid #1a1a1e;'
      ],
      hints: [
        'the rule you want starts with .card. the dot means class.',
        'padding: 16px; goes inside .card { ... }. do not forget the semicolon.',
        'a border looks like border: 3px solid #1a1a1e;. width, style, color.',
        'your .card rule could be: .card { background: #f2b705; padding: 16px; border: 3px solid #1a1a1e; }'
      ],
      checks: 'checksLesson6',
      easier: {
        task: 'add <code>padding: 16px;</code> inside the <code>.card</code> rule. that alone makes them look better. the border comes back in the normal task.',
        starter: S6,
        checks: 'checksLesson6Easy'
      },
      bonus: {
        task: 'give the cards rounded corners with <code>border-radius: 12px;</code> and a little <code>margin: 4px;</code>. now they are officially fancy.',
        check: 'bonusLesson6'
      }
    },

    /* 7 */
    {
      id: 'buttons',
      title: 'buttons that look pressable',
      blurb: 'a button with no hover state is just a sad little rectangle. give it a personality.',
      read: [
        '<code>&lt;button&gt;press me&lt;/button&gt;</code> makes a real button. the words in the middle are the label.',
        'css can style a button like any box: <code>background</code>, <code>padding</code>, <code>border</code>, <code>border-radius</code>.',
        '<code>:hover</code> is a special rule that only turns on while the mouse is over the thing. <code>button:hover { ... }</code> is how you make it glow, wiggle, or change color.',
        'on a phone there is no mouse, so a tap counts as hovering. it still works.'
      ],
      example: '<style>\n  button { background: #f2b705; padding: 10px 18px; border: 2px solid #1a1a1e; border-radius: 12px; }\n  button:hover { background: #c9c3f2; }\n</style>\n<button>do not press</button>',
      task: 'the starter button is plain. write your own words on it (not "press me"). then add a <code>background</code> and some <code>padding</code> to the <code>button</code> rule. last, add a <code>button:hover</code> rule that changes the <code>background</code>.',
      starter: S7,
      steps: [
        'change the words between <button> and </button>. anything but "press me".',
        'inside button { ... }, add background: #c9c3f2; and padding: 10px 18px;',
        'under that rule, add a new one: button:hover { background: #6a3d9a; }'
      ],
      hints: [
        'three things to change: the button words, the button rule, and a new :hover rule.',
        'padding: 10px 18px; means 10 pixels top and bottom, 18 left and right.',
        'the hover rule is a whole separate block. it starts with button:hover and needs its own { }.',
        'add this under your button rule: button:hover { background: #6a3d9a; }. then press run and hover over the button in the preview.'
      ],
      checks: 'checksLesson7',
      easier: {
        task: 'change the words on the button to your own words. then add <code>background: #c9c3f2;</code> inside the <code>button</code> rule. easy mode skips the hover part. the normal task still has it waiting.',
        starter: S7,
        checks: 'checksLesson7Easy'
      },
      bonus: {
        task: 'make it round and clicky-looking: add <code>border-radius: 999px;</code> and <code>cursor: pointer;</code> to the <code>button</code> rule.',
        check: 'bonusLesson7'
      }
    },

    /* 8 */
    {
      id: 'js-click-change',
      title: 'javascript: click and change',
      blurb: 'one click, one changed word. congratulations, you now have superpowers.',
      read: [
        'html is the stuff. css is the look. javascript is the "do something when i poke it" part.',
        'javascript goes inside <code>&lt;script&gt;...&lt;/script&gt;</code>. it is real code, not tags. no angle brackets around every word.',
        'first find the element: <code>document.getElementById(\'message\')</code>. then change it: <code>.textContent = \'new words\'</code>.',
        'then say when: <code>magic.onclick = function() { ... }</code> runs those lines when the button is clicked.'
      ],
      example: '<p id="hello">hi there</p>\n<button id="poke">poke me</button>\n\n<script>\n  var poke = document.getElementById(\'poke\');\n  poke.onclick = function() {\n    document.getElementById(\'hello\').textContent = \'ouch!\';\n  };\n</script>',
      task: 'ok now make the button do something. go on. when someone clicks <code>#magic</code>, change the words inside <code>#message</code> to anything you like. press <strong>run it</strong>, then click the button in the preview.',
      starter: `<style>
  body { background: #f5f0e6; font-family: Georgia, serif; }
  button { font-size: 18px; padding: 8px 16px; }
</style>

<h1 id="message">waiting for a click...</h1>
<button id="magic">click me</button>

<script>
  // write your javascript here.
  // the h1 is called message, the button is called magic.
</script>`,
      steps: [
        'find the <script> box at the bottom. write inside it, not on the h1.',
        'grab the button: var magic = document.getElementById(\'magic\');',
        'tell it what to do on a click: magic.onclick = function() { ... };',
        'inside the function, change the words: document.getElementById(\'message\').textContent = \'you clicked me!\';'
      ],
      hints: [
        'your javascript needs three pieces: find the button, listen for a click, change the h1.',
        'document.getElementById(\'magic\').onclick = function() { starts the click part. do not forget the }; at the end.',
        'to change the words: document.getElementById(\'message\').textContent = \'hi!\';',
        'the whole script could be: document.getElementById(\'magic\').onclick = function() { document.getElementById(\'message\').textContent = \'you did it!\'; };'
      ],
      checks: 'checksLesson8',
      easier: {
        task: 'the click part is already written for you below. you only need to fill in the middle: put new words in place of <code>PUT NEW WORDS HERE</code>, between the quotes. then press <strong>run it</strong> and click the button in the preview.',
        starter: `<h1 id="message">waiting for a click...</h1>
<button id="magic">click me</button>

<script>
  document.getElementById('magic').onclick = function() {
    document.getElementById('message').textContent = 'PUT NEW WORDS HERE';
  };
</script>`,
        checks: 'checksLesson8Easy'
      },
      bonus: {
        task: 'make the text a different color too. inside the click function, add <code>document.getElementById(\'message\').style.color = \'purple\';</code>',
        check: 'bonusLesson8'
      }
    },

    /* 9 */
    {
      id: 'tidy-code',
      title: 'keep it tidy: names, comments, sections',
      blurb: 'clear names, little notes, one place for repeated styles. messy code gets scary fast. tidy code stays friendly.',
      read: [
        'code grows fast. a page that made sense last week turns into a wall of tags. the fix is small habits, not magic.',
        'give things clear names. <code>id="score"</code> tells you it is the score. <code>id="a1"</code> tells you nothing. future you will say thanks.',
        'add comments. <code>&lt;!-- this is a note --&gt;</code> in html, and <code>/* this is a note */</code> in css. the browser skips them. humans read them.',
        'keep the page in sections: the style in one place, then the page from top to bottom, then the script at the end. and if the same style shows up three times, pull it into one css class.'
      ],
      example: '<style>\n  /* box styles */\n  .box { background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e; }\n</style>\n\n<!-- the wall -->\n<h1>my sticker wall</h1>\n<p class="box">star sticker</p>\n<p class="box">moon sticker</p>',
      task: 'this sticker page is messy. the same long <code>style="..."</code> is copied onto every sticker, and nothing has a comment. tidy it: (1) add one html comment and one css comment, (2) give the stickers one shared class in <code>&lt;style&gt;</code> (like <code>.sticker { ... }</code>) and put <code>class="sticker"</code> on each <code>&lt;p&gt;</code>, (3) delete the repeated <code>style="..."</code> copies from the tags.',
      starter: `<style>
p { font-family: Georgia, serif; }
</style>

<h1>my sticker wall</h1>

<p style="background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e;">star sticker</p>
<p style="background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e;">moon sticker</p>
<p style="background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e;">frog sticker</p>`,
      steps: [
        'in <style>, add a comment like /* sticker styles */, then a rule: .sticker { background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e; }',
        'on each <p>, replace the whole style="..." with class="sticker". yes, all three.',
        'add one html comment, like <!-- the sticker wall -->, above the heading.',
        'keep the heading and the three stickers. press run it.'
      ],
      hints: [
        'a css comment goes inside <style>, between /* and */. an html comment looks like <!-- a note -->.',
        'a class rule starts with a dot: .sticker { ... }. no dot, no class.',
        'each tag should become <p class="sticker">star sticker</p>. no style="..." left on it.',
        'your <style> could be: /* sticker styles */ then .sticker { background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e; }. then change all three <p> tags to <p class="sticker"> and add <!-- the sticker wall --> above the h1.'
      ],
      tidy: true,
      checks: 'checksTidyCode',
      easier: {
        task: 'the class is already written in <code>&lt;style&gt;</code>. put <code>class="sticker"</code> on each of the three <code>&lt;p&gt;</code> tags, and delete the long <code>style="..."</code> from each one.',
        starter: `<style>
  /* sticker styles */
  .sticker {
    background: #c9c3f2;
    padding: 10px;
    border: 2px solid #1a1a1e;
  }
</style>

<h1>my sticker wall</h1>

<p style="background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e;">star sticker</p>
<p style="background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e;">moon sticker</p>
<p style="background: #c9c3f2; padding: 10px; border: 2px solid #1a1a1e;">frog sticker</p>`,
        checks: 'checksTidyCodeEasy'
      },
      bonus: {
        task: 'add a comment at the very top of the page, before everything else, that says what the whole page is. that is the first thing future you will read.',
        check: 'bonusTidyCode'
      }
    },

    /* 10 */
    {
      id: 'brainstorm',
      title: 'brainstorm first, then build',
      blurb: 'lots of ideas fast, no judging. then pick your favourite and shrink it to a small first version.',
      read: [
        'every good page starts as a messy pile of ideas. the trick is to get them out of your head fast, before your brain can say "that is silly".',
        'two rules for a brainstorm: <strong>lots of ideas</strong>, and <strong>write first, judge later</strong>. silly ideas are welcome. one idea per line.',
        'then pick the ones you like best. a favourite is easier to spot when you can see them all on one page.',
        'last step: shrink the best idea to the <strong>smallest first version</strong> you could build today. a heading. one fact. one button. you can always add more later.'
      ],
      example: '<!-- pick: a page about my cat\n     first version: just the heading and three facts -->\n\n<h1>idea pile</h1>\n<ul>\n  <li>my cat</li>\n  <li>my left shoe</li>\n  <li>why cereal is soup</li>\n  <li>a page that says hi 100 times</li>\n  <li>the moon, but pink</li>\n</ul>',
      task: 'brainstorm! add at least five ideas to the <code>&lt;ul&gt;</code> list on the page. one idea per <code>&lt;li&gt;</code>. silly ideas count. then pick your favourite, and in the comment at the top type it after <code>pick:</code>, and the smallest first version you could build today after <code>first version:</code>.',
      starter: `<!-- pick: ...
     first version: ... -->

<h1>my idea list</h1>

<ul>
  <li>my first idea</li>
</ul>`,
      steps: [
        'in the list, change "my first idea" to a real idea. then copy that <li> line and change the words. get to five ideas fast.',
        'stuck? ideas can be: a page about your pet, a page about a snack, five weird facts, a joke, a game where you click a button.',
        'in the comment at the top, type your favourite idea after pick:. it does not have to be a good one, just one you like.',
        'after first version:, type the smallest thing that still feels like that idea. like: just the heading and three facts. press run it.'
      ],
      hints: [
        'the <li> lines are your idea list. to add an idea, add one more <li>your idea</li> inside the <ul>.',
        'silly ideas are allowed. "a website for my left shoe" is a great idea. write five fast and do not judge them yet.',
        'pick one idea and type it after pick: in the comment. then type the smallest first version after first version:.',
        'a finished example: <!-- pick: frog facts\n first version: a heading and three facts -->.'
      ],
      tidy: true,
      checks: 'checksBrainstorm',
      easier: {
        task: 'add three ideas to the <code>&lt;ul&gt;</code> list (change "my first idea" and add two more). then pick one in the comment at the top: fill in <code>pick:</code>. that is the whole easy task.',
        starter: `<!-- pick: ...
     first version: ... -->

<h1>my idea list</h1>

<ul>
  <li>my first idea</li>
</ul>`,
        checks: 'checksBrainstormEasy'
      },
      bonus: {
        task: 'cross out an idea you dropped: wrap one idea in <code>&lt;s&gt;...&lt;/s&gt;</code> inside its <code>&lt;li&gt;</code>. dropped ideas are part of brainstorming too.',
        check: 'bonusBrainstorm'
      }
    },

    /* 11 */
    {
      id: 'build-your-own',
      title: 'build your own site',
      blurb: 'your turn. one whole page about anything you love. then take it to "my own site" and keep going.',
      read: [
        'you know enough to build a real page now. headings, paragraphs, lists, links, pictures, css, a sprinkle of javascript, and how to keep it all tidy. that is most of the internet.',
        'your turn: pick something you love. a game, a pet, a snack, a band, a weird fact. make a page about it.',
        'no idea yet? go back to <a href="lesson.html?id=brainstorm">brainstorm first, then build</a>. write lots of ideas fast, pick one, and shrink it to a small first version. then build that.',
        'make it yours. ugly is fine. unfinished is fine. boring is not allowed.',
        'when you are done here, head to <a href="sandbox.html">my own site</a> to keep building and download the page as a real <code>.html</code> file.'
      ],
      example: '<style>\n  body { background: #fdf6d8; font-family: Georgia, serif; }\n  h1 { color: #6a3d9a; }\n</style>\n<h1>why frogs are perfect</h1>\n<p>frogs are small and damp and they do not care about your opinions.</p>\n<ul>\n  <li>good jumpers</li>\n  <li>good hats</li>\n</ul>\n<p><a href="https://example.com">frog facts</a></p>',
      task: 'build a whole page about something you love. it needs all of this: a big <code>&lt;h1&gt;</code> heading, at least two <code>&lt;p&gt;</code> paragraphs, a list with two or more things OR a real link, a picture (an <code>&lt;img&gt;</code> or just a big emoji in the text), and at least two css rules in <code>&lt;style&gt;</code>. change the words, colors, and everything else to make it yours.',
      starter: `<style>
  body { background: #fdf6d8; font-family: Georgia, serif; }
  h1 { color: #6a3d9a; }
</style>

<h1>my page about...</h1>

<p>write your first paragraph here. what is this page about?</p>

<!-- add: a second <p>, a <ul> list or an <a> link, a picture (or a big emoji), and your own css -->`,
      steps: [
        'pick your topic and rewrite the <h1> and the first <p>.',
        'add a second <p> with another thought.',
        'add a list: <ul> ... </ul> with at least two <li> items inside. or add a link: <a href="https://...">words</a>.',
        'add an <img src="https://picsum.photos/200/150" alt="a nice photo"> or just drop an emoji like a frog into a paragraph.',
        'in <style>, change the colors and keep at least two rules, like body { ... } and h1 { ... } or p { ... }.'
      ],
      hints: [
        'the checklist in the task is the whole thing. go one item at a time.',
        'pick your easiest missing piece first: a second <p> is just one line.',
        'a list looks like <ul><li>one</li><li>two</li></ul>. a picture looks like <img src="https://picsum.photos/200/150" alt="a nice photo">.',
        'no idea for a topic? make a page about the moon. or your shoes. or why cereal is soup.'
      ],
      tidy: true,
      checks: 'checksBuildYourOwn',
      easier: {
        task: 'keep it small. your page needs: an <code>&lt;h1&gt;</code> heading, two <code>&lt;p&gt;</code> paragraphs, a list with two things or a real link, and at least one css rule in <code>&lt;style&gt;</code>. no picture needed in easy mode.',
        starter: `<style>
  body { background: #fdf6d8; font-family: Georgia, serif; }
</style>

<h1>my page about...</h1>

<p>write your first paragraph here. what is this page about?</p>`,
        checks: 'checksBuildYourOwnEasy'
      },
      bonus: {
        task: 'add a button that changes something on the page with javascript. peek back at lesson 8 if you need to. <strong>run it</strong> will check for a click plus a text change.',
        check: 'bonusBuildYourOwn'
      }
    }
  ];

  /* ---------- glue: turn check names into the real functions ---------- */

  var REG = root && root.KidCodeChecks;
  if (!REG && typeof require === 'function') {
    try { REG = require('./checks.js'); require('./checks-extra.js'); } catch (e) { REG = null; }
  }
  function resolve(ref) {
    if (typeof ref === 'function') return ref;
    return (REG && typeof REG[ref] === 'function') ? REG[ref] : null;
  }
  LESSONS.forEach(function (l) {
    l.checks = resolve(l.checks);
    if (l.easier) l.easier.checks = resolve(l.easier.checks);
    if (l.bonus) l.bonus.check = resolve(l.bonus.check);
  });

  root.KIDCODE_LESSONS = LESSONS;
  if (typeof module === 'object' && module.exports) module.exports = LESSONS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
