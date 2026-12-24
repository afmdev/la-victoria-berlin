// Renders the 15 s Christmas voucher Instagram story (1080x1920, English) frame by frame,
// reusing the SVGs of the live modal (scripts/xmas.js).
//   python3 -m http.server 8765        (from the repo root)
//   node scripts/tools/xmas-story.js preview /tmp/story   → a few stills
//   node scripts/tools/xmas-story.js render /tmp/story    → 450 frames in /tmp/story/
//   ffmpeg -framerate 30 -i /tmp/story/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart story.mp4
const { chromium } = require("playwright");
const path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const fs = require("fs");
const OUT = process.argv[3] || "story";
const MODE = process.argv[2] || "preview";
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const p = await c.newPage();
  await p.route(/s3y\.io/, (r) => r.abort());
  // The modal only exists during the campaign, so pretend it is mid-December.
  await p.clock.setFixedTime(new Date("2026-12-15T12:00:00+01:00"));
  await p.goto("http://localhost:8765/en/index.html");
  await p.waitForSelector("dialog[open] .xm-heart", { timeout: 8000 });
  await p.waitForTimeout(300);
  const LOGO = fs
    .readFileSync(
      path.join(
        ROOT,
        "assets/svg/logos/la-victoria-berlin-peruvian-street-food-black-header-white-1.svg",
      ),
      "utf8",
    )
    .replace(/<\?xml[^>]*>/, "")
    .replace(/#ffcc00/gi, "#1d1d1b");
  const SPARK = fs
    .readFileSync(
      path.join(ROOT, "assets/svg/icons/icon-star-2-la-victoria-berlin-yellow.svg"),
      "utf8",
    )
    .replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>/g, "");
  await p.evaluate(
    ([SPARK, LOGO]) => {
      let seed = 7;
      const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      const get = (s) => document.querySelector(s).outerHTML;
      const star = get(".xm-star"),
        fir = get(".xm-fir"),
        straw = get(".xm-straw");
      const heart = get(".xm-heart")
        .replace(">Frohe<", ">Merry<")
        .replace(">Weihnachten<", ">Christmas<")
        .replace('textLength="50"', 'textLength="46"');
      const baubles = [...document.querySelectorAll(".xm-bauble")].map((e) => e.outerHTML);
      const strip = document.querySelector(".xmas-lights").style.getPropertyValue("--strip");
      document.querySelector("dialog").close();
      document.querySelectorAll(".xmas-bar,.xmas-snow,.xmas-lights").forEach((e) => e.remove());
      const colors = ["#ff5964", "#44e3c9", "#fff8dc", "#ffa53d"];
      let glows = "";
      for (let i = 0; i < 23; i++) {
        const k = i % 4,
          c = colors[k],
          d = (0.2 + i * 0.05).toFixed(2),
          dur = (2.4 + rnd() * 2.6).toFixed(2);
        glows += `<span class="g" style="left:${24 + i * 48}px;top:${k % 2 ? 28 : 24}px;--c:${c};animation:on .35s ease-out ${d}s both, blink ${dur}s ease-in-out ${(+d + 0.35).toFixed(2)}s infinite"></span>`;
      }
      let snow = "";
      for (let i = 0; i < 70; i++) {
        const s = (3 + rnd() * 9).toFixed(1),
          dur = (9 + rnd() * 9).toFixed(2),
          f = ["fa", "fb", "fc"][i % 3];
        snow += `<i style="left:${(rnd() * 100).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${(0.35 + rnd() * 0.6).toFixed(2)};animation:${f} ${dur}s linear ${(-rnd() * 18).toFixed(2)}s infinite"></i>`;
      }
      const pop = (d) => `animation:pop .6s cubic-bezier(.3,1.6,.5,1) ${d}s both`;
      document.body.innerHTML = `
  <style>
   html,body{margin:0!important;padding:0!important;border:0!important;width:1080px;height:1920px;overflow:hidden;background:none!important}body::before,body::after{display:none!important}
   .s{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Barlow Condensed',sans-serif;color:#fff;
     background:radial-gradient(circle at 50% 36%,rgba(255,240,200,.35),transparent 40%),#b09dd0}
   .s svg{position:static!important;width:100%!important;height:auto!important;animation:none!important;transform:none!important;filter:none!important;opacity:1!important}
   .lights{position:absolute;left:0;right:0;top:0;height:64px;background-image:${strip};background-repeat:repeat-x;background-size:192px 40px;z-index:9}
   .g{position:absolute;width:14px;height:20px;margin:-10px 0 0 -7px;border-radius:50%;background:var(--c);box-shadow:0 0 8px 2px var(--c),0 0 24px 6px var(--c)}
   @keyframes on{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}
   @keyframes blink{0%,100%{opacity:1}45%{opacity:.25}55%{opacity:.3}}
   .snow i{position:absolute;top:-20px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.9),0 1px 3px rgba(80,50,120,.25)}
   @keyframes fa{from{transform:translate(0,0)}to{transform:translate(60px,1980px)}}
   @keyframes fb{from{transform:translate(0,0)}to{transform:translate(-50px,1980px)}}
   @keyframes fc{0%{transform:translate(0,0)}50%{transform:translate(40px,990px)}100%{transform:translate(-10px,1980px)}}
   .snow{position:absolute;inset:0;z-index:8;pointer-events:none}
   .a{position:absolute}
   .logo{left:240px;top:90px;width:600px;z-index:6;animation:fdown 1s ease-out .4s both}
   @keyframes fdown{from{opacity:0;transform:translateY(-40px)}to{opacity:1;transform:none}}
   .star{left:20px;top:230px;width:170px;z-index:7;animation:drop 1.1s cubic-bezier(.3,1.4,.5,1) .9s both}
   .star>div{animation:spin 6s ease-in-out 2.2s infinite}
   @keyframes spin{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
   @keyframes drop{from{transform:translateY(-500px)}to{transform:none}}
   .bb{top:40px;z-index:7;transform-origin:50% 0;animation:drop 1.2s cubic-bezier(.3,1.4,.5,1) var(--d) both}
   .bb>div{transform-origin:50% 0;animation:swing var(--s) ease-in-out var(--d) infinite}
   @keyframes swing{0%,100%{transform:rotate(5deg)}50%{transform:rotate(-5deg)}}
   .voucher{left:360px;top:330px;width:370px;z-index:4;animation:rise 1.2s cubic-bezier(.25,1.3,.5,1) 3.6s both}
   .voucher>div{position:relative;border-radius:6px;overflow:hidden;box-shadow:14px 14px 0 #ef8a33,0 30px 60px rgba(60,30,90,.35);animation:float 5s ease-in-out 4.8s infinite}
   .voucher img{display:block;width:100%}
   .shine{position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);transform:translateX(-120%);animation:shine 1.4s ease-in-out 10.4s both}
   @keyframes shine{to{transform:translateX(120%)}}
   @keyframes rise{from{opacity:0;transform:translateY(700px) rotate(14deg)}to{opacity:1;transform:rotate(-6deg)}}
   @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
   .heart{left:170px;top:610px;width:250px;z-index:6}
   .heart>div{animation:pop .8s cubic-bezier(.3,1.6,.5,1) 4.5s both;filter:drop-shadow(0 14px 14px rgba(60,30,90,.4))}
   .heart>div>div{transform-origin:50% 0;animation:swing 4s ease-in-out 5.3s infinite}
   @keyframes pop{from{opacity:0;transform:scale(.2) rotate(-20deg)}to{opacity:1;transform:none}}
   .straw{width:56px;z-index:3}.spk{z-index:3}.spk svg,.spk path{fill:var(--f)!important}.spk>div{animation:tw 3.4s ease-in-out var(--d) infinite both}
   .straw>div{animation:tw 3s ease-in-out var(--d) infinite both}
   @keyframes tw{0%,100%{transform:scale(.75) rotate(0);opacity:.7}50%{transform:scale(1.08) rotate(30deg);opacity:1}}
   .fir{width:560px;z-index:7}
   .firL{left:-120px;bottom:-40px;animation:inL 1s ease-out .8s both}
   .firR{right:-150px;bottom:-70px;animation:inR 1s ease-out .8s both}
   @keyframes inL{from{transform:translateX(-300px)}to{transform:none}}
   @keyframes inR{from{transform:translateX(300px) scaleX(-1)}to{transform:scaleX(-1)}}
   .text{left:0;right:0;top:935px;z-index:6;text-align:center}
   .up{animation:up .8s cubic-bezier(.2,1,.4,1) var(--d) both}
   @keyframes up{from{opacity:0;transform:translateY(50px)}to{opacity:1;transform:none}}
   .kicker{margin:0;color:#1d1d1b;font-family:'Groches','Barlow Condensed',sans-serif;font-weight:800;font-size:34px;letter-spacing:.32em;text-transform:uppercase}
   .title{margin:6px 0 14px;font-family:'Radius','Bebas Neue',sans-serif;font-size:104px;line-height:.92;color:#ef8a33;text-transform:uppercase;text-shadow:3.0px 0.0px 0 #f7c934,2.9px 0.8px 0 #f7c934,2.6px 1.5px 0 #f7c934,2.1px 2.1px 0 #f7c934,1.5px 2.6px 0 #f7c934,0.8px 2.9px 0 #f7c934,0.0px 3.0px 0 #f7c934,-0.8px 2.9px 0 #f7c934,-1.5px 2.6px 0 #f7c934,-2.1px 2.1px 0 #f7c934,-2.6px 1.5px 0 #f7c934,-2.9px 0.8px 0 #f7c934,-3.0px 0.0px 0 #f7c934,-2.9px -0.8px 0 #f7c934,-2.6px -1.5px 0 #f7c934,-2.1px -2.1px 0 #f7c934,-1.5px -2.6px 0 #f7c934,-0.8px -2.9px 0 #f7c934,-0.0px -3.0px 0 #f7c934,0.8px -2.9px 0 #f7c934,1.5px -2.6px 0 #f7c934,2.1px -2.1px 0 #f7c934,2.6px -1.5px 0 #f7c934,2.9px -0.8px 0 #f7c934,6.0px 0.0px 0 #f7c934,5.8px 1.6px 0 #f7c934,5.2px 3.0px 0 #f7c934,4.2px 4.2px 0 #f7c934,3.0px 5.2px 0 #f7c934,1.6px 5.8px 0 #f7c934,0.0px 6.0px 0 #f7c934,-1.6px 5.8px 0 #f7c934,-3.0px 5.2px 0 #f7c934,-4.2px 4.2px 0 #f7c934,-5.2px 3.0px 0 #f7c934,-5.8px 1.6px 0 #f7c934,-6.0px 0.0px 0 #f7c934,-5.8px -1.6px 0 #f7c934,-5.2px -3.0px 0 #f7c934,-4.2px -4.2px 0 #f7c934,-3.0px -5.2px 0 #f7c934,-1.6px -5.8px 0 #f7c934,-0.0px -6.0px 0 #f7c934,1.6px -5.8px 0 #f7c934,3.0px -5.2px 0 #f7c934,4.2px -4.2px 0 #f7c934,5.2px -3.0px 0 #f7c934,5.8px -1.6px 0 #f7c934,7px 7px 0 #f7c934,8px 8px 0 #f7c934,9px 9px 0 #f7c934,10px 10px 0 #f7c934,11px 11px 0 #f7c934,12px 12px 0 #f7c934,13px 13px 0 #f7c934;letter-spacing:.02em}
   .sub{margin:0 0 26px;font-size:46px;line-height:1.15;font-weight:600;color:#1d1d1b}
   .amounts{display:flex;gap:16px;justify-content:center;margin:0 0 20px}
   .amounts span{display:block;padding:12px 20px 7px;border:3px solid #1d1d1b;border-radius:12px;color:#1d1d1b;background:#f7c934;box-shadow:5px 5px 0 #1d1d1b;font-weight:800;font-size:40px}
   .info{margin:0;font-size:36px;line-height:1.3;color:#1d1d1b;font-weight:500}
   .pillw{margin-top:34px}
   .steps{width:840px;margin:0 auto;padding:22px 34px;background:#fff8e8;border:3px solid #1d1d1b;border-radius:24px;box-shadow:9px 9px 0 #1d1d1b;text-align:left;animation:up .7s cubic-bezier(.2,1,.4,1) 6.1s both}
   .step{display:flex;align-items:center;gap:22px;padding:13px 0;font-size:39px;line-height:1.1;color:#1d1d1b;font-weight:500}
   .step+.step{border-top:2px dashed rgba(29,29,27,.25)}
   .step b{font-weight:800}
   .num{flex:none;width:58px;height:58px;border-radius:50%;background:#ef8a33;border:3px solid #1d1d1b;display:grid;place-items:center;font-family:'Radius','Bebas Neue',sans-serif;font-size:34px;line-height:1;padding-top:4px;box-sizing:border-box}
   .hook{left:0;right:0;top:700px;z-index:6;text-align:center;animation:up .8s cubic-bezier(.2,1,.4,1) 1s both, out .5s ease-in 3.3s forwards}
   .hook .title{font-size:90px;margin:0}
   .hook p{margin:26px 0 0;font-size:50px;font-weight:600;color:#1d1d1b}
   @keyframes out{to{opacity:0;transform:scale(1.15)}}
   .pill{display:inline-block;padding:16px 40px 11px;background:#1d1d1b;color:#f7c934;border-radius:999px;font-weight:800;font-size:42px;letter-spacing:.05em;text-transform:uppercase;box-shadow:6px 6px 0 #ef8a33;animation:pop .7s cubic-bezier(.3,1.6,.5,1) 8.4s both, pulse 1.6s ease-in-out 9.4s infinite}
   @keyframes pulse{0%,100%{transform:rotate(-3deg) scale(1)}50%{transform:rotate(-3deg) scale(1.07)}}
   .url{margin:14px 0 0;font-size:34px;letter-spacing:.08em;color:#1d1d1b;font-weight:600}
  </style>
  <div class="s">
   <div class="lights">${glows}</div>
   <div class="a logo">${LOGO}</div>
   <div class="a star"><div>${star}</div></div>
   <div class="a bb" style="left:800px;width:74px;--d:1.4s;--s:3.2s"><div>${baubles[0]}</div></div>
   <div class="a bb" style="left:885px;width:86px;--d:1.65s;--s:3.8s"><div>${baubles[1]}</div></div>
   <div class="a bb" style="left:120px;width:64px;--d:1.9s;--s:3.5s;top:20px"><div>${baubles[2]}</div></div>
   <div class="a straw" style="left:880px;top:760px;--d:0s"><div>${straw}</div></div>
   <div class="a straw" style="left:60px;top:880px;--d:1s"><div>${straw}</div></div>
   <div class="a straw" style="left:960px;top:860px;--d:2s;width:44px"><div>${straw}</div></div><div class="a spk" style="left:-40px;top:560px;width:170px;--d:.5s;--f:#7fb446"><div>${SPARK}</div></div><div class="a spk" style="left:930px;top:470px;width:170px;--d:1.4s;--f:#f7c934"><div>${SPARK}</div></div><div class="a spk" style="left:950px;top:1000px;width:110px;--d:2.2s;--f:#7fb446"><div>${SPARK}</div></div><div class="a spk" style="left:30px;top:1010px;width:100px;--d:.9s;--f:#f7c934"><div>${SPARK}</div></div>
   <div class="a voucher"><div><img src="/assets/images/xmas/gutschein-la-victoria.webp"><span class="shine"></span></div></div>
   <div class="a heart"><div><div>${heart}</div></div></div>
   <div class="a hook"><h2 class="title">Still need a<br>Christmas gift?</h2><p>We've got you covered 🎁</p></div>
   <div class="a text">
     <p class="kicker up" style="--d:5s">Gift voucher</p>
     <h1 class="title up" style="--d:5.2s">Give<br>La Victoria</h1>
     <p class="sub up" style="--d:5.7s">A tasty gift for food lovers</p>
     <div class="steps">
       <div class="step up" style="--d:6.5s"><span class="num">1</span><span><b>Pick an amount:</b> 25 · 50 · 75 · 100 €</span></div>
       <div class="step up" style="--d:7s"><span class="num">2</span><span><b>Get it instantly</b> by email – or by post</span></div>
       <div class="step up" style="--d:7.5s"><span class="num">3</span><span><b>Enjoy it</b> at Markthalle Pfefferberg</span></div>
     </div>
     <div class="pillw"><span class="pill">Buy now · lavictoria.berlin</span></div>
   </div>
   <div class="a fir firL">${fir}</div>
   <div class="a fir firR">${fir}</div>
   <div class="snow">${snow}</div>
  </div>`;
    },
    [SPARK, LOGO],
  );
  await p.waitForLoadState("networkidle");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const seek = (t) =>
    p.evaluate(
      (t) =>
        document.getAnimations().forEach((a) => {
          a.pause();
          a.currentTime = t * 1000;
        }),
      t,
    );
  if (MODE === "preview") {
    for (const t of [2.5, 5, 14.9]) {
      await seek(t);
      await p.screenshot({ path: `${OUT}-t${t}.png` });
    }
  } else {
    fs.mkdirSync(OUT, { recursive: true });
    for (let f = 0; f < 450; f++) {
      await seek(f / 30);
      await p.screenshot({
        path: `${OUT}/f${String(f).padStart(4, "0")}.jpg`,
        type: "jpeg",
        quality: 92,
      });
    }
  }
  await b.close();
})();
