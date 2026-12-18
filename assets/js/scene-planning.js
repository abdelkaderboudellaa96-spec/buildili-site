/* Planning scene: an architect's drawing sheet on the desk.
   On load the sheet is laid down and the site plan is drawn. Scroll then draws
   the floor-plan walls, the doors and windows, the dimensions and room names,
   the main facade, and finally fills the title block and stamps the permit
   file. A pencil moves to whatever is being drawn. Uses site.js. */
(() => {
  const B = window.Buildili;
  const svg = document.querySelector('.scene-svg[data-scene="planning"]');
  if (!B || !svg) return;

  const make = (tag, attrs, parent) => B.make(tag, attrs, parent);
  const group = (cls, parent) => B.group(cls, parent);
  const INK = "#1F4E8C";
  const parts = { draw: {} };

  const defs = make("defs", {}, svg);
  defs.innerHTML = `
    <pattern id="p-grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="#E2E9F2" stroke-width="1"/>
    </pattern>
    <pattern id="p-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <path d="M0 0v6" stroke="${INK}" stroke-width="1.2" opacity=".5"/>
    </pattern>
    <radialGradient id="p-desk" cx=".3" cy=".55" r=".8">
      <stop offset="0" stop-color="#EFECE5"/><stop offset="1" stop-color="#DDD8CD"/>
    </radialGradient>`;

  /* Desk */
  make("rect", { width: 1440, height: 900, fill: "url(#p-desk)" }, svg);
  const ruler = group("ruler", svg);
  ruler.setAttribute("transform", "rotate(-8 140 840)");
  make("rect", { x: 20, y: 818, width: 420, height: 34, rx: 3, fill: "#F4E3A6", stroke: "#D9C27A" }, ruler);
  for (let x = 30; x < 440; x += 10) make("rect", { x, y: 818, width: 1, height: x % 50 === 0 ? 14 : 7, fill: "#8C7A3E" }, ruler);

  /* The sheet: the outer group moves, the inner one carries the slight tilt */
  parts.sheet = group("sheet", svg);
  const sheet = group("sheet-tilt", parts.sheet);
  // scaled to keep the whole sheet clear of the text column
  sheet.setAttribute("transform", "translate(7 115) scale(.86) rotate(-1.2 380 450)");
  make("rect", { x: 66, y: 118, width: 640, height: 680, fill: "rgb(0 0 0 / .1)" }, sheet);
  make("rect", { x: 60, y: 110, width: 640, height: 680, fill: "#FBFBF8" }, sheet);
  make("rect", { x: 60, y: 110, width: 640, height: 680, fill: "url(#p-grid)" }, sheet);
  make("rect", { x: 76, y: 126, width: 608, height: 648, fill: "none", stroke: INK, "stroke-width": 1.2 }, sheet);

  const ink = (d, w = 2, parent = sheet, extra = {}) =>
    make("path", { d, stroke: INK, "stroke-width": w, fill: "none", "stroke-linecap": "square", ...extra }, parent);
  const label = (str, x, y, size = 13, parent = sheet, extra = {}) =>
    B.text(str, { x, y, "text-anchor": "middle", fill: INK, "font-size": size, ...extra }, parent);
  const num = (str, x, y, parent, extra = {}) =>
    make("text", { x, y, "text-anchor": "middle", fill: INK, "font-family": "Poppins, sans-serif", "font-size": 11, "font-weight": 600, ...extra }, parent).appendChild(document.createTextNode(str)).parentNode;

  /* 0. Site plan (right column) */
  const site = group("site", sheet);
  parts.draw.site = [
    ink("M484 168 L664 176 L656 360 L478 352 Z", 1.6, site, { "stroke-dasharray": "8 5" }),
  ];
  parts.siteFill = make("rect", { x: 520, y: 214, width: 104, height: 104, fill: "url(#p-hatch)", stroke: INK, "stroke-width": 2 }, site);
  parts.siteText = [
    ink("M640 228 v-34 m0 0 l-7 12 m7 -12 l7 12", 1.6, site),
    label("N", 640, 186, 12, site, { "font-family": "Poppins, sans-serif" }),
    num("20.00", 570, 376, site),
    num("15.00", 676, 268, site, { transform: "rotate(-90 676 268)" }),
    label("مخطط الموقع", 570, 396, 13, site),
  ];

  /* 1. Floor plan walls */
  const plan = group("plan", sheet);
  parts.draw.walls = [
    ink("M120 400 H420 V680 H120 Z", 8, plan, { "stroke-linejoin": "miter" }),
    ink("M120 520 H340 M240 400 V520 M340 400 V490 H420 M280 520 V680 M280 560 H420", 4, plan),
  ];

  /* 2. Doors and windows: a gap in the wall, the leaf and its swing */
  const openings = group("openings", sheet);
  parts.openings = [];
  const door = (x, y, w, dir) => {
    // dir: hinge side and swing direction as [dx, dy] of the open leaf
    const g = group("door", openings);
    const horiz = dir.h;
    if (horiz) make("rect", { x, y: y - 5, width: w, height: 10, fill: "#FBFBF8" }, g);
    else make("rect", { x: x - 5, y, width: 10, height: w, fill: "#FBFBF8" }, g);
    const [lx, ly] = horiz ? [x, y + dir.s * w] : [x + dir.s * w, y];
    ink(`M${x} ${y} L${lx} ${ly}`, 2, g);
    const [ex, ey] = horiz ? [x + w, y] : [x, y + w];
    ink(`M${lx} ${ly} A${w} ${w} 0 0 ${dir.sweep} ${ex} ${ey}`, 1, g, { "stroke-dasharray": "3 3" });
    parts.openings.push(g);
  };
  door(420, 500, 30, { h: false, s: -1, sweep: 0 });   // entrance, from the hall
  door(280, 525, 28, { h: false, s: -1, sweep: 1 });   // living room
  door(205, 520, 26, { h: true, s: 1, sweep: 1 });     // bedroom 1
  door(300, 520, 26, { h: true, s: -1, sweep: 0 });    // bedroom 2
  door(360, 490, 24, { h: true, s: -1, sweep: 0 });    // bathroom
  door(330, 560, 26, { h: true, s: 1, sweep: 1 });     // kitchen
  const win = (x0, y0, x1, y1) => {
    const g = group("win", openings);
    const horiz = y0 === y1;
    if (horiz) {
      make("rect", { x: x0, y: y0 - 5, width: x1 - x0, height: 10, fill: "#FBFBF8" }, g);
      ink(`M${x0} ${y0 - 4} H${x1} M${x0} ${y0} H${x1} M${x0} ${y0 + 4} H${x1}`, 1.2, g);
    } else {
      make("rect", { x: x0 - 5, y: y0, width: 10, height: y1 - y0, fill: "#FBFBF8" }, g);
      ink(`M${x0 - 4} ${y0} V${y1} M${x0} ${y0} V${y1} M${x0 + 4} ${y0} V${y1}`, 1.2, g);
    }
    parts.openings.push(g);
  };
  win(160, 680, 230, 680); win(320, 680, 390, 680);
  win(150, 400, 210, 400); win(265, 400, 315, 400); win(362, 400, 398, 400);
  win(120, 580, 120, 640);

  /* 3. Dimensions and room names */
  const dims = group("dims", sheet);
  const dim = (x0, y0, x1, y1, txt) => {
    const g = group("dim", dims);
    const horiz = y0 === y1;
    ink(`M${x0} ${y0} L${x1} ${y1}`, 1, g);
    const tick = (x, y) => ink(`M${x - 4} ${y + 4} l8 -8`, 1.4, g);
    tick(x0, y0); tick(x1, y1);
    if (horiz) {
      ink(`M${x0} ${y0 - 8} v16 M${x1} ${y1 - 8} v16`, .8, g);
      num(txt, (x0 + x1) / 2, y0 - 6, g);
    } else {
      ink(`M${x0 - 8} ${y0} h16 M${x1 - 8} ${y1} h16`, .8, g);
      num(txt, x0 - 6, (y0 + y1) / 2, g, { transform: `rotate(-90 ${x0 - 6} ${(y0 + y1) / 2})` });
    }
    return g;
  };
  parts.dims = [
    dim(120, 388, 420, 388, "12.00"),
    dim(98, 400, 98, 680, "11.20"),
    dim(120, 704, 280, 704, "6.40"),
    dim(280, 704, 420, 704, "5.60"),
  ];
  parts.rooms = [
    label("صالون", 200, 604, 14, dims),
    label("مطبخ", 350, 624, 14, dims),
    label("غرفة 1", 180, 464, 14, dims),
    label("غرفة 2", 290, 464, 14, dims),
    label("حمام", 380, 450, 12, dims),
    label("مدخل", 380, 532, 12, dims),
  ];
  parts.planTitle = label("المخطط الأرضي  1/100", 270, 738, 14, dims);

  /* 4. Main facade (elevation) */
  const elev = group("elev", sheet);
  parts.draw.elev = [
    ink("M100 330 H440", 2.4, elev),
    ink("M130 330 V190 H410 V330", 2.6, elev),
    ink("M124 190 H416 M124 178 H416 V190 M124 178 V190 M130 260 H410", 1.6, elev),
  ];
  parts.elevBits = [
    ...[[152, 282, 48, 30], [322, 282, 58, 30], [152, 206, 48, 34], [322, 206, 58, 34]].map(([x, y, w, h]) =>
      make("rect", { x, y, width: w, height: h, fill: "#E7EEF6", stroke: INK, "stroke-width": 1.4 }, elev)),
    make("rect", { x: 248, y: 280, width: 36, height: 50, fill: "#FBFBF8", stroke: INK, "stroke-width": 1.6 }, elev),
    make("rect", { x: 236, y: 200, width: 60, height: 40, fill: "#E7EEF6", stroke: INK, "stroke-width": 1.4 }, elev),
    ink("M228 240 H304 M228 252 H304 M232 240 v12 M244 240 v12 M256 240 v12 M268 240 v12 M280 240 v12 M292 240 v12", 1.2, elev),
    dim(452, 190, 452, 260, "3.06"),
    dim(452, 260, 452, 330, "3.06"),
    label("الواجهة الرئيسية  1/100", 270, 352, 14, elev),
  ];

  /* 5. Title block and the permit stamp */
  const title = group("title", sheet);
  parts.title = [
    make("rect", { x: 476, y: 640, width: 204, height: 126, fill: "#FBFBF8", stroke: INK, "stroke-width": 1.4 }, title),
    ink("M476 672 H680 M476 700 H680 M476 728 H680 M590 672 V766", 1, title),
    make("text", { x: 578, y: 664, "text-anchor": "middle", fill: INK, "font-family": "Poppins, sans-serif", "font-weight": 700, "font-size": 16 }, title),
    label("فيلا R+1", 634, 692, 12, title),
    label("المشروع", 534, 692, 12, title),
    label("1/100", 634, 720, 12, title, { "font-family": "Poppins, sans-serif" }),
    label("السلم", 534, 720, 12, title),
    label("01", 634, 752, 12, title, { "font-family": "Poppins, sans-serif" }),
    label("اللوحة", 534, 752, 12, title),
  ];
  parts.title[2].textContent = "Buildili";
  parts.stamp = group("stamp", sheet);
  make("circle", { cx: 610, cy: 520, r: 34, fill: "rgb(249 192 11 / .2)", stroke: "#C99600", "stroke-width": 3 }, parts.stamp);
  make("circle", { cx: 610, cy: 520, r: 27, fill: "none", stroke: "#C99600", "stroke-width": 1.2 }, parts.stamp);
  make("path", { d: "M596 520 l10 10 l18 -20", stroke: "#A67C00", "stroke-width": 4, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, parts.stamp);

  /* Pencil, tip at (0,0) */
  const space = group("sheet-space", svg);
  space.setAttribute("transform", "translate(7 115) scale(.86)");
  parts.pencil = group("pencil", space);
  const pen = group("pencil-body", parts.pencil);
  pen.setAttribute("transform", "rotate(-50)");
  make("path", { d: "M0 0 l8 -16 h-16 z", fill: "#E9C9A0" }, pen);
  make("path", { d: "M0 0 l3 -6 h-6 z", fill: "#2C2E30" }, pen);
  make("rect", { x: -8, y: -150, width: 16, height: 134, fill: "#F9C00B" }, pen);
  make("rect", { x: -8, y: -150, width: 5, height: 134, fill: "#E0A800" }, pen);
  make("rect", { x: -8, y: -170, width: 16, height: 20, rx: 3, fill: "#D98C8C" }, pen);

  /* Tag: the permit file is ready */
  parts.keys = group("keys", space);
  make("rect", { x: 478, y: 580, width: 200, height: 44, rx: 22, fill: "#141516" }, parts.keys);
  make("circle", { cx: 654, cy: 602, r: 8, fill: "none", stroke: "#F9C00B", "stroke-width": 3 }, parts.keys);
  make("path", { d: "M649 602 l4 4 l7 -8", stroke: "#F9C00B", "stroke-width": 2.6, fill: "none", "stroke-linecap": "round" }, parts.keys);
  B.text("ملف الرخصة جاهز", { x: 564, y: 608, "text-anchor": "middle", fill: "#fff", "font-size": 16 }, parts.keys);

  // Motion off: the finished sheet, without the pencil.
  parts.pencil.setAttribute("visibility", "hidden");

  const drawPaths = (paths) => paths.forEach((p) => {
    const len = Math.ceil(p.getTotalLength());
    const dash = p.getAttribute("stroke-dasharray");
    if (dash) p.dataset.dash = dash;
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
  });
  const restoreDash = (paths) => paths.forEach((p) => { if (p.dataset.dash) p.setAttribute("stroke-dasharray", p.dataset.dash); });

  B.scene(() => {
    gsap.set(parts.pencil, { visibility: "visible", x: 760, y: 160, autoAlpha: 0 });
    drawPaths([...parts.draw.walls, ...parts.draw.elev]);

    // On load: lay the sheet down and draw the site plan.
    const siteLen = Math.ceil(parts.draw.site[0].getTotalLength());
    const intro = gsap.timeline({ delay: .4, defaults: { ease: "power2.out" } })
      .from(parts.sheet, { y: 60, autoAlpha: 0, duration: .8 })
      .to(parts.pencil, { autoAlpha: 1, x: 570, y: 250, duration: .6 }, "-=.2")
      .fromTo(parts.draw.site[0], { strokeDasharray: `0 ${siteLen}` }, { strokeDasharray: `${siteLen} 0`, duration: 1, ease: "none",
        onComplete: () => restoreDash(parts.draw.site) })
      .to(parts.pencil, { x: 660, y: 360, duration: 1, ease: "none" }, "<")
      .from(parts.siteFill, { autoAlpha: 0, duration: .4 })
      .from(parts.siteText, { autoAlpha: 0, duration: .3, stagger: .08 }, "<");

    const tl = gsap.timeline({ defaults: { ease: "none" } });
    tl.addLabel("p1")
      .to(parts.pencil, { x: 120, y: 400, duration: .3, ease: "power2.inOut" }, "p1")
      .to(parts.draw.walls[0], { strokeDashoffset: 0, duration: 1 }, "p1+=.3")
      .to(parts.pencil, { keyframes: [{ x: 420, y: 400 }, { x: 420, y: 680 }, { x: 120, y: 680 }, { x: 120, y: 400 }], duration: 1 }, "p1+=.3")
      .to(parts.draw.walls[1], { strokeDashoffset: 0, duration: .8 })
      .to(parts.pencil, { x: 300, y: 560, duration: .8 }, "<")

      .addLabel("p2")
      .from(parts.openings, { autoAlpha: 0, duration: .2, stagger: .1 }, "p2")
      .to(parts.pencil, { x: 260, y: 640, duration: 1.2 }, "p2")

      .addLabel("p3")
      .from(parts.dims, { autoAlpha: 0, duration: .25, stagger: .15 }, "p3")
      .from(parts.rooms, { autoAlpha: 0, y: 6, duration: .25, stagger: .08 }, "p3+=.3")
      .from(parts.planTitle, { autoAlpha: 0, duration: .3 }, ">-.1")
      .to(parts.pencil, { x: 110, y: 380, duration: 1 }, "p3")

      .addLabel("p4")
      .to(parts.pencil, { x: 130, y: 330, duration: .3, ease: "power2.inOut" }, "p4")
      .to(parts.draw.elev, { strokeDashoffset: 0, duration: .9, stagger: .2 }, "p4+=.2")
      .to(parts.pencil, { keyframes: [{ x: 130, y: 190 }, { x: 410, y: 190 }, { x: 410, y: 330 }], duration: 1 }, "p4+=.3")
      .from(parts.elevBits, { autoAlpha: 0, duration: .2, stagger: .08 }, ">-.3")

      .addLabel("p5")
      .to(parts.pencil, { x: 760, y: 700, autoAlpha: 0, duration: .5, ease: "power2.in" }, "p5")
      .from(parts.title, { autoAlpha: 0, duration: .2, stagger: .06 }, "p5")
      .from(parts.stamp, { autoAlpha: 0, scale: 1.6, rotation: -12, transformOrigin: "50% 50%", duration: .35, ease: "back.out(2)" }, ">")
      .from(parts.keys, { autoAlpha: 0, y: -14, duration: .4, ease: "back.out(2)" }, ">")
      .to({}, { duration: .3 });

    return { intro, introPhase: 0, timeline: tl, labels: ["p1", "p2", "p3", "p4", "p5"], labelPhase: 1 };
  });
})();
