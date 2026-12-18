(function(){
"use strict";
var C = window.CONTENT;
var app = document.getElementById("app");
var CARDS = [];
var SEC = null, GI = 0;

/* ---------------- audio ---------------- */
var A = new Audio();
A.preload = "auto";
A.setAttribute("playsinline", "");
var q = [], qi = 0;
function srcOf(id){
  if(/\.(mp3|m4a|wav|webm)(\?|$)/.test(id)) return id;
  var M = window.AUDIO_MANIFEST;
  if(M && M.clips && M.clips[id] && M.clips[id].src) return M.clips[id].src;
  return "audio/" + id + ".mp3";
}
function stopAudio(){ q = []; qi = 0; try{ A.pause(); }catch(e){} }
function playList(list){
  stopAudio();
  q = (list || []).filter(Boolean).map(srcOf);
  qi = 0;
  if(q.length){ duckMusic(true); nextClip(); }
}
function nextClip(){
  if(qi >= q.length) return;
  A.src = q[qi++];
  var p = A.play();
  if(p && p.catch) p.catch(function(){});
}
A.addEventListener("ended", function(){ if(qi >= q.length){ duckMusic(false); return; } setTimeout(nextClip, 340); });
A.addEventListener("error", function(){ if(qi < q.length){ nextClip(); } else { duckMusic(false); } });
window.__younesAudio = A;
window.__younesPlay = playList;

/* soft tap blip */
var ac = null;
function blip(){
  try{
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    ac = ac || new AC();
    if(ac.state === "suspended") ac.resume();
    var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(720, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + 0.14);
  }catch(e){}
}

/* ---------------- cards ---------------- */
function pic(img){ return '<div class="pic"><img src="' + img + '" alt="" loading="lazy" decoding="async"></div>'; }
function countGrid(img, n){
  var s = "";
  for(var i = 0; i < n; i++) s += '<img src="' + img + '" alt="" loading="lazy">';
  return '<div class="pic"><div class="count-grid" data-n="' + n + '">' + s + '</div></div>';
}
function cardHTML(c, i){
  var inner = "", cap = "";
  if(c.kind === "letter"){
    inner = pic(c.img);
    cap = '<div class="cap"><span class="glyph">' + c.big + '</span><span class="word">' + c.title + '</span></div>';
  } else if(c.kind === "letteronly"){
    inner = '<div class="glyph-big">' + c.big + '</div>';
    cap = '';
  } else if(c.kind === "word"){
    inner = pic(c.img) + '<span class="badge badge-l">' + c.big + '</span>';
    cap = '<div class="cap"><span class="title">' + c.title + '</span></div>';
  } else if(c.kind === "plain" || c.kind === "animal"){
    inner = pic(c.img);
    cap = '<div class="cap"><span class="title">' + c.title + '</span><span class="sub">' + c.sub + '</span></div>';
  } else if(c.kind === "count"){
    inner = countGrid(c.img, c.count) + '<span class="badge">' + c.badge + '</span>';
    cap = '<div class="cap"><span class="word">' + c.title + '</span></div>';
  } else if(c.kind === "compare"){
    var row = function(n, hi){
      var s = "";
      for(var k = 0; k < n; k++) s += '<img src="' + c.img + '" alt="">';
      return '<div class="cmp-row' + (hi ? " hi" : "") + '">' + s + '</div>';
    };
    var hiFirst = c.small ? (c.left < c.right) : (c.left > c.right);
    inner = '<div class="pic"><div class="cmp">' + row(c.left, hiFirst) + row(c.right, !hiFirst) + '</div></div>';
    cap = '<div class="cap"><span class="title">' + c.title + '</span><span class="sub">' + c.sub + '</span></div>';
  } else if(c.kind === "size"){
    inner = '<div class="pic"><div class="size-wrap"><img src="' + c.img + '" alt="" style="width:' + Math.round(c.scale * 88) + '%"></div></div>';
    cap = '<div class="cap"><span class="title">' + c.title + '</span><span class="sub">' + c.sub + '</span></div>';
  } else if(c.kind === "add"){
    var imgs = function(n){ var s = ""; for(var k = 0; k < n; k++) s += '<img src="' + c.img + '" alt="">'; return s; };
    inner = '<div class="pic"><div class="add-wrap">' +
      '<div class="add-row">' + imgs(c.a) + '<span class="op">+</span>' + imgs(c.b) + '</div>' +
      '<div class="add-eq">=</div>' +
      '<div class="add-row">' + imgs(c.c) + '</div></div></div>';
    cap = '<div class="cap"><span class="title">' + c.a + " + " + c.b + '</span></div>';
  }
  return '<button class="card" data-i="' + i + '">' + inner + cap + '</button>';
}

/* ---------------- card pager ---------------- */
/* one card per page, big, with page buttons either side and a small counter */
var PG = {cards: [], i: 0};
var PAGER_ON = {ar: 1, en: 1, numbers: 1, "numbers-en": 1, words: 1, animals: 1, "animals-en": 1};
function arNum(n){
  var d = "٠١٢٣٤٥٦٧٨٩", out = "";
  String(n).split("").forEach(function(ch){ out += (d[+ch] || ch); });
  return out;
}
function pgCount(){
  var el = document.getElementById("pgCount");
  if(el) el.textContent = arNum(PG.i + 1) + " من " + arNum(PG.cards.length);
}
function pgShow(dir){
  var st = document.getElementById("pgStage");
  if(!st) return;
  var c = PG.cards[PG.i];
  st.innerHTML = cardHTML(c, PG.i);     /* the new page is in place before anything animates */
  st.scrollTop = 0;
  pgCount();
  if(dir){
    var card = st.querySelector(".card");
    if(card){
      card.classList.remove("flip");
      void card.offsetWidth;            /* restart cleanly on a fast double tap */
      card.classList.add("flip");
    }
  }
}
function pgStep(d){
  var n = PG.cards.length;
  if(!n) return;
  PG.i = (PG.i + d + n) % n;      /* the last page turns back to the first */
  pageTurnSound();
  pgShow(d);
}

/* ---------------- screens ---------------- */

/* section tile art drawn as vectors so each picture says what the section is */
var TILE_SVG = {};

var HOME_TABS = [["ar","عربي"],["en","English"],["words","كلماتي"],["act","أنشطة"]];
function homeTab(){ try{ return localStorage.getItem("younes.tab") || "ar"; }catch(e){ return "ar"; } }
/* some tiles are built here rather than drawn: a word card is a picture plus the word in the app's own font */
function tilePic(s){
  if(s.id === "numbers") return '<span class="tile-num">١٢٣</span>';
  if(s.id === "arwords" || s.id === "enwords"){
    var c = s.groups[0] && s.groups[0].cards[0];
    if(c && c.img) return '<span class="tile-word"><img src="' + c.img + '" alt=""><b>' + c.title + '</b></span>';
  }
  return '<img src="' + s.hero + '" alt="">';
}

function home(){
  SEC = null;
  var tiles = C.sections.map(function(s){
    return '<button class="tile tile-' + s.id + '" data-go="#/' + s.id + '">' +
      '<span class="tile-pic">' + tilePic(s) + '</span><span class="tile-name">' + s.title + '</span>' +
      '<span class="tile-sub">' + s.sub + '</span></button>';
  }).join("");
  app.innerHTML =
    '<div class="home-head">' +
      '<button class="hero-btn" id="heroBtn" aria-label="' + C.name + '"><img src="img/hero.webp" alt=""></button>' +
      '<h1 class="app-name">' + C.name + '</h1>' +
      '<p class="app-tag"><span>أشطر كتكوت</span><span class="tag-chick" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" width="17" height="17">' +
          '<ellipse cx="12" cy="14.2" rx="7.2" ry="6.4" fill="#F7C531"/>' +
          '<circle cx="12" cy="8.1" r="4.7" fill="#FFD84D"/>' +
          '<path d="M12 5.4c1.1 0 1.9.8 1.9 1.9h-3.8c0-1.1.8-1.9 1.9-1.9z" fill="#F2B233"/>' +
          '<circle cx="10.3" cy="7.6" r=".85" fill="#3A2A12"/>' +
          '<path d="M14.1 9.1l2.7 1-2.5 1.1z" fill="#E8892B"/>' +
          '<path d="M8.9 20.1l-.8 1.5M13.4 20.1l.8 1.5" stroke="#E8892B" stroke-width="1.3" stroke-linecap="round"/>' +
        '</svg></span></p>' +
    '</div>' +
    '<div class="tiles">' + tiles + '</div>';
  document.getElementById("heroBtn").addEventListener("click", function(){
    blip(); playList([C.ui.welcome]);
  });
  /* credits are for adults: hold the app name for a moment, out of a toddler's reach */
  var nm = document.querySelector(".app-name"), holdTimer = null;
  function startHold(e){ e.preventDefault(); holdTimer = setTimeout(function(){ holdTimer = null; openCredits(); }, 1200); }
  function cancelHold(){ if(holdTimer){ clearTimeout(holdTimer); holdTimer = null; } }
  if(nm){
    nm.addEventListener("pointerdown", startHold);
    nm.addEventListener("pointerup", cancelHold);
    nm.addEventListener("pointerleave", cancelHold);
    nm.addEventListener("pointercancel", cancelHold);
    nm.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  }
}

function pagerBody(cards){
  PG.cards = cards; PG.i = 0;
  return '<div class="pg-stage" id="pgStage">' + cardHTML(cards[0], 0) + '</div>' +
    '<div class="pg-bar">' +
      '<button class="pg-btn" data-page="1" aria-label="اللي بعده">‹</button>' +
      '<div class="pg-count" id="pgCount">' + arNum(1) + " من " + arNum(cards.length) + '</div>' +
      '<button class="pg-btn" data-page="-1" aria-label="اللي قبله">›</button>' +
    '</div>';
}

function section(sec, gi){
  SEC = sec; GI = gi;
  var g = sec.groups[gi] || sec.groups[0];
  CARDS = g.cards;
  if(sec.switch && g.id) { try{ localStorage.setItem("younes.view." + sec.id, g.id); }catch(e){} }
  if(sec.id === "math"){
    var mhash = location.hash || "";
    var onCount = mhash.indexOf("/count") > 0;
    var mchips = '<div class="chips"><button class="chip' + (onCount ? "" : " on") + '" data-go="#/math">الأرقام</button>' +
      '<button class="chip' + (onCount ? " on" : "") + '" data-go="#/math/count">العد</button></div>';
    app.innerHTML =
      '<div class="bar"><button class="back" data-go="#/" aria-label="رجوع">›</button><h2>' + sec.title + '</h2><div class="bar-spacer"></div></div>' +
      mchips +
      (g.cards.length > 1 ? pagerBody(g.cards) : '<div class="grid">' + g.cards.map(cardHTML).join("") + '</div>');
    prefetch(g.cards);
    return;
  }
  if(sec.id === "animals"){
    var hash = location.hash || "";
    var onGames = hash.indexOf("/games") > 0;
    var onStories = hash.indexOf("/stories") > 0;
    var onAnimals = !onGames && !onStories;
    app.innerHTML =
      '<div class="bar"><button class="back" data-go="#/" aria-label="رجوع">›</button><h2>' + sec.title + '</h2><div class="bar-spacer"></div></div>' +
      '<div class="chips"><button class="chip' + (onAnimals ? " on" : "") + '" data-go="#/animals">الحيوانات</button>' +
      '<button class="chip' + (onStories ? " on" : "") + '" data-go="#/animals/stories">حكاية</button>' +
      '<button class="chip' + (onGames ? " on" : "") + '" data-go="#/animals/games">ألعاب</button></div>' +
      (g.cards.length > 1 ? pagerBody(g.cards) : '<div class="grid">' + g.cards.map(cardHTML).join("") + '</div>');
    prefetch(g.cards);
    return;
  }
  var chips = "";
  if(sec.alphabet){
    var sw = sec.groups.slice(0, 2).map(function(gg, i){
      return '<button class="sw' + (i === gi ? " on" : "") + '" data-go="#/' + sec.id + '/' + gg.id + '">' +
        '<span class="dot"></span>' + gg.title + '</button>';
    }).join("");
    chips = '<div class="switch">' + sw + '</div>';
    if(sec.groups.length > 2){
      chips += '<div class="chips">' + sec.groups.slice(2).map(function(gg, i){
        return '<button class="chip' + ((i + 2) === gi ? " on" : "") + '" data-go="#/' + sec.id + '/' + gg.id + '">' + gg.title + '</button>';
      }).join("") + '</div>';
    }
    if(sec.id === "ar"){
      chips += '<div class="chips"><button class="chip" data-go="#/ar/trace">تتبّع الحروف</button></div>';
    }
  } else if(sec.tab === "words"){
    var wchips = '<div class="chips"><button class="chip" data-go="#/' + sec.id + '/game">لعبة: اسمع واختار</button></div>';
    chips = wchips + (sec.groups.length > 1 ?
      '<div class="chips">' + sec.groups.map(function(gg, i){
          return '<button class="chip' + (i === gi ? " on" : "") + '" data-go="#/' + sec.id + '/' + gg.id + '">' + gg.title + '</button>';
        }).join("") + '</div>' : "");
  } else if(sec.groups.length > 3){
    chips = '<div class="gtiles">' + sec.groups.map(function(gg, i){
      return '<button class="gtile' + (i === gi ? " on" : "") + '" data-go="#/' + sec.id + '/' + gg.id + '">' +
        '<img src="' + (gg.cards[0] && gg.cards[0].img ? gg.cards[0].img : "img/ball.webp") + '" alt="">' +
        '<span>' + gg.title + '</span></button>';
    }).join("") + '</div>';
  } else {
    chips = sec.groups.length > 1 ? '<div class="chips">' + sec.groups.map(function(gg, i){
      return '<button class="chip' + (i === gi ? " on" : "") + '" data-go="#/' + sec.id + '/' + gg.id + '">' + gg.title + '</button>';
    }).join("") + '</div>' : "";
  }
  var cls = (sec.id === "en" || sec.id === "animals-en") ? "grid ltr" : "grid";
  var paged = g.cards.length > 1;
  var body;
  if(paged){
    body = pagerBody(g.cards);
  } else {
    PG.cards = [];
    body = '<div class="' + cls + '">' + g.cards.map(cardHTML).join("") + '</div>';
  }
  app.innerHTML =
    '<div class="bar"><button class="back" data-go="#/" aria-label="رجوع">›</button>' +
      '<h2>' + sec.title + '</h2><div class="bar-spacer"></div></div>' +
    chips + body +
    '<div class="foot"><button class="credit-link">الحقوق والمصادر</button></div>';
  prefetch(g.cards);
}

function prefetch(cards){
  var n = 0;
  for(var i = 0; i < cards.length && n < 14; i++){
    var list = cards[i].audio || [];
    for(var k = 0; k < list.length && k < 2; k++){
      try{ fetch(srcOf(list[k]), {cache:"force-cache"}).catch(function(){}); }catch(e){}
      n++;
    }
  }
}


window.CAKE_FLAMES = [[63.1, 36.6], [74.5, 36.6]];

/* ---------------- games (حيوانات) ---------------- */
var ANIMALS = null;
function animalList(){
  if(!ANIMALS){
    var sec = null, i;
    for(i = 0; i < C.sections.length; i++) if(C.sections[i].id === "animals") sec = C.sections[i];
    ANIMALS = sec.groups[0].cards.map(function(c){
      var obj = c.img.split("/").pop().replace(".webp", "");
      return {name:c.title, obj:obj, img:c.img, say:c.audio[0], snd:"snd/" + obj + ".mp3"};
    });
  }
  return ANIMALS;
}
/* applause plays under the praise instead of in a queue, so the words stay clear */
var AP = new Audio("snd/applause.mp3");
AP.preload = "auto";
AP.volume = 0.3;
function applauseStart(){ try{ AP.currentTime = 0; AP.play().catch(function(){}); }catch(e){} }
function applauseStop(){ try{ AP.pause(); AP.currentTime = 0; }catch(e){} }

/* every word is used once before any repeats */
var WORD_DECK = [];
function wordPool(){
  var out = [], i;
  for(i = 0; i < C.sections.length; i++){
    var sec = C.sections[i];
    if(sec.tab !== "words") continue;
    sec.groups.forEach(function(g){
      g.cards.forEach(function(c){
        if(c.img && c.audio && c.audio.length) out.push({name:c.title, obj:c.title, img:c.img, say:c.audio[0], group:g.id});
      });
    });
  }
  return out;
}
function nextWord(){
  if(!WORD_DECK.length) WORD_DECK = shuffle(wordPool());
  return WORD_DECK.pop();
}

/* every animal is used once before any repeats */
var SOUND_DECK = [];
function nextSoundAnimal(){
  if(!SOUND_DECK.length) SOUND_DECK = shuffle(animalList().slice());
  return SOUND_DECK.pop();
}

function pickN(n, exclude){
  var pool = animalList().filter(function(a){ return !exclude || exclude.indexOf(a.obj) < 0; });
  var out = [];
  while(out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random()*pool.length), 1)[0]);
  return out;
}
function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }

