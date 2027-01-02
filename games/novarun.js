// NOVA RUN: the first Novamo game (Yvonne 12-29: "fitness games that teens can play with"). You are the runner: step left and right to
// change lanes, squat under the bar, hop over the hurdle, reach up for the star. The camera sees your moves (games/moves.js).
// Loaded only when somebody opens the game. index.html gives it `api` (camera model, coach voice, the figure, saving): see "GAMES" there.
// Rules on purpose: nobody can lose. A missed move only ends the combo, so everybody gets the whole workout. No jumping when the teen said so in the quiz.
// The road moves with the browser's own animations, so it stays smooth while the phone is busy finding your body.
(function () {
  var A = null, G = null, el = {};
  var CUE = { left: "Step left!", right: "Step right!", mid: "Back to the middle!", squat: "Squat!", hop: "Jump!", reach: "Reach up!" };
  var IC = { left: "M20 12H5M11 5l-7 7 7 7", right: "M4 12h15M13 5l7 7-7 7", mid: "M12 4v16M5 20h14", squat: "M12 4v15M5 12l7 7 7-7", hop: "M12 20V5M5 12l7-7 7 7", reach: "M7 21V4M3 8l4-4 4 4M17 21V4M13 8l4-4 4 4" };
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.5l-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z"/></svg>';
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[k] + '"/></svg>'; }
  function $(q) { return el.root.querySelector(q); }
  var mir = function (p) { return p.map(function (s) { return s.split(" ").map(function (q) { var a = q.split(","); return (100 - a[0]) + "," + a[1]; }).join(" "); }); };
  // The coach figure from the front, in the same drawing style as every move in the app.
  function figures(F) {
    var a = ["50,28 50,54", "50,54 43,64 45,78", "50,54 53,72 54,90", "50,31 61,41 56,27", "50,31 40,43 34,53"], b = mir(a), up = function (p) { return p.map(function (s) { return s.split(" ").map(function (q) { var c = q.split(","); return c[0] + "," + (c[1] - 3); }).join(" "); }); };
    b = [b[0], b[2], b[1], b[4], b[3]];
    var mid = ["50,25 50,51", "50,51 47,68 47,85", "50,51 53,68 53,85", "50,28 60,40 60,46", "50,28 40,40 40,46"];
    F.nvrun = { smooth: true, poses: [{ h: [50, 20], p: a }, { h: [50, 17], p: mid }, { h: [50, 20], p: b }, { h: [50, 17], p: mid }] };
    var d = ["50,50 50,72", "50,72 33,75 38,90", "50,72 67,75 62,90", "50,53 62,60 53,63", "50,53 38,60 47,63"];
    F.nvduck = { smooth: true, poses: [{ h: [50, 42], p: d }, { h: [50, 43], p: d }] };
    var h = ["50,22 50,47", "50,47 38,57 43,70", "50,47 62,57 57,70", "50,25 63,20 71,9", "50,25 37,20 29,9"];
    F.nvhop = { smooth: true, poses: [{ h: [50, 14], p: h }, { h: [50, 13], p: up(h) }] };
    var r = ["50,28 50,54", "50,54 45,72 43,90", "50,54 55,72 57,90", "50,31 59,18 61,2", "50,31 41,18 39,2"];
    F.nvreach = { smooth: true, poses: [{ h: [50, 20], p: r }, { h: [50, 19], p: r }] };
  }
  function css() {
    if (document.getElementById("nvrCss")) return; var s = document.createElement("style"); s.id = "nvrCss";
    s.textContent = [
      ".nvr{position:fixed;inset:0;z-index:9600;background:#0B0C0E;color:#fff;overflow:hidden;direction:ltr;font-family:Inter,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}",
      ".nvr *{box-sizing:border-box}.nvr [hidden]{display:none!important}",
      ".nvr-w{position:absolute;inset:0;perspective:700px;perspective-origin:50% var(--hz);overflow:hidden}",
      ".nvr-sky{position:absolute;left:0;right:0;top:0;height:var(--sk);background:radial-gradient(60vw 40% at 50% 100%,rgba(255,46,147,.55),transparent),linear-gradient(168deg,#0B0C0E 0 62%,#FF2E93 62.3% 80%,#D4FF3A 80.3% 88%,#0B0C0E 88.3%)}.nvr-w::before{content:'';position:absolute;inset:0;background:#15171B}",
      ".nvr-3{position:absolute;inset:0;transform-style:preserve-3d;z-index:2}.nvr-3.g{z-index:1}",
      ".nvr-road{position:absolute;left:50%;top:var(--gy);width:calc(var(--lw)*3);height:3600px;margin-left:calc(var(--lw)*-1.5);transform-origin:50% 0;transform:translateZ(400px) rotateX(-90deg);overflow:hidden;background:#23262D;border-left:10px solid #D4FF3A;border-right:10px solid #D4FF3A}",
      ".nvr-road i{position:absolute;inset:-300px 0 0;background:linear-gradient(90deg,transparent calc(33.33% - 4px),#fff calc(33.33% - 4px) calc(33.33% + 4px),transparent calc(33.33% + 4px) calc(66.66% - 4px),#fff calc(66.66% - 4px) calc(66.66% + 4px),transparent calc(66.66% + 4px)),repeating-linear-gradient(#23262D 0 150px,#2D3139 150px 300px)}",
      ".nvr-o{position:absolute;left:50%;top:var(--gy);width:0;height:0;will-change:transform}",
      ".nvr-o>div{position:absolute;bottom:0;transform:translateX(-50%)}",
      ".nvr-block{width:calc(var(--lw)*.88);height:calc(var(--lw)*1.15);background:#FF2E93;border:6px solid #111214;border-radius:18px;box-shadow:inset 0 14px 0 #FF7DBB,0 0 0 4px #fff;display:grid;place-items:center}",
      ".nvr-block svg{width:62%;fill:none;stroke:#111214;stroke-width:4;stroke-linecap:round}",
      ".nvr-gate{width:calc(var(--lw)*3);height:calc(var(--fg)*1.25);border:solid #fff;border-width:0 12px}.nvr-gate b{position:absolute;left:-12px;right:-12px;top:0;height:46%;background:repeating-linear-gradient(115deg,#D4FF3A 0 34px,#111214 34px 60px);border:6px solid #111214;border-radius:14px;box-shadow:0 0 0 4px #D4FF3A}",
      ".nvr-hurdle{width:calc(var(--lw)*3);height:calc(var(--fg)*.24);background:repeating-linear-gradient(90deg,#fff 0 46px,#FF2E93 46px 92px);border:6px solid #111214;border-radius:12px;box-shadow:0 0 0 4px #fff}",
      ".nvr-high{width:calc(var(--lw)*3);height:calc(var(--fg)*1.62);border:solid #D4FF3A;border-width:12px 12px 0;border-radius:40px 40px 0 0;display:flex;justify-content:center;align-items:flex-start}.nvr-high svg{width:calc(var(--fg)*.42);margin-top:-6px;fill:#D4FF3A;stroke:#111214;stroke-width:1.4}",
      ".nvr-star svg{display:block;width:calc(var(--lw)*.44);fill:#fff;stroke:#111214;stroke-width:1.4;margin-bottom:calc(var(--fg)*.32);filter:drop-shadow(0 0 0 #D4FF3A)}.nvr-star{animation:nvrBob .7s ease-in-out infinite alternate}",
      ".nvr-hit>div{animation:nvrHit .32s cubic-bezier(.23,1,.32,1) forwards}.nvr-oops>div{animation:nvrOops .4s cubic-bezier(.23,1,.32,1) forwards}",
      ".nvr-me{position:absolute;left:50%;top:var(--gy);width:0;height:0;z-index:3;transition:transform .2s cubic-bezier(.23,1,.32,1)}",
      ".nvr-me>span{position:absolute;left:0;bottom:-2px;width:46%;height:12px;width:calc(var(--fg)*.5);margin-left:calc(var(--fg)*-.25);border-radius:50%;background:rgba(0,0,0,.45)}",
      ".nvr-fig{position:absolute;bottom:calc(var(--fg)*-.09);left:calc(var(--fg)*-.5);width:var(--fg);height:var(--fg);transition:transform .22s cubic-bezier(.23,1,.32,1)}.nvr-me.hop .nvr-fig{transform:translateY(-34%)}.nvr-me.oops .nvr-fig{animation:nvrShake .35s linear}",
      ".nvr-fig svg{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;visibility:hidden}.nvr-me.run .f-run,.nvr-me.squat .f-squat,.nvr-me.hop .f-hop,.nvr-me.reach .f-reach{visibility:visible}",
      ".nvr .fig .ground{display:none}.nvr .fig g polyline,.nvr .fig g polyline.far{stroke:#fff!important;stroke-width:7;opacity:1!important}.nvr .fig g circle:not(.dot){stroke:#fff!important;stroke-width:4;r:8.5px}.nvr .fig g circle.dot{fill:#fff!important}",
      ".nvr-top{position:absolute;z-index:6;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top));display:flex;align-items:center;gap:8px}",
      ".nvr-sc{display:flex;align-items:center;gap:8px;background:#fff;color:#111214;border-radius:16px;padding:6px 14px 6px 10px;font:900 34px/1 Archivo,'Arial Black',sans-serif;font-style:italic;font-variant-numeric:tabular-nums;box-shadow:5px 5px 0 0 #FF2E93}.nvr-sc svg{width:30px;fill:#D4FF3A;stroke:#111214;stroke-width:2}",
      ".nvr-x2{background:#D4FF3A;color:#111214;border-radius:12px;padding:8px 10px;font:900 20px/1 Archivo,'Arial Black',sans-serif;font-style:italic}",
      ".nvr-top button{min-width:48px;min-height:48px;border:2px solid #fff;border-radius:14px;background:#111214;color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}.nvr-top button svg{width:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.nvr-top .sp{flex:1}",
      ".nvr-bar{position:absolute;z-index:6;left:0;right:0;top:0;height:6px;background:rgba(255,255,255,.2)}.nvr-bar i{display:block;height:100%;background:#D4FF3A;transform-origin:0 50%;transform:scaleX(0)}",
      ".nvr-cue{position:absolute;z-index:5;left:12px;right:12px;top:calc(76px + env(safe-area-inset-top));display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;pointer-events:none}",
      ".nvr-cue b{display:inline-flex;align-items:center;gap:12px;background:#D4FF3A;color:#111214;border-radius:20px;padding:12px 22px;font:900 clamp(34px,10.5vw,76px)/1 Archivo,'Arial Black',sans-serif;font-style:italic;letter-spacing:-.02em;box-shadow:7px 7px 0 0 #FF2E93;animation:nvrPop .18s cubic-bezier(.23,1,.32,1)}.nvr-cue b svg{width:.95em;fill:none;stroke:currentColor;stroke-width:3.6;stroke-linecap:round;stroke-linejoin:round;flex:none}",
      ".nvr-cue p{margin:0;background:#fff;color:#111214;border-radius:14px;padding:10px 16px;font-weight:700;font-size:clamp(18px,4.8vw,26px);line-height:1.3;max-width:640px}",
      ".nvr-cam{position:absolute;z-index:6;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));width:min(24vw,12vh,170px);aspect-ratio:3/4;border-radius:16px;overflow:hidden;border:4px solid #FF2E93;background:#23262D}.nvr-cam.ok{border-color:#D4FF3A}.nvr-cam video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1);display:block}",
      ".nvr-find .nvr-cam{right:50%;transform:translateX(50%);bottom:calc(20px + env(safe-area-inset-bottom));width:min(84vw,56vh);max-height:62vh;aspect-ratio:3/4}.nvr-find .nvr-me,.nvr-find .nvr-top .nvr-sc{visibility:hidden}",
      ".nvr-cd{position:absolute;inset:0;z-index:7;display:grid;place-items:center;font:900 clamp(130px,42vw,280px)/1 Archivo,'Arial Black',sans-serif;font-style:italic;color:#D4FF3A;-webkit-text-stroke:6px #111214;paint-order:stroke fill;pointer-events:none}",
      ".nvr-p{position:absolute;inset:0;z-index:8;overflow-y:auto;display:grid;place-items:center;padding:calc(18px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));background:rgba(11,12,14,.78);touch-action:pan-y}",
      ".nvr-c{width:100%;max-width:460px;background:#fff;color:#111214;border-radius:22px;padding:20px;display:grid;gap:14px;box-shadow:9px 9px 0 0 #FF2E93}",
      ".nvr-c h2{margin:0;font:900 clamp(36px,11vw,50px)/.95 Archivo,'Arial Black',sans-serif;font-style:italic;letter-spacing:-.03em;color:#111214}.nvr-c p{margin:0;font-size:16px;line-height:1.45;color:#111214}.nvr-c h3{margin:0;font-size:16px;color:#111214}",
      ".nvr-how{display:grid;grid-template-columns:repeat(auto-fit,minmax(58px,1fr));gap:6px;margin:0;padding:0;list-style:none}.nvr-how li{background:#111214;color:#fff;border-radius:14px;padding:8px 4px 10px;text-align:center;font-weight:800;font-size:14px}.nvr-how .hf{height:62px;display:grid;place-items:center}.nvr-how .fig{width:62px!important;height:62px!important;max-width:none}",
      ".nvr-ch{display:flex;flex-wrap:wrap;gap:8px}.nvr-ch button{flex:1;min-height:48px;border:2px solid #111214;border-radius:14px;background:#fff;color:#111214;font:800 16px Inter,sans-serif;cursor:pointer;padding:0 10px}.nvr-ch button[aria-pressed=true]{background:#D4FF3A;box-shadow:3px 3px 0 0 #111214}",
      ".nvr-c ul.nvr-safe{margin:0;padding-left:18px;display:grid;gap:4px;font-size:15px;line-height:1.4}",
      ".nvr-b{min-height:56px;border:2px solid #111214;border-radius:16px;background:#D4FF3A;color:#111214;font:900 18px Inter,sans-serif;cursor:pointer;box-shadow:5px 5px 0 0 #111214;transition:transform .14s cubic-bezier(.23,1,.32,1)}.nvr-b:active{transform:translate(2px,2px)}.nvr-b.g{background:#fff;box-shadow:none;min-height:50px;font-size:16px}",
      ".nvr :focus-visible{outline:3px solid #FF2E93;outline-offset:2px}",
      ".nvr-big{display:flex;align-items:center;gap:12px;font:900 76px/1 Archivo,'Arial Black',sans-serif;font-style:italic;font-variant-numeric:tabular-nums}.nvr-big svg{width:62px;fill:#D4FF3A;stroke:#111214;stroke-width:1.6}",
      ".nvr-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px}.nvr-st div{background:#F2F3F5;border-radius:14px;padding:10px}.nvr-st b{display:block;font:900 28px/1 Archivo,'Arial Black',sans-serif;font-variant-numeric:tabular-nums}.nvr-st span{font-size:14px;font-weight:600}",
      ".nvr-new{justify-self:start;background:#FF2E93;border-radius:10px;padding:6px 12px;font-weight:900}",
      "@keyframes nvrBob{to{margin-bottom:10px}}@keyframes nvrPop{from{transform:scale(.9);opacity:.4}}@keyframes nvrHit{to{transform:translateX(-50%) scale(1.35);opacity:0}}@keyframes nvrOops{to{transform:translate(-50%,-30px) rotate(9deg);opacity:0}}@keyframes nvrShake{25%{transform:translateX(-9px)}75%{transform:translateX(9px)}}",
      "@media (orientation:landscape) and (max-height:520px){.nvr-cue{top:calc(64px + env(safe-area-inset-top))}.nvr-cue b{font-size:34px;padding:8px 18px}.nvr-cam{width:96px}.nvr-find .nvr-cam{width:auto;height:52vh}}",
      "@media (prefers-reduced-motion:reduce){.nvr-star,.nvr-cue b,.nvr-me.oops .nvr-fig{animation:none}}"
    ].join("\n"); document.head.appendChild(s);
  }

  // ---------- the road ----------
  var FAR = 3000, NEAR = 420;
  function size() {
    var w = el.root.clientWidth, h = el.root.clientHeight, lw = Math.min(w * 0.31, h * 0.24, 210);
    el.root.style.setProperty("--lw", lw + "px"); el.root.style.setProperty("--hz", Math.round(h * 0.42) + "px"); el.root.style.setProperty("--gy", Math.round(h * (w > h ? 0.92 : 0.8)) + "px"); el.root.style.setProperty("--sk", Math.round(h * 0.42 + h * (w > h ? 0.5 : 0.38) * 700 / 3900) + "px"); el.root.style.setProperty("--fg", Math.min(h * 0.3, lw * 1.75) + "px");
    if (G) { G.lw = lw; meAt(); }
  }
  function meAt() { el.me.style.transform = "translate3d(" + (G.lane * G.lw) + "px,0,0)"; }
  function roadGo(on) { if (!el.road.getAnimations) return; var a = G.roadA || (G.roadA = el.road.animate([{ transform: "translateY(300px)" }, { transform: "translateY(0)" }], { duration: 300, iterations: Infinity })); a.effect.updateTiming({ duration: 300 / FAR * G.ap(G.t) }); on ? a.play() : a.pause(); }
  var HTML = { block: '<div class="nvr-block"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></div>', squat: '<div class="nvr-gate"><b></b></div>', hop: '<div class="nvr-hurdle"></div>', reach: '<div class="nvr-high">' + STAR + '</div>', star: '<div class="nvr-star">' + STAR + '</div>' };
  function put(it, lane) {
    var d = document.createElement("div"), x = lane * G.lw, ap = G.ap(it.at); d.className = "nvr-o"; d.innerHTML = HTML[it.k]; el.d3.insertBefore(d, el.d3.firstChild); // later = further away = drawn first
    var a = d.animate([{ transform: "translate3d(" + x + "px,0," + -FAR + "px)" }, { transform: "translate3d(" + x + "px,0," + NEAR + "px)" }], { duration: ap * (FAR + NEAR) / FAR, fill: "both" });
    a.currentTime = G.t - (it.at - ap); it.els.push(d); it.an.push(a);
  }
  // ---------- the course: stars show the way, then a move. Faster in three steps. ----------
  function course(ms, no) {
    var L = [], t = 3200, lane = 0, last = "", run = 0, kinds = [["block", 4], ["squat", no.squat ? 0 : 2.6], ["hop", no.hop ? 0 : 2.2], ["reach", no.reach ? 0 : 1.7]], sum = kinds.reduce(function (a, k) { return a + k[1]; }, 0), first = ["block"].concat(kinds.slice(1).filter(function (k) { return k[1]; }).map(function (k) { return k[0]; }));
    while (t < ms - 1200) {
      var p = t / ms, gap = p < 0.33 ? 2700 : p < 0.66 ? 2300 : 2000, k = first.shift();
      if (!k) do { var r = Math.random() * sum; for (var i = 0; i < kinds.length; i++) if ((r -= kinds[i][1]) < 0) { k = kinds[i][0]; break; } k = k || "block"; } while (k === last && k !== "block" || k === "block" && last === "block" && run > 1);
      run = k === last ? run + 1 : 0; last = k;
      var it = { k: k, at: t };
      if (k === "block") { var to = lane === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.random() < 0.7 ? 0 : -lane; it.open = to; it.dir = to === 0 ? "mid" : to < 0 ? "left" : "right"; if (Math.abs(to - lane) === 2) it.at += 500, t += 500; lane = to; }
      L.push(it);
      [0.32, 0.5, 0.68].forEach(function (f) { L.push({ k: "star", at: it.at + gap * f, lane: lane }); });
      t += gap;
    }
    return L.sort(function (a, b) { return a.at - b.at; });
  }
  // ---------- sound: a small drum loop made on the device, and little sounds for stars and misses ----------
  function tone(f, t, d, v, type, f2) { var c = A.ac(); if (!c || G.mute) return; try { var o = c.createOscillator(), g = c.createGain(); o.type = type || "square"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) {} }
  function hat(t) { var c = A.ac(); if (!c || G.mute) return; try { if (!G.noise) { G.noise = c.createBuffer(1, 1500, c.sampleRate); var q = G.noise.getChannelData(0); for (var i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length); } var s = c.createBufferSource(), g = c.createGain(), h = c.createBiquadFilter(); h.type = "highpass"; h.frequency.value = 7000; s.buffer = G.noise; g.gain.value = 0.05; s.connect(h); h.connect(g); g.connect(c.destination); s.start(t); } catch (e) {} }
  function beat() {
    var c = A.ac(); if (!c || !G || G.phase !== "run" || G.held) return; if (!G.bt || G.bt < c.currentTime - 0.1) G.bt = c.currentTime + 0.05;
    while (G.bt < c.currentTime + 0.35) { var p = G.t / G.ms, s = 60 / (p < 0.33 ? 116 : p < 0.66 ? 126 : 136) / 2, i = G.bi = ((G.bi || 0) + 1) % 16, n = [0, 0, 3, 0, 5, 5, 3, 7][i >> 1];
      if (i % 4 === 0) tone(150, G.bt, 0.16, 0.22, "sine", 45); if (i % 2) hat(G.bt); if (i % 2 === 0) tone(55 * Math.pow(2, n / 12), G.bt, s * 1.6, 0.05, "sawtooth"); G.bt += s; }
  }
  function sfx(k) { var c = A.ac(); if (!c) return; var t = c.currentTime + 0.01; if (k === "star") tone(880 + Math.min(G.combo, 12) * 50, t, 0.12, 0.05, "triangle"); else if (k === "ok") { tone(523, t, 0.1, 0.06, "square"); tone(784, t + 0.08, 0.16, 0.06, "square"); } else tone(190, t, 0.22, 0.07, "sawtooth", 90); }

  // ---------- screens ----------
  function panel(h) { el.p.innerHTML = '<div class="nvr-c">' + h + '</div>'; el.p.hidden = false; el.p.scrollTop = 0; el.top.style.visibility = "hidden"; }
  function noPanel() { el.p.hidden = true; el.p.innerHTML = ""; el.top.style.visibility = ""; }
  function cue(k, small) { var h = (k ? "<b>" + ico(k) + "<span>" + CUE[k] + "</span></b>" : "") + (small ? "<p>" + small + "</p>" : ""); if (el.cue.getAttribute("data-k") === k + "|" + small) return; el.cue.setAttribute("data-k", k + "|" + small); el.cue.innerHTML = h; }
  function pose(k) { if (G.pose === k) return; G.pose = k; el.me.className = "nvr-me " + k; }
  function flash(c) { el.me.classList.remove(c); void el.me.offsetWidth; el.me.classList.add(c); }
  function score() { el.sc.textContent = G.score; el.x2.hidden = G.combo < 5; el.x2.textContent = "×" + mult(); }
  function mult() { return G.combo >= 10 ? 3 : G.combo >= 5 ? 2 : 1; }
  function moves() { var n = G.no; return [["left", "Step", "f-side", "nvrun"]].concat(n.squat ? [] : [["squat", "Squat", "", "nvduck"]], n.hop ? [] : [["hop", "Jump", "", "nvhop"]], n.reach ? [] : [["reach", "Reach", "", "nvreach"]]); }
  function start() {
    var n = G.no; G.phase = "ask"; el.root.classList.remove("nvr-find");
    panel('<h2>Nova Run</h2><p>You are the runner. Your body moves the coach, so no buttons.</p>' +
      '<ul class="nvr-how">' + moves().map(function (m) { return '<li><span class="hf">' + A.fig(m[3], 1) + '</span>' + m[1] + '</li>'; }).join("") + '</ul>' +
      (n.why ? '<p>You told me to go easy on some moves, so I left them out.</p>' : "") +
      '<h3>How long?</h3><div class="nvr-ch">' + [1, 2, 3].map(function (m) { return '<button type="button" data-g="min' + m + '" aria-pressed="' + (G.min === m) + '">' + m + ' min</button>'; }).join("") + '</div>' +
      (n.lock ? "" : '<div class="nvr-ch"><button type="button" data-g="quiet" aria-pressed="' + !!n.hop + '">' + (n.hop ? "No jumping: on" : "No jumping (quiet)") + '</button></div>') +
      '<ul class="nvr-safe"><li>Clear the floor: 2 big steps of free space on each side.</li><li>Put your phone up at hip height, 2 to 3 big steps away.</li><li>Tell a parent you are using the camera. The video stays on your device and is never saved.</li><li>Stop if anything hurts.</li></ul>' +
      '<button class="nvr-b" type="button" data-g="cam">Turn on camera and play</button><button class="nvr-b g" type="button" data-g="tap">Try it with my fingers</button><button class="nvr-b g" type="button" data-g="x">Not now</button>');
  }
  function fail(h) { camOff(); panel('<h2>No camera yet</h2>' + h + '<button class="nvr-b" type="button" data-g="cam">Try again</button><button class="nvr-b g" type="button" data-g="tap">Try it with my fingers</button><button class="nvr-b g" type="button" data-g="x">Close</button>'); G.phase = "ask"; }

  // ---------- camera ----------
  function camOn(then) {
    var g = G; g.tap = false; noPanel(); g.phase = "load"; el.root.classList.add("nvr-find"); cue("", "Starting the camera...");
    A.camera(el.v).then(function (st) {
      if (G !== g || g.phase !== "load") { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      g.stream = st; el.cam.hidden = false; cue("", "Camera on! Loading the coach...");
      return A.model(points).then(function () { if (G !== g || g.phase !== "load") return; g.mv = new window.NVMoves(A.ar(el.v)); g.errs = 0; g.lastSeen = 0; g.busy = false; g.eyes = true; then(); });
    }).catch(function (e) { if (G === g) fail(A.camHelp(e)); });
  }
  function camOff() { if (!G) return; try { if (G.stream) G.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} if (G.stream) A.modelOff(); G.stream = null; G.eyes = false; // eyes: the body model is ready (asking it earlier breaks it)
     el.v.srcObject = null; el.cam.hidden = true; }
  function look(now) {
    if (!G.stream || !G.eyes || G.busy || el.v.readyState < 2 || now - (G.sent || 0) < 55) return; var g = G; g.busy = true; g.sent = now;
    A.see(el.v).then(function () { g.busy = false; g.errs = 0; }, function () { g.busy = false; if (++g.errs > 8 && G === g) fail("<p>The camera coach stopped working on this device.</p>"); });
  }
  function points(P) {
    if (!G || !G.mv) return; var now = Date.now(), o = G.mv.push(P, now); if (o.seen) G.lastSeen = now;
    el.cam.classList.toggle("ok", o.seen); G.side = o.side; G.ready = o.ready;
    act(o.ready ? { lane: o.lane, squat: o.squat, hop: o.hop, reach: o.reach, got: o.got } : null, now);
  }
  // A move arrived, from the camera or from the fingers.
  function act(o, now) {
    if (!o) return;
    if (o.lane !== G.lane) { G.lane = o.lane; meAt(); }
    ["squat", "hop", "reach"].forEach(function (k) { if (o[k] && !G.no[k]) { G.last[k] = G.t; G.lastReal[k] = now; } });
    if (G.phase === "run" && !G.held && !G.tap) o.got.forEach(function (k) { G.did[k]++; });
    pose(o.hop && !G.no.hop ? "hop" : o.squat ? "squat" : o.reach ? "reach" : "run");
  }
  function finger(k) {
    if (!G || !G.tap || G.phase !== "run" || G.held) return; var o = { lane: G.lane, got: [] };
    if (k === "left") o.lane = Math.max(-1, G.lane - 1); else if (k === "right") o.lane = Math.min(1, G.lane + 1); else o[k === "up" ? "hop" : "squat"] = true;
    act(o, Date.now()); if (k === "up") { G.last.reach = G.last.hop = G.t; if (near() === "reach") pose("reach"); }
    clearTimeout(G.pt); if (k === "up" || k === "down") G.pt = setTimeout(function () { if (G) pose("run"); }, 480);
  }
  function near() { for (var i = 0; i < G.list.length; i++) { var it = G.list[i]; if (it.k !== "star" && !it.done && it.at > G.t - 200) return it.at - G.t < 1300 ? it.k : ""; } return ""; }

  // ---------- 1. find you, 2. try each move once (first time only), 3. go ----------
  function find() { G.phase = "find"; G.t0 = Date.now(); G.mv.again(); G.said = 0; el.root.classList.add("nvr-find"); cue("", "Step back until I can see your head and hips. Stand in the middle."); A.say("Step back until I can see you, and stand in the middle.", true); }
  function learn() {
    G.phase = "learn"; el.root.classList.remove("nvr-find"); G.les = ["left", "mid", "right", "mid"].concat(G.no.squat ? [] : ["squat"], G.no.hop ? [] : ["hop"], G.no.reach ? [] : ["reach"]); G.li = -1; G.good = 0; next();
  }
  function next() { G.li++; G.lt = Date.now(); if (G.li >= G.les.length) { count(); return; } var k = G.les[G.li]; cue(k, "Try it! " + (G.li + 1) + " of " + G.les.length); A.say(CUE[k], true); }
  function learnTick(now) {
    if (G.gap) { if (now > G.gap) { G.gap = 0; next(); } return; }
    var k = G.les[G.li], ok = k === "left" ? G.lane === -1 : k === "right" ? G.lane === 1 : k === "mid" ? G.lane === 0 : (G.lastReal[k] || 0) > G.lt + 150;
    if (ok) { G.good++; sfx("ok"); G.gap = now + 550; cue(k, "Got it!"); } else if (now - G.lt > 9000) { G.gap = now + 100; }
  }
  function count() {
    G.phase = "count"; G.lane = G.tap ? 0 : G.lane; meAt(); el.root.classList.remove("nvr-find"); cue("", G.tap ? "Swipe left, right, up and down. Or use the arrow keys." : "Jog on the spot. Here we go!"); var n = 3, g = G;
    (function step() { if (G !== g || g.phase !== "count") return; el.cd.hidden = false; el.cd.textContent = n || "Go!"; A.beep(!n); if (n--) { g.ct = setTimeout(step, 900); return; } g.ct = setTimeout(function () { if (G !== g) return; el.cd.hidden = true; if (g.t > 0) { g.phase = "run"; hold(false); } else run(); }, 500); })();
  }
  function run() {
    G.phase = "run"; G.held = false; G.ms = G.min * 60000; G.t = 0; G.list = course(G.ms, G.no); G.score = G.combo = G.top = G.hits = G.tries = 0; G.did = { step: 0, squat: 0, hop: 0, reach: 0 }; G.last = {}; G.at = performance.now(); score(); cue("", ""); roadGo(true); clearInterval(G.bv); G.bv = setInterval(beat, 100);
  }
  function hold(on, why) {
    if (!G || G.phase !== "run" || G.held === on) return; G.held = on; G.at = performance.now(); G.bt = 0; el.root.classList.toggle("nvr-held", on);
    G.list.forEach(function (it) { (it.an || []).forEach(function (a) { try { on ? a.pause() : a.playState !== "finished" && a.play(); } catch (e) {} }); }); roadGo(!on);
    if (on && why) { cue("", why); A.say(why, true); }
  }
  function clearRoad() { if (G.list) G.list.forEach(function (it) { (it.els || []).forEach(function (d) { d.remove(); }); it.els = []; it.an = []; }); }
  function judge(it) { // null = not yet, true = good, false = missed. Wide windows: the camera sees you a moment later, and teens differ.
    var d = G.t - it.at;
    if (it.k === "star") return d < -110 ? null : it.lane === G.lane ? true : d > 200 ? false : null;
    if (it.k === "block") return d < -40 ? null : it.open === G.lane ? true : d > 330 ? false : null;
    if (d < -30) return null; var l = G.last[it.k]; return l != null && l > it.at - (it.k === "hop" ? 750 : 500) ? true : d > 420 ? false : null;
  }
  function tick(ts) {
    if (!G) return; G.raf = requestAnimationFrame(tick); var now = Date.now(); look(now);
    if (G.phase === "find") {
      if (G.ready) { sfx("ok"); if (G.t > 0) count(); else if (G.first) learn(); else count(); return; }
      if (now - G.t0 > 6000 && now - G.said > 7000) { G.said = now; var m = G.side ? "Face the camera." : now - G.lastSeen < 800 ? "I see you! Stand still for a second." : A.dark() ? "It's a bit dark. Turn on a light or face a window." : "Step back until I can see your head and hips. Stand in the middle."; cue("", m); A.say(m); }
      return;
    }
    if (G.phase === "learn") { learnTick(now); return; }
    if (G.phase !== "run") return;
    if (G.wait) return; // Paused: only a button goes on
    if (!G.tap) { // out of the picture: the game waits for you
      if (!G.held && now - G.lastSeen > 1800) { hold(true, "Step back into the picture."); G.back = 0; return; }
      if (G.held) { if (!G.ready || now - G.lastSeen > 300) G.back = 0; else if (!G.back) G.back = now; else if (now - G.back > 900) { hold(false); cue("", ""); } }
    }
    if (G.held) return;
    G.t += Math.min(1500, ts - G.at); G.at = ts; if (G.t < 0) G.t = 0;
    el.bar.style.transform = "scaleX(" + Math.min(1, G.t / G.ms) + ")";
    var c = "", i, it;
    for (i = 0; i < G.list.length; i++) {
      it = G.list[i]; if (it.gone) continue; var ap = G.ap(it.at); if (it.at - ap > G.t) break;
      if (!it.els) { it.els = []; it.an = []; if (it.k === "block") [-1, 0, 1].forEach(function (l) { if (l !== it.open) put(it, l); }); else put(it, it.k === "star" ? it.lane : 0); }
      if (!it.done) {
        var j = judge(it); if (j !== null) done(it, j);
        else if (!c && it.k !== "star" && it.at - G.t < 1750) { c = it.k === "block" ? (it.open === G.lane ? "" : it.open < G.lane ? (it.open === 0 ? "mid" : "left") : it.open === 0 ? "mid" : "right") : it.k; if (c && !it.told) { it.told = true; A.say(CUE[c], true); } if (c) G.cueT = G.t; }
      }
      if (G.t > it.at + 700) { it.gone = true; it.els.forEach(function (d) { d.remove(); }); }
    }
    if (c) cue(c, ""); else if (G.t - (G.msgT || -9999) > 900) cue("", "");
    if (G.t >= G.ms) finish();
  }
  function done(it, ok) {
    it.done = true; it.els.forEach(function (d) { d.classList.add(ok ? "nvr-hit" : "nvr-oops"); });
    if (it.k === "star") { if (ok) { G.score += mult(); sfx("star"); score(); } else it.els[0].classList.remove("nvr-oops"); return; }
    if (it.k === "block" && ok) it.els.forEach(function (d) { d.classList.remove("nvr-hit"); });
    G.tries++; G.msgT = G.t;
    if (ok) { G.hits++; G.combo++; G.top = Math.max(G.top, G.combo); G.score += 5 * mult(); sfx("ok"); cue("", G.combo === 5 ? "5 in a row! Stars count double." : G.combo === 10 ? "10 in a row! Stars count triple." : ["Nice!", "Yes!", "Strong!", "Perfect!", "So good!"][G.hits % 5]); if (G.combo === 5 || G.combo === 10) A.say(G.combo + " in a row!"); }
    else { G.combo = 0; sfx("no"); flash("oops"); cue("", "Almost! Get the next one."); }
    score();
  }
  function finish(early) {
    if (!G || G.phase === "end") return; var g = G; g.phase = "end"; roadGo(false); clearInterval(g.bv); clearRoad(); cue("", ""); camOff(); A.hush();
    var R = g.tap ? { mins: 0 } : A.done({ ms: Math.min(g.t, g.ms), score: g.score, combo: g.top, full: !early }), d = g.did, st = [];
    if (!g.tap) [["step", "side steps"], ["squat", "squats"], ["hop", "jumps"], ["reach", "reaches"]].forEach(function (x) { if (d[x[0]]) st.push([d[x[0]], x[1]]); });
    st.push([g.top, "best combo"]); g.first = false;
    if (!early && !g.tap) A.say(R.best ? "New best! " + g.score + " stars." : "You did it! " + g.score + " stars.", true);
    panel('<h2>' + (early ? "Good start!" : R.best ? "New best!" : "You did it!") + '</h2><div class="nvr-big">' + STAR + g.score + '</div>' +
      (R.old && !R.best ? '<p>Your best is ' + R.old + '.</p>' : "") + '<div class="nvr-st">' + st.map(function (x) { return "<div><b>" + x[0] + "</b><span>" + x[1] + "</span></div>"; }).join("") + '</div>' +
      (g.tap ? '<p>Now try it with your whole body. That is what earns minutes and XP.</p>' : R.mins ? '<p>' + R.mins + ' min added to today. +' + R.xp + ' XP</p>' : '<p>Play for one minute or more to add it to today.</p>') +
      (g.tap ? '<button class="nvr-b" type="button" data-g="menu">Play with my body</button><button class="nvr-b g" type="button" data-g="tap">Play again</button>' : '<button class="nvr-b" type="button" data-g="cam">Play again</button><button class="nvr-b g" type="button" data-g="menu">Change the time</button>') + '<button class="nvr-b g" type="button" data-g="x">Done</button>');
  }
  function stop() { // the X: while running, wait and ask
    if (G.phase === "run") { hold(true); G.wait = true; cue("", ""); panel('<h2>Paused</h2><button class="nvr-b" type="button" data-g="go">Keep going</button><button class="nvr-b g" type="button" data-g="end">Finish now</button>'); } else close();
  }
  function goOn() { noPanel(); G.wait = false; if (G.tap || G.stream) { G.lastSeen = Date.now(); G.phase = "count"; count(); } else camOn(function () { find(); }); }
  function close() { if (!G) return; var g = G; clearTimeout(g.ct); clearTimeout(g.pt); clearInterval(g.bv); cancelAnimationFrame(g.raf); clearRoad(); camOff(); A.hush(); G = null; el.root.remove(); el = {}; document.body.classList.remove("gm-on"); document.removeEventListener("keydown", key); window.removeEventListener("resize", size); document.removeEventListener("visibilitychange", hid); A.closed(); }
  function hid() { if (!document.hidden || !G) return; if (G.phase === "run") { stop(); camOff(); } else if (G.stream) { clearTimeout(G.ct); el.cd.hidden = true; camOff(); cue("", ""); start(); } } // left the app: camera off
  function key(e) { if (!G) return; if (e.key === "Escape") { stop(); return; } var k = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[e.key]; if (k && G.tap && G.phase === "run") { e.preventDefault(); finger(k); } }
  function click(e) {
    var b = e.target.closest("[data-g]"); if (!b || !G) return; var a = b.getAttribute("data-g"); A.wake();
    if (/^min/.test(a)) { G.min = +a.slice(3); start(); }
    else if (a === "quiet") { G.no.hop = !G.no.hop; start(); }
    else if (a === "cam") { reset(); camOn(find); }
    else if (a === "tap") { reset(); G.tap = true; noPanel(); count(); }
    else if (a === "menu") start(); else if (a === "go") goOn(); else if (a === "end") finish(true); else if (a === "x") close(); else if (a === "stop") stop();
    else if (a === "snd") { G.mute = !G.mute; A.mute(G.mute); snd(); }
  }
  function reset() { G.t = 0; G.wait = false; G.held = false; G.lane = 0; G.last = {}; G.lastReal = {}; G.msgT = null; G.ready = false; el.bar.style.transform = "scaleX(0)"; pose("run"); meAt(); }
  function snd() { var b = $("[data-g=snd]"); b.setAttribute("aria-label", G.mute ? "Turn the music on" : "Turn the music off"); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z' + (G.mute ? "M16 9l6 6M22 9l-6 6" : "M15.5 9a4 4 0 0 1 0 6M18.5 6a8.5 8.5 0 0 1 0 12") + '"/></svg>'; }
  // api: see "GAMES" in index.html. o = { min, no: { squat, hop, reach, why, lock }, first, mute }
  function open(api, o) {
    if (G) return; A = api; css(); figures(A.figs); var r = document.createElement("div"); r.className = "nvr"; r.setAttribute("role", "dialog"); r.setAttribute("aria-modal", "true"); r.setAttribute("aria-label", "Nova Run");
    r.innerHTML = '<div class="nvr-w"><div class="nvr-sky"></div><div class="nvr-3 g"><div class="nvr-road"><i></i></div></div><div class="nvr-3"><div class="nvr-me run"><span></span><div class="nvr-fig">' + [["nvrun", "run"], ["nvduck", "squat"], ["nvhop", "hop"], ["nvreach", "reach"]].map(function (f) { return A.fig(f[0], 0.34).replace('class="fig"', 'class="fig f-' + f[1] + '"'); }).join("") + '</div></div></div></div>' +
      '<div class="nvr-bar"><i></i></div><div class="nvr-top"><div class="nvr-sc">' + STAR + '<span>0</span></div><div class="nvr-x2" hidden>×2</div><span class="sp"></span><button type="button" data-g="snd"></button><button type="button" data-g="stop" aria-label="Pause"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button></div>' +
      '<div class="nvr-cue" aria-live="polite"></div><div class="nvr-cam" hidden><video playsinline muted aria-label="Your camera, mirrored. It stays on your device."></video></div><div class="nvr-cd" hidden></div><div class="nvr-p" hidden></div>';
    document.body.appendChild(r); document.body.classList.add("gm-on"); el.root = r; el.d3 = $(".nvr-3:not(.g)"); el.road = $(".nvr-road i"); el.me = $(".nvr-me"); el.top = $(".nvr-top"); el.sc = $(".nvr-sc span"); el.x2 = $(".nvr-x2"); el.bar = $(".nvr-bar i"); el.cue = $(".nvr-cue"); el.cam = $(".nvr-cam"); el.v = $("video"); el.cd = $(".nvr-cd"); el.p = $(".nvr-p");
    G = { phase: "ask", min: o.min || 2, no: o.no || {}, first: o.first, mute: !!o.mute, t: 0, lane: 0, last: {}, lastReal: {}, score: 0, combo: 0, pose: "run", ap: function (t) { var p = t / (G.min * 60000); return p < 0.33 ? 3000 : p < 0.66 ? 2700 : 2400; } };
    size(); snd(); r.addEventListener("click", click); document.addEventListener("keydown", key); window.addEventListener("resize", size); document.addEventListener("visibilitychange", hid);
    var tx = 0, ty = 0, sw = false; r.addEventListener("pointerdown", function (e) { tx = e.clientX; ty = e.clientY; sw = true; });
    r.addEventListener("pointermove", function (e) { if (!sw || !G || !G.tap) return; var dx = e.clientX - tx, dy = e.clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return; sw = false; finger(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down"); });
    start(); G.raf = requestAnimationFrame(tick);
  }
  window.NVRun = { open: open, close: close, _: { state: function () { return G; }, points: points, finger: finger } };
})();
