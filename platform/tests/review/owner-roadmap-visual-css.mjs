// Styles for owner-roadmap-visual.mjs (system fonts, tokens, light + dark via prefers-color-scheme).
const DARK = `--bg:#111418;--surface:#1a1f26;--surface-2:#222831;--line:#323b46;--line-2:#5d6976;--text:#e9edf1;--muted:#a7b2bd;--accent:#4fc7bd;--accent-ink:#0b1a19;--focus:#8fb4ff;
--done:#6fcf8a;--done-bg:#16301f;--review:#8fb4ff;--review-bg:#182747;--build:#4fd1c5;--build-bg:#0f3533;--plan:#a3adb8;--plan-bg:#262d36;
--owner:#f2c14e;--owner-fill:#f2c14e;--owner-ink:#1d1606;--owner-bg:#3a2c0c;--owner-muted:#d9c39a;--blocked:#ff8a7a;--blocked-bg:#3d1a16;--shadow:0 10px 30px rgba(0,0,0,.5);color-scheme:dark`;
export const CSS = `
:root{--bg:#f7f5f0;--surface:#fff;--surface-2:#f1eee7;--line:#ddd6ca;--line-2:#9a8f7e;--text:#1d232b;--muted:#5a6470;--accent:#0f6e6a;--accent-ink:#fff;--focus:#2457c5;
--done:#1b6e34;--done-bg:#e3f3e6;--review:#2457c5;--review-bg:#e5edfc;--build:#0a6e69;--build-bg:#dff3f1;--plan:#5d6875;--plan-bg:#eceef1;
--owner:#8a5a00;--owner-fill:#e0a526;--owner-ink:#2b1d00;--owner-bg:#fff3d6;--owner-muted:#6b5a3a;--blocked:#b42318;--blocked-bg:#fde7e4;--shadow:0 10px 30px rgba(29,35,43,.18);color-scheme:light;
--font:"Segoe UI Variable Text","Segoe UI","Leelawadee UI","Noto Sans Thai",Tahoma,sans-serif;--mono:ui-monospace,"Cascadia Mono",Consolas,monospace;--tb:0px}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${DARK}}}
:root[data-theme=dark]{${DARK}}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
html{-webkit-text-size-adjust:100%;scroll-padding-top:calc(var(--tb) + 12px);scrollbar-color:var(--line-2) var(--bg)}
body{margin:0;background:var(--bg);color:var(--text);font:400 16px/1.5 var(--font);font-variant-numeric:tabular-nums}
::selection{background:var(--owner-fill);color:var(--owner-ink)}
a{color:var(--focus);text-underline-offset:2px}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px;border-radius:6px}[tabindex="-1"]:focus{outline:none}
code,.mono{font-family:var(--mono);font-size:.92em;overflow-wrap:anywhere}
h1,h2,h3,h4{margin:0;line-height:1.25;text-wrap:balance}
p{margin:0}
.vh{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ic{width:20px;height:20px;flex:none;vertical-align:-4px}
.skip{position:absolute;left:8px;top:-60px;z-index:50;background:var(--surface);padding:10px 14px;border-radius:8px}
.skip:focus{top:8px}
/* bilingual */
.bi{display:flex;flex-direction:column;min-width:0}
.th{font-size:max(14px,.9em);line-height:1.7}
.bi>.th,.bil>.th{color:var(--muted)}
.bil>.th{font-weight:inherit}
html[data-lang=en] .bi>.th,html[data-lang=en] .bil>.th,html[data-lang=en] .bil>.sep{display:none}
html[data-lang=th] .bi>.en,html[data-lang=th] .bil>.en,html[data-lang=th] .bil>.sep{display:none}
html[data-lang=th] .bi>.th,html[data-lang=th] .bil>.th{color:inherit;font-size:1em}
.eno-tag{display:inline-block;font-size:13px;font-weight:500;line-height:1.4;padding:1px 8px;margin-left:4px;border-radius:999px;border:1px dashed var(--line-2);color:var(--muted);white-space:nowrap;vertical-align:1px}
/* top bar */
.top{background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);z-index:20}
.top-in{max-width:1520px;margin:0 auto;padding:8px 16px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}
.brand{display:flex;gap:10px;align-items:center;font-weight:650;margin-right:auto;min-width:0}
.brand .ic{color:var(--accent);width:24px;height:24px}
.seg{display:inline-flex;gap:8px}
.seg button{min-height:44px;min-width:48px;padding:0 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--muted);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.seg button[aria-pressed=true]{background:var(--text);border-color:var(--text);color:var(--bg)}
.jump-sel{min-height:44px;max-width:100%;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:14px;padding:0 10px}
.ring{display:inline-flex;gap:8px;align-items:center;min-height:44px;padding:0 14px 0 6px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--text);text-decoration:none;font-weight:650;font-size:14px}
.ring svg.r{width:32px;height:32px;transform:rotate(-90deg)}
.ring .r-bg{stroke:var(--line)}.ring .r-fg{stroke:var(--owner);transition:stroke-dashoffset .3s ease-out}
@media (min-width:720px){.top{position:sticky;top:0}.jump-sel{width:220px}.top-in{flex-wrap:nowrap}.brand{white-space:nowrap}}
@media (max-width:719px){.jump-sel{flex:1 1 100%;order:5}.seg{flex:1}.seg button{flex:1;padding:0 8px;white-space:nowrap}}
/* page */
main{max-width:1520px;margin:0 auto;padding:0 16px 96px}
section{padding-top:36px}
.sh{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-bottom:12px}
.sh .n{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:var(--text);color:var(--bg);font-weight:700;flex:none}
.sh h2{font-size:22px;font-weight:650}
.sh h2 .th{font-weight:500}
.sh .ic{color:var(--muted);width:22px;height:22px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px}
.muted{color:var(--muted)}
.small{font-size:14px}
details>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;min-height:44px;font-weight:600;font-size:15px}
details>summary::-webkit-details-marker{display:none}
details>summary .chev{transition:transform .2s ease-out;color:var(--muted);flex:none}
details[open]>summary .chev{transform:rotate(180deg)}
.btn{display:inline-flex;gap:8px;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--text);font:inherit;font-size:15px;font-weight:600;cursor:pointer;text-decoration:none}
.btn:hover{border-color:var(--line-2)}
.btn:disabled{opacity:.45;cursor:default}
.btn.primary{background:var(--owner-fill);border-color:var(--owner-fill);color:var(--owner-ink)}
.btn.primary:hover{border-color:var(--owner)}
.btn.ghost{background:none;border-style:dashed;border-color:var(--line-2);color:var(--muted)}
.btn.danger{color:var(--blocked);border-color:color-mix(in srgb,var(--blocked) 45%,var(--line))}
.btn.armed{background:var(--blocked);color:#fff;border-color:var(--blocked)}
.btn .bil .th{color:inherit}
/* header */
.hero{padding-top:12px;display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center}
.hero h1{font-size:26px;font-weight:700}
.hero h1 .th{font-size:.85em;font-weight:500}
.meta{display:flex;flex-wrap:wrap;gap:8px}
.pill{display:inline-flex;gap:6px;align-items:center;min-height:32px;padding:4px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);font-size:14px}
.pill .ic{width:16px;height:16px;color:var(--muted)}
.pill.lockp{background:var(--owner-bg);border-color:transparent}
.pill.lockp .ic{color:var(--owner)}
/* next moves */
.moves{display:grid;gap:10px;padding:12px 14px;margin-top:12px;border-color:var(--owner-fill)}
.mv-h{display:flex;gap:10px;align-items:center;font-size:16px;font-weight:700}
.mv-h .ic{color:var(--owner)}
.mvi{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:10px 12px;border-radius:10px;background:var(--surface-2);min-width:0}
.mvi.main{background:var(--owner-bg)}
.mvi .mi{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--surface);color:var(--owner);flex:none}
.mvi .mt{flex:1 1 140px;min-width:0;font-weight:600}
.mvi .mt .th{font-weight:500}
#mv-c{font-weight:700;font-size:15px;padding:2px 10px;border-radius:999px;background:var(--surface);white-space:nowrap}
@media (min-width:900px){.moves{grid-template-columns:190px minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr);align-items:stretch}.mv-h{align-self:center}}
/* status chips */
.chip{display:inline-flex;gap:6px;align-items:center;padding:3px 10px 3px 8px;border-radius:999px;font-size:13px;font-weight:600;line-height:1.4;color:var(--c);background:var(--cb)}
.chip .ic{width:16px;height:16px}
.chip .bil>.th{color:inherit}
.s-done{--c:var(--done);--cb:var(--done-bg)}.s-review{--c:var(--review);--cb:var(--review-bg)}.s-build{--c:var(--build);--cb:var(--build-bg)}
.s-plan{--c:var(--plan);--cb:var(--plan-bg)}.s-owner{--c:var(--owner);--cb:var(--owner-bg)}.s-blocked{--c:var(--blocked);--cb:var(--blocked-bg)}
.hatch{background-image:repeating-linear-gradient(135deg,transparent 0 5px,color-mix(in srgb,var(--blocked) 22%,transparent) 5px 7px)}
/* part 1 */
#p1{padding-top:16px}#p2{padding-top:24px}
.p1g{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1100px){.p1g{grid-template-columns:minmax(0,8.6fr) minmax(0,3.4fr);align-items:start}}
.tiles{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.tile{padding:14px;display:flex;flex-direction:column;gap:12px;min-width:0}
.tile .q{font-size:14px;color:var(--muted);font-weight:600}
.tile .q .bi>.en{color:var(--text)}
.verdict{display:flex;gap:10px;align-items:flex-start;font-size:20px;font-weight:700;line-height:1.25}
.verdict .vi{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:var(--cb);color:var(--c);flex:none}
.verdict .vi .ic{width:22px;height:22px}
.verdict .th{font-weight:600}
.tile .more{border-top:1px solid var(--line);margin-top:auto;padding-top:6px}
.tile .more p{padding-bottom:6px;font-size:14px}
.segs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:0;margin:0;list-style:none}
.segs li{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.segs .b{display:grid;place-items:center;width:100%;height:32px;border-radius:6px;background:var(--cb);color:var(--c);border:1px solid color-mix(in srgb,var(--c) 35%,transparent)}
.segs .b .ic{width:18px;height:18px}
.segs .cd{font-size:13px;font-weight:600;color:var(--muted);white-space:nowrap}
.cap{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;font-size:14px}
.cap b{font-size:20px}
.lgrid{display:flex;flex-wrap:wrap;gap:10px 8px}
.lg{display:flex;flex-direction:column;gap:4px}
.lg .sq{display:flex;flex-wrap:wrap;gap:3px;max-width:182px}
.lg .sq i{width:12px;height:12px;border-radius:3px;border:1.5px solid var(--build)}
.lg .sq i.mv{background:var(--build)}
.lg .cd{font-size:13px;color:var(--muted);font-weight:600}
.legend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:14px;padding:0;margin:0;list-style:none}
.legend li{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}
.legend i{width:12px;height:12px;border-radius:3px;border:1.5px solid var(--build);flex:none}
.legend i.mv{background:var(--build)}
.legend i.no{border-style:dashed;border-color:var(--line-2)}
.ylist{display:grid;gap:6px;padding:0;margin:0;list-style:none}
.ylist li{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;background:var(--owner-bg);font-weight:600;font-size:14px}
.ylist .ic{color:var(--owner)}
.stats{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr);gap:6px}
.stats div{padding:8px;border-radius:10px;background:var(--surface-2);min-width:0}
.stats b{display:block;font-size:16px;font-family:var(--mono);overflow-wrap:anywhere}
.stats .bi{font-size:13px;color:var(--muted)}
.since{padding:16px}
.since h3{display:flex;gap:10px;align-items:center;font-size:17px}
.since h3 .n{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--text);color:var(--bg);font-size:14px;font-weight:700;flex:none}
.since h3 .th{font-weight:500}
.tl{list-style:none;margin:8px 0 0;padding:0}
.tl li{display:grid;grid-template-columns:52px minmax(0,1fr);gap:10px;padding:7px 0;border-top:1px solid var(--line);font-size:14px}
.tl li:first-child{border-top:0}
.tl time{font-family:var(--mono);color:var(--muted)}
.tl .th{font-size:14px}
.tl-more{margin-top:4px;border-bottom:1px solid var(--line)}.tl-more>summary{font-size:14px;color:var(--muted)}.tl-more>.tl{margin:0 0 4px}
.gap{margin-top:16px;padding:14px 18px;display:flex;gap:14px;align-items:flex-start;background:var(--surface-2);border:1px solid var(--line);border-radius:12px}
.gap .ic{width:24px;height:24px;color:var(--owner);margin-top:2px}
.gap h3{font-size:16px;margin-bottom:4px}
/* journey */
.journey{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;padding:0;margin:0;list-style:none}
.journey li{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:0 6px;min-width:0}
.journey li::before{content:"";position:absolute;top:22px;left:-50%;width:100%;height:3px;background:var(--line);z-index:0}
.journey li:first-child::before{display:none}
.journey li.j-done::before,.journey li.j-now::before{background:var(--done)}
.jn{position:relative;z-index:1;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--surface);border:2px solid var(--line-2);color:var(--muted)}
.jn .ic{width:22px;height:22px}
.j-done .jn{background:var(--done-bg);border-color:var(--done);color:var(--done)}
.j-now .jn{background:var(--build);border-color:var(--build);color:var(--accent-ink);box-shadow:0 0 0 5px var(--build-bg)}
.j-owner .jn{background:var(--owner-bg);border-color:var(--owner-fill);color:var(--owner)}
.jtx{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.jl{font-weight:650;font-size:15px}
.jl .th{font-weight:500}
.js{font-size:14px;color:var(--muted)}
.js .btn{min-height:44px;font-size:14px;padding:0 12px;margin-top:2px}
.jt{font-size:13px;font-weight:700;padding:4px 10px;border-radius:999px}
.jt .bil>.th{color:inherit}
.j-now .jt{background:var(--build-bg);color:var(--build)}
.j-owner .jt{background:var(--owner-bg);color:var(--owner)}
@media (max-width:899px){
 .journey{grid-template-columns:1fr}
 .journey li{flex-direction:row;flex-wrap:wrap;text-align:left;align-items:center;gap:4px 12px;padding:8px 0;min-height:64px}
 .journey li::before{top:-50%;left:21px;width:3px;height:100%}
 .jtx{flex:1;align-items:flex-start}
}
/* tracks */
.track{padding:20px;margin-bottom:16px}
.track-h{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-bottom:14px}
.track-h h3{font-size:20px;font-weight:650}
.stack{display:flex;width:100%;height:28px;border-radius:8px;overflow:hidden;gap:2px;margin-bottom:16px}
.stack span{display:flex;align-items:center;justify-content:center;gap:4px;background:var(--cb);color:var(--c);font-size:13px;font-weight:700;min-width:44px}
.stack .ic{width:16px;height:16px}
.board{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
.col{display:flex;flex-direction:column;gap:8px;min-width:0}
.col-h{display:flex;align-items:center;gap:8px}
.col-h .chip{border-radius:8px}
.col-h .cnt{font-size:13px;color:var(--muted);font-weight:600}
.item{border:1px solid var(--line);border-radius:10px;background:var(--bg);padding:0 12px}
.item.hatch{border-color:color-mix(in srgb,var(--blocked) 45%,var(--line))}
.item summary{align-items:flex-start;padding:10px 0;font-weight:500}
.item summary .chev{margin-left:auto;margin-top:2px}
.code{display:inline-grid;place-items:center;min-width:44px;height:26px;padding:0 6px;border-radius:6px;background:var(--surface-2);font-family:var(--mono);font-size:13px;font-weight:700;flex:none}
.item .nm{min-width:0;font-size:15px}
.item .inote{font-size:14px;padding:0 0 12px;color:var(--muted)}
/* people */
.people{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.person{padding:16px;display:flex;flex-direction:column;gap:10px}
.person.you{background:var(--owner-bg);border-color:var(--owner-fill)}
.ph{display:flex;gap:12px;align-items:center}
.av{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--surface-2);font-weight:700;flex:none}
.you .av{background:var(--owner-fill);color:var(--owner-ink)}
.ph b{display:block}.ph .role{font-size:14px;color:var(--muted)}
.lbl{font-size:13px;color:var(--muted);font-weight:600}
.now{font-weight:600}
.now .th{font-weight:500}
.nx{margin:0;padding-left:20px;font-size:14px}.nx li{margin:4px 0}
/* decide */
.intro{max-width:80ch;margin-bottom:12px}
.login{padding:0 16px;margin-bottom:16px}
.login>summary{font-size:16px}
.login .lbody{padding:4px 0 16px}
.lrow{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-bottom:8px}
.cpy{display:inline-flex;gap:6px;align-items:center;min-height:44px;padding:0 12px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.cpy:hover{border-color:var(--line-2)}
.cpy .ic{width:16px;height:16px}
.accts{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:8px}
.acct{display:flex;flex-direction:column;gap:4px;padding:12px;border-radius:10px;background:var(--surface-2);min-width:0}
.acct .rl{font-weight:650}
.acct code{font-size:14px}
.acct .cpy{align-self:flex-start;margin-top:4px}
.decide{display:grid;gap:20px;grid-template-columns:minmax(0,1fr)}
.rail{display:none}
@media (min-width:1280px){
 .decide{grid-template-columns:280px minmax(0,1fr);align-items:start}
 .rail{display:block;position:sticky;top:calc(var(--tb) + 16px);max-height:calc(100vh - var(--tb) - 32px);overflow:auto;padding:8px}
}
.rail h3{display:flex;gap:6px;align-items:center;font-size:13px;font-weight:700;color:var(--muted);margin:10px 8px 4px}
.rail h3 .ic{width:16px;height:16px}
.rail h3:first-child{margin-top:4px}
.rrow{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:10px;align-items:center;min-height:44px;padding:6px 8px;border-radius:8px;color:var(--text);text-decoration:none;font-size:14px;line-height:1.35}
.rrow:hover{background:var(--surface-2)}
.rrow[aria-current=true]{background:var(--surface-2);box-shadow:inset 3px 0 0 var(--owner)}
.rrow .rn,.rv .rn{display:grid;place-items:center;width:28px;height:28px;border-radius:7px;border:1.5px solid var(--line-2);font-weight:700;font-size:13px}
.rrow.ok .rn,.rv .ok .rn{background:var(--owner-fill);border-color:var(--owner);color:var(--owner-ink)}
.rrow .rt .th{font-size:13px;line-height:1.5}
.rrow .rk{display:none;gap:2px;align-items:center;font-weight:700;font-size:13px;color:var(--owner)}
.rrow.ok .rk{display:inline-flex}
.rrow .rk .ic{width:14px;height:14px}
.pane{min-width:0}
.strip{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:8px 12px;margin-bottom:12px}
#done-count{font-weight:700;font-size:15px}
#done-count .dcs{display:none}
.cells{display:none;flex-wrap:wrap;gap:6px}
.cells a{display:grid;place-items:center;width:44px;height:44px;border-radius:8px;border:1.5px solid var(--line-2);background:var(--surface);color:var(--text);text-decoration:none;font-weight:700;font-size:14px}
.cells a.ok{background:var(--owner-fill);border-color:var(--owner);color:var(--owner-ink)}
.cells a[aria-current=true]{outline:2px solid var(--text);outline-offset:2px}
@media (min-width:720px) and (max-width:1279px){.cells{display:flex}}
#next-un{margin-left:auto}
#next-un .nu-s{display:none}
.pager{display:none}
.js .pager{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px;padding:4px 0}
.js .pager.pg-bottom{margin:12px 0 0}
.pager .pl{font-weight:650;text-align:center}
.pager .pl .th{font-weight:500}
.js .dec{display:none}
.js .dec.cur{display:block}
.dec{padding:20px;container-type:inline-size;margin-bottom:12px}
.dec.ok{border-color:var(--owner)}
.dh{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:start}
.num{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:var(--surface-2);font-weight:700;font-size:17px}
.dec.ok .num{background:var(--owner-fill);color:var(--owner-ink)}
.eyebrow{display:flex;gap:6px;align-items:center;font-size:13px;font-weight:600;color:var(--muted);margin-bottom:4px}
.eyebrow .ic{width:16px;height:16px}
.eyebrow .th{font-size:13px}
.dq{font-size:22px;font-weight:650}
.dq .th{font-weight:500;font-size:.85em}
.state{display:inline-flex;gap:6px;align-items:center;padding:4px 10px;border-radius:999px;font-size:13px;font-weight:600;background:var(--plan-bg);color:var(--plan);white-space:nowrap}
.state .ic{width:16px;height:16px}
.state .bil>.th{color:inherit}
.state .no{display:inline-flex;gap:6px;align-items:center}
.state .yes,.dec.ok .state .no{display:none}
.dec.ok .state .yes{display:inline-flex;gap:6px;align-items:center}
.dec.ok .state{background:var(--owner-bg);color:var(--owner)}
.db{display:grid;gap:20px;margin-top:16px;grid-template-columns:minmax(0,1fr)}
@container (min-width:900px){.db:not(.noev){grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}}
@container (min-width:720px){.noev .opts{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ev{min-width:0}
.hf{margin:0;min-width:0}
.zoom{position:relative;display:block;width:100%;padding:0;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surface-2);cursor:zoom-in}
.zoom img{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:contain;background:var(--surface-2)}
.zoom .zi{position:absolute;right:8px;bottom:8px;display:inline-flex;gap:4px;align-items:center;padding:4px 10px;border-radius:999px;background:rgba(17,20,24,.8);color:#fff;font-size:13px;font-weight:600}
.zoom .zi .ic{width:14px;height:14px}
.zoom:hover{border-color:var(--line-2)}
.hf figcaption{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:flex-start;margin-top:8px;font-size:14px}
.hf figcaption .bi{flex:1 1 220px}
.hf figcaption .bi>span{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
.hf figcaption.open .bi>span{display:block}
.capmore{display:none;align-items:center;gap:4px;min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:none;color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.need .capmore{display:inline-flex}
.capmore .cl-less,.open .capmore .cl-more{display:none}
.open .capmore .cl-less{display:inline}
.thumbs{display:flex;gap:8px;margin-top:10px;overflow-x:auto;padding:2px 2px 4px}
.thumb{flex:none;width:120px;min-height:44px;padding:0;border:2px solid var(--line);border-radius:8px;overflow:hidden;background:var(--surface-2);cursor:pointer}
.thumb img{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;object-position:top}
.thumb[aria-pressed=true]{border-color:var(--owner)}.tph{display:block;aspect-ratio:16/10}
.topic{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:10px;background:var(--surface-2);border:1px dashed var(--line-2)}
.topic .tic{display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:var(--surface);color:var(--accent);flex:none}
.topic .tic .ic{width:24px;height:24px}
.ans{display:flex;flex-direction:column;gap:12px;min-width:0}
fieldset{border:0;margin:0;padding:0;min-width:0}
.opts{display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}
.ocard{position:relative;display:flex;flex-direction:column;border:1px solid var(--line);border-radius:10px;background:var(--bg);min-width:0}
.ocard:hover{border-color:var(--line-2)}
.ocard:has(input:checked){border:2px solid var(--owner);background:var(--owner-bg);margin:-1px}
.ocard:has(input:focus-visible){outline:3px solid var(--focus);outline-offset:2px}
.opt{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;min-height:56px;cursor:pointer}
.okey{display:grid;place-items:center;width:32px;height:32px;border-radius:8px;border:1.5px solid var(--line-2);font-weight:700;font-size:14px;flex:none;background:var(--surface)}
.okey .ic{display:none;width:18px;height:18px}
.ocard:has(input:checked) .okey{background:var(--owner-fill);border-color:var(--owner);color:var(--owner-ink)}
.ocard:has(input:checked) .okey b{display:none}
.ocard:has(input:checked) .okey .ic{display:block}
.ob{display:flex;flex-direction:column;gap:4px;min-width:0}
.ol{font-weight:650;font-size:16px}
.ol .th{font-weight:500}
.oe{font-size:14px;color:var(--muted)}
.tpick{display:inline-flex;align-self:flex-start;gap:4px;align-items:center;padding:3px 10px;border-radius:999px;border:1px solid var(--line-2);font-size:13px;font-weight:600;color:var(--text)}
.tpick .ic{width:14px;height:14px;color:var(--owner)}
.tpick .bil>.th{color:inherit}
.nopick{font-size:14px;color:var(--muted);display:flex;gap:6px;align-items:center;margin-bottom:8px}
.nopick .ic{width:16px;height:16px}
.ocard .more{padding:0 14px 0 58px}
.ocard .more>summary{display:flex;align-items:center;min-height:44px;font-size:14px;color:var(--muted)}
.ocard .more .mb{font-size:14px;color:var(--muted);padding-bottom:12px}
.addnote{align-self:flex-start}
.note{display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--muted);font-weight:600}
.note textarea{width:100%;min-height:44px;resize:vertical;font:inherit;font-size:15px;font-weight:400;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text);overflow:hidden}
.discs{border-top:1px solid var(--line);padding-top:6px}
.discs details{border-bottom:1px solid var(--line)}
.discs summary .ic:first-child{color:var(--muted)}
.discs .body{padding:0 0 14px;font-size:15px}
.steps{margin:0;padding-left:22px}
.steps li{margin:6px 0;overflow-wrap:anywhere}
.steps li.lgn a{font-weight:600}
.src{margin:0;padding-left:18px;font-size:14px}
.src code{font-size:1em}
.src li{margin:4px 0}
@media (max-width:559px){.dq{font-size:19px}.dh{grid-template-columns:auto minmax(0,1fr)}.state{grid-column:1/-1;justify-self:start}.dec{padding:14px}.ocard .more{padding-left:14px}}
/* review */
.review{padding:20px;margin-top:12px;border-color:var(--owner-fill)}
.review h3{font-size:20px;display:flex;gap:10px;align-items:center;margin-bottom:12px}
.rv{list-style:none;padding:0;margin:0 0 16px;display:grid;gap:4px}
.rv li a{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 10px;min-height:44px;border-radius:8px;color:var(--text);text-decoration:none;background:var(--bg)}
.rv li a:hover{background:var(--surface-2)}
.rv .rp{font-size:14px;min-width:0}
.rv .miss{color:var(--owner);font-weight:600}
.rv .ic{color:var(--muted)}
.acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
#copy-msg{font-weight:600;font-size:14px;transition:opacity .4s ease-out}
#copy-msg.fade{opacity:0}
#saved{font-size:13px;color:var(--muted);display:inline-flex;gap:4px;align-items:center}
#saved .ic{width:14px;height:14px}
.astext{margin-top:12px}
#out{width:100%;min-height:200px;font-family:var(--mono);font-size:13px;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text)}
/* after */
.after{list-style:none;padding:0;margin:0;display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}
.after li{display:grid;grid-template-columns:36px minmax(0,1fr);gap:12px;align-items:start;padding:14px 16px}
.after .an{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--surface-2);font-weight:700;font-size:14px}
.after .at{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.after .st{font-weight:600}
.after .st .th{font-weight:500}
.after .tags{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.who{display:inline-flex;gap:4px;align-items:center;font-size:14px;color:var(--muted)}
.who .ic{width:14px;height:14px}
footer{max-width:1520px;margin:0 auto;padding:24px 16px 48px;color:var(--muted);font-size:13px}
/* phone bar */
.mbar{display:none}
@media (max-width:719px){
 html{scroll-padding-bottom:84px}
 main{padding-bottom:120px}
 .strip{flex-wrap:nowrap;min-height:56px;padding:6px 10px;gap:8px}
 #done-count .dcl{display:none}
 #done-count .dcs{display:inline;font-size:14px}
 #next-un .nu-l{display:none}
 #next-un .nu-s{display:inline}
 #next-un{padding:0 12px;font-size:14px}
 .pager .pgt{display:none}
 .js .pager.pg-bottom{display:none}
 html.js body.in-decide .mbar{display:grid}
 .mbar{position:fixed;left:0;right:0;bottom:0;z-index:30;grid-template-columns:1fr auto 1fr 1fr;gap:8px;align-items:center;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:var(--surface);border-top:1px solid var(--line);box-shadow:0 -6px 20px rgba(0,0,0,.12)}
 .mbar .btn{min-height:48px;padding:0 6px;gap:4px;font-size:13px}
 .mbar .btn .bi{align-items:center;line-height:1.25}
 .mbar .btn .bi>.th{font-size:13px;line-height:1.3;color:inherit}
 .mbar .mb-n{font-weight:700;font-size:15px;padding:0 4px;white-space:nowrap}
}
/* dialog */
#big{width:min(96vw,1500px);max-height:96vh;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--text);box-shadow:var(--shadow)}
#big[open]{display:grid;grid-template-rows:minmax(0,1fr) auto;height:96vh;height:96dvh;max-height:96dvh}
#big::backdrop{background:rgba(10,12,15,.78)}
#big .bimg{display:grid;place-items:center;background:var(--surface-2);min-height:0;overflow:auto}
#big .bimg img{display:block;max-width:100%;max-height:100%;width:auto;height:auto}
#big .bbar{display:flex;gap:10px;align-items:center;padding:10px 12px}
#big-cap{flex:1;min-width:0;font-size:14px}
#big .btn{flex:none}
@media (max-width:719px){#big .bbar{flex-wrap:wrap}#big-cap{flex:1 1 100%;order:-1;max-height:30vh;overflow:auto}#big-close{margin-left:auto}}
/* r3 review fixes */
/* phone viewer: show the picture at its real size and let the finger pan, so small text can be read */
@media (max-width:719px){#big .bimg{place-items:start;touch-action:pan-x pan-y pinch-zoom;-webkit-overflow-scrolling:touch}#big .bimg img{max-width:none;max-height:none;width:auto;height:auto}}
/* rail: sticky only when the whole list fits; on short screens it scrolls with the page instead of inside itself */
@media (min-width:1280px) and (max-height:919px){.rail{position:static;max-height:none;overflow:visible}}
/* phone: the options come before the pictures */
@media (max-width:719px){.db .ans{order:-1}}
/* keep each language's words together in buttons, chips and journey tags */
.btn .bil>span,.chip .bil>span,.jt .bil>span{white-space:nowrap}
.owned,.person.you,.mvi.main,.pill.lockp,.ylist li{--muted:var(--owner-muted)}
.col-h .chip .bil>span{white-space:normal}.col-h{min-width:0}.col-h .chip{min-width:0}
.tiles{align-items:start}
@media (max-width:719px){.mbar .btn .bi>.th{line-height:1.5}}
@media (max-width:559px){.thumb{width:96px}}
.ocard,.rrow,.rv a,.dec{scroll-margin-top:calc(var(--tb,0px) + 12px)}
/* review rows: short title, then the answer */
.rv .rb{display:flex;flex-direction:column;gap:2px;min-width:0}
.rv .rt{font-size:14px;font-weight:650}
.rv .rt .th{font-weight:500}
/* answered in the team chat */
.own-n{display:flex;gap:8px;align-items:flex-start;font-weight:600}
.own-n .ic{flex:none;width:20px;height:20px;color:var(--owner);margin-top:2px}
.owned{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:2px solid var(--owner);border-radius:10px;background:var(--owner-bg)}
.ow-h{display:flex;gap:8px;align-items:center;font-weight:700;color:var(--owner)}
.ow-h .ic{width:20px;height:20px}
.ow-h .bil>.th{color:inherit}
.ow-pick{display:flex;gap:12px;align-items:flex-start}
.ow-pick .okey{background:var(--owner-fill);border-color:var(--owner);color:var(--owner-ink)}
.ow-w{display:flex;flex-direction:column;gap:2px;font-size:15px}
.ow-w .lbl{font-size:13px;font-weight:600;color:var(--muted)}
.ow-w q{font-weight:600}
.ow-note{font-size:14px;color:var(--muted)}
.owned .more>summary{display:flex;align-items:center;min-height:44px;font-size:14px;color:var(--muted);cursor:pointer}
.ow-opts{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:6px;font-size:14px}
.ow-opts li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:8px;align-items:start;color:var(--muted)}
.ow-opts li.pick{color:var(--text);font-weight:600}
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}#big[open]{animation:pop .18s ease-out}@keyframes pop{from{opacity:0;transform:scale(.97)}}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
@media print{.top{position:static}.mbar{display:none!important}.js .dec{display:block}}
`;