function chime(good){
  try{
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    ac = ac || new AC();
    if(ac.state === "suspended") ac.resume();
    var notes = good ? [523.25, 659.25, 783.99] : [233.08, 196.00];
    notes.forEach(function(f, i){
      var t = ac.currentTime + i * 0.09, o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + 0.32);
    });
  }catch(e){}
}

function gamesMenu(){
  var items = [
    {id:"game-sound", label:"اسمع الصوت واختار", pic:"img/cat.webp"},
    {id:"game-shadow", label:"طابق الحيوان بشكله", pic:"img/shadow-lion.webp"},
    {id:"game-odd", label:"مين مختلف؟", pic:"img/duck.webp"}
  ];
  app.innerHTML = '<div class="bar"><button class="back" data-go="#/animals" aria-label="رجوع">›</button><h2>ألعاب</h2><div class="bar-spacer"></div></div>' +
    '<div class="game-menu">' + items.map(function(it){
      return '<button class="game-tile" data-go="#/animals/' + it.id + '"><span class="tile-pic"><img src="' + it.pic + '" alt=""></span><span class="tile-name">' + it.label + '</span></button>';
    }).join("") + '</div>';
}

var GAME = null;
function gameScreen(kind){
  var opts = [], target = null, i;
  if(kind === "word"){
    target = nextWord();
    var sameGroup = wordPool().filter(function(w){ return w.name !== target.name && w.group === target.group; });
    var pool = sameGroup.length >= 2 ? sameGroup : wordPool().filter(function(w){ return w.name !== target.name; });
    var others = shuffle(pool).slice(0, 2);
    var four = shuffle([target].concat(others));
    for(i = 0; i < four.length; i++) opts.push({a:four[i], right:four[i].name === target.name});
  } else if(kind === "sound"){
    target = nextSoundAnimal();
    var rest = shuffle(animalList().filter(function(a){ return a.obj !== target.obj; })).slice(0, 2);
    var trio = shuffle([target].concat(rest));
    for(i = 0; i < trio.length; i++) opts.push({a:trio[i], right:trio[i].obj === target.obj});
  } else if(kind === "shadow"){
    var three = pickN(3);
    var ti = Math.floor(Math.random() * three.length);
    for(i = 0; i < three.length; i++) opts.push({a:three[i], right:i === ti});
    target = three[ti];
  } else {
    var base = pickN(1)[0], other = pickN(1, [base.obj])[0];
    var four = shuffle([base, base, base, other]);
    for(i = 0; i < four.length; i++) opts.push({a:four[i], right:four[i].obj === other.obj});
    target = other;
  }
  GAME = {kind:kind, target:target, opts:opts};
  app.classList.add("game-mode");
  var stage = "";
  if(kind === "shadow"){
    stage = '<div class="shadow-stage"><img src="img/shadow-' + target.obj + '.webp" alt=""></div>';
  } else if(kind === "sound" || kind === "word"){
    stage = '<button class="speaker" id="replay" aria-label="اسمع تاني"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">' +
      '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="#fff"/><path d="M16.5 8.5a5 5 0 0 1 0 7" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M19 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg></button>';
  }
  var cols = opts.length === 4 ? "opts4" : "opts3";
  app.innerHTML = '<div class="bar"><button class="back" data-go="' + (kind === "word" ? "#/w-fruits" : "#/animals/games") + '" aria-label="رجوع">›</button><h2>' + (kind === "word" ? "اسمع واختار" : "ألعاب") + '</h2><div class="bar-spacer"></div></div>' +
    '<div class="game-screen">' + stage +
    '<div class="game-opts ' + cols + '">' + opts.map(function(o, idx){
      return '<button class="game-opt" data-gi="' + idx + '"><img src="' + o.a.img + '" alt=""></button>';
    }).join("") + '</div></div>';
  if(kind === "sound") setTimeout(function(){ playList([target.snd]); }, 350);
  if(kind === "word") setTimeout(function(){ playList([target.say]); }, 350);
}

