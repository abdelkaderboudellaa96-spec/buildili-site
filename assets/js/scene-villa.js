/* Villa scene: an R+1 villa built as the visitor scrolls.
   On load the foundation and concrete frame go up, so the first turn of the
   wheel already lays bricks. Scroll then raises the walls course by course,
   pours the slab, builds the upper floor and roof, adds the finishes and hands
   over the keys. The tower crane follows the work. Uses assets/js/site.js. */
(() => {
  const B = window.Buildili;
  if (!B) return;

  const svg = document.querySelector(".scene-svg");
  const house = svg && svg.querySelector(".house");
  const parts = {};

  if (house) {
    const make = (tag, attrs, parent = house) => B.make(tag, attrs, parent);
    const group = (cls, parent = house) => B.group(cls, parent);
    const rand = B.rng(7);

    const COLS = [110, 300, 490, 680];
    const CW = 24;
    const X0 = 96, X1 = 720;
    const FLOORS = [
      { bottom: 742, top: 598, slabY: 582 },
      { bottom: 582, top: 438, slabY: 420 },
    ];
    const OPENINGS = [
      { f: 0, x0: 168, x1: 252, y0: 628, y1: 700, kind: "win" },
      { f: 0, x0: 364, x1: 426, y0: 636, y1: 742, kind: "door" },
      { f: 0, x0: 554, x1: 638, y0: 628, y1: 700, kind: "win" },
      { f: 1, x0: 168, x1: 252, y0: 468, y1: 548, kind: "win" },
      { f: 1, x0: 352, x1: 438, y0: 468, y1: 582, kind: "bal" },
      { f: 1, x0: 554, x1: 638, y0: 468, y1: 548, kind: "win" },
    ];
    const BRICK = ["#B9573A", "#C2603F", "#AD5034", "#C86A45", "#B35A3C", "#BF5E3E", "#A94F35"];
    const BW = 34, BH = 11, PX = 37, PY = 14;

    // ground shadow
    make("ellipse", { cx: 408, cy: 762, rx: 360, ry: 10, fill: "rgb(0 0 0 / .08)" });

    const backs = group("mortar");
    const brickLayer = group("bricks");
    const lintelLayer = group("lintels");
    const frame = group("frame");
    const finish = group("finish");

    parts.mortar = [[], []];
    parts.bricks = [[], []];
    parts.lintels = [[], []];
    parts.cols = [[], []];
    parts.rebar = [[], []];

    FLOORS.forEach((fl, f) => {
      // mortar backing per bay
      for (let i = 0; i < COLS.length - 1; i++) {
        const a = COLS[i] + CW, b = COLS[i + 1];
        parts.mortar[f].push(make("rect", { x: a, y: fl.top, width: b - a, height: fl.bottom - fl.top, fill: "#DCD5C7" }, backs));
      }

      // bricks, course by course; the mason works back the other way each course
      const courses = Math.floor((fl.bottom - fl.top) / PY);
      for (let c = 0; c < courses; c++) {
        const y = fl.bottom - (c + 1) * PY + 1.5;
        const off = c % 2 ? PX / 2 : 0;
        const row = [];
        for (let i = 0; i < COLS.length - 1; i++) {
          const a = COLS[i] + CW, b = COLS[i + 1];
          for (let bx = a - off; bx < b; bx += PX) {
            const x = Math.max(bx + 1.5, a + 1.5);
            const xe = Math.min(bx + 1.5 + BW, b - 1.5);
            const w = xe - x;
            if (w < 6) continue;
            const hit = OPENINGS.some((o) => o.f === f && x < o.x1 && xe > o.x0 && y < o.y1 && y + BH > o.y0);
            if (hit) continue;
            row.push(make("rect", {
              x: x.toFixed(1), y: y.toFixed(1), width: w.toFixed(1), height: BH, rx: 1.6,
              fill: BRICK[(rand() * BRICK.length) | 0],
            }, brickLayer));
          }
        }
        if (c % 2) row.reverse();
        parts.bricks[f].push(...row);
      }

      // lintels over openings
      OPENINGS.filter((o) => o.f === f).forEach((o) => {
        parts.lintels[f].push(make("rect", { x: o.x0 - 10, y: o.y0 - 9, width: o.x1 - o.x0 + 20, height: 9, fill: "#BDBAB2" }, lintelLayer));
      });

      // concrete columns with rebar waiting for the next pour
      COLS.forEach((x) => {
        parts.cols[f].push(make("rect", { x, y: fl.top, width: CW, height: fl.bottom - fl.top, fill: "url(#concrete)" }, frame));
        const r = group("rebar", frame);
        make("path", { d: `M${x + 6} ${fl.top} v-16 M${x + 12} ${fl.top} v-18 M${x + 18} ${fl.top} v-16`, stroke: "#5E5A55", "stroke-width": 2 }, r);
        parts.rebar[f].push(r);
      });
    });

    // foundation, slab, roof and parapet
    parts.found = make("rect", { x: X0 - 8, y: 742, width: X1 - X0 + 16, height: 18, rx: 2, fill: "#A8A59D" }, frame);
    parts.slab = group("slab", frame);
    make("rect", { x: X0 - 8, y: 582, width: X1 - X0 + 16, height: 16, fill: "#BCB9B1" }, parts.slab);
    make("rect", { x: X0 - 8, y: 582, width: X1 - X0 + 16, height: 2, fill: "#D6D3CC" }, parts.slab);
    parts.roof = group("roof", frame);
    make("rect", { x: X0 - 12, y: 420, width: X1 - X0 + 24, height: 18, fill: "#BCB9B1" }, parts.roof);
    make("rect", { x: X0 - 12, y: 420, width: X1 - X0 + 24, height: 2, fill: "#D6D3CC" }, parts.roof);
    parts.parapet = make("rect", { x: X0 - 4, y: 398, width: X1 - X0 + 8, height: 22, fill: "#CFCCC4" }, frame);

    // finish: windows, door, railing, rooftop water tank, plants, keys
    parts.openings = [];
    OPENINGS.forEach((o) => {
      const og = group("opening", finish);
      const w = o.x1 - o.x0, h = o.y1 - o.y0;
      if (o.kind === "door") {
        make("rect", { x: o.x0, y: o.y0, width: w, height: h, fill: "#F2EFE8" }, og);
        make("rect", { x: o.x0 + 5, y: o.y0 + 5, width: w - 10, height: h - 5, fill: "#4A3A30" }, og);
        make("rect", { x: o.x0 + 9, y: o.y0 + 12, width: w - 18, height: 34, rx: 2, fill: "#5A483C" }, og);
        make("rect", { x: o.x0 + 9, y: o.y0 + 54, width: w - 18, height: 40, rx: 2, fill: "#5A483C" }, og);
        make("circle", { cx: o.x0 + 12, cy: o.y0 + 52, r: 2.5, fill: "#F9C00B" }, og);
        make("rect", { x: o.x0 - 12, y: 742, width: w + 24, height: 6, fill: "#DAD6CD" }, og);
        make("circle", { cx: o.x1 + 14, cy: o.y0 + 6, r: 4, fill: "#FFE7A3" }, og);
      } else {
        make("rect", { x: o.x0, y: o.y0, width: w, height: h, fill: "#F2EFE8" }, og);
        make("rect", { x: o.x0 + 5, y: o.y0 + 5, width: w - 10, height: h - 10, fill: "url(#glass)" }, og);
        make("rect", { x: o.x0 + w / 2 - 1.5, y: o.y0 + 5, width: 3, height: h - 10, fill: "#F2EFE8" }, og);
        make("path", { d: `M${o.x0 + 10} ${o.y0 + 12} l14 -0 l-14 22z`, fill: "rgb(255 255 255 / .35)" }, og);
        if (o.kind === "win") make("rect", { x: o.x0 - 6, y: o.y1, width: w + 12, height: 5, fill: "#DAD6CD" }, og);
      }
      parts.openings.push(og);
    });

    parts.railing = group("railing", finish);
    const bal = OPENINGS.find((o) => o.kind === "bal");
    make("rect", { x: bal.x0 - 14, y: 546, width: bal.x1 - bal.x0 + 28, height: 4, rx: 2, fill: "url(#steel)" }, parts.railing);
    for (let x = bal.x0 - 10; x <= bal.x1 + 10; x += 9) {
      make("rect", { x, y: 550, width: 2.2, height: 32, fill: "#7C848A" }, parts.railing);
    }

    parts.tank = group("tank", finish);
    make("rect", { x: 600, y: 360, width: 66, height: 38, rx: 8, fill: "#E9E6DF" }, parts.tank);
    make("rect", { x: 600, y: 368, width: 66, height: 3, fill: "#D2CEC4" }, parts.tank);
    make("rect", { x: 610, y: 386, width: 46, height: 12, fill: "#C9C5BB" }, parts.tank);

    parts.plants = [];
    [[330, 742], [460, 742]].forEach(([x, y]) => {
      const p = group("plant", finish);
      make("path", { d: `M${x - 9} ${y} l2 -16 h14 l2 16z`, fill: "#8A8478" }, p);
      make("ellipse", { cx: x, cy: y - 24, rx: 13, ry: 15, fill: "#6E8F5A" }, p);
      make("ellipse", { cx: x - 5, cy: y - 30, rx: 7, ry: 9, fill: "#84A56C" }, p);
      parts.plants.push(p);
    });

    // handover tag hanging by the door
    parts.keys = group("keys", finish);
    make("rect", { x: 744, y: 694, width: 132, height: 44, rx: 22, fill: "#141516" }, parts.keys);
    make("circle", { cx: 852, cy: 716, r: 8, fill: "none", stroke: "#F9C00B", "stroke-width": 3 }, parts.keys);
    make("path", { d: "M844 716 h-14 m3 0 v6 m5 -6 v4", stroke: "#F9C00B", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, parts.keys);
    B.text("مفاتيحك", { x: 788, y: 722, "text-anchor": "middle", fill: "#fff", "font-size": 17 }, parts.keys);
  }

  if (!house) return;

  B.scene(() => {
    const trolley = svg.querySelector(".trolley");
    const hook = svg.querySelector(".hook");
    const cable = svg.querySelector(".cable");
    gsap.set(trolley, { x: 250 });

    // On load: foundation, then the ground-floor columns.
    const intro = gsap.timeline({ delay: .5, defaults: { ease: "power2.out" } })
      .from(parts.found, { scaleX: 0, transformOrigin: "50% 50%", duration: .8 })
      .to(trolley, { x: 200, duration: .8 }, 0)
      .from(parts.cols[0], { scaleY: 0, transformOrigin: "50% 100%", duration: .5, stagger: .1 })
      .from(parts.rebar[0], { autoAlpha: 0, duration: .2, stagger: .1 }, "-=.3")
      .to(hook, { y: 150, duration: .8 }, "<")
      .to(cable, { attr: { y2: 450 }, duration: .8 }, "<");

    // On scroll: everything else.
    const tl = gsap.timeline({ defaults: { ease: "none" } });
    tl.addLabel("p2")
      .from(parts.mortar[0], { scaleY: 0, transformOrigin: "50% 100%", duration: 3 }, "p2")
      .from(parts.bricks[0], { y: -26, autoAlpha: 0, duration: .2, ease: "power2.out", stagger: { each: 2.8 / parts.bricks[0].length } }, "p2")
      .from(parts.lintels[0], { autoAlpha: 0, duration: .3, stagger: .1 }, "p2+=1.6")
      .to(trolley, { x: 640, duration: 1.5 }, "p2")
      .to(trolley, { x: 180, duration: 1.5 }, "p2+=1.5")
      .to(hook, { y: 230, duration: 1 }, "p2")
      .to(cable, { attr: { y2: 530 }, duration: 1 }, "p2")

      .to(parts.rebar[0], { autoAlpha: 0, duration: .2 })
      .from(parts.slab, { y: -110, autoAlpha: 0, duration: .8, ease: "power2.out" }, "<")
      .from(parts.cols[1], { scaleY: 0, transformOrigin: "50% 100%", duration: .6, stagger: .12, ease: "power2.out" })
      .from(parts.rebar[1], { autoAlpha: 0, duration: .2, stagger: .12 }, "<.3")
      .addLabel("walls2")
      .from(parts.mortar[1], { scaleY: 0, transformOrigin: "50% 100%", duration: 3 }, "walls2")
      .from(parts.bricks[1], { y: -26, autoAlpha: 0, duration: .2, ease: "power2.out", stagger: { each: 2.8 / parts.bricks[1].length } }, "walls2")
      .from(parts.lintels[1], { autoAlpha: 0, duration: .3, stagger: .1 }, "walls2+=1.6")
      .to(trolley, { x: 650, duration: 1.5 }, "walls2")
      .to(trolley, { x: 420, duration: 1.5 }, "walls2+=1.5")
      .to(hook, { y: 60, duration: 1 }, "walls2")
      .to(cable, { attr: { y2: 360 }, duration: 1 }, "walls2")

      .addLabel("p3")
      .to(parts.rebar[1], { autoAlpha: 0, duration: .2 }, "p3")
      .from(parts.roof, { y: -110, autoAlpha: 0, duration: .8, ease: "power2.out" }, "p3")
      .from(parts.parapet, { scaleY: 0, transformOrigin: "50% 100%", duration: .5 })

      .addLabel("p4")
      .to(hook, { y: -40, duration: .8 }, "p4")
      .to(cable, { attr: { y2: 260 }, duration: .8 }, "p4")
      .from(parts.openings, { autoAlpha: 0, scale: .92, transformOrigin: "50% 50%", duration: .4, stagger: .14, ease: "power2.out" }, "p4")
      .from(parts.railing, { scaleY: 0, transformOrigin: "50% 100%", duration: .4 })
      .from(parts.tank, { autoAlpha: 0, y: -30, duration: .4 }, "<")
      .from(parts.plants, { scale: 0, transformOrigin: "50% 100%", duration: .4, stagger: .1, ease: "back.out(2)" })

      .addLabel("p5")
      .to(".crane", { autoAlpha: 0, x: -120, duration: .8 }, "p5")
      .from(parts.keys, { autoAlpha: 0, y: -14, duration: .5, ease: "back.out(2)" }, "p5+=.2")
      .to({}, { duration: .3 });

    // sky drifts with the build
    tl.to(".clouds", { x: -140, duration: tl.duration() }, 0)
      .to(".sun", { y: -50, duration: tl.duration() }, 0);

    return { intro, introPhase: 1, timeline: tl, labels: ["p2", "p3", "p4", "p5"], labelPhase: 2 };
  });
})();
