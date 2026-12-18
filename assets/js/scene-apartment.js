/* Apartment renovation scene: one floor of an apartment building, cut open.
   Kitchen, living room and bathroom start worn: stained walls, cracks, old
   tiles and fittings. On load a laser level inspects the walls; scroll then
   strips the old finishes, runs new wiring and pipes, plasters, paints, lays
   the floor and fits the kitchen, bathroom and furniture. Uses site.js. */
(() => {
  const B = window.Buildili;
  const svg = document.querySelector('.scene-svg[data-scene="apartment"]');
  if (!B || !svg) return;

  const make = (tag, attrs, parent) => B.make(tag, attrs, parent);
  const group = (cls, parent) => B.group(cls, parent);
  const rand = B.rng(11);

  /* Geometry (viewBox 1440 x 900; the art stays left of x 720, the text sits on the right) */
  const X0 = 50, X1 = 720;               // building outer walls
  const IN0 = 64, IN1 = 706;             // inside faces of the outer walls
  const CEIL = 414, FLOOR = 666;         // room interior, top and bottom
  const ROOMS = [
    { key: "kitchen", x0: IN0, x1: 270 },
    { key: "living", x0: 282, x1: 500 },
    { key: "bath", x0: 512, x1: IN1 },
  ];
  const WIN = { x0: 350, x1: 440, y0: 470, y1: 560 };

  /* Backdrop */
  const defs = make("defs", {}, svg);
  defs.innerHTML = `
    <linearGradient id="a-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#CFE0EE"/><stop offset=".62" stop-color="#EAF0F2"/><stop offset="1" stop-color="#F3F3F0"/>
    </linearGradient>
    <linearGradient id="a-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#CFE3F0"/><stop offset=".6" stop-color="#8DB0C8"/><stop offset="1" stop-color="#5D7D95"/>
    </linearGradient>
    <pattern id="a-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#A9A59C"/><path d="M0 0v8" stroke="#8E8A82" stroke-width="3"/>
    </pattern>
    <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E9ECEE"/><stop offset=".5" stop-color="#9AA2A8"/><stop offset="1" stop-color="#5E666C"/>
    </linearGradient>
    <radialGradient id="a-glow"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".85"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient>`;

  make("rect", { width: 1440, height: 900, fill: "url(#a-sky)" }, svg);
  const town = group("town", svg);
  [[780, 520, 80, 250], [870, 470, 60, 300], [940, 560, 110, 210], [1060, 500, 70, 270], [1140, 540, 120, 230], [1270, 480, 70, 290], [1350, 530, 90, 240]]
    .forEach(([x, y, w, h]) => make("rect", { x, y, width: w, height: h, fill: "#DCDDD8" }, town));
  make("rect", { y: 770, width: 1440, height: 130, fill: "#E6E1D6" }, svg);
  make("rect", { y: 770, width: 1440, height: 3, fill: "#D3CCBD" }, svg);

  /* The building shell */
  const shell = group("shell", svg);
  make("ellipse", { cx: 385, cy: 774, rx: 350, ry: 8, fill: "rgb(0 0 0 / .08)" }, shell);
  make("rect", { x: X0, y: 150, width: X1 - X0, height: 620, fill: "#E7E2D8" }, shell);
  make("rect", { x: X0 - 8, y: 146, width: X1 - X0 + 16, height: 14, fill: "#CFC9BD" }, shell);
  // upper floor: windows with small balconies
  ROOMS.forEach((r) => {
    const cx = (r.x0 + r.x1) / 2;
    make("rect", { x: cx - 42, y: 220, width: 84, height: 110, fill: "#F4F1EA" }, shell);
    make("rect", { x: cx - 36, y: 226, width: 72, height: 98, fill: "url(#a-glass)" }, shell);
    make("rect", { x: cx - 1.5, y: 226, width: 3, height: 98, fill: "#F4F1EA" }, shell);
    make("rect", { x: cx - 52, y: 330, width: 104, height: 5, fill: "#D6D0C4" }, shell);
  });
  // ground floor: entrance and two shopfronts
  make("rect", { x: 330, y: 690, width: 100, height: 80, fill: "#F4F1EA" }, shell);
  make("rect", { x: 338, y: 698, width: 84, height: 72, fill: "#5A6670" }, shell);
  [[90, 210], [520, 660]].forEach(([a, b]) => {
    make("rect", { x: a, y: 700, width: b - a, height: 60, fill: "#F4F1EA" }, shell);
    make("rect", { x: a + 6, y: 706, width: b - a - 12, height: 54, fill: "url(#a-glass)", opacity: .8 }, shell);
  });

  /* The cut-open floor */
  const room = group("room", svg);
  make("rect", { x: X0, y: 400, width: X1 - X0, height: 280, fill: "url(#a-hatch)" }, room);       // section cut
  make("rect", { x: IN0, y: CEIL, width: IN1 - IN0, height: FLOOR - CEIL, fill: "#CDBFA5" }, room);  // old walls
  ROOMS.slice(0, 2).forEach((r) => make("rect", { x: r.x1, y: CEIL, width: 12, height: FLOOR - CEIL, fill: "#B9AE98" }, room));

  const parts = { old: [], marks: [] };

  /* Before: stains, cracks, flaking paint, old tiles and fittings */
  const old = group("old", room);
  const stains = group("stains", old);
  [[120, 470, 38, 22], [220, 610, 30, 40], [330, 440, 44, 18], [470, 600, 34, 30], [560, 470, 40, 26], [660, 600, 26, 34]]
    .forEach(([cx, cy, rx, ry]) => make("ellipse", { cx, cy, rx, ry, fill: "#A8987A", opacity: .45 }, stains));
  const cracks = group("cracks", old);
  const crackAt = [[150, 430], [455, 450], [600, 520]];
  crackAt.forEach(([x, y]) => {
    let d = `M${x} ${y}`;
    for (let i = 0; i < 6; i++) d += ` l${(rand() * 14 - 7).toFixed(1)} ${(10 + rand() * 8).toFixed(1)}`;
    make("path", { d, stroke: "#7D705C", "stroke-width": 2, fill: "none" }, cracks);
  });
  const flakes = group("flakes", old);
  for (let i = 0; i < 14; i++) {
    const x = IN0 + 10 + rand() * (IN1 - IN0 - 20), y = CEIL + 4 + rand() * 20;
    make("path", { d: `M${x.toFixed(1)} ${y.toFixed(1)} l8 2 l-3 6 z`, fill: "#E2D8C4" }, flakes);
  }
  const oldTiles = group("old-tiles", old);
  for (let x = IN0; x < IN1; x += 16) {
    make("rect", { x, y: FLOOR - 16, width: 16, height: 16, fill: ((x - IN0) / 16) % 2 ? "#8E6E52" : "#A58363" }, oldTiles);
  }
  const oldKitchen = group("old-kitchen", old);
  make("rect", { x: 80, y: 590, width: 170, height: 60, fill: "#7A5A40" }, oldKitchen);
  [123, 166, 209].forEach((x) => make("rect", { x, y: 594, width: 1.5, height: 52, fill: "#5E4430" }, oldKitchen));
  make("rect", { x: 76, y: 584, width: 178, height: 7, fill: "#9C8A74" }, oldKitchen);
  make("rect", { x: 80, y: 450, width: 120, height: 50, fill: "#7A5A40" }, oldKitchen);
  make("path", { d: "M188 584v-16h10", stroke: "#6E6A62", "stroke-width": 3, fill: "none" }, oldKitchen);
  const oldWindow = group("old-window", old);
  make("rect", { x: WIN.x0, y: WIN.y0, width: WIN.x1 - WIN.x0, height: WIN.y1 - WIN.y0, fill: "#6B5B4B" }, oldWindow);
  make("rect", { x: WIN.x0 + 6, y: WIN.y0 + 6, width: WIN.x1 - WIN.x0 - 12, height: WIN.y1 - WIN.y0 - 12, fill: "#8FA3AE" }, oldWindow);
  make("path", { d: `M${WIN.x0 + 14} ${WIN.y0 + 14} l22 30 l-8 10 l26 30`, stroke: "#E8EEF1", "stroke-width": 1.5, fill: "none" }, oldWindow);
  const bulb = group("old-bulb", old);
  make("line", { x1: 391, y1: CEIL, x2: 391, y2: 466, stroke: "#4A4F54", "stroke-width": 2 }, bulb);
  make("circle", { cx: 391, cy: 472, r: 7, fill: "#EFE3B8" }, bulb);
  const oldBath = group("old-bath", old);
  make("rect", { x: 526, y: 606, width: 160, height: 44, rx: 8, fill: "#D9D4C8" }, oldBath);
  make("ellipse", { cx: 600, cy: 640, rx: 22, ry: 5, fill: "#B07A4A", opacity: .6 }, oldBath);
  make("rect", { x: 600, y: 480, width: 46, height: 36, fill: "#9AA5A8" }, oldBath);
  parts.old = [stains, cracks, flakes, oldKitchen, oldWindow, bulb, oldBath, ...oldTiles.children];

  /* Inspection: laser level line and marks on the defects */
  parts.laser = make("rect", { x: IN0, y: 538, width: IN1 - IN0, height: 2, fill: "#E5484D" }, room);
  parts.laserDot = make("circle", { cx: IN0 + 6, cy: 539, r: 5, fill: "#E5484D" }, room);
  crackAt.forEach(([x, y]) => parts.marks.push(make("circle", { cx: x, cy: y + 30, r: 26, fill: "none", stroke: "#E5484D", "stroke-width": 3, "stroke-dasharray": "6 5" }, room)));

  /* New wiring and pipes, drawn into the bare walls */
  const nets = group("nets", room);
  const wire = (d, color) => make("path", { d, stroke: color, "stroke-width": 4, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, nets);
  parts.wires = [
    wire("M300 430 H200 V560 M200 430 H96 V520", "#E07A2E"),
    wire("M300 430 H480 V600 M391 430 V470", "#E07A2E"),
    wire("M480 430 H690 V520 M600 430 V470", "#E07A2E"),
    wire("M100 660 V600 H188", "#3B7DD8"),
    wire("M520 660 V560 H640 M560 660 V620", "#3B7DD8"),
  ];

  /* Plaster closes the walls; outlets and switches go on top */
  const plaster = group("plaster", room);
  parts.plaster = ROOMS.map((r) => make("rect", { x: r.x0, y: CEIL, width: r.x1 - r.x0, height: FLOOR - CEIL, fill: "#EEEAE2" }, plaster));
  parts.points = [[200, 556], [480, 596], [690, 516], [96, 516]].map(([x, y]) =>
    make("rect", { x: x - 6, y: y - 8, width: 12, height: 16, rx: 2, fill: "#FFFFFF", stroke: "#C9C4B8" }, plaster));

  /* Paint and faience */
  const paint = group("paint", room);
  parts.paintKitchen = make("rect", { x: 64, y: CEIL, width: 206, height: FLOOR - CEIL, fill: "#F2E9D8" }, paint);
  parts.paintLiving = make("rect", { x: 282, y: CEIL, width: 218, height: FLOOR - CEIL, fill: "#C5D1BE" }, paint);
  const faience = group("faience", paint);
  for (let y = 520; y + 24 <= FLOOR - 14; y += 24) {
    for (let x = 512; x + 24 <= IN1; x += 24) {
      make("rect", { x: x + 1, y: y + 1, width: 22, height: 22, fill: (x / 24 + y / 24) % 2 < 1 ? "#DCE7EE" : "#D2E0E9" }, faience);
    }
  }
  parts.faience = [...faience.children];
  parts.paintBath = make("rect", { x: 512, y: CEIL, width: 194, height: 106, fill: "#F4F1EA" }, paint);

  // the paint roller
  parts.roller = group("roller", room);
  make("rect", { x: -6, y: -40, width: 12, height: 80, rx: 6, fill: "#F9C00B" }, parts.roller);
  make("path", { d: "M0 -40 h-16 v-10 M-16 40 v40", stroke: "#4A4F54", "stroke-width": 3, fill: "none" }, parts.roller);

  /* New floor */
  const floor = group("floor", room);
  parts.tiles = [];
  for (let x = IN0; x < IN1; x += 32) {
    parts.tiles.push(make("rect", { x: x + .5, y: FLOOR - 14, width: 31, height: 14, fill: (x / 32) % 2 < 1 ? "#D9C29F" : "#CFB690" }, floor));
  }
  make("rect", { x: IN0, y: FLOOR - 16, width: IN1 - IN0, height: 2, fill: "#BCA37C" }, floor);

  /* Fit-out */
  const fit = group("fit", room);
  parts.kitchen = group("kitchen", fit);
  make("rect", { x: 80, y: 590, width: 170, height: 60, fill: "#F7F5F1", stroke: "#DCD7CC" }, parts.kitchen);
  [123, 166, 209].forEach((x) => make("rect", { x, y: 592, width: 1, height: 56, fill: "#DCD7CC" }, parts.kitchen));
  make("rect", { x: 76, y: 582, width: 178, height: 9, rx: 2, fill: "#B88A5A" }, parts.kitchen);
  make("rect", { x: 80, y: 446, width: 170, height: 52, fill: "#F7F5F1", stroke: "#DCD7CC" }, parts.kitchen);
  make("path", { d: "M150 498 l-14 28 h56 l-14 -28 z", fill: "#AEB5BA" }, parts.kitchen);
  make("path", { d: "M188 582v-20h12", stroke: "url(#steel)", "stroke-width": 3, fill: "none" }, parts.kitchen);

  parts.window = group("window", fit);
  make("rect", { x: WIN.x0 - 4, y: WIN.y0 - 4, width: WIN.x1 - WIN.x0 + 8, height: WIN.y1 - WIN.y0 + 8, fill: "#FFFFFF" }, parts.window);
  make("rect", { x: WIN.x0 + 4, y: WIN.y0 + 4, width: WIN.x1 - WIN.x0 - 8, height: WIN.y1 - WIN.y0 - 8, fill: "url(#a-glass)" }, parts.window);
  make("rect", { x: (WIN.x0 + WIN.x1) / 2 - 1.5, y: WIN.y0 + 4, width: 3, height: WIN.y1 - WIN.y0 - 8, fill: "#FFFFFF" }, parts.window);

  parts.living = group("living", fit);
  make("ellipse", { cx: 395, cy: 662, rx: 96, ry: 6, fill: "#B9A88C", opacity: .7 }, parts.living);
  make("rect", { x: 312, y: 604, width: 160, height: 44, rx: 10, fill: "#5B6B7A" }, parts.living);
  make("rect", { x: 304, y: 590, width: 22, height: 58, rx: 8, fill: "#4E5D6B" }, parts.living);
  make("rect", { x: 458, y: 590, width: 22, height: 58, rx: 8, fill: "#4E5D6B" }, parts.living);
  make("rect", { x: 330, y: 588, width: 60, height: 26, rx: 8, fill: "#6E7F8E" }, parts.living);
  make("rect", { x: 394, y: 588, width: 60, height: 26, rx: 8, fill: "#6E7F8E" }, parts.living);
  make("path", { d: "M486 666 l3 -22 h14 l3 22z", fill: "#8A8478" }, parts.living);
  make("ellipse", { cx: 496, cy: 630, rx: 12, ry: 16, fill: "#6E8F5A" }, parts.living);
  parts.lamp = group("lamp", fit);
  make("line", { x1: 391, y1: CEIL, x2: 391, y2: 456, stroke: "#4A4F54", "stroke-width": 2 }, parts.lamp);
  make("path", { d: "M375 474 l6 -18 h20 l6 18z", fill: "#F9C00B" }, parts.lamp);
  parts.glow = make("ellipse", { cx: 391, cy: 520, rx: 110, ry: 80, fill: "url(#a-glow)" }, fit);

  parts.bath = group("bath", fit);
  make("rect", { x: 524, y: 470, width: 62, height: 180, fill: "#CFE3F0", opacity: .45, stroke: "#AFC6D6" }, parts.bath);
  make("path", { d: "M555 470 v-20 h-14", stroke: "url(#steel)", "stroke-width": 3, fill: "none" }, parts.bath);
  make("rect", { x: 612, y: 470, width: 56, height: 64, rx: 6, fill: "url(#a-glass)", stroke: "#FFFFFF", "stroke-width": 3 }, parts.bath);
  make("path", { d: "M604 560 h72 l-8 22 h-56z", fill: "#FFFFFF", stroke: "#D6D2C9" }, parts.bath);
  make("rect", { x: 634, y: 582, width: 12, height: 68, fill: "#EDEAE3" }, parts.bath);

  /* Handover tag */
  parts.keys = group("keys", svg);
  make("rect", { x: 520, y: 712, width: 150, height: 44, rx: 22, fill: "#141516" }, parts.keys);
  make("circle", { cx: 646, cy: 734, r: 8, fill: "none", stroke: "#F9C00B", "stroke-width": 3 }, parts.keys);
  make("path", { d: "M638 734 h-14 m3 0 v6 m5 -6 v4", stroke: "#F9C00B", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, parts.keys);
  B.text("شقتك جاهزة", { x: 570, y: 740, "text-anchor": "middle", fill: "#fff", "font-size": 16 }, parts.keys);

  // When motion is off, show the finished apartment.
  [parts.laser, parts.laserDot, ...parts.marks, old, parts.roller].forEach((n) => n.setAttribute("visibility", "hidden"));
  parts.wires.forEach((p) => p.setAttribute("visibility", "hidden"));

  B.scene(() => {
    // Restore the "before" state that the timelines start from.
    gsap.set([parts.laser, parts.laserDot, ...parts.marks, old, ...parts.wires], { visibility: "visible" });
    gsap.set(parts.roller, { visibility: "visible", autoAlpha: 0, x: 282, y: 520 });
    parts.wires.forEach((p) => {
      const len = Math.ceil(p.getTotalLength());
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });

    // On load: the laser level sweeps the walls and marks the defects.
    gsap.set(parts.marks, { autoAlpha: 0 });
    const intro = gsap.timeline({ delay: .6 })
      .from(parts.laser, { scaleX: 0, transformOrigin: "0% 50%", duration: 1.1, ease: "power2.inOut" })
      .fromTo(parts.laserDot, { x: 0 }, { x: IN1 - IN0 - 12, duration: 1.1, ease: "power2.inOut" }, 0)
      .to(parts.marks, { autoAlpha: 1, duration: .3, stagger: .2 }, .6);

    // On scroll: strip, wire, plaster, paint, floor, fit out.
    const tl = gsap.timeline({ defaults: { ease: "none" } });
    tl.addLabel("p1")
      .fromTo([parts.laser, parts.laserDot, ...parts.marks], { autoAlpha: 1 }, { autoAlpha: 0, duration: .3, immediateRender: false }, "p1")
      .to(parts.old, {
        y: () => 30 + rand() * 50, rotation: () => rand() * 30 - 15, autoAlpha: 0, transformOrigin: "50% 50%",
        duration: .5, ease: "power2.in", stagger: { each: .06, from: "random" },
      }, "p1+=.1")

      .addLabel("p2")
      .to(parts.wires, { strokeDashoffset: 0, duration: .9, stagger: .25 }, "p2")

      .addLabel("p3")
      .from(parts.plaster, { scaleY: 0, transformOrigin: "50% 100%", duration: .8, stagger: .2, ease: "power2.out" }, "p3")
      .from(parts.points, { autoAlpha: 0, scale: .6, transformOrigin: "50% 50%", duration: .2, stagger: .08 }, ">-.2")

      .addLabel("p4")
      .to(parts.roller, { autoAlpha: 1, duration: .15 }, "p4")
      .to(parts.roller, { x: 496, duration: 1.2, ease: "power1.inOut" }, "p4")
      .to(parts.roller, { y: 600, duration: .3, yoyo: true, repeat: 3, ease: "sine.inOut" }, "p4")
      .from(parts.paintLiving, { scaleX: 0, transformOrigin: "0% 50%", duration: 1.2, ease: "power1.inOut" }, "p4")
      .to(parts.roller, { autoAlpha: 0, duration: .15 })
      .from(parts.paintKitchen, { autoAlpha: 0, duration: .5 }, "p4+=.3")
      .from(parts.faience, { autoAlpha: 0, scale: .7, transformOrigin: "50% 50%", duration: .15, stagger: { each: .012, from: "end" } }, "p4+=.2")
      .from(parts.paintBath, { autoAlpha: 0, duration: .4 }, "p4+=.8")
      .from(parts.tiles, { y: -16, autoAlpha: 0, duration: .2, stagger: .04, ease: "power2.out" }, "p4+=.6")

      .addLabel("p5")
      .from(parts.window, { autoAlpha: 0, duration: .3 }, "p5")
      .from(parts.kitchen, { y: 20, autoAlpha: 0, duration: .5, ease: "power2.out" }, "p5")
      .from(parts.bath, { y: 20, autoAlpha: 0, duration: .5, ease: "power2.out" }, "p5+=.15")
      .from(parts.living, { y: 20, autoAlpha: 0, duration: .5, ease: "power2.out" }, "p5+=.3")
      .from(parts.lamp, { y: -30, autoAlpha: 0, duration: .4, ease: "power2.out" }, "p5+=.3")
      .from(parts.glow, { autoAlpha: 0, duration: .4 }, ">")
      .from(parts.keys, { autoAlpha: 0, y: -14, duration: .4, ease: "back.out(2)" }, ">-.1")
      .to({}, { duration: .3 });

    return { intro, introPhase: 0, timeline: tl, labels: ["p1", "p2", "p3", "p4", "p5"], labelPhase: 1 };
  });
})();