function gameAnswer(btn, idx){
  if(!GAME || !GAME.opts[idx]) return;
  var o = GAME.opts[idx];
  if(o.right){
    if(GAME.locked) return;
    GAME.locked = true;
    btn.classList.add("ok", "celebrate");
    chime(true);
    var rect = btn.getBoundingClientRect();
    confettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
    if(GAME.kind === "sound" || GAME.kind === "word"){
      applauseStart();
      playList([GAME.target.say, C.ui.shater || "ui-shater"]);
    } else {
      playList([GAME.target.say, C.ui.bravo2]);
    }
    var kind = GAME.kind;
    setTimeout(function(){ applauseStop(); if(location.hash.indexOf("game-") > 0) gameScreen(kind); }, 3400);
  } else {
    btn.classList.remove("wiggle");
    void btn.offsetWidth;
    btn.classList.add("wiggle", "dim");
    chime(false);
    if(GAME.kind === "sound" || GAME.kind === "word") playList([C.ui.tryagain]);
    setTimeout(function(){ btn.classList.remove("wiggle"); btn.classList.remove("dim"); }, 1300);
  }
}


/* ---------------- counting game (inside رياضيات) ---------------- */
var COUNT_GAME = null;
function countGame(){
  stopParty();
  COUNT_GAME = {n: 2 + Math.floor(Math.random() * 4), done: 0,
    img: ["img/ball.webp","img/shape-star.webp","img/moon.webp","img/rose.webp","img/kite.webp"][Math.floor(Math.random()*5)]};
  renderCount();
}
function renderCount(){
  var g = COUNT_GAME, dots = "", i;
  for(i = 0; i < g.n; i++) dots += '<button class="count-dot" data-c="' + i + '"><img src="' + g.img + '" alt=""></button>';
  app.innerHTML =
    '<div class="bar"><button class="back" data-go="#/math" aria-label="رجوع">›</button><h2>العد</h2><div class="bar-spacer"></div></div>' +
    '<div class="count-stage">' + dots + '</div>' +
    '<div class="count-hint">دوس على كل واحدة واحدة واحدة</div>';
  playList([C.ui.countStart || "ui-countstart"]);
}
function countTap(btn){
  var g = COUNT_GAME;
  if(!g || btn.classList.contains("counted")) return;
  btn.classList.add("counted");
  g.done++;
  playList([["mcn0","mcn1","mcn2","mcn3","mcn4","mcn5","mcn6","mcn7","mcn8","mcn9"][Math.min(g.done - 1, 9)]]);
  if(g.done === g.n){
    applauseStart();
    var r = btn.getBoundingClientRect();
    confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 20);
    setTimeout(function(){ playList([C.ui.bravo2]); }, 700);
    setTimeout(function(){ applauseStop(); if(location.hash.indexOf("/count") > 0) countGame(); }, 3600);
  }
}

/* ---------------- birthday party ---------------- */
var PARTY = null;
/* ---------------- party background music (original tune, synthesized) ---------------- */
var MUSIC = {gain:null, timer:null, on:false};
function musicNode(){
  var AC = window.AudioContext || window.webkitAudioContext;
  if(!AC) return null;
  ac = ac || new AC();
  if(ac.state === "suspended") ac.resume();
  if(!MUSIC.gain){
    MUSIC.gain = ac.createGain();
    MUSIC.gain.gain.value = 0.0001;
    MUSIC.gain.connect(ac.destination);
  }
  return ac;
}
function musicBar(){
  if(!MUSIC.on || !ac || !MUSIC.gain) return;
  var t0 = ac.currentTime + 0.05;
  var notes = [[523.25,0,.40],[659.25,.42,.40],[783.99,.84,.40],[659.25,1.26,.40],
               [587.33,1.68,.40],[698.46,2.10,.40],[880.00,2.52,.40],[698.46,2.94,.40],
               [523.25,3.36,.40],[783.99,3.78,.40],[1046.50,4.20,.58],[783.99,4.80,.40],
               [659.25,5.22,.40],[587.33,5.64,.40],[523.25,6.06,.78],[392.00,6.90,.55]];
  var bass = [[130.81,0],[164.81,1.68],[196.00,3.36],[174.61,5.22]];
  notes.forEach(function(n){
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = "triangle"; o.frequency.value = n[0];
    var t = t0 + n[1];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
    o.connect(g); g.connect(MUSIC.gain); o.start(t); o.stop(t + n[2] + 0.06);
  });
  bass.forEach(function(b){
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine"; o.frequency.value = b[0];
    var t = t0 + b[1];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);
    o.connect(g); g.connect(MUSIC.gain); o.start(t); o.stop(t + 1.65);
  });
}
function startPartyMusic(){
  if(MUSIC.on) return;
  if(!musicNode()) return;
  MUSIC.on = true;
  try{
    MUSIC.gain.gain.cancelScheduledValues(ac.currentTime);
    MUSIC.gain.gain.setTargetAtTime(0.085, ac.currentTime, 0.7);
  }catch(e){}
  musicBar();
  MUSIC.timer = setInterval(musicBar, 7600);
}
function stopPartyMusic(){
  MUSIC.on = false;
  if(MUSIC.timer){ clearInterval(MUSIC.timer); MUSIC.timer = null; }
  if(MUSIC.gain && ac){
    try{
      MUSIC.gain.gain.cancelScheduledValues(ac.currentTime);
      MUSIC.gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.25);
    }catch(e){}
  }
}
window.__younesMusicState = function(){ return {on:MUSIC.on, gain:(MUSIC.gain?MUSIC.gain.gain.value:null), ctx:(ac?ac.state:null)}; };
function duckMusic(on){
  if(!MUSIC.on || !MUSIC.gain || !ac) return;
  try{
    MUSIC.gain.gain.cancelScheduledValues(ac.currentTime);
    MUSIC.gain.gain.setTargetAtTime(on ? 0.012 : 0.085, ac.currentTime, 0.12);
  }catch(e){}
}

