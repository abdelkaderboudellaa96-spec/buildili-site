/* Calculator page: the estimate and a drawing of exactly what is priced.

   Prices come from Buildili's own calculator (assets/vendor/), in its simple
   mode: platform, columns, the middle slabs and the top slab, by wilaya, floor
   area and floors above ground. The drawing shows the same structure: one
   platform, then one level of columns and a slab for every floor. Adding
   floors builds them up; the camera pulls back so R+9 or R+20 still fits.
   Hovering a price line highlights its part of the building. */
(() => {
  const B = window.Buildili;
  const form = document.getElementById("calc-form");
  const svg = document.getElementById("calc-svg");
  if (!B || !form || !svg) return;

  const engine = window.BuildiliCalculator;
  const $ = (id) => document.getElementById(id);
  const make = (tag, attrs, parent) => B.make(tag, attrs, parent);
  const animate = () => !!window.gsap && B.motion();

  /* World units: 30 per metre. Ground is y = 0, up is negative. */
  const M = 30;
  const FLOOR_H = 3 * M;   // storey height
  const PLAT_H = 14;       // platform thickness
  const SLAB_H = 12;       // slab thickness
  const COL_W = 12;

  const fmt = (v) => "‎" + new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 })
    .format(Math.max(0, Math.round(v || 0))).replace(/ /g, " ") + " دج";

  /* ---------------- Drawing ---------------- */

  const defs = make("defs", {}, svg);
  defs.innerHTML = `
    <pattern id="c-lattice" width="14" height="14" patternUnits="userSpaceOnUse">
      <path d="M0 0 14 14M14 0 0 14" stroke="#B88900" stroke-width="2"/>
    </pattern>
    <linearGradient id="c-concrete" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#C9C6BE"/><stop offset="1" stop-color="#AEABA3"/>
    </linearGradient>`;

  const town = make("g", { class: "c-town", fill: "#DCDDD8" }, svg);
  [[-900, 160, 260], [-640, 120, 360], [-480, 200, 220], [-240, 90, 300], [560, 140, 280], [740, 110, 380], [900, 180, 240], [1120, 120, 330]]
    .forEach(([x, w, h]) => make("rect", { x, y: -h, width: w, height: h }, town));
  make("rect", { x: -20000, y: 0, width: 40000, height: 20000, fill: "#E6E1D6" }, svg);
  make("rect", { x: -20000, y: 0, width: 40000, height: 3, fill: "#D3CCBD" }, svg);

  const scene = make("g", {}, svg);
  const crane = make("g", { class: "c-crane" }, scene);
  const mast = make("rect", { width: 18, fill: "url(#c-lattice)", stroke: "#E0A800", "stroke-width": 3 }, crane);
  const jib = make("rect", { height: 14, fill: "url(#c-lattice)", stroke: "#E0A800", "stroke-width": 3 }, crane);
  const cab = make("rect", { width: 26, height: 20, rx: 3, fill: "#F9C00B", stroke: "#C99600" }, crane);
  const cable = make("line", { stroke: "#4A4F54", "stroke-width": 2 }, crane);
  const hook = make("rect", { width: 30, height: 10, rx: 2, fill: "#C2603F" }, crane);

  const bld = make("g", { class: "c-building" }, scene);
  const footings = make("g", { class: "b-platform-under" }, bld);
  const platform = make("rect", { class: "b-part b-platform", y: -PLAT_H, height: PLAT_H, rx: 2, fill: "#A8A59D" }, bld);
  const levelsG = make("g", {}, bld);
  const tagsG = make("g", { class: "c-tags", direction: "ltr" }, scene);
  const heightG = make("g", { class: "c-height" }, scene);
  const heightLine = make("path", { stroke: "#64645F", "stroke-width": 2, fill: "none" }, heightG);
  const heightText = make("text", { fill: "#64645F", "font-family": "Poppins, sans-serif", "font-weight": 600, "text-anchor": "middle" }, heightG);

  const person = make("g", { class: "c-person" }, scene);
  make("circle", { cx: 0, cy: -46, r: 5, fill: "#3B4045" }, person);
  make("path", { d: "M0 -40 v22 M0 -18 l-6 18 M0 -18 l6 18 M0 -34 l-8 12 M0 -34 l8 12", stroke: "#3B4045", "stroke-width": 3, "stroke-linecap": "round" }, person);
  make("path", { d: "M-6 -50 h12 l-2 -4 h-8z", fill: "#F9C00B" }, person);

  const levels = [];   // { g, cols: [], slab }
  const state = { W: 300, L: 0, cols: 5, vb: [-200, -500, 900, 600] };

  const colCountFor = (area) => Math.max(4, Math.ceil(area / 5));            // same rule as the price engine
  const frontCols = (area) => Math.min(9, Math.max(3, Math.round(Math.sqrt(colCountFor(area) * 1.25))));
  const widthFor = (area) => Math.max(4, Math.sqrt(area)) * M;
  const levelBase = (i) => -(PLAT_H + i * FLOOR_H);                         // bottom of level i
  const topY = (L) => levelBase(L);                                          // top of the top slab

  function newLevel(i) {
    const g = make("g", { class: "c-level" }, levelsG);
    const lv = { g, cols: [], slab: null };
    for (let c = 0; c < state.cols; c++) {
      lv.cols.push(make("rect", { class: "b-part b-col", width: COL_W, height: FLOOR_H - SLAB_H, fill: "url(#c-concrete)" }, g));
    }
    lv.slab = make("rect", { class: "b-part b-slab", height: SLAB_H, fill: "#BCB9B1" }, g);
    levels[i] = lv;
    return lv;
  }

  // Position everything for building width W (after any change of width or column count).
  function layout() {
    const W = state.W, n = state.cols;
    platform.setAttribute("x", -10); platform.setAttribute("width", W + 20);
    footings.innerHTML = "";
    for (let c = 0; c < n; c++) {
      const x = (W - COL_W) * (n === 1 ? 0 : c / (n - 1));
      make("rect", { x: x - 14, y: 0, width: COL_W + 28, height: 26, fill: "none", stroke: "#A8A59D", "stroke-width": 2, "stroke-dasharray": "5 4" }, footings);
    }
    levels.forEach((lv, i) => {
      if (!lv) return;
      while (lv.cols.length < n) lv.cols.push(make("rect", { class: "b-part b-col", width: COL_W, height: FLOOR_H - SLAB_H, fill: "url(#c-concrete)" }, lv.g));
      while (lv.cols.length > n) lv.cols.pop().remove();
      const base = levelBase(i);
      lv.cols.forEach((r, c) => {
        r.setAttribute("x", ((W - COL_W) * (n === 1 ? 0 : c / (n - 1))).toFixed(1));
        r.setAttribute("y", base - (FLOOR_H - SLAB_H));
      });
      lv.slab.setAttribute("x", -6);
      lv.slab.setAttribute("width", W + 12);
      lv.slab.setAttribute("y", base - FLOOR_H);
    });
  }

  // Mark the top slab (priced as "الدالة - الطابق الأخير") and the middle ones.
  function markSlabs() {
    levels.forEach((lv, i) => {
      if (!lv) return;
      const top = i === state.L - 1;
      lv.slab.classList.toggle("b-top", top);
      lv.slab.classList.toggle("b-mid", !top);
      lv.slab.setAttribute("fill", top ? "#D2CFC7" : "#BCB9B1");
    });
  }

  // Level tags, height line and crane: drawn for the current camera.
  function annotate() {
    const W = state.W, L = state.L;
    const [, , vw, vh] = state.vb;
    const fs = Math.min(90, Math.max(22, vh / 26));
    tagsG.innerHTML = "";
    const every = L > 24 ? 5 : L > 12 ? 2 : 1;
    for (let i = 0; i < L; i++) {
      if (i % every && i !== L - 1) continue;
      const y = levelBase(i) - FLOOR_H / 2;
      const t = make("text", { x: -24, y: y + fs * .35, "text-anchor": "end", fill: "#141516", "font-family": "Poppins, sans-serif", "font-weight": 700, "font-size": fs.toFixed(1), opacity: i === L - 1 ? 1 : .55 }, tagsG);
      t.textContent = i === 0 ? "R" : "R+" + i;
    }
    const top = topY(L);
    heightLine.setAttribute("d", `M${W + 30} 0 V${top} M${W + 22} 0 h16 M${W + 22} ${top} h16`);
    heightText.setAttribute("x", W + 30);
    heightText.setAttribute("y", top - fs * .6);
    heightText.setAttribute("font-size", (fs * .8).toFixed(1));
    heightText.textContent = "≈ " + (L * 3 + .5).toFixed(1).replace(".0", "") + " م";

    const mastX = W + 90 + vw * .02;
    const mastTop = top - FLOOR_H * 1.6;
    mast.setAttribute("x", mastX); mast.setAttribute("y", mastTop); mast.setAttribute("height", -mastTop);
    jib.setAttribute("x", Math.min(W * .2, mastX - 200)); jib.setAttribute("y", mastTop - 14);
    jib.setAttribute("width", mastX + 90 - Math.min(W * .2, mastX - 200));
    cab.setAttribute("x", mastX - 4); cab.setAttribute("y", mastTop);
    const hx = W * .45;
    cable.setAttribute("x1", hx); cable.setAttribute("x2", hx);
    cable.setAttribute("y1", mastTop); cable.setAttribute("y2", top - 40);
    hook.setAttribute("x", hx - 15); hook.setAttribute("y", top - 40);
    person.setAttribute("transform", `translate(${-118} 0)`);
  }

  // Camera: frame the building, its crane and a strip of ground, matching the figure's shape.
  function frame() {
    const W = state.W, L = state.L;
    const top = topY(L) - FLOOR_H * 2.2;
    let x0 = -150, x1 = W + 190, y0 = top, y1 = 70;
    const box = svg.getBoundingClientRect();
    const aspect = box.width && box.height ? box.width / box.height : 1;
    let w = x1 - x0, h = y1 - y0;
    if (w / h < aspect) { const nw = h * aspect; x0 -= (nw - w) / 2; w = nw; }
    else { const nh = w / aspect; y0 -= nh - h; h = nh; }
    return [x0, y0, w, h];
  }

  function setCamera(vb, tween) {
    state.vb = vb;
    const str = vb.map((v) => v.toFixed(1)).join(" ");
    if (tween && animate()) gsap.to(svg, { attr: { viewBox: str }, duration: .8, ease: "power3.inOut", overwrite: true });
    else svg.setAttribute("viewBox", str);
  }

  /* Change the building to `L` levels and width for `area` */
  function build(L, area, first) {
    const motion = animate();
    const W = widthFor(area), cols = frontCols(area);
    const widthChanged = Math.abs(W - state.W) > .5 || cols !== state.cols;
    const oldL = state.L;

    state.cols = cols;
    if (widthChanged) {
      if (motion && !first) {
        const o = { W: state.W };
        gsap.to(o, { W, duration: .6, ease: "power3.inOut", overwrite: true, onUpdate: () => { state.W = o.W; layout(); annotate(); } });
      } else { state.W = W; }
    }

    // add levels
    for (let i = oldL; i < L; i++) newLevel(i);
    state.L = L;
    layout();
    markSlabs();

    if (motion && L > oldL) {
      const added = levels.slice(oldL, L);
      const tl = gsap.timeline();
      added.forEach((lv, k) => {
        tl.from(lv.cols, { scaleY: 0, transformOrigin: "50% 100%", duration: .35, stagger: .04, ease: "power2.out" }, k * .22)
          .from(lv.slab, { y: -80, autoAlpha: 0, duration: .35, ease: "power2.out" }, k * .22 + .2);
      });
    }

    // remove levels
    if (L < oldL) {
      const gone = levels.splice(L, oldL - L);
      if (motion) {
        gsap.to(gone.map((lv) => lv.g).reverse(), {
          y: -60, autoAlpha: 0, duration: .3, stagger: .06, ease: "power2.in",
          onComplete: () => gone.forEach((lv) => lv.g.remove()),
        });
      } else gone.forEach((lv) => lv.g.remove());
    }

    setCamera(frame(), !first);
    annotate();
  }

  /* ---------------- Numbers ---------------- */

  const fields = {
    wilaya: form.elements.simple_wilaya,
    area: form.elements.simple_area,
    floors: form.elements.simple_floors,
  };
  const linesEl = $("calc-lines");
  const PART = (label) =>
    label.includes("البلاتفورم") ? "platform" :
    label.includes("البوطوات") ? "col" :
    label.includes("الأخير") ? "top" :
    label.includes("الدالة") ? "mid" : "";

  function floorsValue() {
    const n = Math.round(parseFloat(fields.floors.value));
    return Number.isFinite(n) ? Math.min(40, Math.max(0, n)) : 0;
  }
  function areaValue() {
    const a = parseFloat(fields.area.value);
    return Number.isFinite(a) && a > 0 ? a : 0;
  }

  function render(first) {
    const n = floorsValue(), area = areaValue();
    const levelTag = n ? "R+" + n : "R";
    const wilayaName = fields.wilaya.selectedOptions[0]?.textContent.split("–")[1]?.trim() || "";

    let lines = [];
    try { lines = engine ? engine.calculateForm(form, "simple") : []; } catch (e) { lines = []; }
    const total = lines.reduce((s, l) => s + l.amount, 0);

    $("calc-total").textContent = total ? fmt(total) : "–";
    $("calc-summary").textContent = area ? `هيكل ${levelTag} بمساحة ${area} م² للطابق، في ${wilayaName}` : "أدخل مساحة الطابق";
    linesEl.innerHTML = "";
    lines.forEach((l) => {
      const li = document.createElement("li");
      li.dataset.part = PART(l.label);
      li.innerHTML = `<b></b><strong></strong><small></small>`;
      li.children[0].textContent = l.label;
      li.children[1].textContent = fmt(l.amount);
      li.children[2].textContent = l.note;
      linesEl.appendChild(li);
    });

    $("calc-level").textContent = levelTag;
    $("calc-area-tag").textContent = (area || 0) + " م²";
    const q = `${levelTag}، ${area} م² للطابق`;
    $("calc-cta").href = "https://buildili.com/add-project/?" + new URLSearchParams({ type: "construction", wilaya: fields.wilaya.value, q });

    build(n + 1, Math.max(area, 16), first);
  }

  /* Hovering a price line highlights its part of the building */
  const highlight = (part) => {
    svg.dataset.hl = part || "";
    [...linesEl.children].forEach((li) => li.classList.toggle("on", !!part && li.dataset.part === part));
  };
  linesEl.addEventListener("pointerover", (e) => highlight(e.target.closest("li")?.dataset.part));
  linesEl.addEventListener("pointerleave", () => highlight(""));

  form.addEventListener("input", () => render(false));
  form.addEventListener("change", () => render(false));
  form.addEventListener("submit", (e) => e.preventDefault());
  form.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
    fields.floors.value = Math.min(40, Math.max(0, floorsValue() + Number(b.dataset.step)));
    render(false);
  }));

  window.addEventListener("resize", () => setCamera(frame(), false));

  render(true);
})();
