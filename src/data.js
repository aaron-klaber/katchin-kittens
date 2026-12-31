/* Katchin' Kittens - game data: worlds, rounds, kitten types, the album, things to unlock.
   Plain script; works in the browser (window.KK) and in node (for the balance tests). */
(function (root) {
  const KK = root.KK = root.KK || {};

  // ---- Arena geometry (world units; ground is y = 0, up is negative) --------------------------
  KK.GEO = {
    W: 2300, WALL_L: 335, WALL_R: 1930,      // inner faces of tower and castle
    P_MIN: 390, P_MAX: 1850,                 // how far the kids can run
    FX: 2005, FY: -405,                      // funnel mouth centre
    WIN: [{ x: 262, y: -350 }, { x: 262, y: -520 }, { x: 262, y: -690 }],
    PAD: -232,                               // top of the cushion when standing
    HALF: 104                                // half width of the cushion
  };

  // ---- Kitten types: vy/vx are what a bounce gives them ----------------------------------------
  KK.TYPES = {
    norm:  { r: 34, g: 1400, vy: 1215, vx: 270, pts: 100, name: 'Kitten' },
    chonk: { r: 54, g: 1650, vy: 1180, vx: 268, pts: 200, name: 'Chonk' },
    zoom:  { r: 30, g: 1500, vy: 1160, vx: 392, pts: 150, name: 'Zoomie' },
    astro: { r: 36, g: 760,  vy: 850,  vx: 214, pts: 150, name: 'Astro-kitty' },
    ninja: { r: 34, g: 1400, vy: 1215, vx: 270, pts: 200, name: 'Ninja' },
    gold:  { r: 34, g: 1400, vy: 1215, vx: 270, pts: 500, name: 'Golden kitten' },
    uni:   { r: 36, g: 1300, vy: 1230, vx: 258, pts: 300, name: 'Caticorn' },
    bomb:  { r: 40, g: 1400, vy: 1215, vx: 270, pts: 0 },
    duck:  { r: 34, g: 1400, vy: 1280, vx: 262, pts: 250 },
    cactus:{ r: 34, g: 1400, vy: 700,  vx: 200, pts: 0 },
    pow:   { r: 36, g: 700,  vy: 500,  vx: 100, pts: 50 }
  };
  KK.POWERS = {
    mag:   { name: 'CATNIP MAGNET',  color: '#58e07a', time: 9 },
    big:   { name: 'MEGA SQUISH',    color: '#ff7ac0', time: 10 },
    slow:  { name: 'CAT NAP',        color: '#7fb8ff', time: 7 },
    shoe:  { name: 'ZOOMIES!',       color: '#ffd23e', time: 10 },
    heart: { name: 'MAMA CALMS DOWN',color: '#ff5b6e', time: 0 }
  };

  // ---- Worlds. g/s: gravity and bounce scale. gim: the world's twist ----------------------------
  KK.WORLDS = [
    { id: 'yard',  name: 'Backyard Bounce', sub: 'Rascal has the kittens in the treehouse!', g: 1, s: 1, ice: 0, gim: null, music: 'yard' },
    { id: 'candy', name: 'Candy Carnival',  sub: 'Watch the bouncy gumdrops!',          g: 1, s: 1, ice: 0, gim: 'bump', music: 'candy' },
    { id: 'spook', name: 'Spooky Manor',    sub: 'When the lights go out, follow the eyes!', g: 1, s: 1, ice: 0, gim: 'dark', music: 'spook' },
    { id: 'snow',  name: 'Snow Day Peak',   sub: 'Slippery ice and gusty wind!',        g: 1, s: 1, ice: 1, gim: 'wind', music: 'snow' },
    { id: 'moon',  name: 'Moon Base Meow',  sub: 'Low gravity. Big bounces. Big robot.', g: 0.62, s: 0.82, ice: 0, gim: 'moon', music: 'moon' }
  ];

  // Round: q = kittens to save before the yarn bomb, gap = seconds between throws,
  // air = most things in the air at once, mix = weights, junk = chance of an item with each throw
  const R = (q, gap, air, mix, junk, hits) => ({ q, gap, air, mix, junk, hits: hits || 1 });
  KK.ROUNDS = [
    [ R(4, 4.6, 1, { norm: 1 }, 0),
      R(6, 3.4, 2, { norm: 1 }, .10),
      R(7, 3.0, 2, { norm: 6, chonk: 2 }, .20),
      R(9, 2.6, 3, { norm: 8, chonk: 2, gold: 1 }, .25) ],
    [ R(7, 3.0, 2, { norm: 6, zoom: 2 }, .25),
      R(8, 2.7, 3, { norm: 6, zoom: 3 }, .28),
      R(9, 2.5, 3, { norm: 5, zoom: 2, chonk: 2, gold: 1 }, .30),
      R(11, 2.3, 3, { norm: 5, zoom: 3, chonk: 2, uni: 1 }, .32) ],
    [ R(8, 2.7, 3, { norm: 6, ninja: 2 }, .30),
      R(9, 2.5, 3, { norm: 5, ninja: 3, gold: 1 }, .32),
      R(10, 2.3, 3, { norm: 5, ninja: 2, chonk: 2, uni: 1 }, .34),
      R(12, 2.1, 4, { norm: 5, ninja: 3, zoom: 2, gold: 1 }, .34) ],
    [ R(9, 2.6, 3, { norm: 6, chonk: 2 }, .32),
      R(10, 2.4, 3, { norm: 5, chonk: 2, zoom: 2 }, .34),
      R(11, 2.2, 4, { norm: 5, zoom: 2, ninja: 2, gold: 1 }, .34),
      R(13, 2.0, 4, { norm: 5, zoom: 2, chonk: 2, ninja: 1, uni: 1 }, .36) ],
    [ R(9, 2.6, 3, { norm: 4, astro: 3 }, .32),
      R(11, 2.3, 4, { norm: 4, astro: 3, zoom: 1 }, .34),
      R(12, 2.1, 4, { norm: 4, astro: 2, ninja: 2, gold: 1 }, .36),
      R(6, 2.0, 4, { norm: 4, astro: 2, zoom: 1, chonk: 1, uni: 1 }, .38, 3) ]   // Robo-Rascal: three yarn bombs
  ];
  KK.endlessRound = (n) => R(5 + Math.min(10, n), Math.max(1.35, 3.4 - n * .17), Math.min(6, 2 + (n >> 1)),
    { norm: 6, chonk: n > 0 ? 2 : 0, zoom: n > 1 ? 2 : 0, ninja: n > 3 ? 2 : 0, astro: n > 2 ? 1 : 0, gold: 1, uni: n > 1 ? .7 : 0 }, .3);
  KK.versusRound = () => R(9999, 1.75, 5, { norm: 6, chonk: 1.5, zoom: 2, gold: 1.2, uni: .5, astro: 1 }, .3);

  // ---- The kitten album. fur, belly, stripe/patch colour, eyes, pattern --------------------------
  const K = (name, fur, belly, mark, eye, pat, bio, type) => ({ name, fur, belly, mark, eye, pat, bio, type: type || 'norm' });
  KK.ALBUM = [
    K('Waffles',  '#f5a04c', '#fff0d9', '#d8762a', '#3e8f4c', 'tabby', 'Named after her favorite breakfast. And lunch.'),
    K('Boots',    '#6d7486', '#ffffff', '#4c5263', '#e8b32e', 'socks', 'Four white socks. Never finds the fifth.'),
    K('Midnight', '#3a3350', '#5a5078', '#282238', '#ffd84a', 'plain', 'Invisible in the dark, except when hungry.'),
    K('Marshmallow', '#fffaf3', '#ffffff', '#f0dfd2', '#4f9fe8', 'plain', 'Sleeps in the sugar bowl.'),
    K('Pickles',  '#b9b27c', '#f3efd2', '#87814c', '#4c9c3a', 'tabby', 'Afraid of cucumbers. Loves pickles.'),
    K('Nacho',    '#ffb85c', '#ffe9c4', '#e2572e', '#51713a', 'patch', 'It is nacho lap. It is his lap.'),
    K('Biscuit',  '#d9a878', '#fff1df', '#b98050', '#6a4a2a', 'plain', 'Makes biscuits on every blanket.'),
    K('Socks',    '#2f3140', '#ffffff', '#1f202c', '#69d26a', 'tux', 'Always dressed for a fancy party.'),
    K('Pixel',    '#8fa3c4', '#e6eefb', '#667ba0', '#ff8a3c', 'tabby', 'Walks across keyboards. Won a chess game.'),
    K('Peaches',  '#ffc7a3', '#fff4ea', '#f59a72', '#4b9cc9', 'patch', 'Soft, fuzzy, easily bruised ego.'),
    K('Taco',     '#e9b765', '#fffaf0', '#4a3a36', '#4e9b52', 'calico', 'Three colors. Three times the attitude.'),
    K('Moose',    '#9a7558', '#e8d3bd', '#6e4f38', '#e4b23c', 'plain', 'The smallest kitten with the biggest name.'),
    K('Duchess',  '#f3e6d2', '#fffaf0', '#6b4c40', '#4aa3ff', 'siam', 'Will only be bounced by professionals.'),
    K('Turbo',    '#ff7d4a', '#ffe3d2', '#c63d18', '#2f2f2f', 'tabby', 'Zero to couch in 0.3 seconds.', 'zoom'),
    K('Ziggy',    '#ffd34d', '#fff6d0', '#f08a1c', '#3a6fd8', 'tabby', 'Runs laps at 3 a.m. Every. Single. Night.', 'zoom'),
    K('Big Mac',  '#f0954a', '#ffe9cf', '#c96a24', '#437d3f', 'tabby', 'He is not chonky. He is fluffy. (He is chonky.)', 'chonk'),
    K('Dumpling', '#a9b2c3', '#f6f8fd', '#7d879b', '#e7a93a', 'socks', 'Ate a whole pizza. Regrets nothing.', 'chonk'),
    K('Shadow',   '#2b2b3d', '#3d3d55', '#1b1b28', '#ff5b5b', 'ninja', 'You did not see him. Nobody did.', 'ninja'),
    K('Wasabi',   '#58606f', '#8b95a6', '#3b414d', '#7dff8a', 'ninja', 'Trained for years. Still scared of the vacuum.', 'ninja'),
    K('Comet',    '#dfe8ff', '#ffffff', '#9db4e8', '#6a4cff', 'patch', 'First kitten on the moon. Knocked the flag over.', 'astro'),
    K('Nebula',   '#a487e0', '#e9dcff', '#7a58c0', '#ffe066', 'patch', 'Made of stardust and cat hair.', 'astro'),
    K('Goldie',   '#ffcf3a', '#fff3b8', '#e09a12', '#a05a00', 'tabby', 'Worth her weight in tuna.', 'gold'),
    K('Midas',    '#ffc21f', '#ffe98a', '#c98a00', '#7a3c00', 'patch', 'Everything he touches gets knocked off the table.', 'gold'),
    K('Sprinkles','#ffffff', '#fff0fb', '#ff9ede', '#9a5cff', 'uni', 'Half cat, half unicorn, all sparkle.', 'uni')
  ];
  KK.looksFor = (type) => KK.ALBUM.map((k, i) => i).filter(i => KK.ALBUM[i].type === type);

  // ---- Unlocks: need is total stars ----------------------------------------------------------------
  KK.PADS = [
    { id: 'mallow', name: 'Marshmallow', need: 0 }, { id: 'donut', name: 'Mega Donut', need: 2 },
    { id: 'burger', name: 'Big Burger', need: 5 }, { id: 'melon', name: 'Watermelon', need: 7 },
    { id: 'slime', name: 'Slime Blob', need: 9 }, { id: 'cloud', name: 'Storm Cloud', need: 11 },
    { id: 'pizza', name: 'Pizza Slab', need: 13 }, { id: 'rainbow', name: 'Rainbow', need: 15 }
  ];
  KK.HATS = [
    { id: 'none', name: 'No hat', need: 0 }, { id: 'ears', name: 'Cat Ears', need: 1 },
    { id: 'party', name: 'Party Hat', need: 3 }, { id: 'phones', name: 'Headphones', need: 4 },
    { id: 'pirate', name: 'Pirate', need: 6 }, { id: 'wizard', name: 'Wizard', need: 8 },
    { id: 'viking', name: 'Viking', need: 10 }, { id: 'space', name: 'Space Helmet', need: 12 },
    { id: 'crown', name: 'Royal Crown', need: 14 }
  ];
  if (typeof module !== 'undefined') module.exports = KK;
})(typeof window !== 'undefined' ? window : globalThis);