function stopParty(){
  stopPartyMusic();
  if(!PARTY) return;
  PARTY.timers.forEach(function(t){ clearTimeout(t); clearInterval(t); });
  PARTY = null;
}
/* the sound of a page turning: a short paper swish, quiet, never louder than the word */
function pageTurnSound(){
  try{
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    ac = ac || new AC();
    if(ac.state === "suspended") ac.resume();
    var dur = 0.16, sr = ac.sampleRate;
    var buf = ac.createBuffer(1, Math.floor(sr * dur), sr);
    var d = buf.getChannelData(0);
    for(var i = 0; i < d.length; i++){
      var t = i / d.length;
      var env = Math.pow(1 - t, 2.2) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 2.2)));
      d[i] = (Math.random() * 2 - 1) * env;
    }
    var src = ac.createBufferSource(); src.buffer = buf;
    var bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = 0.9;
    var hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 700;
    var g = ac.createGain(); g.gain.value = 0.16;
    src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(ac.destination);
    src.start();
  }catch(e){}
}
function noiseBurst(kind){
  try{
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    ac = ac || new AC();
    if(ac.state === "suspended") ac.resume();
    var dur = kind === "puff" ? 0.35 : 0.16;
    var buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    var d = buf.getChannelData(0);
    for(var i = 0; i < d.length; i++){
      var t = i / d.length;
      d[i] = (Math.random() * 2 - 1) * (kind === "puff" ? (1 - t) * 0.5 : Math.pow(1 - t, 3));
    }
    var src = ac.createBufferSource(); src.buffer = buf;
    var f = ac.createBiquadFilter(); f.type = kind === "puff" ? "lowpass" : "bandpass";
    f.frequency.value = kind === "puff" ? 900 : 1600; f.Q.value = kind === "puff" ? 0.7 : 1.2;
    var g = ac.createGain(); g.gain.value = kind === "puff" ? 0.5 : 0.35;
    src.connect(f); f.connect(g); g.connect(ac.destination); src.start();
  }catch(e){}
}
function melody(){
  try{
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    ac = ac || new AC();
    if(ac.state === "suspended") ac.resume();
    var seq = [[523.25,0,.28],[659.25,.28,.28],[783.99,.56,.28],[1046.50,.84,.45],
               [783.99,1.34,.28],[880.00,1.62,.28],[1046.50,1.90,.6]];
    var t0 = ac.currentTime + 0.05;
    seq.forEach(function(n){
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = "triangle"; o.frequency.value = n[0];
      var t = t0 + n[1];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.10, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + n[2] + 0.05);
      var o2 = ac.createOscillator(), g2 = ac.createGain();
      o2.type = "sine"; o2.frequency.value = n[0] / 2;
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.exponentialRampToValueAtTime(0.05, t + 0.03);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
      o2.connect(g2); g2.connect(ac.destination); o2.start(t); o2.stop(t + n[2] + 0.05);
    });
  }catch(e){}
}
function confettiBurst(x, y, n){
  var layer = document.getElementById("confetti");
  if(!layer){
    layer = document.createElement("div");
    layer.className = "confetti";
    layer.id = "confetti";
    document.body.appendChild(layer);
  }
  var cols = ["#F2B233","#E8557A","#35A47A","#4C8DE0","#B96BE0","#F07C3E"];
  for(var i = 0; i < n; i++){
    var s = document.createElement("i");
    s.className = "confetti-bit";
    s.style.left = x + "px"; s.style.top = y + "px";
    s.style.background = cols[Math.floor(Math.random() * cols.length)];
    var ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 140;
    s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
    s.style.setProperty("--dy", (Math.sin(ang) * dist + 120) + "px");
    s.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
    layer.appendChild(s);
    (function(el){ setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 1400); })(s);
  }
}

/* size the picture box to the picture itself, so the flame buttons land on the candles */
function fitCakeBox(){
  var wrap = document.getElementById("cakeWrap");
  if(!wrap) return;
  var box = wrap.querySelector(".cake-box");
  if(!box) return;
  var date = wrap.querySelector(".party-date"), hint = wrap.querySelector(".party-hint");
  var reserve = (hint ? hint.offsetHeight : 34) + 18;
  var availW = wrap.clientWidth - 12;
  var availH = wrap.clientHeight - reserve;
  if(availW <= 40 || availH <= 40) return;
  var bw = Math.min(availW, availH * 1.335), bh = bw / 1.335;
  box.style.flex = "0 0 auto";
  box.style.width = Math.round(bw) + "px";
  box.style.height = Math.round(bh) + "px";
}

function partyScreen(){
  stopParty();
  PARTY = {timers:[], blown:0};
  var flames = "";
  (window.CAKE_FLAMES || []).forEach(function(f, i){
    flames += '<button class="flame" data-f="' + i + '" style="left:' + f[0] + '%;top:' + f[1] + '%" aria-label="الشمع"></button>';
  });
  app.innerHTML =
    '<div class="bar"><button class="back" data-go="#/" aria-label="رجوع">›</button><h2>عيد ميلاد</h2><div class="bar-spacer"></div></div>' +
    '<div class="party">' +
      '<h2 class="party-title">عيد ميلاد سعيد يا يونس</h2>' +
      '<div class="cake-wrap" id="cakeWrap">' +
        '<div class="cake-box"><img class="cake" src="img/cake.webp" alt="">' + flames + '</div>' +
        '<p class="party-date" dir="ltr">18/12/2024</p>' +
        '<div class="party-hint">دوس على الشمع والبالونات</div>' +
      '</div>' +
      '<div class="balloons" id="balloons"></div>' +
      '<div class="confetti" id="confetti"></div>' +
    '</div>';
  startBalloons(); startConfetti();
  playList([C.ui.bday, "snd/applause.mp3"]);
  melody();
  setTimeout(function(){ if(PARTY) startPartyMusic(); }, 2800);
}
function startConfetti(){
  var layer = document.getElementById("confetti");
  if(!layer || !PARTY) return;
  var cols = ["#F2B233","#E8557A","#35A47A","#4C8DE0","#B96BE0","#F07C3E"];
  function drop(){
    if(!PARTY) return;
    var s = document.createElement("i");
    s.className = "confetti-fall";
    s.style.left = (Math.random() * 100) + "%";
    s.style.background = cols[Math.floor(Math.random() * cols.length)];
    s.style.animationDuration = (2.6 + Math.random() * 2.4) + "s";
    s.style.setProperty("--sway", (Math.random() * 40 - 20) + "px");
    layer.appendChild(s);
    (function(el){ setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 5200); })(s);
  }
  for(var i = 0; i < 14; i++) setTimeout(drop, i * 120);
  PARTY.timers.push(setInterval(drop, 260));
}
function startBalloons(){
  var layer = document.getElementById("balloons");
  if(!layer || !PARTY) return;
  var cols = ["red","blue","yellow","green","orange","purple","pink"];
  function spawn(){
    if(!PARTY || !layer) return;
    if(layer.children.length > 14) return;
    var b = document.createElement("button");
    b.className = "balloon";
    b.style.left = (6 + Math.random() * 78) + "%";
    b.style.animationDuration = (9 + Math.random() * 5) + "s";
    b.style.setProperty("--sway", (Math.random() * 50 - 25) + "px");
    b.innerHTML = '<img src="img/balloon-' + cols[Math.floor(Math.random() * cols.length)] + '.webp" alt="">';
    b.addEventListener("click", function(ev){
      ev.stopPropagation();
      var r = b.getBoundingClientRect();
      noiseBurst("pop");
      confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 14);
      b.classList.add("pop");
      setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); }, 240);
    });
    b.addEventListener("animationend", function(){ if(b.parentNode) b.parentNode.removeChild(b); });
    layer.appendChild(b);
  }
  for(var i = 0; i < 3; i++) setTimeout(spawn, i * 900);
  PARTY.timers.push(setInterval(spawn, 1500));
}

