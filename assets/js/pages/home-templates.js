/**
 * Continuum - Sub-Page HTML Templates (P)
 * Synchronized with Admin Studio:
 * - home: Hero, AI/Admin Trailers, Continue Watching (always visible), Admin Top 10, Categories, Coming Soon (deadline-locked)
 * - movies: All uploaded videos across categories with visible Category pivot badges, By Category / Random / Popular / Newest / Top / A-Z sorts, Coming Soon lock
 * - series: Admin Series & ordered Episodes (Ep 1, Ep 2, Ep 3...) with Next-Episode playback & safe empty state
 * - cartoons (Library): Watch History, Continue Watching, Completed, Saved Watchlist, Browse All
 * - mylist: Dedicated "Want to Watch" queue with Category pivot badges, Coming Soon check & Play/Remove
 */

const P = {
  /* ==========================================================================
     1. HOME PAGE TEMPLATE
     ========================================================================== */
  home: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Home - Continuum</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Poppins:wght@400;500;600;800" rel="stylesheet">
<style>
  :root{--primary-azure:#007FFF;--primary-hover:#1EA0FF;--primary-vivid:#33B5FF;--bg-deep-dark:#03080E;--bg-card-dark:#071225;--text-primary:#FFFFFF; --red:#007FFF; --text:#fff; --font:"Poppins",system-ui,sans-serif; }
  * { box-sizing:border-box; margin:0; padding:0; }
  html,body { height:100%; }
  body { font-family:var(--font); color:var(--text); background:#03080E; overflow-x:hidden; }

  /* HERO */
  .hero {
    position:relative; min-height:100vh; min-height:100svh; padding:32px clamp(24px, 5.5vw, 84px) clamp(38px, 6.5vh, 68px);
    display:grid; grid-template-rows:auto 1fr; grid-template-columns:minmax(0, 1fr);
    background:var(--bg); overflow:hidden;
    transition:background .6s ease;
  }
  .hero > .hero-video {
    position:absolute; inset:0; width:100%; height:100%;
    object-fit:cover; z-index:0; pointer-events:none;
  }
  .hero::before {
    content:""; position:absolute; inset:0; pointer-events:none; z-index:1;
    background:linear-gradient(90deg,rgba(3,8,14,.92) 0%,rgba(3,8,14,.62) 45%,rgba(3,8,14,.18) 100%);
  }
  .hero > :not(.hero-video):not(.hero-arrow) { position:relative; z-index:2; }
  .hero::after {
    content:""; position:absolute; left:0; right:0; bottom:0; height:210px; pointer-events:none; z-index:1;
    background:linear-gradient(180deg,rgba(3,8,14,0) 0%,rgba(3,8,14,.72) 62%,#03080E 100%);
  }

  .nav { display:flex; align-items:center; justify-content:space-between; }

  /* CONTENT (lower-left inside full-screen hero video) */
  .content {
    grid-column:1; grid-row:2; justify-self:start; align-self:end; width:min(62vw, 600px);
    display:flex; flex-direction:column; gap:.95rem;
    padding:0;
    transition:opacity .35s ease, transform .35s ease;
  }
  .content.swap { opacity:0; transform:translateY(10px); }
  .hero-switch { display:flex; align-items:center; gap:.45rem; flex-wrap:wrap; margin-bottom:.25rem; }
  .hero-dot {
    width:20px; height:4px; border:0; border-radius:999px; padding:0;
    background:rgba(255,255,255,.32); cursor:pointer; font-size:0; line-height:0; color:transparent;
    transition:width .25s ease, background .25s ease;
  }
  .hero-dot:hover { background:rgba(255,255,255,.62); }
  .hero-dot.on { width:34px; background:#33B5FF; }
  .title {
    font-family:"Cormorant Garamond",Georgia,serif; font-weight:700;
    font-size:clamp(2.8rem, 6vw, 4.75rem); letter-spacing:-.015em; line-height:.96;
    text-wrap:balance; text-shadow:0 4px 24px rgba(0,0,0,.65);
  }
  .desc {
    font-size:.95rem; line-height:1.62; max-width:54ch; color:#E4EEF9;
    text-shadow:0 2px 12px rgba(0,0,0,.65);
    display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden;
  }
  .meta { font-size:.84rem; font-weight:500; color:#B4C8DF; text-shadow:0 1px 8px rgba(0,0,0,.65); }
  .actions { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; margin-top:.35rem; }
  .watch {
    display:inline-flex; align-items:center; justify-content:center; gap:.6rem;
    min-height:46px; padding:0 22px; border-radius:10px; border:0;
    background:#FFFFFF; color:#03080E;
    font:600 .92rem/1 var(--font); cursor:pointer;
    box-shadow:0 10px 28px rgba(0,0,0,.4);
    transition:transform .18s ease, background .2s ease, box-shadow .2s ease;
  }
  .watch:hover, .watch:focus-visible { background:#EAF4FF; transform:translateY(-1px); outline:none; }
  .play { width:18px; height:18px; display:inline-grid; place-items:center; flex:none; }
  .play svg { width:16px; height:16px; fill:#03080E; }

  .hero-arrow {
    position:absolute; top:50%; transform:translateY(-50%); z-index:3;
    width:40px; height:40px; border-radius:50%; border:1px solid rgba(255,255,255,.22);
    background:rgba(3,8,14,.55); color:#fff; display:grid; place-items:center;
    cursor:pointer; backdrop-filter:blur(8px);
    transition:background .2s ease, border-color .2s ease, opacity .2s ease;
  }
  .hero-arrow:hover, .hero-arrow:focus-visible { background:rgba(0,127,255,.45); border-color:#33B5FF; outline:none; }
  .hero-arrow.prev { left:clamp(10px, 1.4vw, 22px); }
  .hero-arrow.next { right:clamp(10px, 1.4vw, 22px); }
  .hero-arrow[hidden] { display:none; }

  .hero-bottom-bar {
    grid-column:1; grid-row:2; display:flex; align-items:center; justify-content:flex-end; gap:.6rem;
    align-self:end; justify-self:end; z-index:3;
  }
  .hero-mute {
    width:38px; height:38px; border-radius:50%; border:1px solid rgba(255,255,255,.24);
    background:rgba(3,8,14,.62); color:#fff; display:grid; place-items:center;
    cursor:pointer; backdrop-filter:blur(8px); transition:background .2s, border-color .2s;
  }
  .hero-mute:hover, .hero-mute:focus-visible { background:rgba(255,255,255,.16); border-color:rgba(255,255,255,.5); outline:none; }
  .hero-mute[hidden] { display:none; }
  .hero-badge {
    display:inline-flex; align-items:center; gap:.45rem; padding:7px 14px; border-radius:999px;
    background:rgba(3,8,14,.68); border:1px solid rgba(255,255,255,.2); backdrop-filter:blur(8px);
    font-size:.78rem; font-weight:600; color:#E4EEF9;
  }
  .hero-badge::before { content:""; width:8px; height:8px; border-radius:50%; background:#33B5FF; flex:none; }

  /* TRAILERS */
  .trailers { padding:24px clamp(20px, 3vw, 42px) 16px; background:#03080E; overflow:visible; }
  .trailers-head { display:flex; align-items:baseline; gap:12px; flex-wrap:wrap; margin-bottom:.65rem; }
  .trailers-tagline { font-size:.84rem; color:#8fc6ff; font-weight:500; }
  .thumbs { display:flex; gap:1rem; margin-bottom:.4rem; padding:10px 4px 8px; overflow-x:auto; scrollbar-width:none; }
  .thumbs::-webkit-scrollbar { display:none; }
  .thumb {
    position:relative; flex:0 0 clamp(160px,15vw,210px); width:clamp(160px,15vw,210px); aspect-ratio:16/10; border-radius:10px;
    border:1px solid rgba(255,255,255,.16); cursor:pointer; overflow:hidden; color:#fff; text-align:left; padding:10px;
    display:flex; flex-direction:column; justify-content:space-between;
    box-shadow:0 6px 18px rgba(0,0,0,.5); transition:transform .25s ease, border-color .25s ease, box-shadow .25s ease;
  }
  .thumb:hover, .thumb:focus-visible { transform:translateY(-6px); border-color:#33B5FF; box-shadow:0 12px 24px rgba(0,0,0,.7); outline:none; }
  .thumb-badge { align-self:flex-start; font-size:.68rem; font-weight:700; letter-spacing:.04em; background:rgba(3,8,14,.78); border:1px solid rgba(51,181,255,.45); color:#8cd4ff; padding:2px 7px; border-radius:5px; }
  .thumb-name { font-size:.8rem; font-weight:600; line-height:1.25; text-shadow:0 2px 8px rgba(0,0,0,.9); }
  .trailers h2 { font:600 1.65rem "Cormorant Garamond",Georgia,serif; }

  .toast { position:fixed; bottom:24px; left:50%; transform:translate(-50%,40px); background:#071225; border:1px solid rgba(255,255,255,.14); padding:12px 22px; border-radius:999px; font-size:.9rem; opacity:0; transition:all .3s ease; z-index:20; }
  .toast.show { opacity:1; transform:translate(-50%,0); }

  /* CATEGORIES */
  .categories { padding:56px clamp(20px, 3vw, 42px) 72px; background:linear-gradient(180deg,#03080E,#071225 40%); min-height:30vh; }
  .categories h2 { font:600 2.4rem/1.05 "Cormorant Garamond",Georgia,serif; letter-spacing:-.01em; margin-bottom:1.4rem; }
  .cat-row {
    display:flex; align-items:flex-start; gap:1.5rem; overflow-x:auto; padding:8px 8px 18px;
    scroll-snap-type:x proximity; scrollbar-width:thin; scrollbar-color:#444 transparent;
  }
  .cat-card {
    display:flex; flex-direction:column; align-items:stretch;
    flex:0 0 clamp(145px,14vw,190px); width:clamp(145px,14vw,190px); background:none; border:0; color:var(--text);
    text-align:left; cursor:pointer; scroll-snap-align:start; font-family:var(--font);
    opacity:0; transform:translateY(28px);
    transition:opacity .5s ease, transform .5s ease;
  }
  .categories.visible .cat-card, .cat-group.visible .cat-card { opacity:1; transform:none; transition-delay:calc(var(--i) * 70ms); }
  .poster {
    position:relative; display:block; width:100%; aspect-ratio:2/3; flex:none; border-radius:10px; border:1px solid rgba(255,255,255,.12);
    box-shadow:0 14px 34px rgba(0,0,0,.55); transition:transform .2s ease, border-color .2s ease; overflow:hidden;
  }
  .poster-tag {
    position:absolute; top:8px; left:8px; max-width:calc(100% - 16px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    padding:3px 8px; border-radius:6px; background:rgba(3,8,14,.82); border:1px solid rgba(51,181,255,.38);
    font-size:.68rem; font-weight:600; color:#8fd4ff; backdrop-filter:blur(6px);
  }
  .poster-soon {
    position:absolute; left:8px; right:8px; bottom:8px; padding:4px 8px; border-radius:6px;
    background:rgba(20,14,4,.88); border:1px solid rgba(251,191,36,.48);
    font-size:.7rem; font-weight:700; color:#fcd34d; text-align:center;
  }
  .cat-card:hover .poster, .cat-card:focus-visible .poster { transform:translateY(-6px); border-color:#33B5FF; }
  .cat-card:focus-visible { outline:none; }
  .cat-name { display:block; margin-top:.75rem; font-size:.92rem; font-weight:500; line-height:1.35; color:#DCE9F7; text-wrap:balance; }
  .cat-info { margin-top:.2rem; font-size:.78rem; color:#8DA2BD; }

  /* + MY LIST */
  .list-btn {
    flex:0 0 auto; min-height:46px;
    background:rgba(255,255,255,.1); color:#fff; border:1px solid rgba(255,255,255,.26); border-radius:10px;
    padding:0 20px; font:600 .92rem var(--font); cursor:pointer; backdrop-filter:blur(10px);
    transition:background .2s ease, border-color .2s ease, color .2s ease;
  }
  .list-btn:hover, .list-btn:focus-visible { background:rgba(255,255,255,.18); border-color:rgba(255,255,255,.48); outline:none; }
  .list-btn.in-list { background:rgba(0,127,255,.18); border-color:#33B5FF; color:#7ad0ff; }

  /* CONTINUE WATCHING */
  .cw { padding:48px clamp(20px, 3vw, 42px) 20px; background:#03080E; }
  .cw-head { display:flex; align-items:baseline; justify-content:space-between; gap:1rem; flex-wrap:wrap; margin-bottom:1.4rem; }
  .cw h2 { font:600 2.4rem/1.05 "Cormorant Garamond",Georgia,serif; letter-spacing:-.01em; margin:0; }
  .cw-link { background:none; border:1px solid rgba(51,181,255,.32); color:#8fd4ff; border-radius:999px; padding:6px 14px; font-size:.78rem; font-weight:600; cursor:pointer; }
  .cw-link:hover { background:rgba(0,127,255,.18); color:#fff; }
  .cw-empty { padding:18px 20px; border-radius:12px; border:1px dashed rgba(51,181,255,.28); background:rgba(7,18,37,.45); color:#8DA2BD; font-size:.88rem; }
  .cw-row { display:flex; gap:1.5rem; overflow-x:auto; padding:6px 4px 16px; scrollbar-width:thin; scrollbar-color:#444 transparent; }
  .cw-card { position:relative; flex:0 0 clamp(230px,22vw,300px); width:clamp(230px,22vw,300px); }
  .cw-open { display:block; width:100%; background:none; border:0; color:#fff; text-align:left; cursor:pointer; font-family:var(--font); }
  .cw-thumb {
    display:block; position:relative; aspect-ratio:16/10; border-radius:10px; overflow:hidden; border:1px solid rgba(255,255,255,.14);
    box-shadow:0 8px 22px rgba(0,0,0,.5); transition:transform .2s ease, border-color .2s ease;
  }
  .cw-thumb b { position:absolute; left:12px; bottom:18px; font-family:"Cormorant Garamond",Georgia,serif; font-weight:600; font-size:1.35rem; text-shadow:0 2px 8px rgba(0,0,0,.85); }
  .cw-play {
    position:absolute; top:50%; left:50%; width:46px; height:46px; margin:-23px 0 0 -23px; border-radius:50%;
    background:rgba(0,127,255,.92); display:grid; place-items:center; font-size:.9rem; opacity:0; transition:opacity .2s;
  }
  .cw-prog { position:absolute; left:0; right:0; bottom:0; height:5px; background:rgba(255,255,255,.3); }
  .cw-prog i { display:block; height:100%; background:var(--red); }
  .cw-open:hover .cw-thumb, .cw-open:focus-visible .cw-thumb { transform:translateY(-5px); border-color:#33B5FF; }
  .cw-open:hover .cw-play, .cw-open:focus-visible .cw-play { opacity:1; }
  .cw-open:focus-visible { outline:none; }
  .cw-name { display:block; margin-top:.7rem; font-size:.95rem; font-weight:500; }
  .cw-left { display:block; margin-top:.15rem; font-size:.78rem; color:#8DA2BD; }
  .cw-x {
    position:absolute; top:8px; right:8px; width:28px; height:28px; border-radius:50%; border:0; background:rgba(0,0,0,.75);
    color:#fff; font-size:1.1rem; line-height:1; cursor:pointer; opacity:0; transition:opacity .2s, background .2s;
  }
  .cw-card:hover .cw-x, .cw-card:focus-within .cw-x { opacity:1; }
  .cw-x:hover, .cw-x:focus-visible { background:var(--red); outline:none; }

  /* TOP 10 */
  .top10 { padding:52px clamp(20px, 3vw, 42px) 16px; background:#03080E; }
  .top10 h2 { font:600 2.4rem/1.05 "Cormorant Garamond",Georgia,serif; letter-spacing:-.01em; margin-bottom:1rem; }
  .top-row { display:flex; gap:2rem; overflow-x:auto; padding:14px 24px 20px 14px; -webkit-mask-image:linear-gradient(90deg,#000 94%,transparent); mask-image:linear-gradient(90deg,#000 94%,transparent); scrollbar-width:thin; scrollbar-color:#444 transparent; }
  .top-item { position:relative; flex:none; display:flex; align-items:flex-end; background:none; border:0; color:#fff; cursor:pointer; font-family:var(--font); text-align:left; }
  .top-num { font-family:"Cormorant Garamond",Georgia,serif; font-weight:600; font-size:clamp(10.5rem,16vw,15rem); line-height:.8; color:#03080E; -webkit-text-stroke:1.5px #7a8fa6; margin-right:-.06em; padding-bottom:2px; position:relative; z-index:1; transition:-webkit-text-stroke-color .2s; }
  .top-poster { position:relative; z-index:2; display:block; width:clamp(310px,30vw,440px); aspect-ratio:16/10; border-radius:10px; border:1px solid rgba(255,255,255,.14); box-shadow:0 8px 22px rgba(0,0,0,.55); overflow:hidden; transition:transform .2s ease, border-color .2s ease; }
  .top-poster b { position:absolute; left:14px; right:14px; bottom:14px; text-align:left; font-family:"Cormorant Garamond",Georgia,serif; font-size:1.45rem; font-weight:600; text-shadow:0 2px 10px rgba(0,0,0,.85); }
  .top-poster small { position:absolute; top:8px; left:8px; background:rgba(3,8,14,.8); border-radius:5px; padding:3px 8px; font-size:.75rem; font-weight:600; color:#33B5FF; backdrop-filter:blur(6px); }
  .top-item:hover .top-poster, .top-item:focus-visible .top-poster { transform:translateY(-6px); border-color:#33B5FF; }
  .top-item:hover .top-num, .top-item:focus-visible .top-num { -webkit-text-stroke-color:#33B5FF; }

  /* COMING SOON */
  .more-movies { background:#071225; min-height:0; padding:42px clamp(20px, 3vw, 42px) 90px; }
  .mm-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:1.4rem; flex-wrap:wrap; }
  .more-movies h2 { margin:0; }
  .more-movies .cat-card { flex-basis:clamp(230px,22vw,300px); width:clamp(230px,22vw,300px); }
  .more-movies .poster { aspect-ratio:16/10; border-radius:12px; }
  .cat-group + .cat-group { margin-top:2.4rem; }
  .cat-group h3 { font:600 1.45rem "Cormorant Garamond",Georgia,serif; margin:0 0 1rem; }

  @media (max-width:800px) {
    .hero { grid-template-rows:auto 1fr auto; }
    .content { width:100%; justify-self:start; grid-row:2; align-self:end; }
    .hero-bottom-bar { grid-row:3; padding-top:14px; }
    .hero::before { background:linear-gradient(180deg,transparent 10%,rgba(3,8,14,.9) 70%); }
  }
  @media (prefers-reduced-motion:reduce) { * { transition:none !important; } }
</style>
<style>.nav{visibility:hidden!important;height:0!important;min-height:0!important;padding:0!important;margin:0!important;overflow:hidden}</style></head>
<body>

<header class="hero" id="hero">
  <video class="hero-video" id="heroVideo" autoplay muted loop playsinline></video>
  <nav class="nav"><div class="logo">CONTINUUM</div></nav>

  <button class="hero-arrow prev" id="heroPrev" type="button" aria-label="Previous featured video" hidden>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
  </button>
  <button class="hero-arrow next" id="heroNext" type="button" aria-label="Next featured video" hidden>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
  </button>

  <section class="content" id="content">
    <div class="hero-switch" id="heroSwitch"></div>
    <h1 class="title" id="title"></h1>
    <p class="desc" id="desc"></p>
    <p class="meta" id="meta"></p>
    <div class="actions">
      <button class="watch" id="watchBtn">
        <span class="play"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg></span>
        <span id="watchLabel">Play video</span>
      </button>
      <button class="list-btn" id="listBtn" aria-pressed="false">+ My List</button>
    </div>
  </section>

  <div class="hero-bottom-bar">
    <button class="hero-mute" id="heroMuteBtn" type="button" aria-label="Unmute background preview" aria-pressed="false" hidden>
      <svg id="heroMuteIcon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
    </button>
    <span class="hero-badge" id="heroBadge">Spotlight</span>
  </div>
</header>

<section class="trailers">
  <div class="trailers-head">
    <h2>Trailers &amp; AI Highlights</h2>
    <span class="trailers-tagline" id="trailerTagline"></span>
  </div>
  <div class="thumbs" id="thumbs"></div>
</section>

<section class="cw" id="cw">
  <div class="cw-head">
    <h2>Continue Watching</h2>
    <button class="cw-link" id="openLibraryBtn" type="button">Open Watch History Library &rarr;</button>
  </div>
  <div class="cw-row" id="cwRow"></div>
</section>

<section class="top10" id="top10">
  <h2>Top 10 Movies</h2>
  <div class="top-row" id="topRow"></div>
</section>

<section class="categories" id="categories">
  <h2>Categories</h2>
  <div id="catGroups"></div>
</section>

<section class="categories more-movies" id="moreMovies">
  <div class="mm-head">
    <h2>Coming Soon</h2>
  </div>
  <div class="cat-row" id="moreRow"></div>
</section>

<div class="toast" id="toast"></div>

<script>
  var getCatalogueData = function () {
    try {
      var categories = JSON.parse(localStorage.getItem('continuum.catalogue.categories') || '[]');
      var disciplines = JSON.parse(localStorage.getItem('continuum.catalogue.disciplines') || '[]');
      var videos = JSON.parse(localStorage.getItem('continuum.catalogue.videos') || '[]');
      return { categories: categories, disciplines: disciplines, videos: videos };
    } catch (e) {
      return { categories: [], disciplines: [], videos: [] };
    }
  };

  var resolveMediaUrl = function (url) {
    if (!url) return '';
    return /^(https?:)?\\/\\/|^data:|^blob:|^\\//i.test(url) ? url : '/' + url.replace(/^(\\.\\.?\\/)+/, '');
  };

  var isLocked = function (v) {
    if (!v || !v.coming_soon) return false;
    if (!v.release_at) return true;
    var ts = new Date(v.release_at).getTime();
    return isNaN(ts) ? true : ts > Date.now();
  };

  var fmtUnlock = function (releaseAt) {
    if (!releaseAt) return 'Soon';
    var d = new Date(releaseAt);
    if (isNaN(d.getTime())) return String(releaseAt);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };

  var strHue = function (str) {
    return String(str || '').split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) % 360; }, 7);
  };

  var makeBg = function (h, thumbUrl) {
    var grad = 'radial-gradient(circle at 60% 35%,hsla(' + h + ',70%,55%,.65),transparent 55%),linear-gradient(135deg,hsl(' + h + ',45%,18%),#050505)';
    if (!thumbUrl) return grad;
    return 'linear-gradient(90deg,rgba(3,8,14,.88) 0%,rgba(3,8,14,.5) 55%,rgba(3,8,14,.85) 100%),url("' + resolveMediaUrl(thumbUrl) + '") center/cover';
  };

  var makePoster = function (h, thumbUrl) {
    var grad = 'linear-gradient(160deg,hsl(' + h + ',50%,38%),hsl(' + ((h + 30) % 360) + ',55%,8%))';
    if (!thumbUrl) return grad;
    return 'linear-gradient(180deg,rgba(3,8,14,.12) 0%,rgba(3,8,14,.82) 100%),url("' + resolveMediaUrl(thumbUrl) + '") center/cover';
  };

  var formatVideo = function (video, discipline, categoryObj) {
    var hue = strHue(video.title);
    var catName = (categoryObj ? categoryObj.title : '') || video.discipline || video.category || (discipline ? discipline.title : '') || 'Masterclass';
    var clips = Array.isArray(video.trailers) ? video.trailers : [];
    var trailerUrl = resolveMediaUrl(video.trailer_url);
    var mainVideo = resolveMediaUrl(video.video_url);
    var thumbLandscape = video.thumbnail_url || video.poster_url || '';
    var thumbPortrait = video.poster_url || video.thumbnail_url || '';
    var trailers = clips.map(function (c, i) {
      var ch = (hue + i * 18) % 360;
      return {
        name: c.name || ('Highlight ' + (i + 1)),
        startSec: Number(c.startSec) || 0,
        endSec: Number(c.endSec) || 0,
        note: c.note || '',
        url: resolveMediaUrl(c.url) || trailerUrl || mainVideo,
        color: makePoster(ch, thumbLandscape)
      };
    });
    if (!trailers.length && (trailerUrl || mainVideo)) {
      trailers.push({
        name: video.highlight || 'Official Trailer Preview',
        startSec: 0,
        endSec: mainVideo && !trailerUrl ? 15 : 0,
        note: (video.ai_trailer_meta && video.ai_trailer_meta.teaserSummary) || '',
        url: trailerUrl || mainVideo,
        color: makePoster((hue + 14) % 360, thumbLandscape)
      });
    }
    return {
      id: video.id,
      title: video.title,
      tag: video.tag || catName,
      genre: catName,
      time: (video.minutes || 30) + ' min',
      minutes: Number(video.minutes) || 30,
      rating: Math.floor((Number(video.rating) || 90) / 20) || 4,
      desc: video.summary || video.speaker || 'Executive video masterclass.',
      meta: catName + ' \u00B7 ' + (video.minutes || 30) + ' min' + (video.content_type === 'series_episode' ? ' \u00B7 S' + (video.season_number || 1) + ':E' + (video.episode_number || 1) : ''),
      poster: makePoster(hue, thumbLandscape),
      portraitPoster: makePoster(hue, thumbPortrait),
      bg: makeBg(hue, thumbLandscape),
      video: mainVideo,
      trailerUrl: trailerUrl,
      trailers: trailers,
      tagline: (video.ai_trailer_meta && video.ai_trailer_meta.tagline) || '',
      locked: isLocked(video),
      unlockLabel: fmtUnlock(video.release_at),
      top10Rank: Number(video.top10_rank) || null,
      categoryId: video.category_id || '',
      disciplineId: video.series_id || video.discipline_id || '',
      contentType: video.content_type || 'movie',
      seasonNumber: Number(video.season_number) || 1,
      episodeNumber: Number(video.episode_number) || 1,
      raw: video
    };
  };

  var data = getCatalogueData();
  var homeCategories = data.categories;
  var homeDisciplines = data.disciplines;
  var homeVideos = data.videos;
  var allFormatted = homeVideos.map(function (v) {
    var d = homeDisciplines.find(function (dd) { return dd.id === (v.series_id || v.discipline_id); });
    var catObj = homeCategories.find(function (cc) { return cc.id === v.category_id || (!v.series_id && cc.id === v.discipline_id); });
    return formatVideo(v, d, catObj);
  });

  var watchable = allFormatted.filter(function (m) { return !m.locked; });
  var featuredFirst = watchable.filter(function (m) { return m.raw.featured; }).concat(watchable.filter(function (m) { return !m.raw.featured; }));
  var movies = featuredFirst.length ? featuredFirst.slice(0, 5) : allFormatted.slice(0, 3);

  var $ = function (id) { return document.getElementById(id); };
  var hero = $("hero"), content = $("content");
  var titleEl = $("title"), descEl = $("desc"), metaEl = $("meta");
  var thumbsEl = $("thumbs"), heroSwitchEl = $("heroSwitch"), taglineEl = $("trailerTagline");
  var toastEl = $("toast");

  var current = 0;
  var toastTimer;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  var CW_KEY = "continueWatching";
  var cw = [];
  try { cw = JSON.parse(localStorage.getItem(CW_KEY)) || []; } catch (e) {}
  var saveCW = function () { try { localStorage.setItem(CW_KEY, JSON.stringify(cw)); } catch (e) {} };

  var KEY = "myList";
  var list = [];
  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { list = []; }
  var saveList = function () {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    try {
      var byTitle = new Map(allFormatted.map(function (item) { return [String(item.title || '').trim().toLowerCase(), item.id]; }));
      var ids = list.map(function (t) { return byTitle.get(String(t || '').trim().toLowerCase()); }).filter(Boolean);
      localStorage.setItem("continuum.favorites", JSON.stringify(Array.from(new Set(ids))));
    } catch (e) {}
    try { parent.ContinuumActivity && parent.ContinuumActivity.sync(); } catch (e) {}
  };

  var fmt = function (s) {
    s = Math.max(0, Math.floor(s));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0");
    return h ? h + ":" + String(m).padStart(2, "0") + ":" + x : m + ":" + x;
  };
  var fmtLeft = function (s) {
    var mins = Math.max(1, Math.round(s / 60));
    if (s < 60) return Math.max(1, Math.round(s)) + "s left";
    return (mins >= 60 ? Math.floor(mins / 60) + "h " : "") + (mins % 60) + "m left";
  };

  function findCW(m) {
    return cw.find(function (x) { return (m.id && x.videoId === m.id) || x.title === m.title; });
  }

  function openPlayer(m, start) {
    if (m.locked) {
      showToast(m.title + " is Coming Soon (unlocks " + m.unlockLabel + ").");
      return;
    }
    var playTitle = m.title;
    var subText = m.genre || "";
    var keyVal = m.title;
    if (m.contentType === "series_episode") {
      keyVal = m.disciplineId + ":S" + m.seasonNumber + "E" + m.episodeNumber + ":" + m.id;
      subText = "S" + m.seasonNumber + ":E" + m.episodeNumber + " \u00B7 " + m.genre;
    }
    try {
      parent.NFPlay({
        videoId: m.id,
        title: playTitle,
        sub: subText,
        bg: m.bg || m.poster,
        video: m.video || "",
        total: (m.minutes || 30) * 60,
        start: start || 0,
        key: keyVal,
        onClose: function () { window.refreshCW && window.refreshCW(); }
      });
    } catch (e) {
      showToast("Playing " + m.title);
    }
  }

  function openTrailer(m, trailer) {
    var sub = trailer.name + (trailer.note ? " \u2014 " + trailer.note : "");
    try {
      parent.NFPlay({
        title: m.title + " (Trailer)",
        sub: sub,
        bg: trailer.color,
        video: trailer.url || "",
        start: trailer.startSec || 0,
        endSec: trailer.endSec || 0,
        total: trailer.endSec > trailer.startSec ? trailer.endSec + 5 : 90,
        key: null,
        intro: false
      });
    } catch (e) {
      showToast(m.title + " \u2013 " + trailer.name);
    }
  }

  function updateWatchLabel() {
    var l = $("watchLabel");
    if (!l) return;
    if (!movies || !movies.length) { l.textContent = "No Content"; return; }
    var m = movies[current] || movies[0];
    if (m.locked) { l.textContent = "Coming Soon"; return; }
    var e = findCW(m);
    l.textContent = e ? "Resume at " + fmt(e.sec) : "Play video";
  }

  function updateListBtn() {
    updateWatchLabel();
    var listBtn = $("listBtn");
    if (!movies || !movies.length) {
      listBtn.textContent = "+ My List";
      listBtn.classList.remove("in-list");
      listBtn.setAttribute("aria-pressed", "false");
      return;
    }
    var m = movies[current] || movies[0];
    var saved = list.includes(m.title);
    listBtn.textContent = saved ? "\u2713 In My List" : "+ My List";
    listBtn.classList.toggle("in-list", saved);
    listBtn.setAttribute("aria-pressed", String(saved));
  }

  function toggleList(title) {
    var i = list.indexOf(title);
    if (i >= 0) { list.splice(i, 1); showToast("Removed from My List"); }
    else { list.push(title); showToast("Added to My List"); }
    saveList();
    updateListBtn();
  }

  function renderHeroSwitch() {
    heroSwitchEl.innerHTML = "";
    var prevBtn = $("heroPrev");
    var nextBtn = $("heroNext");
    if (prevBtn) prevBtn.hidden = movies.length <= 1;
    if (nextBtn) nextBtn.hidden = movies.length <= 1;
    if (movies.length <= 1) return;
    movies.forEach(function (mv, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hero-dot" + (idx === current ? " on" : "");
      btn.setAttribute("aria-label", "Feature " + mv.title);
      btn.addEventListener("click", function () { switchMovie(idx); });
      heroSwitchEl.appendChild(btn);
    });
  }

  function updateMuteIcon() {
    var heroVideo = $("heroVideo");
    var muteBtn = $("heroMuteBtn");
    var icon = $("heroMuteIcon");
    if (!heroVideo || !muteBtn || !icon) return;
    var muted = heroVideo.muted !== false;
    muteBtn.setAttribute("aria-pressed", String(!muted));
    muteBtn.setAttribute("aria-label", muted ? "Unmute background preview" : "Mute background preview");
    icon.innerHTML = muted
      ? '<path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>'
      : '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>';
  }

  function render(index) {
    var heroVideo = $("heroVideo");
    var badgeEl = $("heroBadge");
    var muteBtn = $("heroMuteBtn");
    if (!movies || !movies.length) {
      titleEl.textContent = "No Content Available";
      descEl.textContent = "Add categories, movies, or episodes in Admin Studio to launch your academy feed.";
      metaEl.textContent = "";
      taglineEl.textContent = "";
      if (badgeEl) badgeEl.textContent = "Spotlight";
      hero.style.setProperty("--bg", "radial-gradient(circle at 60% 35%,hsla(210,70%,55%,.6),transparent 55%),linear-gradient(135deg,hsl(210,45%,18%),#050505)");
      thumbsEl.innerHTML = "";
      heroSwitchEl.innerHTML = "";
      heroVideo.removeAttribute("src");
      heroVideo.style.display = "none";
      if (muteBtn) muteBtn.hidden = true;
      updateListBtn();
      return;
    }

    current = index < movies.length ? index : 0;
    var m = movies[current];
    hero.style.setProperty("--bg", m.bg);
    titleEl.textContent = m.title;
    descEl.textContent = m.desc;
    metaEl.textContent = m.meta + (m.locked ? " \u00B7 Unlocks " + m.unlockLabel : "");
    taglineEl.textContent = m.tagline || "";
    if (badgeEl) badgeEl.textContent = m.genre || "Spotlight";
    document.title = m.title + " \u2013 Continuum";
    renderHeroSwitch();
    updateListBtn();

    if (m.video && !m.locked) {
      heroVideo.src = m.video;
      heroVideo.style.display = "block";
      if (muteBtn) muteBtn.hidden = false;
      updateMuteIcon();
    } else {
      heroVideo.removeAttribute("src");
      heroVideo.style.display = "none";
      if (muteBtn) muteBtn.hidden = true;
    }

    thumbsEl.innerHTML = "";
    if (m.trailers && m.trailers.length) {
      m.trailers.forEach(function (t, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "thumb";
        b.style.background = t.color;
        var timing = t.endSec > t.startSec ? fmt(t.startSec) + "-" + fmt(t.endSec) : "Clip " + (i + 1);
        b.innerHTML = '<span class="thumb-badge"></span><span class="thumb-name"></span>';
        b.querySelector(".thumb-badge").textContent = timing;
        b.querySelector(".thumb-name").textContent = t.name;
        b.setAttribute("aria-label", "Play trailer " + t.name);
        b.addEventListener("click", function () { openTrailer(m, t); });
        thumbsEl.appendChild(b);
      });
    } else {
      var emptyThumb = document.createElement("span");
      emptyThumb.className = "trailers-tagline";
      emptyThumb.textContent = "No trailer highlights configured yet (generate in Admin Studio).";
      thumbsEl.appendChild(emptyThumb);
    }
  }

  function switchMovie(index) {
    if (index === current) return;
    content.classList.add("swap");
    setTimeout(function () {
      render(index);
      content.classList.remove("swap");
    }, 280);
  }

  $("heroPrev") && $("heroPrev").addEventListener("click", function () {
    if (!movies.length) return;
    switchMovie((current - 1 + movies.length) % movies.length);
  });

  $("heroNext") && $("heroNext").addEventListener("click", function () {
    if (!movies.length) return;
    switchMovie((current + 1) % movies.length);
  });

  $("heroMuteBtn") && $("heroMuteBtn").addEventListener("click", function () {
    var heroVideo = $("heroVideo");
    if (!heroVideo) return;
    heroVideo.muted = !heroVideo.muted;
    updateMuteIcon();
  });

  $("watchBtn").addEventListener("click", function () {
    if (!movies || !movies.length) { showToast("No content available"); return; }
    var m = movies[current] || movies[0];
    var e = findCW(m);
    openPlayer(m, e ? e.sec : 0);
  });

  $("listBtn").addEventListener("click", function () {
    if (!movies || !movies.length) { showToast("No content available"); return; }
    toggleList((movies[current] || movies[0]).title);
  });

  $("openLibraryBtn").addEventListener("click", function () {
    try { parent.location.hash = "cartoons"; } catch (e) {}
  });

  /* CONTINUE WATCHING */
  function renderCW() {
    var row = $("cwRow");
    row.innerHTML = "";
    var matched = [];
    var seenIds = new Set();
    cw.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).forEach(function (x) {
      var m = allFormatted.find(function (mm) {
        return (x.videoId && mm.id === x.videoId) || mm.title === x.displayTitle || mm.title === x.title;
      });
      if (!m) return;
      if (seenIds.has(m.id)) return;
      seenIds.add(m.id);
      matched.push({ item: x, movie: m });
    });

    if (!matched.length) {
      var emptyDiv = document.createElement("div");
      emptyDiv.className = "cw-empty";
      emptyDiv.textContent = "No paused videos yet. Play any movie or episode and pause or close mid-way to resume right here.";
      row.appendChild(emptyDiv);
      return;
    }

    matched.forEach(function (pair) {
      var x = pair.item, m = pair.movie;
      var card = document.createElement("div");
      card.className = "cw-card";
      card.innerHTML =
        '<button class="cw-open"><span class="cw-thumb"><b></b><span class="cw-play">\u25B6</span><span class="cw-prog"><i></i></span></span>' +
        '<span class="cw-name"></span><span class="cw-left"></span></button>' +
        '<button class="cw-x" aria-label="Remove from Continue Watching">&times;</button>';
      card.querySelector(".cw-thumb").style.background = m.bg;
      card.querySelector(".cw-thumb b").textContent = m.title;
      var pct = x.total > 0 ? Math.min(98, Math.max(3, Math.round((x.sec / x.total) * 100))) : 10;
      card.querySelector(".cw-prog i").style.width = pct + "%";
      card.querySelector(".cw-name").textContent = m.title + (m.contentType === "series_episode" ? " (S" + m.seasonNumber + ":E" + m.episodeNumber + ")" : "");
      card.querySelector(".cw-left").textContent = "Paused at " + fmt(x.sec) + " \u00B7 " + fmtLeft(Math.max(0, (x.total || 0) - x.sec));
      card.querySelector(".cw-open").addEventListener("click", function () { openPlayer(m, x.sec); });
      card.querySelector(".cw-x").addEventListener("click", function () {
        cw = cw.filter(function (y) { return y.title !== x.title && y.videoId !== x.videoId; });
        saveCW();
        renderCW();
        updateWatchLabel();
      });
      row.appendChild(card);
    });
  }

  window.refreshCW = function () {
    try { cw = JSON.parse(localStorage.getItem(CW_KEY)) || []; } catch (e) { cw = []; }
    renderCW();
    updateWatchLabel();
  };

  /* TOP 10 MOVIES (Admin Ranked #1-#10) */
  (function buildTop10() {
    var row = $("topRow");
    row.innerHTML = "";
    var ranked = allFormatted
      .filter(function (m) { return m.top10Rank >= 1 && m.top10Rank <= 10; })
      .sort(function (a, b) { return a.top10Rank - b.top10Rank; });

    if (!ranked.length) {
      var msg = document.createElement("p");
      msg.className = "cw-empty";
      msg.textContent = "No Top 10 lineup curated yet. Assign ranks #1\u2013#10 inside Admin Studio.";
      row.appendChild(msg);
      return;
    }

    ranked.forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "top-item";
      b.setAttribute("aria-label", "Rank " + m.top10Rank + ": " + m.title);
      b.innerHTML = '<span class="top-num"></span><span class="top-poster"><small></small><b></b></span>';
      b.querySelector(".top-num").textContent = m.top10Rank;
      var poster = b.querySelector(".top-poster");
      poster.style.background = m.poster;
      poster.querySelector("small").textContent = m.locked ? ("Coming " + m.unlockLabel) : (m.genre + " \u00B7 \u2605 " + m.rating.toFixed(1));
      poster.querySelector("b").textContent = m.title;
      b.addEventListener("click", function () {
        var e = findCW(m);
        openPlayer(m, e ? e.sec : 0);
      });
      row.appendChild(b);
    });
  })();

  /* CATEGORIES (Grouped by Admin Categories first, then Series fallback) */
  (function buildCategories() {
    var catGroups = $("catGroups");
    catGroups.innerHTML = "";
    var grouped = [];
    var assignedIds = new Set();

    homeCategories.forEach(function (c) {
      var items = allFormatted.filter(function (m) {
        return !m.locked && (m.categoryId === c.id || (!m.categoryId && m.disciplineId === c.id));
      });
      if (items.length) {
        items.forEach(function (m) { assignedIds.add(m.id); });
        grouped.push({ name: c.title, items: items });
      }
    });

    homeDisciplines.forEach(function (d) {
      var items = allFormatted.filter(function (m) {
        return !m.locked && !assignedIds.has(m.id) && m.disciplineId === d.id;
      });
      if (items.length) {
        items.forEach(function (m) { assignedIds.add(m.id); });
        grouped.push({ name: d.title, items: items });
      }
    });

    var orphans = allFormatted.filter(function (m) {
      return !m.locked && !assignedIds.has(m.id);
    });
    if (orphans.length) grouped.push({ name: "Other Videos", items: orphans });

    if (!grouped.length) {
      var p = document.createElement("p");
      p.className = "cw-empty";
      p.textContent = "No live category videos yet. Create a Category in Admin Studio and add videos to it.";
      catGroups.appendChild(p);
      return;
    }

    grouped.forEach(function (gObj) {
      var group = document.createElement("div");
      group.className = "cat-group visible";
      group.innerHTML = '<h3></h3><div class="cat-row"></div>';
      group.querySelector("h3").textContent = gObj.name;
      var row = group.querySelector(".cat-row");
      gObj.items.forEach(function (m, i) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "cat-card";
        card.style.setProperty("--i", i);
        card.innerHTML = '<span class="poster"><span class="poster-tag"></span></span><span class="cat-name"></span><span class="cat-info"></span>';
        card.querySelector(".poster").style.background = m.portraitPoster || m.poster;
        card.querySelector(".poster-tag").textContent = m.contentType === "series_episode" ? ("S" + m.seasonNumber + ":E" + m.episodeNumber) : m.genre;
        card.querySelector(".cat-name").textContent = m.title;
        card.querySelector(".cat-info").textContent = m.time;
        card.addEventListener("click", function () {
          var e = findCW(m);
          openPlayer(m, e ? e.sec : 0);
        });
        row.appendChild(card);
      });
      catGroups.appendChild(group);
    });
  })();

  /* COMING SOON (Admin Scheduled & Locked Until Deadline) */
  (function renderMore() {
    var moreRow = $("moreRow");
    moreRow.innerHTML = "";
    var soonItems = allFormatted.filter(function (m) { return m.locked; });
    if (!soonItems.length) {
      var empty = document.createElement("p");
      empty.className = "cw-empty";
      empty.textContent = "No upcoming releases scheduled. Mark a video as Coming Soon with a release date in Admin Studio.";
      moreRow.appendChild(empty);
      return;
    }
    soonItems.forEach(function (m, i) {
      var c = document.createElement("button");
      c.type = "button";
      c.className = "cat-card";
      c.style.setProperty("--i", i);
      c.innerHTML = '<span class="poster"><span class="poster-tag"></span><span class="poster-soon"></span></span><span class="cat-name"></span><span class="cat-info"></span>';
      c.querySelector(".poster").style.background = m.poster;
      c.querySelector(".poster-tag").textContent = m.genre;
      c.querySelector(".poster-soon").textContent = "Unlocks " + m.unlockLabel;
      c.querySelector(".cat-name").textContent = m.title;
      c.querySelector(".cat-info").textContent = "Locked until release deadline";
      c.addEventListener("click", function () {
        showToast(m.title + " unlocks on " + m.unlockLabel);
      });
      moreRow.appendChild(c);
    });
    $("moreMovies").classList.add("visible");
  })();

  renderCW();
  render(0);
</script>
</body>
</html>
`,

  /* ==========================================================================
     2. MOVIES PAGE TEMPLATE (ALL CATEGORIES + PIVOT BADGE + RANDOM + COMING SOON)
     ========================================================================== */
  movies: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Movies</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Poppins:wght@400;500;600;800" rel="stylesheet">
<style>
  :root{--primary-azure:#007FFF;--primary-hover:#1EA0FF;--primary-vivid:#33B5FF;--bg-deep-dark:#03080E;--bg-card-dark:#071225;--text-primary:#FFFFFF; --red:#007FFF; --bg:#03080E; --panel:#071225; --muted:#8DA2BD; --gold:#33B5FF; --line:rgba(255,255,255,.12); --font:"Poppins",system-ui,sans-serif; --display:"Cormorant Garamond",Georgia,serif; }
  * { box-sizing:border-box; margin:0; padding:0; }
  body { background:var(--bg); color:#fff; font-family:var(--font); min-height:100vh; }
  button, input, select { font-family:inherit; color:inherit; }

  .wrap { padding:48px clamp(20px, 3vw, 42px) 70px; max-width:1480px; margin:0 auto; }
  .head { display:flex; align-items:flex-end; justify-content:space-between; gap:1rem; flex-wrap:wrap; margin-bottom:1.6rem; }
  h1 { font-family:var(--display); font-weight:600; font-size:clamp(2.6rem,5vw,4rem); line-height:1; }
  .count { color:var(--muted); font-size:.9rem; margin-top:.3rem; }
  .tools { display:flex; gap:.7rem; flex-wrap:wrap; align-items:center; }
  .search, .sort {
    background:var(--panel); border:1px solid var(--line); border-radius:999px; padding:10px 18px; font-size:.88rem;
  }
  .search { width:220px; }
  .search:focus, .sort:focus { outline:1px solid var(--gold); outline-offset:2px; }
  .sort option { background:#071225; }
  .reshuffle {
    background:rgba(0,127,255,.16); border:1px solid rgba(51,181,255,.4); border-radius:999px;
    padding:10px 16px; font-size:.84rem; font-weight:600; cursor:pointer; color:#9fd8ff;
  }
  .reshuffle:hover { background:var(--red); color:#fff; border-color:var(--red); }

  .chips { display:flex; gap:.6rem; overflow-x:auto; padding-bottom:6px; margin-bottom:2rem; scrollbar-width:thin; }
  .chip {
    flex:none; background:var(--panel); border:1px solid var(--line); border-radius:999px; padding:8px 18px;
    font-size:.85rem; font-weight:500; cursor:pointer; transition:background .2s, border-color .2s;
  }
  .chip:hover { border-color:rgba(255,255,255,.4); }
  .chip.on { background:#FFFFFF; border-color:#FFFFFF; color:#03080E; }

  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(270px,1fr)); gap:30px 24px; }
  .card { position:relative; }
  .open { display:block; width:100%; background:none; border:0; text-align:left; cursor:pointer; }
  .poster {
    display:block; width:100%; aspect-ratio:16/10; border-radius:10px; border:1px solid var(--line); overflow:hidden; position:relative;
    box-shadow:0 14px 34px rgba(0,0,0,.55); transition:transform .25s ease, border-color .25s ease;
  }
  .poster b {
    position:absolute; left:12px; right:12px; bottom:12px; text-align:left; font-family:var(--display);
    font-size:1.45rem; font-weight:600; line-height:1.08; text-shadow:0 2px 10px rgba(0,0,0,.85);
  }
  .cat-pivot {
    position:absolute; top:8px; left:8px; max-width:calc(100% - 56px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    background:rgba(3,8,14,.82); border:1px solid rgba(51,181,255,.45); border-radius:6px; padding:3px 9px;
    font-size:.72rem; font-weight:600; color:#8fd4ff; backdrop-filter:blur(6px);
  }
  .soon-pill {
    position:absolute; top:38px; left:8px; background:rgba(28,18,4,.88); border:1px solid rgba(251,191,36,.5);
    border-radius:6px; padding:2px 8px; font-size:.7rem; font-weight:700; color:#fcd34d;
  }
  .open:hover .poster, .open:focus-visible .poster { transform:translateY(-6px); border-color:var(--gold); }
  .open:focus-visible { outline:none; }
  .name { display:block; margin-top:.7rem; font-size:.95rem; font-weight:500; line-height:1.3; color:#DCE9F7; }
  .sub { display:block; margin-top:.2rem; font-size:.78rem; color:var(--muted); }
  .quick {
    position:absolute; top:8px; right:8px; width:32px; height:32px; border-radius:50%; border:0; cursor:pointer;
    background:rgba(0,0,0,.74); font-size:1.1rem; line-height:1; display:grid; place-items:center;
    opacity:0; transition:opacity .2s, background .2s;
  }
  .card:hover .quick, .card:focus-within .quick, .quick.saved { opacity:1; }
  .quick:hover { background:var(--red); }
  .quick.saved { background:var(--gold); color:#03080E; }
  .empty { grid-column:1/-1; text-align:center; color:var(--muted); padding:4rem 0; }

  /* DETAILS MODAL */
  .modal { position:fixed; inset:0; z-index:10; display:none; place-items:center; background:rgba(3,8,14,.86); backdrop-filter:blur(6px); padding:5vw; }
  .modal.open { display:grid; }
  .sheet {
    position:relative; width:min(820px,100%); max-height:90vh; overflow:auto; background:var(--panel); border:1px solid var(--line);
    border-radius:14px; box-shadow:0 30px 80px rgba(0,0,0,.6); display:grid; grid-template-columns:320px 1fr; gap:28px; padding:28px; align-items:start;
  }
  .sheet .poster { box-shadow:none; }
  .x { position:absolute; top:12px; right:16px; background:none; border:0; font-size:2rem; line-height:1; cursor:pointer; }
  .sheet h2 { font-family:var(--display); font-weight:600; font-size:2.4rem; line-height:1.05; padding-right:2rem; }
  .tagline { color:var(--gold); font-size:.78rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; margin-bottom:.4rem; }
  .info { display:flex; flex-wrap:wrap; gap:.4rem 1rem; margin:1rem 0 1.2rem; font-size:.82rem; font-weight:500; color:var(--muted); }
  .stars { color:var(--gold); letter-spacing:2px; }
  .stars .off { color:#26374d; }
  .synopsis { font-size:.92rem; line-height:1.7; color:#DCE9F7; }
  .actions { display:flex; margin-top:1.8rem; }
  .btn { border:1px solid var(--line); color:#fff; font:600 .85rem var(--font); cursor:pointer; padding:13px 28px; transition:filter .2s; }
  .btn:hover, .btn:focus-visible { filter:brightness(1.18); outline:none; }
  .play { background:var(--red); border-color:var(--red); border-radius:6px 0 0 6px; }
  .list { background:rgba(255,255,255,.1); border-radius:0 6px 6px 0; }
  .list.saved { background:transparent; color:var(--gold); border-color:var(--gold); }

  .toast { position:fixed; bottom:24px; left:50%; transform:translate(-50%,40px); background:#071225; border:1px solid var(--line); padding:12px 22px; border-radius:999px; font-size:.85rem; opacity:0; transition:all .3s; z-index:20; }
  .toast.show { opacity:1; transform:translate(-50%,0); }

  @media (max-width:720px) {
    .search { width:100%; } .tools { width:100%; } .sort { flex:1; }
    .grid { grid-template-columns:1fr; gap:24px; }
    .sheet { grid-template-columns:1fr; } .sheet .poster { max-width:100%; }
  }
</style>
</head>
<body>

<main class="wrap">
  <div class="head">
    <div>
      <h1>All Categories &amp; Movies</h1>
      <p class="count" id="count"></p>
    </div>
    <div class="tools">
      <input class="search" id="search" type="search" placeholder="Search titles or category..." aria-label="Search movies">
      <select class="sort" id="sort" aria-label="Sort movies">
        <option value="cat">By Category (Pivoted)</option>
        <option value="rand">Random (Shuffled)</option>
        <option value="pop">Most popular</option>
        <option value="new">Newest</option>
        <option value="top">Top rated</option>
        <option value="az">A to Z</option>
      </select>
      <button type="button" class="reshuffle" id="reshuffleBtn">Shuffle</button>
    </div>
  </div>

  <div class="chips" id="chips" role="group" aria-label="Filter by category"></div>
  <div class="grid" id="grid"></div>
</main>

<div class="modal" id="modal" role="dialog" aria-modal="true" aria-labelledby="mTitle">
  <div class="sheet">
    <button class="x" id="mClose" aria-label="Close">&times;</button>
    <span class="poster" id="mPoster"></span>
    <div>
      <p class="tagline" id="mTag"></p>
      <h2 id="mTitle"></h2>
      <div class="info"><span class="stars" id="mStars"></span><span id="mInfo"></span></div>
      <p class="synopsis" id="mDesc"></p>
      <div class="actions">
        <button class="btn play" id="mPlay">Play</button>
        <button class="btn list" id="mList">+ My List</button>
      </div>
    </div>
  </div>
</div>
<div class="toast" id="toast"></div>

<script>
  var getCatalogueData = function () {
    try {
      return {
        categories: JSON.parse(localStorage.getItem('continuum.catalogue.categories') || '[]'),
        disciplines: JSON.parse(localStorage.getItem('continuum.catalogue.disciplines') || '[]'),
        videos: JSON.parse(localStorage.getItem('continuum.catalogue.videos') || '[]')
      };
    } catch (e) {
      return { categories: [], disciplines: [], videos: [] };
    }
  };

  var resolveMediaUrl = function (url) {
    if (!url) return '';
    return /^(https?:)?\\/\\/|^data:|^blob:|^\\//i.test(url) ? url : '/' + url.replace(/^(\\.\\.?\\/)+/, '');
  };

  var isLocked = function (v) {
    if (!v || !v.coming_soon) return false;
    if (!v.release_at) return true;
    var ts = new Date(v.release_at).getTime();
    return isNaN(ts) ? true : ts > Date.now();
  };

  var fmtUnlock = function (releaseAt) {
    if (!releaseAt) return 'Soon';
    var d = new Date(releaseAt);
    if (isNaN(d.getTime())) return String(releaseAt);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };

  var data = getCatalogueData();
  var adminCategories = data.categories;
  var disciplines = data.disciplines;
  var videos = data.videos;

  var movies = videos.map(function (video, idx) {
    var catObj = adminCategories.find(function (cc) { return cc.id === video.category_id || (!video.series_id && cc.id === video.discipline_id); });
    var d = disciplines.find(function (dd) { return dd.id === (video.series_id || video.discipline_id); });
    var hue = video.title.split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) % 360; }, 7);
    var catTitle = (catObj ? catObj.title : '') || video.discipline || video.category || (d ? d.title : '') || 'Uncategorized';
    var thumb = (video.thumbnail_url || video.poster_url) ? resolveMediaUrl(video.thumbnail_url || video.poster_url) : '';
    var posterBg = thumb
      ? 'linear-gradient(180deg,rgba(3,8,14,.18) 0%,rgba(3,8,14,.85) 100%),url("' + thumb + '") center/cover'
      : 'linear-gradient(160deg,hsl(' + hue + ',50%,38%),hsl(' + ((hue + 30) % 360) + ',55%,8%))';
    return {
      id: video.id,
      title: video.title,
      category: catTitle,
      tag: video.tag || catTitle,
      genres: [catTitle],
      pop: Number(video.rating) || 0,
      order: idx,
      time: (video.minutes || 30) + ' min',
      minutes: Number(video.minutes) || 30,
      rating: Math.floor((Number(video.rating) || 90) / 20) || 4,
      desc: video.summary || video.speaker || 'Executive video masterclass.',
      poster: posterBg,
      video: resolveMediaUrl(video.video_url),
      locked: isLocked(video),
      unlockLabel: fmtUnlock(video.release_at),
      contentType: video.content_type || 'movie',
      seasonNumber: Number(video.season_number) || 1,
      episodeNumber: Number(video.episode_number) || 1,
      disciplineId: video.series_id || video.discipline_id || '',
      randSeed: Math.random()
    };
  });

  var $ = function (id) { return document.getElementById(id); };
  var grid = $("grid");
  var state = { genre: "All", q: "", sort: "cat" };
  var current = null, modalTrigger = null;

  var KEY = "myList";
  var list = [];
  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  var saveList = function () {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    try {
      var byTitle = new Map(movies.map(function (item) { return [String(item.title || '').trim().toLowerCase(), item.id]; }));
      var ids = list.map(function (t) { return byTitle.get(String(t || '').trim().toLowerCase()); }).filter(Boolean);
      localStorage.setItem("continuum.favorites", JSON.stringify(Array.from(new Set(ids))));
    } catch (e) {}
    try { parent.ContinuumActivity && parent.ContinuumActivity.sync(); } catch (e) {}
  };

  var adminCatTitles = adminCategories.map(function (c) { return c.title; }).filter(Boolean);
  var videoCatTitles = movies.map(function (m) { return m.category; }).filter(Boolean);
  var categories = ["All"].concat(Array.from(new Set(adminCatTitles.concat(videoCatTitles))));

  categories.forEach(function (g) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (g === state.genre ? " on" : "");
    b.textContent = g;
    b.setAttribute("aria-pressed", String(g === state.genre));
    b.addEventListener("click", function () {
      state.genre = g;
      document.querySelectorAll(".chip").forEach(function (c) {
        c.classList.toggle("on", c === b);
        c.setAttribute("aria-pressed", String(c === b));
      });
      render();
    });
    $("chips").appendChild(b);
  });

  function visible() {
    var q = state.q.toLowerCase();
    var out = movies.filter(function (m) {
      return (state.genre === "All" || m.category === state.genre) &&
        (!q || m.title.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
    });
    var by = {
      cat: function (a, b) { return a.category.localeCompare(b.category) || a.order - b.order; },
      rand: function (a, b) { return a.randSeed - b.randSeed; },
      pop: function (a, b) { return b.pop - a.pop; },
      new: function (a, b) { return b.order - a.order; },
      top: function (a, b) { return b.rating - a.rating; },
      az: function (a, b) { return a.title.localeCompare(b.title); }
    };
    return out.sort(by[state.sort] || by.cat);
  }

  function render() {
    var items = visible();
    grid.innerHTML = "";
    $("count").textContent = items.length + (items.length === 1 ? " video across categories" : " videos across categories");
    if (!items.length) {
      grid.innerHTML = '<p class="empty">No uploaded videos match your filter yet.<br><button class="browse" onclick="clearFilters()">Clear filters</button></p>';
      return;
    }

    items.forEach(function (m) {
      var card = document.createElement("article");
      card.className = "card";
      card.innerHTML =
        '<button class="open"><span class="poster"><span class="cat-pivot"></span>' +
        (m.locked ? '<span class="soon-pill"></span>' : '') +
        '<b></b></span><span class="name"></span><span class="sub"></span></button><button class="quick"></button>';
      var poster = card.querySelector(".poster");
      poster.style.background = m.poster;
      card.querySelector(".cat-pivot").textContent = m.category;
      if (m.locked) card.querySelector(".soon-pill").textContent = "Coming " + m.unlockLabel;
      poster.querySelector("b").textContent = m.title;
      var epLabel = m.contentType === "series_episode" ? ("S" + m.seasonNumber + ":E" + m.episodeNumber + " \u00B7 ") : "";
      card.querySelector(".name").textContent = epLabel + m.title;
      card.querySelector(".sub").textContent = "Category: " + m.category + " \u00B7 " + m.time;
      var qBtn = card.querySelector(".quick");
      paintQuick(qBtn, m);
      qBtn.addEventListener("click", function () { toggle(m); });
      card.querySelector(".open").addEventListener("click", function () { openModal(m); });
      grid.appendChild(card);
    });
  }

  function paintQuick(q, m) {
    if (!q || !m) return;
    var on = list.includes(m.title);
    q.textContent = on ? "\u2713" : "+";
    q.classList.toggle("saved", on);
    q.setAttribute("aria-label", (on ? "Remove " : "Add ") + m.title);
  }

  var t;
  function toast(msg) {
    var el = $("toast"); el.textContent = msg; el.classList.add("show");
    clearTimeout(t); t = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }
  function toggle(m) {
    var i = list.indexOf(m.title);
    if (i >= 0) { list.splice(i, 1); toast("Removed from My List"); }
    else { list.push(m.title); toast("Added to My List"); }
    saveList(); syncList();
  }
  function syncList() {
    var shown = visible();
    document.querySelectorAll(".card .quick").forEach(function (q, i) { paintQuick(q, shown[i]); });
    if (current) paintModalBtn();
  }
  function paintModalBtn() {
    var on = list.includes(current.title), b = $("mList");
    b.textContent = on ? "\u2713 In My List" : "+ My List";
    b.classList.toggle("saved", on);
  }
  function openModal(m) {
    current = m;
    $("mPoster").style.background = m.poster;
    $("mPoster").innerHTML = "<b></b>";
    $("mPoster").firstChild.textContent = m.title;
    $("mTag").textContent = "Category: " + m.category;
    $("mTitle").textContent = m.title;
    $("mDesc").textContent = m.desc;
    $("mInfo").textContent = m.category + " \u00B7 " + m.time + (m.locked ? " \u00B7 Unlocks " + m.unlockLabel : "");
    var full = Math.round(m.rating);
    $("mStars").innerHTML = [1,2,3,4,5].map(function (n) { return n <= full ? "\u2605" : '<span class="off">\u2605</span>'; }).join("");
    $("mPlay").textContent = m.locked ? ("Locked until " + m.unlockLabel) : "Play";
    paintModalBtn();
    modalTrigger = document.activeElement;
    $("modal").classList.add("open");
    document.body.style.overflow = "hidden";
    $("mClose").focus();
  }
  function closeModal() {
    $("modal").classList.remove("open");
    document.body.style.overflow = "";
    current = null;
    if (modalTrigger && modalTrigger.focus) modalTrigger.focus();
    modalTrigger = null;
  }
  $("mClose").addEventListener("click", closeModal);
  $("modal").addEventListener("click", function (e) { if (e.target === $("modal")) closeModal(); });
  $("mList").addEventListener("click", function () { if (current) toggle(current); });

  $("mPlay").addEventListener("click", function () {
    var item = current;
    if (!item) return;
    if (item.locked) {
      toast(item.title + " unlocks on " + item.unlockLabel);
      return;
    }
    closeModal();
    var cw = [];
    try { cw = JSON.parse(localStorage.getItem("continueWatching")) || []; } catch (e) {}
    var sv = cw.find(function (x) { return (item.id && x.videoId === item.id) || x.title === item.title; });
    try {
      parent.NFPlay({
        videoId: item.id,
        title: item.title,
        sub: item.category,
        bg: item.poster,
        video: item.video || "",
        dur: item.time,
        total: item.minutes * 60,
        start: sv ? sv.sec : 0,
        key: item.contentType === "series_episode"
          ? (item.disciplineId + ":S" + item.seasonNumber + "E" + item.episodeNumber + ":" + item.id)
          : item.title
      });
    } catch (e) {
      toast('Playing "' + item.title + '"...');
    }
  });

  $("search").addEventListener("input", function (e) { state.q = e.target.value.trim(); render(); });
  $("sort").addEventListener("change", function (e) {
    state.sort = e.target.value;
    if (state.sort === "rand") movies.forEach(function (m) { m.randSeed = Math.random(); });
    render();
  });
  $("reshuffleBtn").addEventListener("click", function () {
    state.sort = "rand";
    $("sort").value = "rand";
    movies.forEach(function (m) { m.randSeed = Math.random(); });
    render();
    toast("Shuffled — Category pivot kept on every card");
  });

  window.clearFilters = function () {
    state.genre = 'All'; state.q = ''; state.sort = 'cat';
    $('search').value = ''; $('sort').value = 'cat';
    document.querySelectorAll('.chip').forEach(function (c, i) {
      c.classList.toggle('on', i === 0);
      c.setAttribute('aria-pressed', String(i === 0));
    });
    render();
  };

  render();
  syncList();
</script>
</body>
</html>
`,

  /* ==========================================================================
     3. SERIES PAGE TEMPLATE (ADMIN SERIES & ORDERED EPISODES Ep 1, 2, 3...)
     ========================================================================== */
  series: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Series</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Poppins:wght@400;500;600;800" rel="stylesheet">
<style>
:root{--primary-azure:#007FFF;--primary-hover:#1EA0FF;--primary-vivid:#33B5FF;--bg-deep-dark:#03080E;--bg-card-dark:#071225;--text-primary:#FFFFFF;--ink:#03080E;--line:rgba(255,255,255,.12);--text:#FFFFFF;--mute:#8DA2BD;--red:#007FFF;--gold:#33B5FF;--serif:"Cormorant Garamond",Georgia,serif;--sans:"Poppins",system-ui,sans-serif;color-scheme:dark}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:var(--ink);color:var(--text);font:400 .95rem/1.7 var(--sans);overflow-x:hidden}

.hero{position:relative;min-height:92vh;padding:36px clamp(20px, 3vw, 42px) 52px;display:flex;flex-direction:column;background:var(--bg)}
.hero::before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(3,8,14,.92),rgba(3,8,14,.4) 62%,transparent),linear-gradient(0deg,var(--ink),transparent 38%)}
.info{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;justify-content:center;gap:1.2rem;max-width:min(680px,100%);padding:4vh 0 3vh;transition:opacity .28s,transform .28s}
.hero.swap .info,.hero.swap .eps{opacity:0;transform:translateY(10px)}
h1{font:600 clamp(2.8rem,7vw,5.4rem)/.96 var(--serif);letter-spacing:-.02em;text-wrap:balance}
.meta{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1.2rem;color:var(--mute);font-size:.88rem}
.chip{color:var(--gold);border:1px solid var(--gold);border-radius:4px;padding:1px 9px;font-weight:600}
.desc{max-width:56ch;color:#DCE9F7}
.btns{display:flex;gap:.9rem;flex-wrap:wrap}
.btn{font:600 .88rem var(--sans);padding:13px 26px;border-radius:6px;border:1px solid var(--line);background:rgba(255,255,255,.08);color:var(--text);cursor:pointer;backdrop-filter:blur(8px);transition:background .2s,border-color .2s}
.btn:hover,.btn:focus-visible{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.4);outline:none}
.btn.play{background:var(--red);border-color:var(--red)}
.btn.in{border-color:var(--gold);color:var(--gold)}

.eps{position:relative;z-index:2;transition:opacity .28s,transform .28s}
.eps h2{font:600 1.5rem var(--serif);margin-bottom:.9rem}
.er{display:flex;gap:1rem;overflow-x:auto;padding:4px 2px 10px;scrollbar-width:thin;scrollbar-color:#444 transparent}
.ep{flex:0 0 clamp(210px,20vw,270px);text-align:left;background:rgba(7,18,37,.78);backdrop-filter:blur(10px);border:1px solid var(--line);border-radius:10px;color:var(--text);font:inherit;cursor:pointer;overflow:hidden;transition:border-color .2s,transform .2s}
.ep:hover,.ep:focus-visible{border-color:var(--gold);transform:translateY(-3px);outline:none}
.ep i{display:block;aspect-ratio:16/9;position:relative}
.ep em{position:absolute;left:0;bottom:0;height:4px;width:0;background:var(--red)}
.ep-badge{position:absolute;top:8px;left:8px;padding:2px 8px;border-radius:5px;background:rgba(3,8,14,.82);border:1px solid rgba(51,181,255,.4);font-size:.7rem;font-weight:700;color:#8fd4ff}
.ep-soon{position:absolute;top:8px;right:8px;padding:2px 8px;border-radius:5px;background:rgba(28,18,4,.88);border:1px solid rgba(251,191,36,.5);font-size:.68rem;font-weight:700;color:#fcd34d}
.ep b{display:block;padding:10px 12px 2px;font-weight:600;font-size:.9rem;line-height:1.3}
.ep small{display:block;padding:0 12px 10px;color:var(--mute);font-size:.76rem}

.lib{padding:48px clamp(20px, 3vw, 42px) 96px}
.lh{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;margin-bottom:1.8rem}
.lh h2{font:600 2.3rem/1 var(--serif)}
.fs{display:flex;gap:.5rem;flex-wrap:wrap}
.f{font:500 .82rem var(--sans);color:var(--mute);background:none;border:1px solid var(--line);border-radius:999px;padding:7px 16px;cursor:pointer;transition:color .2s,border-color .2s}
.f:hover,.f:focus-visible{color:var(--text);border-color:rgba(255,255,255,.35);outline:none}
.f.on{color:var(--ink);background:var(--text);border-color:var(--text)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:1.8rem 1.2rem}
.c{background:none;border:0;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.c span{display:block;aspect-ratio:16/10;border-radius:10px;border:1px solid var(--line);position:relative;overflow:hidden;transition:transform .25s,border-color .25s}
.c b{position:absolute;left:14px;right:14px;bottom:12px;font:600 1.5rem/1.08 var(--serif);text-shadow:0 2px 12px rgba(0,0,0,.75)}
.c:hover span,.c:focus-visible span{transform:translateY(-4px);border-color:var(--gold)}
.c.cur span{border-color:var(--red)}
.c small{display:block;margin-top:.6rem;color:var(--mute);font-size:.8rem}

.empty-box{margin:2rem 0;padding:28px;border-radius:16px;border:1px dashed rgba(51,181,255,.3);background:rgba(7,18,37,.55);color:#9bb6d4}
.toast{position:fixed;bottom:24px;left:50%;transform:translate(-50%,40px);background:#071225;border:1px solid var(--line);padding:12px 22px;border-radius:999px;font-size:.88rem;opacity:0;transition:all .3s;z-index:20}
.toast.show{opacity:1;transform:translate(-50%,0)}
@media(max-width:800px){.hero{padding:24px 5vw 40px}.lib{padding:40px 5vw 72px}}
</style>
</head>
<body>
<header class="hero" id="hero">
  <section class="info">
    <h1 id="t">Series</h1>
    <div class="meta" id="m"></div>
    <p class="desc" id="d"></p>
    <div class="btns"><button class="btn play" id="pb">Play S1 E1</button><button class="btn" id="lb" aria-pressed="false">+ My List</button></div>
  </section>
  <section class="eps"><h2 id="epsHeading">Episodes</h2><div class="er" id="er"></div></section>
</header>

<section class="lib">
  <div class="lh"><h2>All series</h2><div class="fs" id="fs"></div></div>
  <div class="grid" id="g"></div>
</section>
<div class="toast" id="toast" role="status"></div>

<script>
  var getCatalogueData = function () {
    try {
      return {
        disciplines: JSON.parse(localStorage.getItem('continuum.catalogue.disciplines') || '[]'),
        videos: JSON.parse(localStorage.getItem('continuum.catalogue.videos') || '[]')
      };
    } catch (e) {
      return { disciplines: [], videos: [] };
    }
  };

  var resolveMediaUrl = function (url) {
    if (!url) return '';
    return /^(https?:)?\\/\\/|^data:|^blob:|^\\//i.test(url) ? url : '/' + url.replace(/^(\\.\\.?\\/)+/, '');
  };

  var isLocked = function (v) {
    if (!v || !v.coming_soon) return false;
    if (!v.release_at) return true;
    var ts = new Date(v.release_at).getTime();
    return isNaN(ts) ? true : ts > Date.now();
  };

  var fmtUnlock = function (releaseAt) {
    if (!releaseAt) return 'Soon';
    var d = new Date(releaseAt);
    if (isNaN(d.getTime())) return String(releaseAt);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };

  var data = getCatalogueData();
  var seriesDisciplines = data.disciplines;
  var seriesVideos = data.videos;

  var S = seriesDisciplines.map(function (d) {
    var attached = seriesVideos.filter(function (v) { return (v.series_id || v.discipline_id) === d.id; });
    var onlyEpisodes = attached.filter(function (v) { return v.content_type === 'series_episode'; });
    var ordered = (onlyEpisodes.length ? onlyEpisodes : attached).slice().sort(function (a, b) {
      var sa = Number(a.season_number) || 1;
      var sb = Number(b.season_number) || 1;
      if (sa !== sb) return sa - sb;
      var ea = Number(a.episode_number) || Number(a.sort_order) || 999;
      var eb = Number(b.episode_number) || Number(b.sort_order) || 999;
      return ea - eb;
    });
    var hue = String(d.title || 'Series').split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) % 360; }, 7);
    return {
      id: d.id,
      t: d.title || d.name || 'Untitled Series',
      g: d.goal || 'Series Track',
      h: hue,
      d: d.blurb || 'Structured series episodes managed by Admin Studio.',
      episodes: ordered.map(function (ep, idx) {
        return {
          id: ep.id,
          title: ep.title,
          season: Number(ep.season_number) || 1,
          epNum: Number(ep.episode_number) || (idx + 1),
          minutes: Number(ep.minutes) || 30,
          video: resolveMediaUrl(ep.video_url),
          thumb: resolveMediaUrl(ep.thumbnail_url || ep.poster_url),
          locked: isLocked(ep),
          unlockLabel: fmtUnlock(ep.release_at)
        };
      })
    };
  });

  var $ = function (id) { return document.getElementById(id); };
  var bg = function (h) { return 'radial-gradient(circle at 72% 28%,hsla(' + h + ',70%,55%,.42),transparent 50%),linear-gradient(125deg,hsl(' + h + ',42%,20%),hsl(' + ((h + 25) % 360) + ',38%,9%) 60%,#03080E)'; };
  var tile = function (h, thumb) {
    var grad = 'linear-gradient(160deg,hsl(' + h + ',50%,38%),hsl(' + ((h + 30) % 360) + ',55%,8%))';
    return thumb ? 'linear-gradient(180deg,rgba(3,8,14,.15) 0%,rgba(3,8,14,.84) 100%),url("' + thumb + '") center/cover' : grad;
  };

  var cur = 0, filter = "All", list = [];
  try { list = JSON.parse(localStorage.getItem("seriesList")) || []; } catch (e) {}
  var save = function () {
    try { localStorage.setItem("seriesList", JSON.stringify(list)); } catch (e) {}
    try { parent.ContinuumActivity && parent.ContinuumActivity.sync(); } catch (e) {}
  };
  var tt;
  var toast = function (m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, 2400); };

  function readCW() {
    try { return JSON.parse(localStorage.getItem("continueWatching")) || []; } catch (e) { return []; }
  }

  function epKey(s, ep) {
    return s.id + ":S" + ep.season + "E" + ep.epNum + ":" + ep.id;
  }

  function epOpts(s, k) {
    var ep = s.episodes[k];
    if (!ep) return null;
    var nextUnlocked = null;
    for (var j = k + 1; j < s.episodes.length; j++) {
      if (!s.episodes[j].locked) { nextUnlocked = epOpts(s, j); break; }
    }
    var keyVal = epKey(s, ep);
    var cwEntry = readCW().find(function (x) { return x.title === keyVal || (ep.id && x.videoId === ep.id); });
    return {
      videoId: ep.id,
      title: s.t + " \u00B7 " + ep.title,
      sub: "S" + ep.season + ":E" + ep.epNum + " \u201C" + ep.title + "\u201D",
      bg: tile(s.h, ep.thumb),
      video: ep.video || "",
      total: ep.minutes * 60,
      dur: ep.minutes + " min",
      start: cwEntry ? cwEntry.sec : 0,
      key: keyVal,
      next: nextUnlocked,
      onClose: function () { render(cur); }
    };
  }

  function playEpisode(s, k) {
    var ep = s.episodes[k];
    if (!ep) { toast("No episodes uploaded to this series yet."); return; }
    if (ep.locked) { toast("Ep " + ep.epNum + " unlocks on " + ep.unlockLabel); return; }
    try { parent.NFPlay(epOpts(s, k)); } catch (e) { toast("Playing Ep " + ep.epNum); }
  }

  function listBtn() {
    if (!S.length) return;
    var on = list.includes(S[cur].t), b = $("lb");
    b.textContent = on ? "\u2713 In My List" : "+ My List";
    b.classList.toggle("in", on);
    b.setAttribute("aria-pressed", String(on));
  }

  function render(i) {
    if (!S.length) {
      $("hero").style.setProperty("--bg", bg(210));
      $("t").textContent = "No Series Yet";
      $("d").textContent = "Create a Category / Series in Admin Studio and add episodes (Ep 1, Ep 2, Ep 3...) to show them here.";
      $("m").innerHTML = "";
      $("pb").disabled = true;
      $("lb").disabled = true;
      $("er").innerHTML = '<div class="empty-box">No series or episodes uploaded yet.</div>';
      return;
    }

    cur = Math.max(0, Math.min(S.length - 1, i));
    var s = S[cur];
    $("hero").style.setProperty("--bg", bg(s.h));
    $("t").textContent = s.t;
    $("d").textContent = s.d;
    $("m").innerHTML = "<span class='chip'></span><span></span><span></span>";
    $("m").children[0].textContent = s.g;
    $("m").children[1].textContent = s.episodes.length + (s.episodes.length === 1 ? " Episode" : " Episodes");
    $("m").children[2].textContent = "Series";

    var firstPlayableIdx = s.episodes.findIndex(function (ep) { return !ep.locked; });
    $("pb").disabled = !s.episodes.length;
    $("pb").textContent = s.episodes.length
      ? ("Play S" + s.episodes[Math.max(0, firstPlayableIdx)].season + " E" + s.episodes[Math.max(0, firstPlayableIdx)].epNum)
      : "No Episodes Yet";

    var r = $("er");
    r.innerHTML = "";
    var cwList = readCW();
    if (!s.episodes.length) {
      r.innerHTML = '<div class="empty-box">No episodes uploaded under "' + s.t + '" yet. Use "+ Ep 1" in Admin Studio Series.</div>';
    } else {
      s.episodes.forEach(function (ep, k) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ep";
        b.innerHTML = '<i><span class="ep-badge"></span>' + (ep.locked ? '<span class="ep-soon"></span>' : '') + '<em></em></i><b></b><small></small>';
        b.firstChild.style.background = tile((s.h + k * 14) % 360, ep.thumb);
        b.querySelector(".ep-badge").textContent = "S" + ep.season + ":E" + ep.epNum;
        if (ep.locked) b.querySelector(".ep-soon").textContent = "Coming " + ep.unlockLabel;

        var keyVal = epKey(s, ep);
        var sv = cwList.find(function (x) { return x.title === keyVal || (ep.id && x.videoId === ep.id); });
        if (sv && sv.total > 0) {
          b.querySelector("em").style.width = Math.min(100, Math.round((sv.sec / sv.total) * 100)) + "%";
        }
        b.querySelector("b").textContent = "Ep " + ep.epNum + ". " + ep.title;
        b.querySelector("small").textContent = ep.minutes + " min" + (ep.locked ? " \u00B7 Locked" : (sv ? " \u00B7 Resume" : ""));
        b.onclick = function () { playEpisode(s, k); };
        r.appendChild(b);
      });
    }

    document.title = s.t + " \u2013 Series";
    document.querySelectorAll(".c").forEach(function (c) { c.classList.toggle("cur", +c.dataset.i === cur); });
    listBtn();
  }

  function go(i) {
    if (i === cur) return;
    var h = $("hero");
    h.classList.add("swap");
    setTimeout(function () { render(i); h.classList.remove("swap"); }, 260);
  }

  function grid() {
    var g = $("g");
    g.innerHTML = "";
    if (!S.length) {
      g.innerHTML = '<div class="empty-box">No series available yet.</div>';
      return;
    }
    S.forEach(function (s, i) {
      if (filter !== "All" && s.g !== filter) return;
      var c = document.createElement("button");
      c.type = "button";
      c.className = "c" + (i === cur ? " cur" : "");
      c.dataset.i = i;
      c.innerHTML = "<span><b></b></span><small></small>";
      c.firstChild.style.background = tile(s.h, s.episodes[0] && s.episodes[0].thumb);
      c.querySelector("b").textContent = s.t;
      c.querySelector("small").textContent = s.g + " \u00B7 " + s.episodes.length + (s.episodes.length === 1 ? " episode" : " episodes");
      c.onclick = function () { go(i); scrollTo({ top: 0, behavior: "smooth" }); };
      g.appendChild(c);
    });
  }

  ["All"].concat(Array.from(new Set(S.map(function (s) { return s.g; })))).forEach(function (n) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "f" + (n === "All" ? " on" : "");
    b.textContent = n;
    b.onclick = function () {
      filter = n;
      document.querySelectorAll(".f").forEach(function (x) { x.classList.toggle("on", x === b); });
      grid();
    };
    $("fs").appendChild(b);
  });

  $("pb").onclick = function () {
    if (!S.length) return;
    var s = S[cur];
    var idx = s.episodes.findIndex(function (ep) { return !ep.locked; });
    playEpisode(s, idx >= 0 ? idx : 0);
  };

  $("lb").onclick = function () {
    if (!S.length) return;
    var t = S[cur].t, i = list.indexOf(t);
    if (i >= 0) { list.splice(i, 1); toast("Removed from My List"); }
    else { list.push(t); toast("Added to My List"); }
    save(); listBtn();
  };

  window.refresh = function () { render(cur); };
  grid();
  render(0);
</script>
</body>
</html>
`,

  /* ==========================================================================
     4. LIBRARY PAGE TEMPLATE (WATCH HISTORY, CONTINUE WATCHING & COMPLETED)
     ========================================================================== */
  cartoons: `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Library</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Poppins:wght@400;500;600;800" rel="stylesheet">
<style>
:root{--primary-azure:#007FFF;--primary-hover:#1EA0FF;--primary-vivid:#33B5FF;--bg-deep-dark:#03080E;--bg-card-dark:#071225;--text-primary:#FFFFFF;--line:#10223F;--mute:#8DA2BD;--font:"Poppins",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg-deep-dark);color:#fff;font-family:var(--font);min-height:100vh;overflow-x:hidden}
.wrap{padding:48px clamp(20px, 3vw, 42px) 80px;max-width:1480px;margin:0 auto}
.head{display:flex;align-items:flex-end;justify-content:space-between;gap:1.5rem;flex-wrap:wrap}
.eyebrow{font-family:var(--font);letter-spacing:.22em;font-size:.74rem;font-weight:700;color:var(--primary-vivid);margin-bottom:.4rem}
h1{font-family:var(--display);font-weight:600;font-size:clamp(2.4rem,5vw,3.8rem);line-height:1}
.sub{margin-top:.5rem;color:var(--mute);font-size:.9rem}
.tools{display:flex;gap:.7rem;flex-wrap:wrap}
.search{display:flex;align-items:center;gap:.6rem;background:var(--bg-card-dark);border:1px solid var(--line);border-radius:999px;padding:0 16px;height:44px;min-width:min(260px,100%)}
.search:focus-within{border-color:var(--primary-azure)}
.search svg{width:18px;height:18px;fill:none;stroke:var(--mute);stroke-width:2;stroke-linecap:round}
.search input{flex:1;background:none;border:0;outline:none;color:#fff;font:400 .9rem var(--font);min-width:0}
select{height:44px;background:var(--bg-card-dark);color:#fff;border:1px solid var(--line);border-radius:999px;padding:0 16px;font:500 .85rem var(--font);cursor:pointer}
.filters{display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin:1.5rem 0}
.seg{display:inline-flex;background:var(--bg-card-dark);border:1px solid var(--line);border-radius:999px;padding:4px}
.seg button,.chip{border:0;background:none;color:var(--mute);font:500 .82rem var(--font);padding:8px 16px;border-radius:999px;cursor:pointer;transition:background .2s,color .2s}
.seg button:hover,.chip:hover{color:#fff}
.seg button.on{background:var(--primary-azure);color:#fff}
.chips{display:flex;gap:.5rem;flex-wrap:wrap}
.chip{border:1px solid var(--line);background:var(--bg-card-dark)}
.chip.on{border-color:var(--primary-vivid);color:#fff;background:rgba(51,181,255,.14)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:1.7rem 1.2rem}
.item{position:relative;animation:rise .4s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(14px)}}
.card{display:block;width:100%;text-align:left;background:none;border:0;color:#fff;cursor:pointer;font-family:var(--font)}
.poster{position:relative;display:block;aspect-ratio:16/10;border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 26px rgba(0,0,0,.5);transition:transform .25s,border-color .25s}
.card:hover .poster,.card:focus-visible .poster{transform:translateY(-6px);border-color:var(--primary-vivid)}
.bd{position:absolute;z-index:2;font:600 .7rem var(--font);padding:3px 8px;border-radius:6px;font-style:normal;background:rgba(3,8,14,.82);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(6px)}
.cat-bd{left:8px;top:8px;color:#8fd4ff;border-color:rgba(51,181,255,.4)}
.typ{left:8px;bottom:10px;color:#fff}
.bd.ok{right:8px;bottom:10px;left:auto;color:#6ee7b7;border-color:rgba(52,211,153,.42)}
.nm{display:block;margin-top:.75rem;font-weight:600;font-size:.95rem;line-height:1.25}
.mt{display:block;margin-top:.2rem;color:var(--mute);font-size:.78rem}
.add{position:absolute;right:8px;top:8px;z-index:3;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(3,8,14,.78);color:#fff;font-size:1.1rem;line-height:1;cursor:pointer;opacity:0;transition:opacity .2s,background .2s}
.item:hover .add,.add:focus-visible,.add.in{opacity:1}
.add:hover,.add.in{background:var(--primary-azure);border-color:var(--primary-azure)}
.none{text-align:center;color:var(--mute);padding:3.5rem 1rem;border:1px dashed rgba(51,181,255,.26);border-radius:14px;background:rgba(7,18,37,.45)}
.tabs{display:flex;gap:.7rem;overflow-x:auto;padding:8px 2px 10px;margin:1.3rem 0 0;scrollbar-width:none}.tabs::-webkit-scrollbar{display:none}
.tab{flex:none;display:inline-flex;align-items:center;gap:.65rem;height:48px;padding:0 18px;border-radius:14px;border:1px solid #14233b;background:#0b1626;color:#dce9f7;font:600 .88rem var(--font);cursor:pointer;transition:border-color .2s,background .2s}
.tab svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.tab .n{min-width:26px;height:22px;padding:0 8px;border-radius:999px;background:#16263d;font-size:.76rem;display:grid;place-items:center}
.tab.on{background:var(--primary-vivid);border-color:#8fd8ff;color:#03080E}
.tab.on .n{background:rgba(3,8,14,.25);color:#03080E}
.pg{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(255,255,255,.3);z-index:2}.pg b{display:block;height:100%;background:var(--primary-azure)}
.toast{position:fixed;bottom:26px;left:50%;transform:translate(-50%,40px);background:#10223F;border:1px solid #1d3a63;padding:12px 22px;border-radius:999px;font-size:.85rem;opacity:0;transition:all .3s;z-index:90}
.toast.show{opacity:1;transform:translate(-50%,0)}
@media(max-width:760px){.grid{grid-template-columns:1fr}}
</style></head>
<body>
<main class="wrap">
  <header class="head">
    <div>
      <p class="eyebrow">PERSONAL WATCH LIBRARY</p>
      <h1>Library</h1>
      <p class="sub"><span id="count"></span> &middot; Watch History, Continue Watching &amp; Completed</p>
    </div>
    <div class="tools">
      <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="q" type="search" placeholder="Search library..." aria-label="Search library"></label>
      <select id="sort" aria-label="Sort"><option value="recent">Most Recent</option><option value="az">A to Z</option><option value="top">Top Rated</option></select>
    </div>
  </header>
  <nav class="tabs" id="tabs" role="tablist" aria-label="Library sections"></nav>
  <div class="filters"><div class="seg" id="seg" role="group" aria-label="Type"></div><div class="chips" id="chips" role="group" aria-label="Category"></div></div>
  <section class="grid" id="grid" aria-live="polite"></section>
  <p class="none" id="none" hidden></p>
</main>
<div class="toast" id="toast" role="status"></div>

<script>
  var getCatalogueData = function () {
    try {
      return {
        categories: JSON.parse(localStorage.getItem('continuum.catalogue.categories') || '[]'),
        disciplines: JSON.parse(localStorage.getItem('continuum.catalogue.disciplines') || '[]'),
        videos: JSON.parse(localStorage.getItem('continuum.catalogue.videos') || '[]')
      };
    } catch (e) {
      return { categories: [], disciplines: [], videos: [] };
    }
  };

  var resolveMediaUrl = function (url) {
    if (!url) return '';
    return /^(https?:)?\\/\\/|^data:|^blob:|^\\//i.test(url) ? url : '/' + url.replace(/^(\\.\\.?\\/)+/, '');
  };

  var isLocked = function (v) {
    if (!v || !v.coming_soon) return false;
    if (!v.release_at) return true;
    var ts = new Date(v.release_at).getTime();
    return isNaN(ts) ? true : ts > Date.now();
  };

  var data = getCatalogueData();
  var libCategories = data.categories;
  var libDisciplines = data.disciplines;
  var libVideos = data.videos;

  var ITEMS = libVideos.map(function (video) {
    var catObj = libCategories.find(function (cc) { return cc.id === video.category_id || (!video.series_id && cc.id === video.discipline_id); });
    var d = libDisciplines.find(function (dd) { return dd.id === (video.series_id || video.discipline_id); });
    var catName = (catObj ? catObj.title : '') || video.discipline || video.category || (d ? d.title : '') || 'Masterclass';
    var hue = video.title.split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) % 360; }, 7);
    var thumb = (video.thumbnail_url || video.poster_url) ? resolveMediaUrl(video.thumbnail_url || video.poster_url) : '';
    var isEp = video.content_type === 'series_episode';
    return {
      id: video.id,
      t: video.title,
      cat: catName,
      type: isEp ? 'Series' : 'Movie',
      season: Number(video.season_number) || 1,
      epNum: Number(video.episode_number) || 1,
      disciplineId: video.series_id || video.discipline_id || '',
      len: (video.minutes || 30) + ' min',
      minutes: Number(video.minutes) || 30,
      r: Math.floor((Number(video.rating) || 90) / 20) || 4,
      speaker: video.speaker || 'Continuum Faculty',
      h: hue,
      poster: thumb
        ? 'linear-gradient(180deg,rgba(3,8,14,.16) 0%,rgba(3,8,14,.84) 100%),url("' + thumb + '") center/cover'
        : 'linear-gradient(160deg,hsl(' + hue + ',55%,40%),hsl(' + ((hue + 35) % 360) + ',58%,10%))',
      video: resolveMediaUrl(video.video_url),
      locked: isLocked(video)
    };
  });

  var $ = function (id) { return document.getElementById(id); };
  var KEY = "myList";
  var list = [];
  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  var saveList = function () {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    try {
      var byTitle = new Map(ITEMS.map(function (item) { return [String(item.t || '').trim().toLowerCase(), item.id]; }));
      var ids = list.map(function (t) { return byTitle.get(String(t || '').trim().toLowerCase()); }).filter(Boolean);
      localStorage.setItem("continuum.favorites", JSON.stringify(Array.from(new Set(ids))));
    } catch (e) {}
    try { parent.ContinuumActivity && parent.ContinuumActivity.sync(); } catch (e) {}
  };
  var norm = function (s) { return String(s || '').trim().toLowerCase(); };
  var hasSaved = function (t) { return list.some(function (x) { return norm(x) === norm(t); }); };
  var rl = function (k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  var tm = function (s) {
    s = Math.max(0, Math.floor(s));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0");
    return h ? h + ":" + String(m).padStart(2, "0") + ":" + x : m + ":" + x;
  };

  var st = { type: "All", genre: "All", q: "", sort: "recent", tab: "hist" };
  var U = { cwById: {}, doneIds: new Set(), histOrder: new Map() };

  function matchItemToEntry(item, entryTitle, entryId) {
    if (entryId && item.id === entryId) return true;
    var nt = norm(entryTitle);
    if (!nt) return false;
    if (nt === norm(item.t)) return true;
    if (item.id && nt.includes(":" + norm(item.id))) return true;
    return false;
  }

  function readU() {
    list = rl(KEY);
    var cwArr = rl("continueWatching");
    var doneArr = rl("completedTitles");
    var histArr = rl("watchHistory");
    var progMap = {};
    try { progMap = JSON.parse(localStorage.getItem("continuum.progress") || "{}"); } catch (e) {}

    U.cwById = {};
    U.doneIds = new Set();
    U.histOrder = new Map();

    ITEMS.forEach(function (it) {
      var cwMatch = cwArr.find(function (e) { return matchItemToEntry(it, e.displayTitle || e.title, e.videoId); });
      if (cwMatch) U.cwById[it.id] = cwMatch;

      var pEntry = progMap[it.id];
      if (pEntry && pEntry.completed) U.doneIds.add(it.id);
      if (doneArr.some(function (title) { return matchItemToEntry(it, title, null); })) {
        U.doneIds.add(it.id);
      }

      var idx = histArr.findIndex(function (title) { return matchItemToEntry(it, title, null); });
      if (idx >= 0 || U.cwById[it.id] || U.doneIds.has(it.id)) {
        U.histOrder.set(it.id, idx >= 0 ? idx : 999);
      }
    });
  }

  var tt;
  function toast(m) {
    var e = $("toast"); e.textContent = m; e.classList.add("show");
    clearTimeout(tt); tt = setTimeout(function () { e.classList.remove("show"); }, 2200);
  }

  function playItem(c) {
    if (c.locked) { toast(c.t + " is Coming Soon and still locked."); return; }
    var ce = U.cwById[c.id];
    var keyVal = c.type === "Series" ? (c.disciplineId + ":S" + c.season + "E" + c.epNum + ":" + c.id) : c.t;
    var subVal = c.type === "Series" ? ("S" + c.season + ":E" + c.epNum + " \u00B7 " + c.cat) : c.cat;
    try {
      parent.NFPlay({
        videoId: c.id,
        title: c.t,
        sub: subVal,
        bg: c.poster,
        video: c.video || "",
        total: c.minutes * 60,
        dur: c.len,
        start: ce ? ce.sec : 0,
        key: keyVal,
        onClose: refresh
      });
    } catch (e) {
      toast('Playing "' + c.t + '"...');
    }
  }

  var IC = {
    hist: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    cw: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
    done: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.5"/></svg>',
    saved: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
    all: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>'
  };

  var TABS = [
    ["hist", "Watch History", IC.hist, function (c) { return U.histOrder.has(c.id); }],
    ["cw", "Continue Watching", IC.cw, function (c) { return !!U.cwById[c.id]; }],
    ["done", "Completed", IC.done, function (c) { return U.doneIds.has(c.id); }],
    ["saved", "In My List", IC.saved, function (c) { return hasSaved(c.t); }],
    ["all", "Browse All", IC.all, function () { return true; }]
  ];

  var EMPTY = {
    hist: "Your watch history is empty. Watch any movie or episode and your watched & paused titles will be tracked here.",
    cw: "Nothing paused right now. Start a video and pause or close before finishing to resume it here.",
    done: "No completed videos yet. Finish watching a video to mark it Completed here.",
    saved: "No bookmarked titles yet. Use + My List on any video to queue what you want to watch.",
    all: "No videos uploaded in the catalogue yet."
  };

  function drawTabs() {
    var w = $("tabs");
    if (!w.children.length) {
      TABS.forEach(function (t) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "tab";
        b.innerHTML = t[2] + '<span class="l"></span><span class="n"></span>';
        b.querySelector(".l").textContent = t[1];
        b.onclick = function () { st.tab = t[0]; render(); };
        w.appendChild(b);
      });
    }
    Array.from(w.children).forEach(function (b, i) {
      var t = TABS[i];
      b.classList.toggle("on", st.tab === t[0]);
      b.querySelector(".n").textContent = ITEMS.filter(t[3]).length;
    });
  }

  function refresh() {
    readU();
    render();
  }
  window.refresh = refresh;
  window.refreshCW = refresh;

  [["All", "All"], ["Movie", "Movies"], ["Series", "Series Episodes"]].forEach(function (pair) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = pair[1];
    b.className = pair[0] === "All" ? "on" : "";
    b.onclick = function () {
      st.type = pair[0];
      Array.from($("seg").children).forEach(function (x) { x.classList.toggle("on", x === b); });
      render();
    };
    $("seg").appendChild(b);
  });

  ["All"].concat(Array.from(new Set(ITEMS.map(function (c) { return c.cat; }))).sort()).forEach(function (g) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (g === "All" ? " on" : "");
    b.textContent = g;
    b.onclick = function () {
      st.genre = g;
      Array.from($("chips").children).forEach(function (x) { x.classList.toggle("on", x === b); });
      render();
    };
    $("chips").appendChild(b);
  });

  $("q").oninput = function (e) { st.q = norm(e.target.value); render(); };
  $("sort").onchange = function (e) { st.sort = e.target.value; render(); };

  function toggleSaved(c) {
    var i = list.findIndex(function (x) { return norm(x) === norm(c.t); });
    if (i >= 0) { list.splice(i, 1); toast("Removed from My List"); }
    else { list.push(c.t); toast("Added to My List"); }
    saveList();
    render();
  }

  function render() {
    drawTabs();
    var tabDef = TABS.find(function (t) { return t[0] === st.tab; });
    var L = ITEMS.filter(function (c) {
      return tabDef[3](c) &&
        (st.type === "All" || c.type === st.type) &&
        (st.genre === "All" || c.cat === st.genre) &&
        (!st.q || (c.t + " " + c.cat + " " + c.speaker).toLowerCase().includes(st.q));
    });

    if (st.sort === "az") L.sort(function (a, b) { return a.t.localeCompare(b.t); });
    else if (st.sort === "top") L.sort(function (a, b) { return b.r - a.r; });
    else if (st.tab === "cw") L.sort(function (a, b) { return (U.cwById[b.id].at || 0) - (U.cwById[a.id].at || 0); });
    else if (st.tab === "hist") L.sort(function (a, b) { return (U.histOrder.get(a.id) ?? 999) - (U.histOrder.get(b.id) ?? 999); });

    var g = $("grid");
    g.innerHTML = "";
    L.forEach(function (c) {
      var it = document.createElement("div");
      it.className = "item";
      it.innerHTML = '<button class="card"><span class="poster"><i class="bd cat-bd"></i><i class="bd typ"></i></span><span class="nm"></span><span class="mt"></span></button><button class="add"></button>';
      var p = it.querySelector(".poster");
      p.style.background = c.poster;
      it.querySelector(".cat-bd").textContent = c.cat;
      it.querySelector(".typ").textContent = c.type === "Series" ? ("S" + c.season + ":E" + c.epNum) : "MOVIE";

      var ce = U.cwById[c.id];
      var isDone = U.doneIds.has(c.id);
      if (ce && ce.total > 0) {
        var pct = Math.min(98, Math.max(4, Math.round((ce.sec / ce.total) * 100)));
        p.insertAdjacentHTML("beforeend", '<i class="pg"><b style="width:' + pct + '%"></b></i>');
        it.querySelector(".mt").textContent = "Paused at " + tm(ce.sec) + " (" + pct + "%) \u00B7 Click to resume";
      } else if (isDone) {
        p.insertAdjacentHTML("beforeend", '<i class="bd ok">\u2713 Completed</i>');
        it.querySelector(".mt").textContent = "Finished \u00B7 " + c.len;
      } else {
        it.querySelector(".mt").textContent = c.cat + " \u00B7 " + c.len;
      }

      it.querySelector(".nm").textContent = c.t;
      it.querySelector(".card").onclick = function () { playItem(c); };
      var a = it.querySelector(".add");
      var saved = hasSaved(c.t);
      a.classList.toggle("in", saved);
      a.textContent = saved ? "\u2713" : "+";
      a.onclick = function (e) { e.stopPropagation(); toggleSaved(c); };
      g.appendChild(it);
    });

    $("none").hidden = !!L.length;
    $("none").textContent = EMPTY[st.tab] || "Nothing matches your filter.";
    $("count").textContent = L.length + (L.length === 1 ? " title" : " titles");
  }

  refresh();
</script>
</body></html>
`,

  /* ==========================================================================
     5. MY LIST PAGE TEMPLATE (DEDICATED WANT-TO-WATCH QUEUE)
     ========================================================================== */
  mylist: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>My list</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Poppins:wght@400;500;600;800" rel="stylesheet">
<style>
  :root{--primary-azure:#007FFF;--primary-hover:#1EA0FF;--primary-vivid:#33B5FF;--bg-deep-dark:#03080E;--bg-card-dark:#071225;--text-primary:#FFFFFF; --red:#007FFF; --font:"Poppins",system-ui,sans-serif; --display:"Cormorant Garamond",Georgia,serif; }
  * { box-sizing:border-box; margin:0; padding:0; }
  body { background:#000; color:#fff; font-family:var(--font); overflow-x:hidden; }

  .stage {
    position:relative; min-height:100vh; overflow:hidden;
    display:grid; grid-template-columns:minmax(300px,36%) 1fr; grid-template-rows:1fr auto;
    padding:0 0 4vh clamp(20px, 3vw, 42px);
  }
  .backdrop {
    position:absolute; top:0; right:0; width:66%; height:82%;
    background:var(--bg); transition:opacity .45s ease;
    -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 40%);
            mask-image:linear-gradient(90deg,transparent 0,#000 40%);
  }
  .backdrop::after { content:""; position:absolute; inset:auto 0 0 0; height:40%; background:linear-gradient(180deg,transparent,#000); }
  .swap .backdrop { opacity:0; }

  .info { position:relative; z-index:2; grid-column:1; grid-row:1; align-self:start; padding-top:12vh; transition:opacity .35s ease, transform .35s ease; }
  .swap .info { opacity:0; transform:translateY(10px); }
  .title { font-family:var(--display); font-weight:600; font-size:clamp(2.4rem,5vw,4.5rem); line-height:1.02; text-shadow:0 4px 20px rgba(0,0,0,.6); }
  .tag { font-family:var(--font); color:#33B5FF; letter-spacing:.18em; font-size:.76rem; font-weight:700; text-transform:uppercase; margin-bottom:.5rem; }
  .meta { display:flex; align-items:center; flex-wrap:wrap; gap:1rem; margin:1.3rem 0 1.4rem; font-size:.84rem; font-weight:500; color:#9ec2e6; }
  .stars { display:flex; gap:3px; }
  .stars svg { width:15px; height:15px; fill:var(--red); }
  .stars svg.off { fill:#0F2A4D; }
  .desc { font-size:.9rem; line-height:1.65; max-width:46ch; color:#e8e8e8; }

  .actions { display:flex; margin-top:2rem; }
  .btn { border:0; color:#fff; font:600 .84rem var(--font); cursor:pointer; padding:14px 28px; transition:filter .2s ease; }
  .btn:hover, .btn:focus-visible { filter:brightness(1.18); outline:none; }
  .play { background:var(--red); border-radius:6px 0 0 6px; min-width:140px; }
  .btn.remove { background:#3a4859; border-radius:0 6px 6px 0; min-width:120px; }

  .carousel { position:relative; z-index:2; grid-column:2; grid-row:1; align-self:end; height:clamp(200px,25vw,290px); margin-bottom:3vh; overflow:hidden; }
  .strip { display:flex; align-items:center; gap:1.3rem; height:100%; transition:transform .5s cubic-bezier(.3,.7,.2,1); }
  .card { position:relative; flex:none; overflow:hidden; border:2px solid rgba(255,255,255,.55); border-radius:14px; background:#111; cursor:pointer; padding:0; color:#fff; transition:width .4s, height .4s, border-color .3s, opacity .4s; }
  .card.active { border-color:#33B5FF; }
  .card span { position:absolute; left:0; right:0; bottom:14px; text-align:center; padding:0 10px; font-family:var(--display); font-weight:600; font-size:1.15rem; text-shadow:0 2px 10px rgba(0,0,0,.85); }
  .card.leaving { opacity:0; transform:scale(.85); width:0 !important; margin-right:-1.3rem; border-width:0; pointer-events:none; }

  .arrows { grid-column:2; grid-row:2; display:flex; justify-content:flex-end; gap:2rem; padding-right:clamp(20px, 3.5vw, 48px); position:relative; z-index:2; }
  .arrow { width:46px; height:46px; border-radius:50%; border:0; cursor:pointer; display:grid; place-items:center; background:#fff; color:var(--red); }
  .arrow.next { background:var(--red); color:#fff; }
  .arrow:disabled { opacity:.35; cursor:default; }

  .empty { position:absolute; inset:0; z-index:3; display:none; place-items:center; text-align:center; padding:0 8vw; }
  .stage.is-empty .empty { display:grid; }
  .stage.is-empty .info, .stage.is-empty .carousel, .stage.is-empty .arrows, .stage.is-empty .backdrop { visibility:hidden; }
  .stage.is-empty { background:radial-gradient(circle at 50% 42%,rgba(0,127,255,.14),transparent 55%); }
  .es { position:relative; width:min(520px,100%); padding:40px 32px; border-radius:22px; border:1px solid rgba(255,255,255,.1); background:linear-gradient(180deg,rgba(16,34,63,.6),rgba(7,18,37,.6)); backdrop-filter:blur(14px); display:flex; flex-direction:column; align-items:center; }
  .es h2 { margin:0; font:600 clamp(2rem,4vw,2.6rem)/1.05 var(--display); }
  .es p { margin:.8rem auto 0; max-width:38ch; color:#8DA2BD; font-size:.92rem; line-height:1.6; }
  .es-btns { display:flex; flex-wrap:wrap; gap:.7rem; justify-content:center; margin-top:1.6rem; }
  .browse { padding:11px 22px; border:0; border-radius:8px; background:#007FFF; color:#fff; font:600 .88rem var(--font); cursor:pointer; }
  .browse.ghost { background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.18); }

  .toast { position:fixed; bottom:24px; left:50%; transform:translate(-50%,40px); background:#071225; border:1px solid rgba(255,255,255,.15); padding:12px 22px; border-radius:999px; font-size:.85rem; opacity:0; transition:all .3s ease; z-index:20; }
  .toast.show { opacity:1; transform:translate(-50%,0); }
  @media (max-width:820px) {
    .stage { grid-template-columns:1fr; grid-template-rows:auto auto auto; padding:0 0 4vh 6vw; }
    .backdrop { width:100%; height:55%; opacity:.55; }
    .info { padding-top:8vh; padding-right:6vw; }
    .carousel { grid-column:1; grid-row:2; margin-top:2rem; height:210px; }
    .arrows { grid-column:1; grid-row:3; padding-right:6vw; }
  }
</style>
</head>
<body>

<main class="stage" id="stage">
  <div class="backdrop" id="backdrop"></div>
  <div class="empty"><div class="es"><h2>Your My List queue is empty</h2><p>Bookmark movies or series you want to watch later using “+ My List”. Your watched history &amp; paused videos live in Library.</p><div class="es-btns"><button class="browse" onclick="try{parent.location.hash='movies'}catch(e){}">Browse movies</button><button class="browse ghost" onclick="try{parent.location.hash='series'}catch(e){}">Explore series</button><button class="browse ghost" onclick="try{parent.location.hash='cartoons'}catch(e){}">Open Library</button></div></div></div>

  <section class="info">
    <p class="tag" id="tag"></p>
    <h1 class="title" id="title"></h1>
    <div class="meta">
      <span class="stars" id="stars" role="img"></span>
      <span id="meta"></span>
    </div>
    <p class="desc" id="desc"></p>
    <div class="actions">
      <button class="btn play" id="playBtn">Play</button>
      <button class="btn remove" id="listBtn">\u2212 Remove</button>
    </div>
  </section>

  <section class="carousel" aria-label="My List titles">
    <div class="strip" id="strip"></div>
  </section>

  <div class="arrows">
    <button class="arrow prev" id="prev" aria-label="Previous title">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>
    </button>
    <button class="arrow next" id="next" aria-label="Next title">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>
    </button>
  </div>
</main>

<div class="toast" id="toast"></div>

<script>
  var resolveMediaUrl = function (url) {
    if (!url) return '';
    return /^(https?:)?\\/\\/|^data:|^blob:|^\\//i.test(url) ? url : '/' + url.replace(/^(\\.\\.?\\/)+/, '');
  };

  var isLocked = function (v) {
    if (!v || !v.coming_soon) return false;
    if (!v.release_at) return true;
    var ts = new Date(v.release_at).getTime();
    return isNaN(ts) ? true : ts > Date.now();
  };

  var fmtUnlock = function (releaseAt) {
    if (!releaseAt) return 'Soon';
    var d = new Date(releaseAt);
    if (isNaN(d.getTime())) return String(releaseAt);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };

  var getCatalog = function () {
    try {
      var categories = JSON.parse(localStorage.getItem('continuum.catalogue.categories') || '[]');
      var disciplines = JSON.parse(localStorage.getItem('continuum.catalogue.disciplines') || '[]');
      var videos = JSON.parse(localStorage.getItem('continuum.catalogue.videos') || '[]');
      var videoItems = videos.map(function (video) {
        var catObj = categories.find(function (cc) { return cc.id === video.category_id || (!video.series_id && cc.id === video.discipline_id); });
        var d = disciplines.find(function (dd) { return dd.id === (video.series_id || video.discipline_id); });
        var catName = (catObj ? catObj.title : '') || video.discipline || video.category || (d ? d.title : '') || 'Masterclass';
        var hue = video.title.split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) % 360; }, 7);
        var thumbLandscape = resolveMediaUrl(video.thumbnail_url || video.poster_url);
        var thumbPortrait = resolveMediaUrl(video.poster_url || video.thumbnail_url);
        return {
          id: video.id,
          title: video.title,
          tag: 'Want to Watch \u00B7 ' + catName,
          genre: catName,
          time: (video.minutes || 30) + ' min',
          minutes: Number(video.minutes) || 30,
          rating: Math.floor((Number(video.rating) || 90) / 20) || 4,
          desc: video.summary || video.speaker || 'Saved in your My List queue.',
          poster: thumbPortrait
            ? 'linear-gradient(180deg,rgba(3,8,14,.18) 0%,rgba(3,8,14,.85) 100%),url("' + thumbPortrait + '") center/cover'
            : 'linear-gradient(160deg,hsl(' + hue + ',50%,38%),hsl(' + ((hue + 30) % 360) + ',55%,8%))',
          bg: thumbLandscape
            ? 'linear-gradient(90deg,rgba(3,8,14,.92) 0%,rgba(3,8,14,.45) 55%,rgba(3,8,14,.85) 100%),url("' + thumbLandscape + '") center/cover'
            : 'radial-gradient(circle at 60% 35%,hsla(' + hue + ',70%,55%,.7),transparent 55%),linear-gradient(135deg,hsl(' + hue + ',45%,18%),#050505)',
          video: resolveMediaUrl(video.video_url),
          locked: isLocked(video),
          unlockLabel: fmtUnlock(video.release_at)
        };
      });

      var seriesItems = disciplines.map(function (d) {
        var eps = videos.filter(function (v) { return (v.series_id || v.discipline_id) === d.id; })
          .sort(function (a, b) { return (Number(a.episode_number) || 999) - (Number(b.episode_number) || 999); });
        var first = eps[0];
        var hue = String(d.title || '').split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) % 360; }, 7);
        return {
          id: first ? first.id : d.id,
          title: d.title,
          tag: 'Saved Series \u00B7 ' + eps.length + ' episodes',
          genre: d.goal || 'Series',
          time: eps.length + ' episodes',
          minutes: first ? (Number(first.minutes) || 30) : 30,
          rating: 5,
          desc: d.blurb || 'Saved series in your My List queue.',
          poster: 'linear-gradient(160deg,hsl(' + hue + ',50%,38%),hsl(' + ((hue + 30) % 360) + ',55%,8%))',
          bg: 'radial-gradient(circle at 60% 35%,hsla(' + hue + ',70%,55%,.7),transparent 55%),linear-gradient(135deg,hsl(' + hue + ',45%,18%),#050505)',
          video: first ? resolveMediaUrl(first.video_url) : '',
          locked: first ? isLocked(first) : false,
          unlockLabel: first ? fmtUnlock(first.release_at) : ''
        };
      });

      return videoItems.concat(seriesItems);
    } catch (e) {
      return [];
    }
  };

  var catalog = getCatalog();
  var $ = function (id) { return document.getElementById(id); };
  var stage = $("stage"), strip = $("strip"), carousel = strip.parentElement;
  var norm = function (t) { return String(t || '').trim().toLowerCase(); };
  var KEYS = ["myList", "seriesList"];
  var rd = function (k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  var wr = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var byName = new Map(catalog.map(function (m) { return [norm(m.title), m]; }));
  var hueFn = function (t) { return String(t).split('').reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) % 360; }, 7); };

  function load() {
    var seen = new Set(), out = [];
    var byId = new Map(catalog.filter(function (m) { return m.id; }).map(function (m) { return [m.id, m]; }));
    rd("continuum.favorites").forEach(function (id) {
      var m = byId.get(id);
      if (!m) return;
      var n = norm(m.title);
      if (seen.has(n)) return;
      seen.add(n);
      out.push(m);
    });
    KEYS.forEach(function (k) {
      rd(k).forEach(function (t) {
        var n = norm(t);
        if (seen.has(n)) return;
        seen.add(n);
        var m = byName.get(n);
        if (!m) {
          var h = hueFn(String(t));
          m = {
            title: String(t), tag: "Want to Watch", genre: "", time: "", rating: 4, desc: "",
            bg: "radial-gradient(circle at 60% 35%,hsla(" + h + ",70%,55%,.7),transparent 55%),linear-gradient(135deg,hsl(" + h + ",45%,18%),#050505)",
            poster: "linear-gradient(160deg,hsl(" + h + ",50%,38%),hsl(" + ((h + 30) % 360) + ",55%,8%))"
          };
        }
        out.push(m);
      });
    });
    return out;
  }

  var movies = load(), active = 0, cards = [];
  var star = function (on) { return '<svg viewBox="0 0 24 24" class="' + (on ? "" : "off") + '"><path d="M12 2l3 7 7.5.6-5.7 4.9 1.8 7.3L12 17.8 5.4 21.8l1.8-7.3L1.5 9.6 9 9z"/></svg>'; };

  function build() {
    strip.innerHTML = "";
    movies.forEach(function (m, i) {
      var c = document.createElement("button");
      c.type = "button";
      c.className = "card";
      c.style.background = m.poster;
      c.setAttribute("aria-label", m.title);
      c.innerHTML = "<span></span>";
      c.firstChild.textContent = m.title;
      c.addEventListener("click", function () { select(cards.indexOf(c)); });
      strip.appendChild(c);
    });
    cards = Array.from(strip.children);
    stage.classList.toggle("is-empty", !movies.length);
    if (movies.length) { fill(); layout(); }
  }

  function layout() {
    var H = carousel.clientHeight * 0.92, gap = 20, cw = carousel.clientWidth;
    var sc = function (i) { return Math.max(0.45, Math.pow(0.82, Math.abs(i - active))); };
    var ws = cards.map(function (c, i) { return H * sc(i) * 2 / 3; });
    cards.forEach(function (c, i) {
      var d = Math.abs(i - active);
      c.style.height = (H * sc(i)) + "px";
      c.style.width = ws[i] + "px";
      c.style.filter = d === 0 ? "none" : "brightness(" + Math.max(0.4, 1 - 0.2 * d) + ")";
      c.classList.toggle("active", d === 0);
    });
    var total = ws.reduce(function (a, w) { return a + w; }, 0) + gap * Math.max(0, ws.length - 1);
    var before = 0; for (var i = 0; i < active; i++) before += ws[i] + gap;
    var tx = total <= cw ? (cw - total) / 2 : cw / 2 - (before + ws[active] / 2);
    strip.style.transform = "translateX(" + tx + "px)";
    $("prev").disabled = active <= 0;
    $("next").disabled = active >= movies.length - 1;
  }

  function fill() {
    var m = movies[active]; if (!m) return;
    $("backdrop").style.background = m.bg;
    $("tag").textContent = m.tag;
    $("title").textContent = m.title;
    $("desc").textContent = m.desc;
    $("meta").textContent = [m.genre, m.time, m.locked ? ("Unlocks " + m.unlockLabel) : ""].filter(Boolean).join(" \u00B7 ");
    $("stars").innerHTML = m.rating ? [1,2,3,4,5].map(function (n) { return star(n <= m.rating); }).join("") : "";
    $("playBtn").textContent = m.locked ? ("Locked until " + m.unlockLabel) : "Play";
    document.title = m.title + " \u2013 My list";
  }

  function select(i) {
    if (i === active || i < 0 || i >= movies.length) return;
    active = i; layout();
    stage.classList.add("swap");
    setTimeout(function () { fill(); stage.classList.remove("swap"); }, 260);
  }

  var t;
  function toast(msg) {
    var el = $("toast"); el.textContent = msg; el.classList.add("show");
    clearTimeout(t); t = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  var busy = false;
  $("listBtn").addEventListener("click", function () {
    var m = movies[active]; if (!m || busy) return;
    busy = true;
    var idx = active, el = cards[idx];
    KEYS.forEach(function (k) { wr(k, rd(k).filter(function (v) { return norm(v) !== norm(m.title); })); });
    if (m.id) {
      wr("continuum.favorites", rd("continuum.favorites").filter(function (id) { return id !== m.id; }));
    }
    try { parent.ContinuumActivity && parent.ContinuumActivity.sync(); } catch (e) {}
    el.classList.add("leaving");
    stage.classList.add("swap");
    toast("Removed from My List");
    setTimeout(function () {
      el.remove(); cards.splice(idx, 1);
      movies = load();
      if (!movies.length) { build(); busy = false; return; }
      active = Math.min(idx, movies.length - 1);
      layout(); fill();
      stage.classList.remove("swap");
      busy = false;
    }, 420);
  });

  $("playBtn").addEventListener("click", function () {
    var m = movies[active];
    if (!m) return;
    if (m.locked) { toast(m.title + " unlocks on " + m.unlockLabel); return; }
    var cw = [];
    try { cw = JSON.parse(localStorage.getItem("continueWatching")) || []; } catch (e) {}
    var sv = cw.find(function (x) { return (m.id && x.videoId === m.id) || x.title === m.title; });
    try {
      parent.NFPlay({
        videoId: m.id,
        title: m.title,
        sub: m.genre,
        bg: m.poster,
        video: m.video || "",
        total: (m.minutes || 30) * 60,
        dur: m.time,
        start: sv ? sv.sec : 0
      });
    } catch (e) {
      toast('Playing "' + m.title + '"...');
    }
  });

  $("prev").addEventListener("click", function () { select(active - 1); });
  $("next").addEventListener("click", function () { select(active + 1); });
  window.addEventListener("resize", layout);
  build();
</script>
</body>
</html>
`
};

Object.freeze(P);
window.P = P;
