// =============================================
// Reimagined for Rhythia — Exodus profile styles
// =============================================
// The profile view's CSS, kept apart from its logic in pages/profile.js. It loads right after that file and
// hangs on its mount function as RhythiaX.ExodusApp.css, where core/shell.js reads it into the shadow root.
// The Compare window's rules are in pages/compare.js, the rules every dialog shares in core/kit.js.

var RhythiaX = RhythiaX || {};

// The profile's own styles (the base comes from core/assets.js, the approved mockup).
RhythiaX.ExodusApp.css = `
.loading .hero-main{min-height:150px}
@keyframes exoEnter{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes exoFade{from{opacity:0}to{opacity:1}}
.hero.enter .banner{animation:exoFade .7s ease both}
.hero.enter .hero-main{animation:exoEnter .55s var(--ease) both}
.hero.enter .strip{animation:exoEnter .55s var(--ease) .07s both}
.hero.enter .hero-bar{animation:exoEnter .55s var(--ease) .14s both}
.loading .skeleton{animation-duration:1.4s}
@media (min-width:1001px){.intro{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
.intro.solo{grid-template-columns:minmax(0,1fr)}
.bio{font-size:16px;line-height:1.7;max-width:68ch}
.rtags{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 2px}
.rtag{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px 0 8px;border-radius:2px;font:650 12.5px/1 var(--font);letter-spacing:0;color:var(--text);background:rgba(var(--glass),.78);box-shadow:inset 0 0 0 1px var(--rule-2);backdrop-filter:blur(6px);text-shadow:none;transition:background-color .15s,transform .2s var(--ease)}
.rtag:hover{transform:translateY(-1px);background:rgba(var(--glass),.92)}
.rtag svg{color:var(--c)}
.rtag svg,.rtag img,.rtag .mask{width:15px;height:15px;flex:none;object-fit:contain}
.rtag .mask{display:block;background:var(--c);-webkit-mask:var(--m) no-repeat center/contain;mask:var(--m) no-repeat center/contain}
[data-theme="white"] .rtag{background:#fff}
.items{margin:0 0 22px}
.items-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;font-size:13px;font-weight:600;color:var(--muted)}
.items-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
.item{position:relative;display:flex;flex-direction:column;gap:2px;min-width:0;padding:0;border:0;background:none;text-align:left;color:inherit;font:inherit;cursor:pointer}
.item > a{display:flex;flex-direction:column;gap:2px;min-width:0}
.item .pv{display:grid;place-items:center;aspect-ratio:1;border-radius:4px;background:var(--panel-3) center/cover;box-shadow:inset 0 0 0 1px var(--line);transition:transform .2s var(--ease)}
.item:hover .pv{transform:translateY(-2px)}
.item .pv.none{color:var(--muted);font-size:26px}
.item .pv.none .ico{width:26px;height:26px}
.item .pv.cs{background:#08090b;padding:16%}
.item .pv.cs > span{display:grid;width:100%;gap:1px}
.item .it{margin-top:5px;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.item small{font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.item.add .pv{background:none;box-shadow:none;outline:1.5px dashed var(--line-2);outline-offset:-1.5px}
.item.add:hover .pv{outline-color:var(--accent);color:var(--accent)}
.item-x{position:absolute;top:6px;right:6px;width:26px;height:26px;opacity:0;background:rgba(var(--glass),.88);transition:opacity .15s}
.item:hover .item-x,.item-x:focus-visible{opacity:1}
@media (hover:none){.item-x{opacity:1}}
.pick-body{display:flex;flex-direction:column;gap:12px}
.pick-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pick-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:14px;max-height:52vh;overflow:auto;padding:2px}
.pick-grid .item[disabled]{opacity:.4;cursor:default}
@media (max-width:640px){.items-row{grid-template-columns:repeat(3,minmax(0,1fr))}}
.avatar.sup{border:5px solid transparent;animation:none}
.sup-ring{position:absolute;inset:-5px;border-radius:inherit;overflow:hidden}
.sup-ring::before{content:'';position:absolute;left:0;top:0;width:220%;height:220%;background:linear-gradient(135deg,#fbcfe8,#e879f9 30%,#f472b6 55%,#c084fc 80%,#fbcfe8)}
.sup-ring::after{content:'';position:absolute;inset:5px;border-radius:1px;background:var(--av) center/cover}
.sup-heart{position:absolute;left:-8px;bottom:-8px;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#2a0f22;box-shadow:0 0 0 3px var(--page),inset 0 0 0 1.5px #f472b6;transition:transform .2s var(--ease)}
.sup-heart:hover{transform:scale(1.08)}
.sup-heart img{width:17px;height:auto}
[data-theme="white"] .sup-heart{background:#fff}
.item.locked .pv img{width:28px;opacity:.85}
.item.locked .pv{outline-color:color-mix(in srgb,#f472b6 45%,transparent)}
@media (prefers-reduced-motion:reduce){.hero.enter .banner,.hero.enter .hero-main,.hero.enter .strip,.hero.enter .hero-bar{animation:none}}
.bio.md{white-space:normal}
.lede-link{color:var(--accent-2);font-weight:600;margin-left:4px;white-space:nowrap}
.lede-link:hover{text-decoration:underline;text-underline-offset:2px}
#rp.section{margin-top:40px;padding-top:0;border-top:0}
#rp.section::before{display:none}
.rpc .ln.w{stroke:var(--text-2);stroke-width:1.8;stroke-dasharray:5 4}
.rpc .hit{fill:transparent}
.rpc .hit:hover{fill:color-mix(in srgb,var(--accent) 12%,transparent)}
.rp-key{display:flex;gap:16px;font-size:13px;font-weight:600;color:var(--text-2)}
.rp-key span::before{content:"";display:inline-block;width:14px;height:0;margin-right:7px;vertical-align:middle;border-top:2.4px solid var(--accent)}
.rp-key .w::before{border-top:1.8px dashed var(--text-2)}
/* The bio is drawn by core/markdown.js; these keep it as compact as a profile's About needs. */
.bio.md p,.bio.md ul,.bio.md ol,.bio.md blockquote,.bio.md pre{margin:0 0 .75em}
.bio.md > :last-child{margin-bottom:0}
.bio.md ul,.bio.md ol{padding-left:22px}
.bio.md li{margin:2px 0}
.bio.md blockquote{padding:0 0 0 12px;border-left:0;box-shadow:inset 2px 0 0 var(--line-2);color:var(--text-2)}
.bio.md blockquote p{margin:0}
.bio.md h1,.bio.md h2,.bio.md h3,.bio.md h4{margin:.15em 0 .3em;scroll-margin-top:0}
.bio.md h1{font-size:1.35em;font-weight:750;line-height:1.3}
.bio.md h2{font-size:1.18em;font-weight:700}
.bio.md h3,.bio.md h4{font-size:1em;font-weight:700}
.bio code{font:500 .88em ui-monospace,Consolas,monospace;padding:1px 5px;border-radius:2px;background:var(--panel-3)}
.bio.md img{display:block;max-width:100%;max-height:260px;margin:10px 0;border-radius:5px}
.bio a{color:var(--accent-2);text-decoration:underline;text-underline-offset:2px}
.hero-main{grid-template-columns:120px minmax(0,1fr) auto}
.name-row{display:flex;align-items:center;gap:12px 16px;flex-wrap:wrap}
/* Buttons beside the name: a frosted plate, never see-through over the banner. They sit on the middle of the name's letters as drawn (pages/profile.js alignName, --name-mid). */
.name-row > .btn:not(.primary){background:rgba(var(--glass),.78);-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);box-shadow:inset 0 0 0 1px rgba(var(--ink),.12)}
.name-row > .btn:not(.primary):not(:disabled):hover{background:rgba(var(--glass),.92);box-shadow:inset 0 0 0 1px rgba(var(--ink),.2)}
.name-row > .btn,.name .prev-btn{position:relative;top:var(--name-mid,0px)}
.btn.mini{height:32px;padding:0 12px;gap:6px;font-size:13px}
.btn.mini .ico{width:15px;height:15px}
.rtags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:12px 0 2px}
.rtag{height:28px}
.rtag.ev{justify-content:center;width:34px;padding:0;color:var(--text-2)}
.rtag.ev img,.rtag.ev svg{width:20px;height:20px}
/* Rhythia draws its badge icons white, for a dark plate: in White each icon gets a thin dark outline. */
[data-theme="white"] .rtag.ev img{filter:drop-shadow(0 0 .7px #0f172a) drop-shadow(0 0 .7px #0f172a)}
.rtag.sup{background:linear-gradient(110deg,rgba(244,114,182,.16) 35%,rgba(255,255,255,.2) 50%,rgba(244,114,182,.16) 65%) 0 0/260% 100%,rgba(var(--glass),.78);animation:supShine 5s ease-in-out infinite}
@keyframes supShine{0%,55%{background-position:100% 0,0 0}100%{background-position:-60% 0,0 0}}
.ranks-wrap{display:flex;flex-direction:column;align-items:stretch;gap:10px}
/* On wide screens the rank box is as tall as the avatar, so its top and bottom line up with the avatar's. */
@media (min-width:1001px){.ranks-wrap{align-self:stretch}.ranks-wrap > .ranks{flex:1}}
/* The game mode heads the rank box as a row of tabs; the figures it switches read left to right under it. */
.ranks{grid-template-rows:auto 1fr;padding:0;text-align:left}
.ranks > .ranks-modes{grid-row:1;grid-column:1/-1;display:flex;gap:18px;height:34px;padding:0 18px;border-bottom:var(--rule-w) solid var(--line-2)}
.ranks > .ranks-modes + div{border-left:0}
.ranks-modes button{padding:0;border:0;background:none;color:var(--muted);font:inherit;font-size:12.5px;font-weight:650;cursor:pointer;transition:color .2s,box-shadow .2s}
.ranks-modes button:hover{color:var(--text-2)}
.ranks-modes button[aria-pressed="true"]{color:var(--text);box-shadow:inset 0 -2px 0 var(--accent)}
/* Compare ends the tab row, drawn like the tabs (no box of its own). */
.ranks > .rk-cmp{grid-row:1;grid-column:-2;justify-self:end;align-self:stretch;position:relative;z-index:1;display:flex;align-items:center;gap:6px;height:auto;margin-right:18px;padding:0;border:0;border-radius:0;background:none;box-shadow:none;color:var(--muted);font:inherit;font-size:12.5px;font-weight:650;cursor:pointer;transition:color .2s}
.ranks > .rk-cmp:hover{background:none;color:var(--text)}
.ranks > .rk-cmp .ico{width:14px;height:14px}
[data-variant="lines"] .ranks > .rk-cmp{margin-right:0}
.ranks strong{justify-content:flex-start;font-variant-numeric:tabular-nums;font-weight:700;letter-spacing:-.01em}
.ranks .rp strong{min-width:9ch}
/* A little smaller on wide screens, so a long line of facts under the name keeps Compare on it. */
@media (min-width:1001px){.ranks strong{font-size:26px}.ranks .rp strong{min-width:8ch}}
/* Lines draws no box: rules above, under the tabs and below, the figures flush with them. */
[data-variant="lines"] .ranks > .ranks-modes{padding:0;border-bottom-color:var(--rule)}
[data-variant="lines"] .ranks > div{border-left-color:var(--rule)}
[data-variant="lines"] .ranks > .ranks-modes + div{padding-left:0}
[data-variant="lines"] .ranks > div:last-child{padding-right:0}
/* Each number sits over a hidden copy of it in every mode (.rk-sz), so the box is as wide as the widest. */
.ranks > div:not(.ranks-modes){display:grid;align-content:center;padding:12px 22px 14px}
.ranks > div > strong{grid-row:2;grid-column:1}
.rk-sz{grid-row:2;grid-column:1;display:flex;flex-direction:column;height:0;overflow:hidden;visibility:hidden}
.ranks .rk-sz strong{margin-top:0}
/* The country rank opens that country's leaderboard. */
.rk-ct{position:relative}
.rk-ct > :not(.rk-go){position:relative;pointer-events:none}
.rk-go{position:absolute;inset:0;transition:background-color .15s}
.rk-go:hover,.rk-go:focus-visible{background:rgba(var(--ink),.06)}
.rk-ct:hover .cap{color:var(--accent-2)}
.friends-btn{display:inline-flex;align-items:center;gap:7px;padding:0;border:0;background:none;color:inherit;font:inherit;text-shadow:inherit;cursor:pointer;border-radius:3px}
.friends-btn:hover{color:var(--text);text-decoration:underline;text-underline-offset:3px}
.friends-btn:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
#pick.fr-dlg{width:min(520px,calc(100vw - 32px))}
.fr-list{display:flex;flex-direction:column;gap:2px}
.fr-sum{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:14px;color:var(--text-2)}
/* Achievements in Rhythia's groups (pages/profile.js achGroups). */
.ach-group + .ach-group{margin-top:28px}
.ach-group h3{display:flex;align-items:baseline;gap:10px;margin:0 0 12px;font-size:16px;font-weight:750}
.fr-item{display:flex;align-items:center;gap:6px}
.fr-item .fr-row{flex:1;min-width:0}
.fr-rm{flex:none}
.fr-rm.sure{color:var(--bad);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--bad) 45%,transparent)}
.fr-row .cap b{font-weight:inherit;color:var(--good)}
.fr-row{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:5px;color:var(--text);transition:background-color .15s}
a.fr-row:hover{background:var(--panel-2)}
.fr-row .av{position:relative;flex:none;width:36px;height:36px;border-radius:50%;background:var(--panel-3) center/cover}
.fr-row .av .fr-dot{position:absolute;right:-1px;bottom:-1px;box-shadow:0 0 0 2.5px var(--dialog)}
.fr-name{flex:1;min-width:0;display:flex;align-items:center;gap:6px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fr-name .flg{width:16px;border-radius:2px}
.fr-dot{display:inline-block;width:8px;height:8px;border-radius:1px;background:var(--good)}
.strip{grid-template-columns:repeat(6,minmax(0,1fr))}
.strip > div{padding:0 20px}
/* Rhythia's notices about the account: a bar down the left edge, red for a ban kind, grey for inactive. */
.acct-note{display:flex;flex-direction:column;gap:3px;margin:20px 0 0;padding:12px 16px;border-radius:5px;background:var(--panel);box-shadow:inset 3px 0 0 var(--c, var(--line-2)),inset 0 0 0 1px var(--line)}
.acct-note.bad{--c:var(--bad)}
.acct-note b{font-weight:700}
.acct-note span{color:var(--text-2);line-height:1.5}
.acct-note a{color:var(--accent-2);text-decoration:underline}
.acct-note small{color:var(--muted);font-size:13px}
.hero.enter .acct-note{animation:exoEnter .55s var(--ease) .04s both}
.ranks .rk-out{font-size:17px;font-weight:650;color:var(--muted);cursor:help}
.hero-bar{min-height:49px}
/* Floating: the name, badges and their line on a plate of their own (not the picture), the section tabs and the score
   lists on panels, so nothing floats on the banner or the page. */
/* The picture and the name (pages/profile-hero.js .id-card): one plate in Floating with a rule between them; in Lines
   they stay apart on the page. */
.id-card{display:contents}
[data-variant="float"] .hero-main{grid-template-columns:minmax(0,1fr) auto}
[data-variant="float"] .hero .id-card{display:flex;align-items:center;justify-self:start;max-width:100%;padding:14px;border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--lift-edge),var(--lift)}
[data-variant="float"] .hero .id-card .avatar{flex:none;width:112px;height:112px;box-shadow:none}
[data-variant="float"] .hero .id-card .avatar .dot{box-shadow:0 0 0 3px var(--panel)}
[data-variant="float"] .hero .id-card .who{margin-left:22px;padding:0 6px 0 22px;border-left:var(--rule-w) solid var(--line)}
@media (max-width:1000px){[data-variant="float"] .hero-main{grid-template-columns:minmax(0,1fr)}[data-variant="float"] .hero .id-card .avatar{width:88px;height:88px}[data-variant="float"] .hero .id-card .who{margin-left:16px;padding-left:16px}}
[data-variant="float"] .hero-bar{margin-top:16px;padding:0 20px;border-bottom:0;border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--lift-edge),var(--lift)}
[data-variant="float"] .section:not(.h-sec) > .sec-head{align-items:center;padding:12px 14px 12px 22px;border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--lift-edge),var(--lift)}
[data-variant="float"] .sc-box{padding:22px 24px 20px;border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--lift-edge),var(--lift)}
[data-variant="float"] .sc-box .list-panel{background:none;box-shadow:none}
/* The ring's colours move by transform, so the avatar is not painted again on every frame: the 220% layer goes
   from corner to corner (120% of the ring). */
.sup-ring::before{animation:supRing 5s ease-in-out infinite alternate}
@keyframes supRing{to{transform:translate(-54.55%,-54.55%)}}
/* A settled hero stops its entrance animations, but a supporter's floating hearts keep going (* does not reach the
   ring's ::before). */
.hero.settled .pf{animation:pfUp var(--d) linear var(--w) infinite!important}
#hero.away .sup-ring::before,#hero.away .pf{animation-play-state:paused!important}
.pfs{position:absolute;left:0;right:0;top:0;aspect-ratio:5/1;min-height:200px;max-height:340px;overflow:hidden;pointer-events:none;-webkit-mask:linear-gradient(transparent,#000 30%,#000 70%,transparent);mask:linear-gradient(transparent,#000 30%,#000 70%,transparent)}
.pf{position:absolute;bottom:-20px;left:var(--x);width:13px;height:13px;opacity:0;scale:var(--s);animation:pfUp var(--d) linear var(--w) infinite}
.pf.q{border:2px solid rgba(240,190,255,.45);border-radius:2px}
.pf.h{background:rgba(240,190,255,.45);-webkit-mask:var(--heart) center/contain no-repeat;mask:var(--heart) center/contain no-repeat}
.pfs{--heart:url('data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="3"%3E%3Cpath d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/%3E%3C/svg%3E')}
@keyframes pfUp{0%{opacity:0;transform:translateY(0) rotate(0)}15%{opacity:.7}75%{opacity:.4}100%{opacity:0;transform:translateY(-320px) rotate(40deg)}}
.intro{align-items:start}
.spill .sp-main{display:flex;flex-direction:column;gap:1px;line-height:1.2}
.spill .sp-main b small{font-size:11.5px;font-weight:650;color:inherit;opacity:.7}
.intro.has-more .bio-wrap{margin-bottom:0}
/* The showcase under the shorter column: under About (left), or with more-right under the title, the other column
   taking both rows (pages/profile.js foldBio). */
.intro-more{display:flex!important;flex-direction:column;gap:16px}
.intro-more .items{margin:0}
.intro-more .showcase{margin-top:0}
@media (min-width:1001px){
  .intro.has-more{grid-template-rows:auto 1fr}
  .intro.has-more > section:first-child{grid-column:1;grid-row:1}
  .intro.has-more > #title-sec{grid-column:2;grid-row:1 / span 2}
  .intro.has-more > .intro-more{grid-column:1;grid-row:2}
  .intro.has-more.more-right > section:first-child{grid-row:1 / span 2}
  .intro.has-more.more-right > #title-sec{grid-row:1}
  .intro.has-more.more-right > .intro-more{grid-column:2}
  [data-variant="lines"] .intro.has-more{align-items:stretch}
  [data-variant="lines"] .intro.has-more > #title-sec{padding-right:0;border-left:var(--rule-w) solid var(--rule)}
  [data-variant="lines"] .intro.has-more > .intro-more{padding:24px 36px 30px 0;border-left:0;border-top:var(--rule-w) solid var(--rule)}
  [data-variant="lines"] .intro.has-more.more-right > .intro-more{padding:24px 0 30px 36px;border-left:var(--rule-w) solid var(--rule)}}
@media (max-width:1000px){.intro.has-more > .intro-more{grid-column:1/-1}
  [data-variant="lines"] .intro.has-more > #title-sec{padding:24px 0;border-left:0;border-top:var(--rule-w) solid var(--rule)}
  [data-variant="lines"] .intro.has-more > .intro-more{padding:24px 0 30px;border-left:0;border-top:var(--rule-w) solid var(--rule)}}
.bio-wrap{position:relative;margin-bottom:24px}
.bio-wrap .bio{margin-bottom:0}
.bio-wrap:not(.open) .bio{max-height:320px;overflow:hidden}
.bio-wrap.long:not(.open) .bio{-webkit-mask:linear-gradient(#000 72%,transparent);mask:linear-gradient(#000 72%,transparent)}
.bio-more{display:flex;margin:12px auto 0;height:36px;padding:0 14px;font-size:13px}
.bio-more[hidden]{display:none}
.section{margin-top:56px;padding-top:32px;border-top:var(--rule-w) solid var(--line-2)}
.sec-head h2{font-size:24px}
.sec-head{margin-bottom:18px}
.kpis{gap:10px}
.kpi{padding:12px 16px 14px;border-radius:5px}
.kpi small{font-size:12.5px}
.kpi strong{font-size:22px;margin-top:4px}
.kpi > span{font-size:12.5px}
.chart{height:170px}
.chart-panel{padding:18px 20px}
/* A chart's figures are its tabs (pages/profile-stats.js chartPanel): equal columns across the panel, each with its
   change, a line under the one charted; the switch and the period beside them; the chart folds away in place. */
.chart-panel .panel-head{align-items:flex-start;flex-wrap:nowrap}
.ctabs{flex:1;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));min-width:0}
.ctabs .kpi.kpi.kpi{display:flex;flex-direction:column;gap:2px;padding:0 20px 10px;border:0;border-left:var(--rule-w) solid var(--line);border-radius:0;background:none;box-shadow:none}
.ctabs .kpi.kpi.kpi:first-child{border-left:0;padding-left:0}
.ctabs .kpi small{font-size:13px}
.ctabs .kpi strong{margin:0;font-size:24px}
.ctabs .kpi > span{margin:0;font-size:12.5px;color:var(--muted)}
.ctabs .kpi[aria-pressed="true"] small{color:var(--text)}
.ctabs .kpi::after{content:"";position:absolute;left:20px;right:20px;bottom:0;height:2px;border-radius:1px;background:var(--accent-fill,var(--accent));opacity:0;transition:opacity .15s}
.ctabs .kpi:first-child::after{left:0}
.ctabs .kpi[aria-pressed="true"]::after{opacity:1}
.ctabs .kpi.sel:hover small{color:var(--text)}
.chart-ctl{display:flex;align-items:center;gap:16px;margin-left:24px;flex:none}
.chart-sw{margin:0;font-size:13.5px}
.chart-body{display:grid;grid-template-rows:1fr;transition:grid-template-rows .35s var(--ease),opacity .25s}
.chart-body > div{min-height:0;overflow:hidden}
.chart-panel.folded .chart-body{grid-template-rows:0fr;opacity:0}
.chart-panel.folded .panel-head{margin-bottom:0;transition:margin .35s var(--ease)}
@media (max-width:1000px){.chart-panel .panel-head{flex-wrap:wrap}.chart-ctl{margin-left:0}.ctabs{flex-basis:100%;grid-template-columns:repeat(2,minmax(0,1fr));row-gap:12px}.ctabs .kpi.kpi.kpi:nth-child(odd){border-left:0;padding-left:0}}
/* A smaller calendar and day. */
.cal.day .ct{min-height:48px;padding:6px 9px}
.act{grid-template-columns:minmax(0,1fr) 320px}
.day .played-list{max-height:156px;overflow:hidden auto}
/* Momentum with its notes on the left and the 14-day figures on the right in one panel, the figures without boxes. */
.mom-panel{display:grid!important;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);column-gap:36px;align-items:start}
.mom-panel > .sigs{grid-column:2;grid-row:1 / span 2;align-self:center;display:flex;flex-wrap:wrap;gap:12px 32px;height:auto;margin:0;padding:6px 0 6px 32px;border-left:var(--rule-w) solid var(--line)}
@media (max-width:1000px){.mom-panel{grid-template-columns:minmax(0,1fr)}.mom-panel > .sigs{grid-column:1;grid-row:auto;margin-top:16px;padding:14px 0 0;border-left:0;border-top:var(--rule-w) solid var(--line)}}
.mom-panel .sig.sig{padding:0;border:0;border-radius:0;background:none;box-shadow:none}
.ps.lately{grid-template-columns:minmax(0,1fr)}
.mods{height:30px}
.mc img{width:22px;height:22px}
.spdc{font-size:12px}
@media (max-width:1000px){.hero-main{grid-template-columns:minmax(0,1fr)}.strip{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:640px){.strip{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:760px){.ranks{grid-template-columns:repeat(3,minmax(0,1fr))}.ranks strong{align-items:flex-start}.ranks .rp strong{min-width:0}}
@media (prefers-reduced-motion:reduce){.sup-ring::before,.rtag.sup,.hero.settled .pf{animation:none!important}.sup-ring::before{transform:translate(-27.27%,-27.27%)}}
/* Playstyle: bars draw left to right as one piece; Month in review */
.exo{--k-stream:#38bdf8;--k-jump:#f59e0b;--k-tech:#f472b6;--k-varied:#a78bfa;--k-quantum:#34d399}
.exo[data-theme="white"]{--k-stream:#0284c7;--k-jump:#d97706;--k-tech:#db2777;--k-varied:#7c3aed;--k-quantum:#059669}
.exo{--s-jumps:var(--k-jump);--s-spinning:#a78bfa;--s-streams:var(--k-stream);--s-techs:var(--k-tech);--s-quantum:var(--k-quantum);--s-stamina:#94a3b8}
.exo[data-theme="white"]{--s-spinning:#7c3aed;--s-stamina:#64748b}
.sk{display:grid;grid-template-columns:110px minmax(0,1fr) 150px 120px;gap:18px;align-items:center;padding:9px 0;border-top:var(--rule-w) solid var(--line)}
.sk-axis{border-top:0;padding:0 0 6px;font-size:12px;color:var(--muted);font-weight:550}
.sk-scale{display:flex;justify-content:space-between}
.sk-name{display:inline-flex;align-items:center;gap:8px;font-weight:650;justify-self:start;cursor:help}
.sk-name::before{content:"";width:10px;height:10px;border-radius:2px;background:var(--c)}
.sk-bar{position:relative;height:16px}
.sk-bar i{position:absolute;top:50%}
.sk-bar .mid{left:50%;width:var(--rule-w);height:16px;margin-top:-8px;background:var(--line-2)}
.sk-bar::before{content:"";position:absolute;left:0;right:0;top:50%;height:var(--rule-w);background:var(--line)}
.sk-bar .rg{height:6px;margin-top:-3px;border-radius:3px;background:var(--c);opacity:.35}
.sk-bar .pt{width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:2px;background:var(--c)}
.sk-bar.even .pt,.sk-bar.even .rg{background:var(--muted)}
.sk-vd{font-size:13.5px;color:var(--muted)}
.sk-vd.up,.sk-vd.down{font-weight:650}.sk-vd.up{color:var(--good)}.sk-vd.down{color:var(--bad)}
.sk-lv{text-align:right}
.sk-lv b{font-weight:700}
.sk-lv small{display:block;font-size:12px;color:var(--muted)}
.sk + .ps-lead{margin-top:14px}
.ps-lead a{color:var(--text);font-weight:650}
.ps-lead a:hover{color:var(--accent-2)}
.pmix{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px 14px;align-items:center;margin-bottom:16px}
.pmix small{font-size:12.5px;color:var(--muted);font-weight:550}
.pmix .stack{margin:0}
.pfig{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:20px;padding-top:16px;border-top:var(--rule-w) solid var(--line)}
.pfig small{display:block;font-size:12.5px;color:var(--muted);font-weight:550}
.pfig b{display:block;font-size:18px;font-weight:700}
.pfig span{display:block;font-size:12.5px;color:var(--text-2)}
.pside{margin:0 0 8px;font-size:13px;font-weight:650;color:var(--muted)}
.pside + .pmaps,.pside + .cap{margin-bottom:18px}
.pmaps{margin:0;padding:0;list-style:none;display:flex;flex-direction:column}
.pmaps li{display:flex;justify-content:space-between;gap:14px;padding:7px 0;border-top:var(--rule-w) solid var(--line);font-size:14px}
.pmaps a{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.pmaps a:hover{color:var(--accent-2)}
.pmaps span{flex:none;color:var(--text-2)}
.pmaps b{font-weight:700}
.ps-more{margin-top:14px}
.ps-more a{color:var(--text-2);font-weight:600}
.ps-more a:hover{color:var(--accent-2)}
.lv-plot{position:relative}
.lv-pt{position:absolute;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:var(--c)}
.ps .ps-lead + .chart-wrap{margin-top:14px}
.chart-wrap + .xl + .legend{display:flex;flex-wrap:wrap;gap:9px 36px;margin-top:16px}
.ms{display:grid;grid-template-columns:170px minmax(0,1fr) 150px 120px;gap:18px;align-items:center;padding:9px 0;border-top:var(--rule-w) solid var(--line)}
.ms-name{font-weight:650}
.ms-bar{position:relative;height:16px}
.ms-bar::before{content:"";position:absolute;left:0;right:0;top:50%;height:var(--rule-w);background:var(--line)}
.ms-bar i{position:absolute;top:50%}
.ms-bar .you{left:0;height:6px;margin-top:-3px;border-radius:3px;background:var(--accent)}
.ms-bar .near{width:2px;height:14px;margin:-7px 0 0 -1px;background:var(--text-2)}
@media (max-width:760px){.sk{grid-template-columns:92px minmax(0,1fr) 92px;gap:12px}.sk-vd{display:none}.pfig{grid-template-columns:repeat(2,minmax(0,1fr))}.ms{grid-template-columns:120px minmax(0,1fr) 92px;gap:12px}}
.reveal.in .stack i{animation:none}
.reveal.in .stack,.reveal.in .mcols{animation:sweep .9s var(--ease) both}
@keyframes sweep{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.ps .wide{grid-column:1/-1}
.mfig{display:flex;flex-wrap:wrap;gap:10px 36px;margin:0 0 22px}
.mfig small{display:block;font-size:12.5px;color:var(--muted);font-weight:550}
.mfig b{display:block;font-size:20px;font-weight:750;letter-spacing:-.01em}
.mbody{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:0 36px;animation:fade .25s ease both}
.mbody > div + div{border-left:var(--rule-w) solid var(--line);padding-left:36px}
.mbody .notes{margin-top:18px}
.mbody .cap{margin:14px 0 0}
.mcols,.mlab,.mbrks{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));column-gap:3px}
.mcols{height:96px;align-items:end}
.mcol{height:100%;display:flex;align-items:flex-end}
.mcol i{display:block;width:100%;height:max(3px,calc(var(--h) * 1%));border-radius:2px 2px 2px 2px;background:var(--accent);transition:filter .15s}
.mcol.zero i{height:3px;background:rgba(var(--ink),.18)}
.mcol.off i{height:3px;background:repeating-linear-gradient(90deg,rgba(var(--ink),.18) 0 2px,transparent 2px 4px)}
.mcol:hover i{filter:brightness(1.25)}
.mlab{margin-top:6px;font-size:11.5px;color:var(--muted)}
.mday{grid-row:1;white-space:nowrap}
.mbrks{margin-top:4px}
.mbrk{grid-row:1;border-top:2px dashed rgba(var(--ink),.32);padding-top:3px;text-align:center;font-size:12px;color:var(--text-2);white-space:nowrap}
.mbrk b{font-weight:650}
#mtypes h4{margin:0 0 12px;font-size:15px;font-weight:650}
#mtypes h4 .cap{font-weight:500}
#mtypes .stack{margin:4px 0 16px}
.mt-rows{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:9px 22px;align-items:baseline;font-size:14px}
.mt-rows .h{font-size:12px;color:var(--muted);font-weight:550}
.mt-rows .h:not(:first-child),.mt-rows em{text-align:right}
.mt-rows .k{display:inline-flex;align-items:center;gap:8px;font-weight:650;justify-self:start}
.mt-rows .k::before{content:"";width:10px;height:10px;border-radius:2px;background:var(--c)}
.mt-rows em{font-style:normal;color:var(--text-2)}
#mtypes .notes{margin-top:16px}
.mt-load{display:flex;flex-direction:column;gap:9px;font-size:14px;color:var(--text-2);margin-top:4px}
.mt-load i{display:block;height:6px;border-radius:4px;background:rgba(var(--ink),.08);position:relative;overflow:hidden}
.mt-load i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--p);background:var(--accent);border-radius:inherit;transition:width .3s var(--ease)}
@media (max-width:1000px){
  .mbody{grid-template-columns:1fr;gap:22px}
  .mbody > div + div{border-left:0;padding-left:0;border-top:var(--rule-w) solid var(--line);padding-top:20px}
  .mfig{gap:10px 24px}
  .mfig b{font-size:17px}
}
/* Lines tells left and right panels apart by position; a panel that spans both (Month in review, Skillset) puts the two after it back,
   and everything after it is in a row of its own. */
@media (min-width:1001px){
  [data-variant="lines"] .ps > .panel.wide{padding:26px 0 28px;border-left:0}
  [data-variant="lines"] .ps > .wide ~ .panel{border-top:var(--rule-w) solid var(--rule)}
  [data-variant="lines"] .ps > .wide + .panel:not(.wide){padding:26px 32px 28px 0;border-left:0}
  [data-variant="lines"] .ps > .wide + .panel + .panel:not(.wide){padding:26px 0 28px 32px;border-left:var(--rule-w) solid var(--rule)}
}
@media (prefers-reduced-motion:reduce){.reveal.in .stack,.reveal.in .mcols,.mbody{animation:none}}
/* Near this rank: players below (amber), this player (text), players above (accent), as in Compare. One bar
   style and one motion (the bar grows) everywhere in it; nothing in it is clickable. */
.exo{--nb:var(--p2-text);--na:var(--accent)}
#near[hidden]{display:none}
#near:has(> .near-only){margin-top:40px;padding-top:20px}
/* Online history offered where This device leaves a place empty (profile.js onlineOffer). */
.online-offer{display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px}
.online-offer > span{max-width:540px;text-wrap:balance;font-size:13.5px;line-height:1.5;color:var(--muted)}
.online-offer .btn{flex:none;color:var(--text);height:36px;padding:0 16px;font-size:13.5px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line-2)}
.online-offer .btn:hover{background:var(--panel-3)}
.online-offer .btn .ico{width:16px;height:16px}
.near-off{padding:28px 16px;text-align:center}
.near-off > b{display:block;color:var(--text);font-size:15px;font-weight:650}
#near:has(> .near-off){margin-top:40px}
.near-only{display:flex;align-items:center;gap:6px;margin:0;font-size:13.5px;color:var(--text-2)}
.near-only b{color:var(--text);font-weight:650}
.near-i{display:inline-flex;color:var(--muted);cursor:help}.near-i svg{width:15px;height:15px}
#near > .panel{margin-top:12px}
.near-stats,.nt,.nx{padding:18px 20px}
.nt-key{display:flex;flex-wrap:wrap;gap:12px;font-size:12.5px;color:var(--text-2)}
.nt-key span::before{content:"";display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:2px;background:var(--c)}
.nt-key .b{--c:var(--nb)}.nt-key .y{--c:var(--text)}.nt-key .a{--c:var(--na)}
/* The same shapes as on the stat lines: ▲ above, ● this player, ▼ below. */
.nt-key .a::before{border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%)}.nt-key .b::before{border-radius:0;clip-path:polygon(0 0,100% 0,50% 100%)}.nt-key .y::before{display:none}
.nm-av{display:inline-block;width:16px;height:16px;margin-right:6px;vertical-align:-3px;border-radius:3px;background:var(--panel-3) center/cover;box-shadow:0 0 0 1.5px var(--text)}
.nt-key .kind::before{width:4px;height:12px;border-radius:0;vertical-align:-1px}
/* One line from the lowest value to the highest; the groups sit over and under it, this player on it. */
.nm-axis{position:relative;height:30px}
.nm-axis::before{content:"";position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;border-radius:2px;background:var(--panel-3)}
.nm-m{position:absolute;top:50%;width:12px;height:10px;margin-left:-6px;transition:left .5s var(--ease)}
.nm-m.a{margin-top:-13px;background:var(--na);clip-path:polygon(50% 0,100% 100%,0 100%)}
.nm-m.b{margin-top:3px;background:var(--nb);clip-path:polygon(0 0,100% 0,50% 100%)}
.nm-m.y{z-index:1;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:4px;background:var(--panel-3) center/cover;box-shadow:0 0 0 2px var(--panel),0 0 0 3.5px var(--text)}
.nl-bar,.nx-bar{display:block;height:6px;border-radius:0;background:var(--panel-3);overflow:hidden}
.nl-bar i,.nx-bar i{display:block;height:100%;transform-origin:left;animation:bar .7s var(--ease) both}
.nx-bar i{background:var(--text-2)}
.nt .ps-who.below{color:var(--nb)}.nt .ps-who.above{color:var(--na)}
.nt-say{margin:0 0 12px;font-size:13.5px;line-height:1.5;color:var(--text-2)}.nt-say b{color:var(--text);font-weight:650}
/* Most room to improve: the reasons under a play's map, quiet words in one line, more on hover. */
.why{display:flex;flex-wrap:wrap;gap:2px 0;margin-top:4px;font-size:12px;color:var(--text-2)}
.why span{cursor:help}.why span + span::before{content:"·";margin:0 8px;color:var(--muted)}
.nx-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}
.nx-pair > .panel{margin-top:0!important}
.nx-row{display:grid;grid-template-columns:minmax(0,1fr) 130px;align-items:center;gap:16px;padding:10px 0;border-top:var(--rule-w) solid var(--line)}
.nx .panel-head + .nx-row{border-top:0}
.nx-t{min-width:0}.nx-t b,.nx-t small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nx-t b{font-size:14px;font-weight:650}.nx-t small{font-size:12px;color:var(--muted)}
.nx-n{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted)}
.nx-n b{color:var(--text)}
/* Near this rank on each top play: the nearby value under this play's, and one bar for the place */
.nd{display:block;margin-top:2px;font-size:11.5px;font-weight:500;color:var(--muted)}
.nl{display:flex;flex-direction:column;gap:5px;min-width:0;cursor:help}
.nl-bar i{background:var(--accent)}
.nl-cap{font-size:13.5px;color:var(--muted)}.nl-cap b{color:var(--text);font-weight:700}
.nl.none{cursor:default}
.list-panel.near .cols,.list-panel.near .row{grid-template-columns:36px 64px minmax(0,1fr) 44px 92px 64px 64px 88px 150px 40px}
.tile-near{margin-top:14px;padding-top:12px;border-top:var(--rule-w) solid var(--line)}
@media (max-width:1000px){.list-panel.near .cols,.list-panel.near .row{grid-template-columns:32px 56px minmax(0,1fr) 40px 96px 72px 96px 36px}.list-panel.near .row .nl{grid-column:3/-1}}
@media (max-width:640px){.nx-pair,.nx-row{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.nl-bar i,.nx-bar i,.nt-c i,.nm-m{animation:none}}
/* The More menu beside Compare and the Report dialog */
.btn.mini.sq{width:32px;padding:0;justify-content:center}
dialog.cmp.rp-dlg{width:min(460px,calc(100vw - 32px))}
.rp-body{display:flex;flex-direction:column;gap:16px}
.rp-body p{margin:0;line-height:1.6;color:var(--text-2)}
.rp-body fieldset{display:flex;flex-direction:column;gap:2px;margin:0;padding:0;border:0}
.rp-body legend{margin-bottom:6px;font-size:13px;font-weight:650}
.rp-opt{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:4px;cursor:pointer}
.rp-opt:hover{background:var(--panel-2)}
.rp-opt input{accent-color:var(--accent);margin:0}
.rp-note{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:650}
.rp-note textarea{resize:vertical;min-height:72px;padding:10px 12px;border:0;border-radius:4px;font:inherit;font-weight:400;color:var(--text);background:var(--field);box-shadow:inset 0 0 0 1px var(--line-2)}
.rp-note textarea:focus{outline:2px solid var(--accent);outline-offset:0}
.rp-acts{display:flex;justify-content:flex-end;gap:8px}
/* Maps, Skins and Inventory (pages/profile-tabs.js); the map tiles and skin cards are the Maps and Skins pages' own */
#ptab{margin-top:48px}
#ptab h2 .cap{font-size:15px;font-weight:500;margin-left:4px}
.tabs.seg .cap{font-size:12px;margin-left:2px}
#ptab .pager{margin-top:20px}
.pt-empty{padding:72px 16px}
.pt-emptyact{margin-top:16px}
.iv-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);gap:20px;align-items:start}
.iv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px;padding:16px}
.iv-item{display:flex;flex-direction:column;min-width:0;padding:0;border:0;border-radius:5px;overflow:hidden;text-align:left;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line);transition:box-shadow .15s}
.iv-item.wide{grid-column:span 2}
.iv-item:hover{box-shadow:inset 0 0 0 1px var(--line-2)}
.iv-item[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--accent)}
.iv-art{position:relative;display:grid;place-items:center;height:96px;overflow:hidden;background:var(--field)}
.iv-name{padding:8px 10px 10px;font-size:12.5px;font-weight:600;line-height:1.3;color:var(--text-2)}
.iv-on{position:absolute;right:6px;bottom:6px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;font-size:11px;font-weight:800;color:#052e16;background:var(--good)}
.iv-qty{position:absolute;left:6px;top:6px;padding:0 6px;border-radius:2px;font-size:11.5px;font-weight:700;color:#fff;background:rgba(0,0,0,.6)}
.iv-banner{position:absolute;inset:0;background:var(--panel-3) center/cover no-repeat}
.iv-banner.sup{display:grid;place-items:center;background:linear-gradient(120deg,#5b2a6e,#8a3a74 55%,#3b2a6e)}
.iv-banner.sup img{height:44%;width:auto}
.iv-aa{font-size:34px;font-weight:850;letter-spacing:-.02em;color:var(--accent-2)}
/* A Name Change's Aa has the class name, as the profile's name has (core/assets.js): on the item's own art it takes no shadow from it. */
.iv-aa.name{color:var(--accent-2);text-shadow:none}
.iv-detail{display:flex;flex-direction:column;gap:0;padding:0;overflow:hidden}
.iv-prev{position:relative;display:grid;place-items:center;height:200px;overflow:hidden;background:var(--field);border-bottom:var(--rule-w) solid var(--line)}
.iv-prev.solo .iv-aa{max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:30px}
.iv-plate{position:absolute;left:16px;bottom:16px;display:flex;align-items:center;gap:10px;max-width:calc(100% - 32px);padding:8px 14px 8px 8px;border-radius:5px;background:rgba(10,12,16,.58);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.iv-plate .v-av{width:36px;height:36px}
.iv-plate span{display:flex;flex-direction:column;min-width:0}
.iv-plate b{font-size:15px;font-weight:750;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.iv-plate small{font-size:12px;color:rgba(255,255,255,.75)}
.iv-info{display:flex;flex-direction:column;gap:10px;padding:20px 22px 22px}
.iv-title{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.iv-title h3{margin:0;font-size:18px;font-weight:750}
.iv-worn{flex:none;font-size:12.5px;font-weight:700;color:var(--good)}
.iv-info .cap{margin:0}
.iv-info .cap a{color:var(--accent-2)}
.iv-desc{margin:0;font-size:14px;line-height:1.55;color:var(--text-2);white-space:pre-wrap;overflow-wrap:anywhere}
.iv-tint{display:flex;flex-direction:column;gap:8px;font-size:13px;font-weight:650}
.iv-tint input{-webkit-appearance:none;appearance:none;width:100%;height:12px;border-radius:4px;background:var(--track);cursor:pointer}
.iv-tint input::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:var(--thumb);border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.iv-tint input::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:var(--thumb);border:2px solid #fff}
.iv-acts{display:flex;gap:8px;padding-top:12px;border-top:var(--rule-w) solid var(--line)}
.iv-acts .btn{flex:1}
.iv-note{font-size:12.5px}
[data-theme="white"] .iv-qty{background:rgba(15,23,42,.7)}
@media (max-width:900px){.iv-grid{grid-template-columns:1fr}}
@media (max-width:560px){.iv-list{grid-template-columns:repeat(2,minmax(0,1fr))}.iv-item.wide{grid-column:span 2}}
/* Title panel (pages/profile-title.js): the header, the way there in one of three looks, the Top 30 row, the card. */
.ticon{position:relative;width:52px;height:52px;flex:none}
.ticon img{position:absolute;inset:0;width:100%;height:100%}
.twho{min-width:0}
.tname{display:block;font-size:21px;font-weight:700;letter-spacing:-.01em;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tsub{display:flex;align-items:center;flex-wrap:wrap}
.tgain{display:inline-block;overflow:hidden;white-space:nowrap;vertical-align:bottom;color:var(--good);font-weight:700;padding-left:6px;max-width:0;opacity:0}
.tgain:empty{padding-left:0}
.tgain.down{color:var(--bad)}
.tchip{margin-left:8px;padding:1px 8px;border-radius:4px;font-size:11.5px;font-weight:600;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line-2)}
.tchip.new{color:var(--text)}
.tchip[hidden]{display:none}
.tpanel > h3{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.tpanel .tlink{font-size:12.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--muted)}
.tpanel .tlink:hover{color:var(--text)}
.tpanel .goal .tk,.tpanel .goal .tsm{display:block}
.tpanel .goal .tbig{font-size:24px;font-weight:750;letter-spacing:-.015em;line-height:1.2;transition:color .4s}
.tviz{display:grid;grid-template-columns:240px minmax(0,1fr);gap:24px;align-items:center;margin-top:12px}
.tviz.track{grid-template-columns:minmax(0,1fr);gap:6px}
.tsvg{display:block;width:100%;height:auto;overflow:visible}
.tsvg.loop{max-width:240px}
.tsvg.loop .bed{stroke:rgba(var(--ink),.07)}
.tsvg.track .bed{fill:rgba(var(--ink),.07)}
.tsvg .shut{opacity:0;transition:opacity .7s var(--ease)}
.tsvg .shut.on{opacity:1}
.tsvg .head{fill:#fff;stroke-width:3.5;transition:opacity .3s}
.tsvg .head.hollow{fill:var(--page)}
.tsvg .head.gone{opacity:0}
.tsvg .stem{stroke:rgba(var(--ink),.12)}
.tsvg .tnode{cursor:pointer;outline:none}
.tsvg .tnode image.off{filter:grayscale(1);opacity:.35}
.tsvg .tnode:hover image:not(.off){filter:brightness(1.15)}
.tsvg .tnode:focus-visible > circle{stroke:var(--accent);stroke-width:1.5}
.tsvg .crp{font:750 22px var(--font);fill:var(--text)}
.tsvg .csub{font:500 11.5px var(--font);fill:var(--muted)}
.tsvg .tlab{font:650 12px var(--font)}
.tsay{margin:0;color:var(--text-2);line-height:1.6}
.tpanel .tsvg,.tpanel .ticon{transition:filter .8s,opacity .8s}
.tpanel.out .tsvg,.tpanel.out .ticon{filter:grayscale(1);opacity:.7}
.tpanel.out .tname{color:var(--text-2)!important}
.t30{display:flex;align-items:center;gap:14px;margin-top:18px;padding-top:14px;border-top:var(--rule-w) solid var(--line)}
.t30 svg{flex:1;min-width:0;max-width:600px;overflow:visible}
.t30 rect{fill:rgba(var(--ink),.08)}
.t30 rect.on{fill:#A3ABB9}
.t30 rect.me{stroke:var(--text);stroke-width:1.5}
.t30 .c{fill:rgba(var(--ink),.12)}
.t30 .c.on.p1{fill:#f5c542}.t30 .c.on.p2{fill:#cfd6e0}.t30 .c.on.p3{fill:#d08a4e}
.t30 .you{font:700 11px var(--font);fill:var(--text)}
.t30 .you.out{font-size:12px;fill:#A35BC0}
.t30.fill .on,.t30.fill .you{animation:exoFade .5s var(--ease) .3s both}
.tcard{display:grid;grid-template-columns:44px minmax(0,1fr) 210px;gap:14px;align-items:center;margin-top:18px;padding-top:14px;border-top:var(--rule-w) solid var(--line);animation:exoEnter .3s var(--ease) both}
.tcard img{width:44px;height:44px}
.tcard b,.tcard span{display:block}
.tspark{width:210px;height:auto;overflow:visible}
.tspark .all{fill:none;stroke:rgba(var(--ink),.2);stroke-width:1.5}
.tspark .part{fill:none;stroke-width:2.2;stroke-linejoin:round}
.tspark line{stroke-dasharray:3 4;stroke-opacity:.75}
.tspark text{font:500 10px var(--font);fill:var(--muted)}
@media (max-width:640px){.tviz{grid-template-columns:minmax(0,1fr)}.tsvg.loop{margin:0 auto}.tcard{grid-template-columns:44px minmax(0,1fr)}.tcard .tspark{grid-column:1/-1}}
/* The Top 100 chart with its four figures as a ruled list beside it. */
.rp-box{display:grid;grid-template-columns:minmax(0,1fr) 260px;padding:0}
.rp-chart{display:flex;flex-direction:column;padding:18px 20px;min-width:0}
.rp-facts{display:flex;flex-direction:column;border-left:var(--rule-w) solid var(--line)}
.rp-facts > div{flex:1;display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;padding:12px 20px;border-top:var(--rule-w) solid var(--line)}
.rp-facts > div:first-child{border-top:0}
.rp-facts small{font-size:12.5px;color:var(--muted)}
.rp-facts b{font-size:20px;font-weight:750;line-height:1.2}
.rp-facts span{font-size:12.5px;color:var(--text-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* The Top 100 chart as tall as its figures beside it. */
.rp-box .chart-wrap{flex:1;min-height:170px}
.rp-box .chart{height:100%}
/* Near this rank: the verdict, the groups and the shared maps split three ways. */
.nr-sum{padding:20px 22px}
.nr-line{margin:0 0 4px;font-size:14px;color:var(--text-2)}
.nr-line b{font-size:20px;font-weight:750;color:var(--text)}
.nr-groups{display:flex;flex-wrap:wrap;gap:4px 28px;margin:0;font-size:13px;color:var(--muted)}
.nr-groups b{color:var(--text);font-weight:650}
.nr-split{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:16px;padding-top:14px;border-top:var(--rule-w) solid var(--line)}
.nr-split > div{display:flex;align-items:baseline;gap:10px;padding:0 20px;border-left:var(--rule-w) solid var(--line)}
.nr-split > div:first-child{padding-left:0;border-left:0}
.nr-split b{font-size:20px;font-weight:750}
.nr-split span{font-size:13px;color:var(--text-2)}
.nr-split .below b{color:var(--nb)}.nr-split .above b{color:var(--na)}
/* The stats as a table: name, the three values, the line and the verdict. */
.nr-row{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(3,minmax(64px,.65fr)) minmax(0,2fr) minmax(0,1.1fr);align-items:center;gap:16px;padding:10px 0;border-top:var(--rule-w) solid var(--line)}
.nr-th{padding-top:0;border-top:0;font-size:12.5px;color:var(--muted)}
.nr-th .a,.nr-row .num.a{color:var(--na)}.nr-th .b,.nr-row .num.b{color:var(--nb)}
.nr-row > b,.nr-row > .num{font-size:16px;font-weight:700}
.nr-l{font-size:14px;font-weight:600}
.nr-v{font-size:14.5px;color:var(--text-2);text-align:right}
.nr-v.up{color:var(--good)}.nr-v.down{color:var(--bad)}
/* Map types: each type's share, a thin line under it. */
.nt-tab{display:grid;grid-template-columns:90px repeat(var(--n),minmax(0,1fr));align-items:center;column-gap:24px}
.nt-tab > span{padding:9px 0;border-top:var(--rule-w) solid var(--line)}
.nt-tab > .nt-h,.nt-tab > span:first-child{border-top:0;padding-top:0}
.nt-h{font-size:12.5px;color:var(--muted)}
.nt-h::before{content:"";display:inline-block;width:4px;height:12px;margin-right:7px;vertical-align:-1px;background:var(--c)}
.nt-c{display:flex;flex-direction:column;gap:5px}
.nt-c b{font-size:16px;font-weight:700}
.nt-c i{display:block;height:3px;background:var(--c);transform-origin:left;animation:bar .7s var(--ease) both}
.nt-tab .ps-who{font-size:14px;font-weight:650}
/* The marks slide along their line when the part is drawn. */
.nm-m{animation:nmIn .6s var(--ease) both}
@keyframes nmIn{from{left:6%;opacity:0}}
.nx .panel-head .cap{display:flex;align-items:center;gap:14px}
@media (max-width:1000px){.rp-box{grid-template-columns:minmax(0,1fr)}.rp-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-left:0;border-top:var(--rule-w) solid var(--line)}.rp-facts > div:nth-child(even){border-left:var(--rule-w) solid var(--line)}.rp-facts > div:nth-child(2){border-top:0}}
@media (max-width:760px){.nr-row{grid-template-columns:minmax(0,1.3fr) repeat(3,minmax(0,.8fr));row-gap:6px}.nr-row .nm-axis{grid-column:1/4}.nr-th > span:nth-child(n+5){display:none}.nr-split{grid-template-columns:1fr}.nr-split > div{padding:6px 0;border-left:0}.nt-tab{grid-template-columns:70px repeat(var(--n),minmax(0,1fr));column-gap:12px}}
.nx-all{height:30px;padding:0 12px;font-size:13px}
`;