/* ---------------- songs (stage three) ---------------- */
var SONG = {i: -1, line: 0};
var TUNE = [
  [[523.25,0,.30],[587.33,.30,.30],[659.25,.60,.30],[783.99,.90,.55]],
  [[659.25,0,.30],[783.99,.30,.30],[880.00,.60,.30],[1046.50,.90,.60]],
  [[523.25,0,.26],[587.33,.26,.26],[659.25,.52,.26],[523.25,.78,.26],[659.25,1.04,.26],[783.99,1.30,.55]]
];
function songTune(seq){
  try{
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    ac = ac || new AC();
    if(ac.state === "suspended") ac.resume();
    var t0 = ac.currentTime + 0.04;
    seq.forEach(function(n){
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = "triangle"; o.frequency.value = n[0];
      var t = t0 + n[1];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + n[2] + 0.05);
      var o2 = ac.createOscillator(), g2 = ac.createGain();
      o2.type = "sine"; o2.frequency.value = n[0] / 2;
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.exponentialRampToValueAtTime(0.045, t + 0.03);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
      o2.connect(g2); g2.connect(ac.destination); o2.start(t); o2.stop(t + n[2] + 0.05);
    });
  }catch(e){}
}
function songsScreen(i){
  var songs = (window.STAGE3 && window.STAGE3.songs) || [];
  if(!songs.length){ home(); return; }
  if(i === undefined || i === null || isNaN(i)){
    SONG.i = -1;
    app.innerHTML =
      '<div class="bar"><button class="back" data-go="#/" aria-label="\u0631\u062c\u0648\u0639">\u203a</button><h2>\u0623\u063a\u0627\u0646\u064a</h2><div class="bar-spacer"></div></div>' +
      '<div class="songs-list">' + songs.map(function(sg, si){
        return '<button class="song-card" data-go="#/songs/' + si + '">' +
          '<img src="' + sg.img + '" alt="">' +
          '<span class="sc-t">' + sg.title + '</span></button>';
      }).join("") + '</div>';
    return;
  }
  if(SONG.i !== i){ SONG.i = i; SONG.line = 0; }
  var sg2 = songs[i];
  var ln = sg2.lines[SONG.line % sg2.lines.length];
  app.innerHTML =
    '<div class="bar"><button class="back" data-go="#/songs" aria-label="\u0631\u062c\u0648\u0639">\u203a</button><h2>' + sg2.title + '</h2><div class="bar-spacer"></div></div>' +
    '<div class="song-stage" id="songStage">' +
      '<div class="song-pic"><img src="' + ln.img + '" alt=""></div>' +
      '<div class="song-line">' + ln.text + '</div>' +
    '</div>' +
    '<div class="song-tools">' +
      '<button class="tbtn" id="songPlay" aria-label="\u0627\u0633\u0645\u0639">' +
        '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg></button>' +
      '<button class="tbtn" id="songNext" aria-label="\u0627\u0644\u0633\u0637\u0631 \u0627\u0644\u0644\u064a \u0628\u0639\u062f\u0647">\u2039</button>' +
    '</div>' +
    '<div class="song-dots">' + sg2.lines.map(function(_, li){
      return '<span class="sd' + (li === SONG.line % sg2.lines.length ? " on" : "") + '"></span>';
    }).join("") + '</div>';
}
function songStep(dir){
  var songs = (window.STAGE3 && window.STAGE3.songs) || [];
  if(SONG.i < 0 || !songs[SONG.i]) return;
  var n = songs[SONG.i].lines.length;
  SONG.line = (SONG.line + dir + n) % n;
  songsScreen(SONG.i);
}
function songPlay(){
  var songs = (window.STAGE3 && window.STAGE3.songs) || [];
  if(SONG.i < 0 || !songs[SONG.i]) return;
  var ln = songs[SONG.i].lines[SONG.line % songs[SONG.i].lines.length];
  songTune(TUNE[SONG.i % TUNE.length]);
  if(ln.audio) setTimeout(function(){ playList([ln.audio]); }, 1500);
}

/* ---------------- daily story (stage three) ---------------- */
var STORY = {i: -1, page: 0};
function todayStory(){
  var stories = (window.STAGE3 && window.STAGE3.stories) || [];
  if(!stories.length) return -1;
  var d = new Date();
  var day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  return day % stories.length;
}
function storiesScreen(i, page){
  var stories = (window.STAGE3 && window.STAGE3.stories) || [];
  if(!stories.length){ home(); return; }
  if(i === undefined || i === null || isNaN(i)) i = todayStory();
  if(STORY.i !== i){ STORY.i = i; STORY.page = 0; }
  if(typeof page === "number") STORY.page = page;
  var st = stories[i];
  var pg = st.pages[STORY.page % st.pages.length];
  app.innerHTML =
    '<div class="bar"><button class="back" data-go="#/" aria-label="\u0631\u062c\u0648\u0639">\u203a</button><h2>' + st.title + '</h2><div class="bar-spacer"></div></div>' +
    '<div class="story-stage" id="storyStage">' +
      '<div class="story-pic"><img src="' + pg.img + '" alt=""></div>' +
      '<div class="story-text">' + pg.text + '</div>' +
    '</div>' +
    '<div class="song-tools">' +
      '<button class="tbtn speak" id="storySay" aria-label="\u0627\u0633\u0645\u0639 \u062a\u0627\u0646\u064a">' +
        '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '</button>' +
      '<button class="tbtn" id="storyNext" aria-label="\u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0644\u064a \u0628\u0639\u062f\u0647\u0627">\u2039</button>' +
    '</div>' +
    '<div class="song-dots">' + st.pages.map(function(_, pi){
      return '<span class="sd' + (pi === STORY.page % st.pages.length ? " on" : "") + '"></span>';
    }).join("") + '</div>';
  if(pg.audio) playList([pg.audio]);
}
function storyStep(){
  var stories = (window.STAGE3 && window.STAGE3.stories) || [];
  if(STORY.i < 0 || !stories[STORY.i]) return;
  var n = stories[STORY.i].pages.length;
  STORY.page = (STORY.page + 1) % n;
  storiesScreen(STORY.i, STORY.page);
}

/* ---------------- colouring ---------------- */
var COLOUR = {idx: 0, pick: "#F2544B", done: false};
function colourScreen(i){
  var art = window.COLOUR.art;
  var idx = (typeof i === "number" && i >= 0 && i < art.length) ? i : COLOUR.idx;
  var a = art[idx];
  COLOUR.idx = idx; COLOUR.done = false;
  var pal = window.COLOUR.palette.map(function(c){
    return '<button class="csw' + (c === COLOUR.pick ? " on" : "") + '" data-c="' + c +
      '" style="background:' + c + '" aria-label="لون"></button>';
  }).join("");
  app.innerHTML =
    '<div class="bar"><button class="back" data-go="#/" aria-label="رجوع">\u203a</button><h2>\u0623\u0644\u0648\u0627\u0646</h2><div class="bar-spacer"></div></div>' +
    '<div class="colour-stage"><svg id="colourSvg" viewBox="0 0 ' + a.w + ' ' + a.h + '">' + a.svg + '</svg></div>' +
    '<div class="pal">' + pal + '</div>' +
    '<div class="colour-tools">' +
      '<button class="tbtn" id="colourClear" aria-label="\u0627\u0645\u0633\u062d">' +
        '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>' +
      '<button class="tbtn" id="colourNext" aria-label="\u0627\u0644\u0644\u064a \u0628\u0639\u062f\u0647\u0627">\u203a</button>' +
    '</div>' +
    '<div class="colour-name">' + a.title + '</div>';
  var svg = document.getElementById("colourSvg");
  if(svg){
    var rs = svg.querySelectorAll(".rg");
    for(var k = 0; k < rs.length; k++){ rs[k].setAttribute("fill", "#FFFFFF"); rs[k].classList.remove("done"); }
  }
}
function colourWin(){
  if(COLOUR.done) return;
  COLOUR.done = true;
  chime(true);
  playList([C.ui.shater]);
  var st = document.querySelector(".colour-stage");
  if(st){ var r = st.getBoundingClientRect(); confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 26); }
}

