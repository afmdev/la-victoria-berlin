// Builds the Christmas voucher image for Google Business (2400x1800, German), reusing
// the SVGs of the live modal (scripts/xmas.js).
//   python3 -m http.server 8765        (from the repo root)
//   node scripts/tools/xmas-gbp-image.js [output.png]
const { chromium } = require("playwright");
const OUT = process.argv[2] || "gbp.png";
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.route(/s3y\.io/, (r) => r.abort());
  // The modal only exists during the campaign, so pretend it is mid-December.
  await p.clock.setFixedTime(new Date("2026-12-15T12:00:00+01:00"));
  await p.goto("http://localhost:8765/de/index.html");
  await p.waitForSelector("dialog[open] .xm-heart", { timeout: 8000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    const get = (s) => document.querySelector(s).outerHTML;
    const star = get(".xm-star"),
      heart = get(".xm-heart"),
      fir = get(".xm-fir"),
      straw = get(".xm-straw");
    const baubles = [...document.querySelectorAll(".xm-bauble")].map((e) => e.outerHTML);
    const strip = document.querySelector(".xmas-lights").style.getPropertyValue("--strip");
    document.querySelector("dialog").close();
    let glows = "";
    const colors = ["#ff5964", "#44e3c9", "#fff8dc", "#ffa53d"];
    for (let i = 0; i < 51; i++) {
      const k = i % 4;
      glows += `<span style="position:absolute;left:${12 + i * 24}px;top:${k % 2 ? 14 : 12}px;width:7.2px;height:10px;margin:-5px 0 0 -3.6px;border-radius:50%;background:${colors[k]};box-shadow:0 0 4px 1px ${colors[k]},0 0 12px 3px ${colors[k]};opacity:${i % 3 === 1 ? 0.35 : 1}"></span>`;
    }
    let snow = "";
    for (let i = 0; i < 70; i++) {
      const s = 2 + Math.random() * 5;
      snow += `<i style="position:absolute;left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${s}px;height:${s}px;border-radius:50%;background:#fff;opacity:${0.35 + Math.random() * 0.55};box-shadow:0 0 6px rgba(255,255,255,.8)"></i>`;
    }
    document.body.innerHTML = `
  <style>
   html,body{margin:0!important;padding:0!important;border:0!important;width:1200px;height:900px;overflow:hidden;background:none!important}body::before,body::after{display:none!important}
   .post{position:relative;width:1200px;height:900px;overflow:hidden;font-family:'Barlow Condensed',sans-serif;
     background:radial-gradient(circle at 30% 45%,rgba(255,214,102,.28),transparent 40%),radial-gradient(circle at 35% 35%,#2f6040 0%,#173322 55%,#0e2217 100%)}
   .lights{position:absolute;left:0;right:0;top:0;height:40px;background-image:${strip};background-repeat:repeat-x;background-size:96px 20px;z-index:6}
   .snow{position:absolute;inset:0;z-index:1}
   .voucher{position:absolute;left:130px;top:125px;width:400px;transform:rotate(-6deg);border-radius:4px;box-shadow:0 30px 60px rgba(0,0,0,.55);z-index:3}
   .star{position:absolute;left:40px;top:10px;width:150px;z-index:4} .star svg{width:100%!important;animation:none!important;position:static!important}
   .b{position:absolute;top:10px;z-index:4} .b svg{position:static!important;width:100%!important;animation:none!important}
   .heart{position:absolute;left:60px;top:520px;width:250px;transform:rotate(-10deg);z-index:5;filter:drop-shadow(0 14px 16px rgba(0,0,0,.5))} .heart svg{position:static!important;width:100%!important;transform:none!important;filter:none!important}
   .fir{position:absolute;width:430px;z-index:4} .fir svg{position:static!important;width:100%!important}
   .straw svg{position:static!important;width:100%!important}
   .text{position:absolute;left:620px;top:170px;width:550px;z-index:5;color:#fff;text-align:left}
   .kicker{margin:0;color:#ffcc00;font-weight:800;font-size:30px;letter-spacing:.32em;text-transform:uppercase}
   .title{margin:10px 0 18px;font-family:'Radius','Bebas Neue',sans-serif;font-size:86px;line-height:.92;white-space:nowrap;color:#ffcc00;text-transform:uppercase;text-shadow:0 6px 0 rgba(0,0,0,.25)}
   .sub{margin:0 0 24px;font-size:34px;line-height:1.15;font-weight:500}
   .amounts{display:flex;gap:12px;margin:0 0 22px}
   .amounts span{padding:10px 16px 6px;border:3px solid #ffcc00;border-radius:10px;color:#ffcc00;font-weight:800;font-size:32px}
   .info{margin:0;font-size:28px;line-height:1.3;opacity:.95}
   .pill{display:inline-block;margin-top:22px;padding:12px 26px 8px;background:#ef7903;color:#1d1d1b;border-radius:999px;font-weight:800;font-size:30px;letter-spacing:.06em;text-transform:uppercase;transform:rotate(-3deg);box-shadow:0 6px 14px rgba(0,0,0,.4)}
  </style>
  <div class="post">
   <div class="lights">${glows}</div>
   <div class="snow">${snow}</div>
   <div class="star">${star}</div>
   <div class="b" style="left:455px;width:62px">${baubles[0]}</div>
   <div class="b" style="left:530px;width:70px">${baubles[1]}</div>
   <div class="b" style="left:1110px;width:56px">${baubles[2]}</div>
   <div class="straw" style="position:absolute;left:600px;top:760px;width:46px;z-index:2">${straw}</div>
   <div class="straw" style="position:absolute;left:1120px;top:420px;width:40px;z-index:2">${straw}</div>
   <img class="voucher" src="/assets/images/xmas/gutschein-la-victoria.webp">
   <div class="heart">${heart}</div>
   <div class="fir" style="left:-60px;bottom:-30px">${fir}</div>
   <div class="fir" style="right:-90px;bottom:-60px;transform:scaleX(-1)">${fir}</div>
   <div class="text">
     <p class="kicker">Geschenkgutschein</p>
     <h1 class="title">Verschenk<br>La Victoria</h1>
     <p class="sub">Peruanisches Street Food<br>unterm Weihnachtsbaum</p>
     <div class="amounts"><span>25 €</span><span>50 €</span><span>75 €</span><span>100 €</span></div>
     <p class="info">PDF sofort per E-Mail<br>oder als Karte per Post</p>
     <span class="pill">Online bei Bon-bon</span>
   </div>
  </div>`;
  });
  await p.waitForLoadState("networkidle");
  await p.waitForTimeout(600);
  await p.screenshot({ path: OUT });
  await b.close();
})();
