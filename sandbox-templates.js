/* starter templates for "my own site". each one is a complete html file on purpose,
   so what you download is exactly what you see in the preview.
   the picker icon for each one lives in sandbox.js (by id), not here. */

window.KIDCODE_TEMPLATES = [

  {
    id: 'fan',
    name: 'fan page',
    about: 'a shrine to the thing you love',
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>my fan page</title>
<style>
  body {
    margin: 0;
    padding: 24px 16px;
    background: #f5f0e6;
    color: #1a1a1e;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.55;
  }
  .page { max-width: 620px; margin: 0 auto; }
  .banner {
    background: #c9c3f2;
    border: 2px solid #1a1a1e;
    border-radius: 16px 7px 18px 8px;
    padding: 18px 20px;
    margin-bottom: 18px;
  }
  h1 { font-family: ui-monospace, Consolas, monospace; font-size: 2.2rem; letter-spacing: -0.04em; margin: 0 0 6px; }
  h2 { font-family: ui-monospace, Consolas, monospace; font-size: 1rem; margin: 22px 0 6px; }
  .banner p { margin: 0; }
  a { color: #2f2bc7; }
  button {
    font: inherit;
    padding: 8px 16px;
    background: #f2b705;
    border: 2px solid #1a1a1e;
    border-radius: 12px 6px 13px 7px;
    cursor: pointer;
  }
  button:hover { background: #c9c3f2; }
</style>
</head>
<body>
<div class="page">
  <div class="banner">
    <h1>my fan page</h1>
    <p>a shrine to <strong>THE THING I LOVE</strong>. yes, i made a whole web page about it.</p>
  </div>

  <h2>why it is the best</h2>
  <p>write a sentence here. then write another one. nobody can stop you.</p>

  <h2>top three reasons</h2>
  <ul>
    <li>reason one. make it specific.</li>
    <li>reason two. make it weird.</li>
    <li>reason three. make it true.</li>
  </ul>

  <h2>my rating</h2>
  <p><button id="rate">10/10</button> <span id="verdict">obviously.</span></p>

  <p><a href="https://example.com">a link to the thing</a></p>
</div>

<script>
  var ratings = ['10/10', '11/10', '100/10', 'a million out of ten', 'no notes. perfect.'];
  var n = 0;
  document.getElementById('rate').onclick = function () {
    n = (n + 1) % ratings.length;
    document.getElementById('rate').textContent = ratings[n];
    document.getElementById('verdict').textContent = 'still obviously.';
  };
</script>
</body>
</html>
`
  },

  {
    id: 'pet',
    name: 'pet page',
    about: 'a profile for your pet (or a fake one)',
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>my pet page</title>
<style>
  body {
    margin: 0;
    padding: 24px 16px;
    background: #fdf6d8;
    color: #1a1a1e;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.55;
    text-align: center;
  }
  .page { max-width: 560px; margin: 0 auto; }
  .pet { font-size: 96px; line-height: 1.1; margin: 8px 0 0; }
  h1 { font-family: ui-monospace, Consolas, monospace; font-size: 2.2rem; letter-spacing: -0.04em; margin: 4px 0; }
  .tagline { font-style: italic; margin: 0 0 18px; }
  .facts {
    text-align: left;
    background: #fffdf8;
    border: 2px solid #1a1a1e;
    border-radius: 16px 7px 18px 8px;
    box-shadow: 4px 5px 0 #1a1a1e;
    padding: 14px 18px 14px 34px;
  }
  .facts li { margin-bottom: 6px; }
  button {
    font: inherit;
    font-size: 18px;
    padding: 8px 18px;
    background: #f2c6d4;
    border: 2px solid #1a1a1e;
    border-radius: 12px 6px 13px 7px;
    cursor: pointer;
  }
  button:hover { background: #f2b705; }
  #boops { font-family: ui-monospace, Consolas, monospace; font-size: 0.85rem; margin-top: 8px; }
</style>
</head>
<body>
<div class="page">
  <p class="pet" aria-hidden="true">🐹</p>
  <h1>nibbles</h1>
  <p class="tagline">small guy. big opinions.</p>

  <h2>fun facts</h2>
  <ul class="facts">
    <li>favourite snack: anything crunchy</li>
    <li>favourite activity: running on the wheel at 3am</li>
    <li>secret talent: escaping the cage (allegedly)</li>
  </ul>

  <p><button id="boop">boop the nose</button></p>
  <p id="boops">boops: 0</p>
</div>

<script>
  var boops = 0;
  var lines = ['boop!', 'boop boop!', 'ok that is enough boops.', 'fine. one more.', 'nibbles approves.'];
  document.getElementById('boop').onclick = function () {
    boops = boops + 1;
    document.getElementById('boops').textContent = lines[Math.min(boops - 1, lines.length - 1)] + ' (boops: ' + boops + ')';
  };
</script>
</body>
</html>
`
  },

  {
    id: 'game',
    name: 'game page',
    about: 'catch the star. a tiny game with a score',
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>catch the star</title>
<style>
  body {
    margin: 0;
    padding: 24px 16px;
    background: #1a1a1e;
    color: #f5f0e6;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.5;
    text-align: center;
  }
  .page { max-width: 560px; margin: 0 auto; }
  h1 { font-family: ui-monospace, Consolas, monospace; font-size: 2.1rem; letter-spacing: -0.04em; margin: 0 0 4px; color: #c9c3f2; }
  .score { font-family: ui-monospace, Consolas, monospace; font-size: 0.95rem; margin: 0 0 14px; }
  .score span { color: #f2b705; font-weight: bold; }
  .sky {
    position: relative;
    height: 300px;
    background: #26242f;
    border: 2px dashed #c9c3f2;
    border-radius: 16px 7px 18px 8px;
    overflow: hidden;
  }
  #star {
    position: absolute;
    left: 45%;
    top: 40%;
    font-size: 46px;
    line-height: 1;
    padding: 6px;
    background: none;
    border: none;
    cursor: pointer;
    transition: left 0.22s ease, top 0.22s ease, transform 0.12s ease;
  }
  #star:hover { transform: scale(1.15) rotate(-8deg); }
  #star:active { transform: scale(0.9); }
  #taunt { font-family: ui-monospace, Consolas, monospace; font-size: 0.82rem; color: #c5c8d4; margin-top: 14px; min-height: 1.4em; }
</style>
</head>
<body>
<div class="page">
  <h1>catch the star</h1>
  <p class="score">stars caught: <span id="score">0</span></p>

  <div class="sky">
    <button id="star" type="button" aria-label="catch the star">⭐</button>
  </div>

  <p id="taunt">it is right there. tap it.</p>
</div>

<script>
  var score = 0;
  var star = document.getElementById('star');
  var taunts = [
    'was that luck?',
    'ok, you are fast.',
    'the star is getting nervous.',
    'certified star catcher.',
    'please leave some stars for the rest of us.'
  ];
  star.onclick = function () {
    score = score + 1;
    document.getElementById('score').textContent = score;
    document.getElementById('taunt').textContent = taunts[Math.min(score - 1, taunts.length - 1)];
    star.style.left = Math.round(Math.random() * 76) + '%';
    star.style.top = Math.round(Math.random() * 68) + '%';
  };
</script>
</body>
</html>
`
  },

  {
    id: 'blank',
    name: 'blank page',
    about: 'a clean slate. just you and the code',
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>my own site</title>
<style>
  body {
    margin: 0;
    padding: 24px 16px;
    background: #f5f0e6;
    color: #1a1a1e;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.55;
  }
  .page { max-width: 620px; margin: 0 auto; }
  h1 { font-family: ui-monospace, Consolas, monospace; font-size: 2.2rem; letter-spacing: -0.04em; }
</style>
</head>
<body>
<div class="page">
  <h1>hello, world</h1>
  <p>this page is yours. write anything. break it. fix it. repeat.</p>
  <!-- try adding a heading, a list, a picture, a button, whatever. -->
</div>
</body>
</html>
`
  }
];