/* ---------------- letter tracing ---------------- */
var TRACE = null;
var TRACE_RETRY = 0;
/* haa is left out of tracing until a clean hand-drawn path exists: its loop and ear
   do not survive being thickened, and a wrong shape teaches the wrong letter.
   It keeps its card and its sound in the letters view. */
var TRACE_SKIP = {"ه": 1};
function traceCards(){
  for(var i = 0; i < C.sections.length; i++){
    if(C.sections[i].id === "ar"){
      var g = C.sections[i].groups[0];
      if(!g || !g.cards) return [];
      return g.cards.filter(function(c){ return !TRACE_SKIP[c.big]; });
    }
  }
  return [];
}
function traceScreen(i){
  var cards = traceCards();
  if(!cards.length){ home(); return; }
  var n = cards.length;
  var idx = (i == null || isNaN(i)) ? 0 : ((i % n) + n) % n;
  var card = cards[idx];
  TRACE_RETRY = 0;
  app.innerHTML =
    '<div class="bar"><button class="back" data-go="#/ar/letters" aria-label="رجوع">›</button>' +
      '<h2>تتبّع الحروف</h2><div class="bar-spacer"></div></div>' +
    '<div class="trace-wrap">' +
      '<div class="trace-stage"><canvas id="traceCanvas"></canvas></div>' +
      '<div class="trace-tools">' +
        '<button class="tbtn" id="traceReset" aria-label="امسح وابدأ تاني">' +
          '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2" fill="none" stroke="#1F3A63" stroke-width="2.4" stroke-linecap="round"/><path d="M4 4v5h5" fill="none" stroke="#1F3A63" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
        '<button class="tbtn speak" id="traceSay" aria-label="اسمع الحرف">' +
          '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="#fff"/><path d="M16.5 8.5a5 5 0 0 1 0 7" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M19 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg></button>' +
        '<button class="tbtn" id="traceNext" aria-label="الحرف اللي بعده">' +
          '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="#1F3A63" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '</div>' +
      '<div class="trace-name">' + card.title + '</div>' +
    '</div>';
  traceSetup(idx);
  if(document.fonts && document.fonts.load){
    document.fonts.load("700 120px NaskhAr", card.big).then(function(){
      if(!TRACE || !TRACE.samples.length) traceSetup(idx);
    }).catch(function(){});
    setTimeout(function(){ if(!TRACE || !TRACE.samples.length) traceSetup(idx); }, 700);
  }
  setTimeout(function(){ playList([card.audio[0]]); }, 300);
}

function traceSetup(idx){
  var cards = traceCards();
  var card = cards[idx];
  var cv = document.getElementById("traceCanvas");
  if(!cv) return;
  var stage = cv.parentNode;
  var size = Math.round(stage.clientWidth || 300);
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(size * dpr);
  cv.height = Math.round(size * dpr);
  cv.style.width = size + "px";
  cv.style.height = size + "px";
  var ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  var guide = window.letterGuide(size, card.big);
  var font = guide.font;
  var samples = guide.samples;

  var prevMarks = [], prevSize = 0;
  if(TRACE && TRACE.idx === idx){ prevMarks = TRACE.marks; prevSize = TRACE.size; }
  if(prevSize && prevSize !== size){
    var rk = size / prevSize;
    for(var pi = 0; pi < prevMarks.length; pi++){
      for(var pj = 0; pj < prevMarks[pi].length; pj++){
        prevMarks[pi][pj].x *= rk;
        prevMarks[pi][pj].y *= rk;
      }
    }
  }
  /* a late font must not wipe what the child already drew: keep the ink and re-mark it */
  if(prevMarks.length){
    var Rk = Math.max(16, size * 0.055);
    for(var mi = 0; mi < prevMarks.length; mi++){
      for(var mj = 0; mj < prevMarks[mi].length; mj++){
        var mp = prevMarks[mi][mj];
        for(var si = 0; si < samples.length; si++){
          var sp = samples[si];
          if(sp.hit) continue;
          var sdx = sp.x - mp.x, sdy = sp.y - mp.y;
          if(sdx * sdx + sdy * sdy <= Rk * Rk) sp.hit = true;
        }
      }
    }
  }
  TRACE = {idx: idx, card: card, cv: cv, ctx: ctx, size: size, font: font,
           fillLayer: guide.fillLayer, outline: guide.outline, dots: guide.dots, pulse: 1,
           samples: samples, parts: guide.parts || [], marks: prevMarks, done: false, drawing: false};


  window.TRACE_DEBUG = TRACE;
  if(cv.__bound){ drawTrace(); return; }
  cv.__bound = true;
  cv.addEventListener("pointerdown", function(e){
    if(!TRACE || TRACE.done) return;
    e.preventDefault();
    TRACE.drawing = true;
    var w = Math.max(14, TRACE.size * 0.05);
    var last = TRACE.marks[TRACE.marks.length - 1];
    var p = tracePos(e);
    var near = last && last.length && Math.abs(p.x - last[last.length - 1].x) < w * 0.9 && Math.abs(p.y - last[last.length - 1].y) < w * 0.9;
    TRACE.penDown = !!near;
    try{ cv.setPointerCapture(e.pointerId); }catch(err){}
    traceAdd(e);
  });
  cv.addEventListener("pointermove", function(e){
    if(!TRACE || !TRACE.drawing || TRACE.done) return;
    e.preventDefault();
    traceAdd(e);
  });
  function stop(){ if(TRACE){ TRACE.drawing = false; TRACE.penDown = false; } }
  cv.addEventListener("pointerup", stop);
  cv.addEventListener("pointercancel", stop);
  cv.addEventListener("pointerleave", stop);
  drawTrace();
  tracePulse();
}

function tracePulse(){
  if(!TRACE) return;
  var n = 0;
  var iv = setInterval(function(){
    if(!TRACE){ clearInterval(iv); return; }
    n++;
    TRACE.pulse = 1 + 0.45 * Math.sin((n / 6) * Math.PI);
    drawTrace();
    if(n >= 30){ TRACE.pulse = 1; clearInterval(iv); drawTrace(); }
  }, 60);
}

function tracePos(e){
  var r = TRACE.cv.getBoundingClientRect();
  return {x: e.clientX - r.left, y: e.clientY - r.top};
}

function traceAdd(e){
  if(!TRACE) return;
  var p = tracePos(e), x = p.x, y = p.y;
  var R = Math.max(16, TRACE.size * 0.055);
  /* never ink outside the letter: stop the stroke if the finger leaves it */
  var best = 1e9;
  for(var bi = 0; bi < TRACE.samples.length; bi++){
    var bs = TRACE.samples[bi];
    var bdx = bs.x - x, bdy = bs.y - y, bd = bdx * bdx + bdy * bdy;
    if(bd < best) best = bd;
  }
  var limit = R * 1.45;
  if(best > limit * limit){
    /* finger outside the letter: keep drawing, but lay down no ink */
    TRACE.penDown = false;
    return;
  }
  if(!TRACE.penDown){ TRACE.marks.push([]); TRACE.penDown = true; }
  TRACE.marks[TRACE.marks.length - 1].push({x: x, y: y});
  var hitNow = false;
  for(var i = 0; i < TRACE.samples.length; i++){
    var s = TRACE.samples[i];
    if(s.hit) continue;
    var dx = s.x - x, dy = s.y - y;
    if(dx * dx + dy * dy <= R * R){ s.hit = true; hitNow = true; }
  }
  drawTrace();
  if(!TRACE.done && traceAllDone()) traceWin();
}

function traceCoverage(){
  if(!TRACE || !TRACE.samples.length) return 0;
  var h = 0;
  for(var i = 0; i < TRACE.samples.length; i++) if(TRACE.samples[i].hit) h++;
  return h / TRACE.samples.length;
}
/* a part counts only when almost all of it is covered; the letter is done when every part is */
function tracePartDone(part){
  if(!part || !part.samples.length) return true;
  var h = 0;
  for(var i = 0; i < part.samples.length; i++) if(part.samples[i].hit) h++;
  return (h / part.samples.length) >= 0.85;
}
function traceAllDone(){
  if(!TRACE || !TRACE.parts.length) return false;
  for(var i = 0; i < TRACE.parts.length; i++) if(!tracePartDone(TRACE.parts[i])) return false;
  return true;
}

