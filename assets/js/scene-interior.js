/* Interior finishing scene: one room seen from inside, in perspective.
   It starts as bare concrete with a hanging bulb. Scroll fits the BA13
   ceiling, switches on the LED spots, paints the walls with a roller, lays the
   parquet row by row and furnishes the room. Uses site.js. */
(() => {
  const B = window.Buildili;
  const svg = document.querySelector('.scene-svg[data-scene="interior"]');
  if (!B || !svg) return;

  const make = (tag, attrs, parent) => B.make(tag, attrs, parent);
  const group = (cls, parent) => B.group(cls, parent);

  /* Room geometry: back wall corners and the picture frame around it */
  const TL = [180, 300], TR = [700, 300], BR = [700, 610], BL = [180, 610];
  const FTL = [-60, -40], FTR = [1500, -40], FBR = [1500, 940], FBL = [-60, 940];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const pts = (...p) => p.map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" ");
  const poly = (points, fill, parent, extra = {}) => make("polygon", { points: pts(...points), fill, ...extra }, parent);
  // a point on the ceiling or floor: u across (0 left, 1 right), t depth (0 back wall, 1 viewer)
  const ceil = (u, t) => lerp(lerp(TL, TR, u), lerp(FTL, FTR, u), t);
  const flr = (u, t) => lerp(lerp(BL, BR, u), lerp(FBL, FBR, u), t);
  const depth = (k, n) => Math.pow(k / n, 1.6);

  const defs = make("defs", {}, svg);
  defs.innerHTML = `
    <linearGradient id="i-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#DCEBF4"/><stop offset=".6" stop-color="#A9C6D9"/><stop offset="1" stop-color="#7C9DB3"/>
    </linearGradient>
    <radialGradient id="i-spot" cx=".5" cy="0" r="1">
      <stop offset="0" stop-color="#FFF3CF" stop-opacity=".42"/><stop offset="1" stop-color="#FFF3CF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="i-bulb"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".9"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient>`;

  const parts = {};

  /* Raw shell */
  const raw = group("raw", svg);
  poly([FTL, TL, BL, FBL], "#ADAAA2", raw);   // left wall
  poly([TR, FTR, FBR, BR], "#A6A39B", raw);   // right wall
  poly([TL, TR, BR, BL], "#B9B6AE", raw);     // back wall
  poly([BL, BR, FBR, FBL], "#9E9A92", raw);   // floor screed
  poly([FTL, FTR, TR, TL], "#C4C1B9", raw);   // ceiling slab
  // window opening in the back wall
  const WIN = { x0: 222, x1: 362, y0: 360, y1: 536 };
  // cement texture
  const rnd = B.rng(5);
  for (let i = 0; i < 26; i++) {
    make("circle", { cx: (200 + rnd() * 480).toFixed(1), cy: (320 + rnd() * 270).toFixed(1), r: (1 + rnd() * 2).toFixed(1), fill: "#A9A69E" }, raw);
  }

  /* Paint: back wall by roller, side walls after */
  const paint = group("paint", svg);
  parts.paintBack = make("rect", { x: TL[0], y: TL[1], width: TR[0] - TL[0], height: BL[1] - TL[1], fill: "#B9C6B0" }, paint);
  parts.paintSides = [
    poly([FTL, TL, BL, FBL], "#EDE7DC", paint),
    poly([TR, FTR, FBR, BR], "#E6E0D4", paint),
  ];
  const opening = group("opening", svg);
  make("rect", { x: WIN.x0, y: WIN.y0, width: WIN.x1 - WIN.x0, height: WIN.y1 - WIN.y0, fill: "#8C8981" }, opening);
  make("rect", { x: WIN.x0 + 6, y: WIN.y0 + 6, width: WIN.x1 - WIN.x0 - 12, height: WIN.y1 - WIN.y0 - 12, fill: "#C9D7E0" }, opening);
  parts.window = group("window", svg);
  make("rect", { x: WIN.x0 - 5, y: WIN.y0 - 5, width: WIN.x1 - WIN.x0 + 10, height: WIN.y1 - WIN.y0 + 10, fill: "#FFFFFF" }, parts.window);
  make("rect", { x: WIN.x0 + 4, y: WIN.y0 + 4, width: WIN.x1 - WIN.x0 - 8, height: WIN.y1 - WIN.y0 - 8, fill: "url(#i-glass)" }, parts.window);
  make("rect", { x: (WIN.x0 + WIN.x1) / 2 - 2, y: WIN.y0 + 4, width: 4, height: WIN.y1 - WIN.y0 - 8, fill: "#FFFFFF" }, parts.window);
  make("rect", { x: WIN.x0 - 14, y: WIN.y1 + 4, width: WIN.x1 - WIN.x0 + 28, height: 6, fill: "#F4F1EA" }, parts.window);

  parts.roller = group("roller", svg);
  make("rect", { x: -7, y: -48, width: 14, height: 96, rx: 7, fill: "#F9C00B" }, parts.roller);
  make("path", { d: "M0 -48 h-18 v-12 M-18 48 v70", stroke: "#4A4F54", "stroke-width": 3.5, fill: "none" }, parts.roller);

  /* Parquet, laid from the back wall towards the viewer */
  const floor = group("floor", svg);
  parts.rows = [];
  const ROWS = 9;
  const oak = ["#C9A27A", "#C29A71", "#CDA880", "#BE956C"];
  for (let k = 0; k < ROWS; k++) {
    const row = group("row", floor);
    const t0 = depth(k, ROWS), t1 = depth(k + 1, ROWS);
    const off = (k % 3) / 3 * (1 / 5);
    const seams = [0];
    for (let u = off || 1 / 5; u < 1; u += 1 / 5) seams.push(u);
    seams.push(1);
    for (let i = 0; i < seams.length - 1; i++) {
      const a = seams[i], b = seams[i + 1];
      poly([flr(a, t0), flr(b, t0), flr(b, t1), flr(a, t1)], oak[(k + i) % oak.length], row, { stroke: "#A98458", "stroke-width": .8 });
    }
    parts.rows.push(row);
  }
  parts.skirting = [
    poly([BL, BR, [BR[0], BR[1] - 8], [BL[0], BL[1] - 8]], "#F7F5F0", svg),
    poly([BL, FBL, [FBL[0], FBL[1] - 26], [BL[0], BL[1] - 8]], "#F7F5F0", svg),
    poly([BR, [BR[0], BR[1] - 8], [FBR[0], FBR[1] - 26], FBR], "#F7F5F0", svg),
  ];

  /* BA13 ceiling: panels, a lowered centre with an LED cove, then spots */
  const ceiling = group("ceiling", svg);
  parts.panels = [];
  const CR = 5, CC = 5;
  for (let k = 0; k < CR; k++) {
    for (let j = 0; j < CC; j++) {
      const t0 = depth(k, CR), t1 = depth(k + 1, CR), u0 = j / CC, u1 = (j + 1) / CC;
      parts.panels.push(poly([ceil(u0, t0), ceil(u1, t0), ceil(u1, t1), ceil(u0, t1)], "#F6F5F1", ceiling, { stroke: "#E4E1DA", "stroke-width": 1 }));
    }
  }
  const IN = [[.24, .1], [.76, .1], [.76, .42], [.24, .42]].map(([u, t]) => ceil(u, t));
  parts.cove = poly(IN, "#EEECE6", ceiling, { stroke: "#E0DCD3", "stroke-width": 2 });
  parts.led = poly(IN, "none", ceiling, { stroke: "#FFE7A3", "stroke-width": 4, "stroke-linejoin": "round" });
  parts.spots = [];
  parts.beams = [];
  [[.13, .2], [.5, .5], [.87, .2], [.13, .55], [.87, .55]].forEach(([u, t]) => {
    const [x, y] = ceil(u, t);
    const s = 1 + t * 2.2;
    parts.spots.push(make("ellipse", { cx: x.toFixed(1), cy: y.toFixed(1), rx: (6 * s).toFixed(1), ry: (2.2 * s).toFixed(1), fill: "#FFF6DA", stroke: "#D9D5CC" }, ceiling));
    parts.beams.push(make("ellipse", { cx: x.toFixed(1), cy: (y + 70 * s).toFixed(1), rx: (28 * s).toFixed(1), ry: (70 * s).toFixed(1), fill: "url(#i-spot)" }, svg));
  });

  /* Bare wires and a bulb: removed when the ceiling goes up */
  parts.wires = group("wires", svg);
  const [wx, wy] = ceil(.5, .3);
  make("path", { d: `M${wx.toFixed(1)} ${wy.toFixed(1)} q6 60 0 120`, stroke: "#3F4448", "stroke-width": 2.5, fill: "none" }, parts.wires);
  make("path", { d: `M${(wx - 60).toFixed(1)} ${(wy - 10).toFixed(1)} q-10 40 6 70 M${(wx + 70).toFixed(1)} ${(wy - 6).toFixed(1)} q14 30 2 60`, stroke: "#C75B2A", "stroke-width": 2.5, fill: "none" }, parts.wires);
  parts.bulb = make("circle", { cx: wx.toFixed(1), cy: (wy + 128).toFixed(1), r: 9, fill: "#F3E3A0" }, parts.wires);
  parts.bulbGlow = make("circle", { cx: wx.toFixed(1), cy: (wy + 128).toFixed(1), r: 70, fill: "url(#i-bulb)" }, parts.wires);

  /* Furniture and the finishing touches */
  const fit = group("fit", svg);
  parts.rug = poly([flr(.2, .12), flr(.8, .12), flr(.86, .42), flr(.14, .42)], "#D9CBB4", fit, { opacity: .9 });
  parts.sofa = group("sofa", fit);
  make("rect", { x: 404, y: 528, width: 250, height: 70, rx: 14, fill: "#4F5F6E" }, parts.sofa);
  make("rect", { x: 392, y: 512, width: 30, height: 90, rx: 12, fill: "#44535F" }, parts.sofa);
  make("rect", { x: 636, y: 512, width: 30, height: 90, rx: 12, fill: "#44535F" }, parts.sofa);
  make("rect", { x: 424, y: 508, width: 106, height: 40, rx: 12, fill: "#62748A" }, parts.sofa);
  make("rect", { x: 534, y: 508, width: 106, height: 40, rx: 12, fill: "#62748A" }, parts.sofa);
  make("rect", { x: 450, y: 520, width: 34, height: 26, rx: 8, fill: "#F9C00B" }, parts.sofa);
  parts.table = group("table", fit);
  const tA = flr(.38, .3), tB = flr(.72, .3);
  make("rect", { x: tA[0].toFixed(1), y: (tA[1] - 36).toFixed(1), width: (tB[0] - tA[0]).toFixed(1), height: 12, rx: 6, fill: "#8A6A4A" }, parts.table);
  make("rect", { x: (tA[0] + 14).toFixed(1), y: (tA[1] - 24).toFixed(1), width: 8, height: 24, fill: "#6E5238" }, parts.table);
  make("rect", { x: (tB[0] - 22).toFixed(1), y: (tB[1] - 24).toFixed(1), width: 8, height: 24, fill: "#6E5238" }, parts.table);
  parts.art = group("art", fit);
  make("rect", { x: 478, y: 384, width: 104, height: 76, fill: "#FFFFFF", stroke: "#2C2E30", "stroke-width": 3 }, parts.art);
  make("path", { d: "M488 448 l26 -30 l18 18 l14 -12 l26 24z", fill: "#C98A5C" }, parts.art);
  make("circle", { cx: 560, cy: 402, r: 8, fill: "#F9C00B" }, parts.art);
  parts.curtains = [
    make("path", { d: `M${WIN.x0 - 22} 340 h30 v222 q-14 6 -30 0z`, fill: "#E9DCC6" }, fit),
    make("path", { d: `M${WIN.x1 - 8} 340 h30 v222 q-16 6 -30 0z`, fill: "#E9DCC6" }, fit),
  ];
  make("rect", { x: WIN.x0 - 30, y: 336, width: WIN.x1 - WIN.x0 + 60, height: 5, rx: 2, fill: "#5E666C" }, fit);
  parts.plant = group("plant", fit);
  const pp = flr(.04, .22);
  make("path", { d: `M${pp[0] - 22} ${pp[1]} l5 -44 h34 l5 44z`, fill: "#8A8478" }, parts.plant);
  make("ellipse", { cx: pp[0], cy: pp[1] - 74, rx: 30, ry: 40, fill: "#6E8F5A" }, parts.plant);
  make("ellipse", { cx: pp[0] - 14, cy: pp[1] - 90, rx: 16, ry: 22, fill: "#84A56C" }, parts.plant);
  parts.fitAll = [parts.rug, parts.sofa, parts.table, parts.art, ...parts.curtains, parts.plant];

  /* Shade over the raw room, lifted when the lights come on */
  parts.shade = poly([FTL, FTR, FBR, FBL], "#000", svg, { opacity: .16, "pointer-events": "none" });

  /* Handover tag */
  parts.keys = group("keys", svg);
  make("rect", { x: 500, y: 760, width: 160, height: 44, rx: 22, fill: "#141516" }, parts.keys);
  make("circle", { cx: 636, cy: 782, r: 8, fill: "none", stroke: "#F9C00B", "stroke-width": 3 }, parts.keys);
  make("path", { d: "M628 782 h-14 m3 0 v6 m5 -6 v4", stroke: "#F9C00B", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, parts.keys);
  B.text("جاهزة للسكن", { x: 556, y: 788, "text-anchor": "middle", fill: "#fff", "font-size": 16 }, parts.keys);

  // Motion off: show the finished room.
  [parts.wires, parts.shade, parts.roller].forEach((n) => n.setAttribute("visibility", "hidden"));

  B.scene(() => {
    gsap.set([parts.wires, parts.shade], { visibility: "visible" });
    gsap.set(parts.roller, { visibility: "visible", autoAlpha: 0, x: TL[0] + 10, y: 470 });

    // On load: the bare bulb flickers on.
    const intro = gsap.timeline({ delay: .5 })
      .fromTo(parts.bulbGlow, { autoAlpha: 0 }, { autoAlpha: 1, duration: .08, repeat: 3, yoyo: true })
      .to(parts.bulbGlow, { autoAlpha: 1, duration: .3 });

    const tl = gsap.timeline({ defaults: { ease: "none" } });
    tl.addLabel("p1")
      .to(parts.wires, { autoAlpha: 0, y: -20, duration: .3 }, "p1")
      .from(parts.panels, { autoAlpha: 0, y: -24, duration: .25, ease: "power2.out", stagger: { each: .04, from: "start" } }, "p1+=.1")
      .from(parts.cove, { autoAlpha: 0, duration: .3 }, ">-.1")

      .addLabel("p2")
      .to(parts.shade, { autoAlpha: 0, duration: .6 }, "p2")
      .from(parts.spots, { fill: "#D9D5CC", duration: .2, stagger: .1 }, "p2")
      .from(parts.beams, { autoAlpha: 0, duration: .3, stagger: .1 }, "p2")
      .from(parts.led, { autoAlpha: 0, duration: .4 }, "p2+=.3")

      .addLabel("p3")
      .to(parts.roller, { autoAlpha: 1, duration: .1 }, "p3")
      .to(parts.roller, { x: TR[0] - 10, duration: 1.2, ease: "power1.inOut" }, "p3")
      .to(parts.roller, { y: 560, duration: .3, yoyo: true, repeat: 3, ease: "sine.inOut" }, "p3")
      .from(parts.paintBack, { scaleX: 0, transformOrigin: "0% 50%", duration: 1.2, ease: "power1.inOut" }, "p3")
      .to(parts.roller, { autoAlpha: 0, duration: .1 })
      .from(parts.paintSides, { autoAlpha: 0, duration: .5, stagger: .2 }, "p3+=.6")
      .from(parts.window, { autoAlpha: 0, duration: .3 }, "p3+=1")

      .addLabel("p4")
      .from(parts.rows, { autoAlpha: 0, y: 18, duration: .25, ease: "power2.out", stagger: .1 }, "p4")
      .from(parts.skirting, { autoAlpha: 0, duration: .3 }, ">-.1")

      .addLabel("p5")
      .from(parts.fitAll, { autoAlpha: 0, y: 24, duration: .35, ease: "power2.out", stagger: .1 }, "p5")
      .from(parts.keys, { autoAlpha: 0, y: -14, duration: .4, ease: "back.out(2)" }, ">-.1")
      .to({}, { duration: .3 });

    return { intro, introPhase: 0, timeline: tl, labels: ["p1", "p2", "p3", "p4", "p5"], labelPhase: 1 };
  });
})();