function drawTrace(){
  if(!TRACE) return;
  var ctx = TRACE.ctx, size = TRACE.size;
  ctx.clearRect(0, 0, size, size);
  if(TRACE.parts && TRACE.parts.length){
    ctx.save();
    for(var pI = 0; pI < TRACE.parts.length; pI++){
      var pt = TRACE.parts[pI];
      if(tracePartDone(pt)){
        ctx.globalAlpha = 1;
        ctx.drawImage(pt.done || pt.fill, 0, 0);      /* finished parts turn green */
      } else {
        ctx.globalAlpha = 1;
        ctx.drawImage(pt.fill, 0, 0);                 /* what is left to trace */
        if(pt.edge){ ctx.globalAlpha = 0.8; ctx.drawImage(pt.edge, 0, 0); }
      }
    }
    ctx.restore();
  } else if(TRACE.fillLayer){
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.drawImage(TRACE.fillLayer, 0, 0);
    if(TRACE.outline){ ctx.globalAlpha = 0.75; ctx.drawImage(TRACE.outline, 0, 0); }
    ctx.restore();
  }
  if(TRACE.parts && TRACE.parts.length && !TRACE.done){
    for(var hI = 0; hI < TRACE.parts.length; hI++){
      var hp = TRACE.parts[hI];
      if(tracePartDone(hp)) continue;
      var h0 = null;
      for(var hS = 0; hS < hp.samples.length; hS++) if(!hp.samples[hS].hit){ h0 = hp.samples[hS]; break; }
      if(h0){
        var hrr = Math.max(11, size * 0.036) * (TRACE.pulse || 1);
        ctx.save();
        ctx.beginPath();
        ctx.arc(h0.x, h0.y, hrr, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(242,178,51,.95)";
        ctx.fill();
        ctx.lineWidth = Math.max(3, size * 0.009);
        ctx.strokeStyle = "rgba(255,255,255,.9)";
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
  }
  if((!TRACE.parts || !TRACE.parts.length) && TRACE.samples.length && !TRACE.done){
    var s0 = TRACE.samples[0];
    for(var q = 1; q < TRACE.samples.length; q++){
      if(TRACE.samples[q].y < s0.y - 2 || (Math.abs(TRACE.samples[q].y - s0.y) <= 2 && TRACE.samples[q].x < s0.x)) s0 = TRACE.samples[q];
    }
    if(!s0.hit){
      var rr = Math.max(11, size * 0.036) * (TRACE.pulse || 1);
      ctx.save();
      ctx.beginPath();
      ctx.arc(s0.x, s0.y, rr, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(242,178,51,.95)";
      ctx.fill();
      ctx.lineWidth = Math.max(3, size * 0.009);
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#0E6B63";
  ctx.fillStyle = "#0E6B63";
  ctx.lineWidth = Math.max(14, size * 0.05);
  for(var i = 0; i < TRACE.marks.length; i++){
    var st = TRACE.marks[i];
    if(!st.length) continue;
    if(st.length === 1){
      ctx.beginPath();
      ctx.arc(st[0].x, st[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(st[0].x, st[0].y);
    for(var j = 1; j < st.length - 1; j++){
      var mx = (st[j].x + st[j + 1].x) / 2;
      var my = (st[j].y + st[j + 1].y) / 2;
      ctx.quadraticCurveTo(st[j].x, st[j].y, mx, my);
    }
    ctx.lineTo(st[st.length - 1].x, st[st.length - 1].y);
    ctx.stroke();
  }
  ctx.restore();
}

function traceWin(){
  if(!TRACE || TRACE.done) return;
  TRACE.done = true;
  var card = TRACE.card, idx = TRACE.idx;
  chime(true);
  var r = TRACE.cv.getBoundingClientRect();
  confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 20);
  playList([card.audio[0], C.ui.bravo2]);
  setTimeout(function(){
    if(location.hash.indexOf("/trace") > 0) traceScreen(idx + 1);
  }, 2600);
}

function traceReset(){
  if(!TRACE) return;
  TRACE.marks = [];
  TRACE.done = false;
  TRACE.drawing = false;
  for(var i = 0; i < TRACE.samples.length; i++) TRACE.samples[i].hit = false;
  drawTrace();
}

/* ---------------- routing ---------------- */
/* navigation is driven by ROUTE, and the address bar is only a mirror of it.
   Reading the hash back was unreliable on the phone: a popstate from the kid lock
   rewrote it to #/ straight after a tap, so taps looked dead. */
var ROUTE = (location.hash || "#/");
window.__go = go;
function go(h){
  ROUTE = h || "#/";
  try{ history.replaceState({lock:1}, "", ROUTE); }
  catch(e){ try{ location.hash = ROUTE; }catch(e2){} }
  route();
}
function route(){
  if(app) app.classList.remove("game-mode");
  stopParty();
  applauseStop();
  var h = (ROUTE || "#/").replace(/^#\/?/, "");
  var parts = h.split("/").filter(Boolean);
  window.scrollTo(0, 0);
  if(!parts.length){ home(); return; }
  var sec = null;
  for(var i = 0; i < C.sections.length; i++) if(C.sections[i].id === parts[0]) sec = C.sections[i];
  if(!sec){ home(); return; }
  if(sec.id === "party"){ partyScreen(); return; }
  if(sec.id === "colour"){ colourScreen(parts[1] ? +parts[1] : undefined); return; }
  if(sec.id === "songs"){ songsScreen(parts[1] ? +parts[1] : undefined); return; }
  if(sec.id === "stories"){ storiesScreen(parts[1] ? +parts[1] : undefined); return; }
  if(sec.id === "math" && parts[1] === "count"){ countGame(); return; }
  if(sec.tab === "words" && parts[1] === "game"){ gameScreen("word"); return; }
  if(sec.id === "ar" && parts[1] === "trace"){ traceScreen(parts[2] ? +parts[2] : 0); return; }
  if(sec.id === "animals" && parts[1] === "games"){ gamesMenu(); return; }
  if(sec.id === "animals" && parts[1] && parts[1].indexOf("game-") === 0){ gameScreen(parts[1].slice(5)); return; }
  var gi = 0;
  if(parts[1]) for(var j = 0; j < sec.groups.length; j++) if(sec.groups[j].id === parts[1]) gi = j;
  if(!parts[1] && sec.alphabet){
    var saved = null;
    try{ saved = localStorage.getItem("younes.view." + sec.id); }catch(e){}
    if(saved) for(var k = 0; k < sec.groups.length; k++) if(sec.groups[k].id === saved) gi = k;
  }
  section(sec, gi);
  /* opening a section is silent: the card speaks when the child taps it */
}
window.addEventListener("hashchange", function(){
  if((location.hash || "#/") === ROUTE) return;
  ROUTE = location.hash || "#/";
  route();
});

/* ---------------- taps ---------------- */
app.addEventListener("click", function(e){
  var go = e.target.closest("[data-go]");
  if(go){ e.preventDefault(); window.__go(go.getAttribute("data-go")); return; }
  var cl = e.target.closest(".credit-link");
  if(cl){ openCredits(); return; }
  var fl = e.target.closest(".flame");
  if(fl){
    if(fl.classList.contains("out")) return;
    fl.classList.add("out");
    noiseBurst("puff");
    var fr = fl.getBoundingClientRect();
    confettiBurst(fr.left + fr.width / 2, fr.top, 10);
    if(document.querySelectorAll(".flame:not(.out)").length === 0){
      chime(true); melody(); playList([C.ui.bravo2]);
      var cw = document.getElementById("cakeWrap");
      if(cw){ var cr = cw.getBoundingClientRect(); confettiBurst(cr.left + cr.width / 2, cr.top + cr.height / 3, 26); }
    }
    return;
  }
  var cw2 = e.target.closest("#cakeWrap");
  if(cw2){
    var outs = document.querySelectorAll(".flame.out");
    if(outs.length){
      for(var i = 0; i < outs.length; i++) outs[i].classList.remove("out");
      playList([C.ui.blow]);
    }
    return;
  }
  var sp = e.target.closest("#songPlay");
  if(sp){ songPlay(); return; }
  var sn = e.target.closest("#songNext");
  if(sn){ blip(); songStep(1); return; }
  var sst = e.target.closest("#songStage");
  if(sst){ blip(); songStep(1); return; }
  var stn = e.target.closest("#storyNext");
  if(stn){ blip(); storyStep(); return; }
  var sts = e.target.closest("#storySay");
  if(sts){
    var sts2 = (window.STAGE3 && window.STAGE3.stories) || [];
    if(STORY.i >= 0 && sts2[STORY.i]){
      var pg2 = sts2[STORY.i].pages[STORY.page % sts2[STORY.i].pages.length];
      if(pg2.audio) playList([pg2.audio]);
    }
    return;
  }
  var sst2 = e.target.closest("#storyStage");
  if(sst2){ blip(); storyStep(); return; }
  var csw = e.target.closest(".csw");
  if(csw){
    COLOUR.pick = csw.getAttribute("data-c");
    var allSw = document.querySelectorAll(".csw");
    for(var swi = 0; swi < allSw.length; swi++) allSw[swi].classList.toggle("on", allSw[swi] === csw);
    blip();
    return;
  }
  var rg = e.target.closest("#colourSvg .rg");
  if(rg){
    rg.setAttribute("fill", COLOUR.pick);
    rg.classList.add("done");
    noiseBurst("tap");
    var svg2 = document.getElementById("colourSvg");
    if(svg2 && svg2.querySelectorAll(".rg:not(.done)").length === 0) colourWin();
    return;
  }
  var cc = e.target.closest("#colourClear");
  if(cc){
    var svg3 = document.getElementById("colourSvg");
    if(svg3){
      var rs3 = svg3.querySelectorAll(".rg");
      for(var ri = 0; ri < rs3.length; ri++){ rs3[ri].setAttribute("fill", "#FFFFFF"); rs3[ri].classList.remove("done"); }
    }
    COLOUR.done = false;
    blip();
    return;
  }
  var cn = e.target.closest("#colourNext");
  if(cn){
    COLOUR.idx = (COLOUR.idx + 1) % window.COLOUR.art.length;
    colourScreen(COLOUR.idx);
    blip();
    return;
  }
  var tr = e.target.closest("#traceReset");
  if(tr){ traceReset(); return; }
  var ts = e.target.closest("#traceSay");
  if(ts && TRACE){ playList([TRACE.card.audio[0]]); return; }
  var tn = e.target.closest("#traceNext");
  if(tn && TRACE){ traceScreen(TRACE.idx + 1); return; }
  var rep = e.target.closest("#replay");
  if(rep && GAME){ playList([GAME.kind === "word" ? GAME.target.say : GAME.target.snd]); return; }
  var cdot = e.target.closest(".count-dot");
  if(cdot){ countTap(cdot); return; }
  var gopt = e.target.closest(".game-opt");
  if(gopt){ gameAnswer(gopt, +gopt.dataset.gi); return; }
  var tb = e.target.closest("[data-tab]");
  if(tb){
    e.preventDefault();
    var t = tb.getAttribute("data-tab");
    try{ localStorage.setItem("younes.tab", t); }catch(err){}
    blip();
    home();
    window.scrollTo(0, 0);
    return;
  }
  var pgb = e.target.closest("[data-page]");
  if(pgb){ e.preventDefault(); pgStep(+pgb.getAttribute("data-page")); return; }
  var card = e.target.closest(".card");
  if(card){
    var c = CARDS[+card.dataset.i];
    blip();
    card.classList.remove("pulse");
    void card.offsetWidth;
    card.classList.add("pulse");
    if(c) playList(c.audio);
  }
});

/* ---------------- credits ---------------- */
function openCredits(){
  var s = document.getElementById("creditsSheet");
  if(s){ s.hidden = false; return; }
  s = document.createElement("div");
  s.className = "sheet"; s.id = "creditsSheet";
  s.innerHTML = '<div class="sheet-inner">' + (window.CREDITS_HTML || "") +
    '<button class="sheet-close">تمام</button></div>';
  s.addEventListener("click", function(e){
    if(e.target === s || e.target.classList.contains("sheet-close")) s.hidden = true;
  });
  document.body.appendChild(s);
}

/* ---------------- service worker / splash / update ---------------- */
/* in-app lock: keep the child inside. The hardware back goes home instead of leaving the app,
   long-press menus and text selection are off, and pinch/double-tap zoom is disabled. */
(function kidLock(){
  document.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  document.addEventListener("selectstart", function(e){ e.preventDefault(); });
  document.addEventListener("dragstart", function(e){ e.preventDefault(); });
  try{ history.pushState({lock:1}, ""); }catch(e){}
  window.addEventListener("popstate", function(){
    try{ history.pushState({lock:1}, ""); }catch(e){}
    if(ROUTE !== "#/") go("#/");
  });
  document.addEventListener("gesturestart", function(e){ e.preventDefault(); });
  /* swipe between pages: a leftward swipe turns forward, the way Arabic reads */
  var swX = 0, swY = 0, swOn = false;
  document.addEventListener("touchstart", function(e){
    var st = e.target.closest && e.target.closest("#pgStage");
    swOn = !!st;
    if(swOn && e.touches[0]){ swX = e.touches[0].clientX; swY = e.touches[0].clientY; }
  }, {passive:true});
  document.addEventListener("touchend", function(e){
    if(!swOn || !e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - swX, dy = e.changedTouches[0].clientY - swY;
    swOn = false;
    if(Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) pgStep(dx < 0 ? 1 : -1);
  }, {passive:true});
  var lastTap = 0;
  document.addEventListener("touchend", function(e){
    var now = Date.now();
    if(now - lastTap < 320) e.preventDefault();
    lastTap = now;
  }, {passive:false});
})();

/* a new worker activates itself; reload once so the page runs the new code */
if("serviceWorker" in navigator){
  var hadController = !!navigator.serviceWorker.controller, reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", function(){
    if(!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
}
var splash = document.getElementById("splash");
var splashDone = false;
function hideSplash(){
  if(splashDone || !splash) return;
  splashDone = true;
  splash.classList.add("out");
  setTimeout(function(){ splash.hidden = true; }, 420);
}
var updBtn = null;
function showUpdate(){
  if(updBtn) return;
  updBtn = document.createElement("button");
  updBtn.className = "upd";
  updBtn.textContent = "في تحديث جديد";
  updBtn.addEventListener("click", function(){
    updBtn.textContent = "بيتحدّث…";
    updBtn.disabled = true;
    var reg = window.__reg;
    if(reg && reg.waiting){ reg.waiting.postMessage({type:"SKIP_WAITING"}); }
    setTimeout(function(){ location.reload(); }, 1200);
  });
  document.body.appendChild(updBtn);
}

if(window.caches && caches.keys){
  caches.keys().then(function(ks){
    for(var i = 0; i < ks.length; i++) if(ks[i].indexOf("younes-") === 0){ hideSplash(); return; }
  }).catch(function(){});
}
if("serviceWorker" in navigator){
  if(navigator.serviceWorker.controller) hideSplash();
  window.addEventListener("load", function(){
    navigator.serviceWorker.register("./sw.js", {scope:"./", updateViaCache:"none"}).then(function(reg){
      window.__reg = reg;
      if(navigator.serviceWorker.controller) hideSplash();
      if(reg.waiting && navigator.serviceWorker.controller) showUpdate();
      reg.addEventListener("updatefound", function(){
        var nw = reg.installing;
        if(!nw) return;
        nw.addEventListener("statechange", function(){
          if(nw.state === "installed" && navigator.serviceWorker.controller) showUpdate();
        });
      });
      navigator.serviceWorker.addEventListener("message", function(ev){
        if(ev.data && ev.data.type === "READY") hideSplash();
      });
      var check = function(){ try{ reg.update().catch(function(){}); }catch(e){} };
      document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible") check(); });
      window.addEventListener("focus", check);
    }).catch(function(){ hideSplash(); });
    navigator.serviceWorker.addEventListener("controllerchange", function(){ hideSplash(); });
  });
} else { hideSplash(); }
setTimeout(hideSplash, 12000);

route();
})();

/* if this page came from a cached copy, take the newest build once */
(function(){
  try{
    if(sessionStorage.getItem("younes.reloaded")) return;
    fetch("version.js?t=" + Date.now(), {cache:"no-store"}).then(function(r){ return r.text(); }).then(function(t){
      var m = /YOUNES_VERSION\s*=\s*"([^"]+)"/.exec(t);
      var here = (window.YOUNES_VERSION || "");
      if(m && m[1] && here && m[1] !== here){
        sessionStorage.setItem("younes.reloaded", "1");
        location.reload();
      }
    }).catch(function(){});
  }catch(e){}
})();
