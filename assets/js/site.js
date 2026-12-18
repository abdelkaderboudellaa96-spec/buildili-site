/* Buildili shared motion (GSAP + ScrollTrigger + Lenis), used by every page.

   Each page script draws its own scene, then registers how it animates:

     Buildili.scene((ctx) => ({
       intro,     // optional timeline played once on page load
       introPhase,// phase-rail step reached when the intro ends
       timeline,  // timeline scrubbed by scroll while the hero is pinned
       labels,    // timeline label names, one per phase-rail step
       labelPhase,// phase-rail step of the first label (default 0)
     }));

   Anything a page draws is shown finished when motion is off, because the
   timelines are only built when motion is welcome. */
(() => {
  const forceMotion = document.documentElement.classList.contains("force-motion");
  const NS = "http://www.w3.org/2000/svg";
  const setups = [];

  const B = (window.Buildili = {
    NS,
    forceMotion,

    /* SVG helpers */
    make(tag, attrs = {}, parent) {
      const node = document.createElementNS(NS, tag);
      for (const k in attrs) node.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(node);
      return node;
    },
    group(cls, parent) {
      return B.make("g", { class: cls }, parent);
    },
    text(str, attrs, parent) {
      const t = B.make("text", { "font-family": "Tajawal, sans-serif", "font-weight": 700, ...attrs }, parent);
      t.textContent = str;
      return t;
    },
    // Deterministic random, so a scene looks the same on every visit.
    rng(seed = 7) {
      return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    },

    /* True when the visitor is fine with motion (or ?motion is in the URL). */
    motion() {
      return forceMotion || !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    },

    scene(setup) {
      setups.push(setup);
    },
  });

  const phases = [...document.querySelectorAll(".phases li")];
  const setPhase = (n) => phases.forEach((li, i) => {
    li.classList.toggle("done", i < n);
    li.classList.toggle("now", i === n);
  });
  B.setPhase = setPhase;

  const all = (sel) => [...document.querySelectorAll(sel)];

  const start = () => {
    if (!window.gsap) { setPhase(phases.length - 1); return; }
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();
    mm.add(
      {
        motion: forceMotion ? "all" : "(prefers-reduced-motion: no-preference)",
        still: forceMotion ? "not all" : "(prefers-reduced-motion: reduce)",
        wide: "(min-width: 1001px)",
      },
      (ctx) => {
        const { motion, wide } = ctx.conditions;
        if (!motion) { setPhase(phases.length - 1); return; }

        /* Smooth scrolling */
        let stopLenis = () => {};
        if (window.Lenis) {
          const lenis = new Lenis({ anchors: { offset: -80 } });
          lenis.on("scroll", ScrollTrigger.update);
          const raf = (time) => lenis.raf(time * 1000);
          gsap.ticker.add(raf);
          gsap.ticker.lagSmoothing(0);
          stopLenis = () => { gsap.ticker.remove(raf); lenis.destroy(); };
        }

        /* Page-load sequence: the one orchestrated entrance */
        const h1 = document.querySelector(".hero h1");
        if (h1 && !h1.dataset.split) {
          h1.dataset.split = "1";
          h1.innerHTML = h1.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
        }
        const entrance = gsap.timeline({ defaults: { ease: "power3.out" } });
        [
          [".hero-scope", { autoAlpha: 0, y: 12, duration: .6 }, 0],
          [".hero h1 .w", { autoAlpha: 0, y: 34, duration: .9, stagger: .08 }, "-=.3"],
          [".hero-lede", { autoAlpha: 0, y: 16, duration: .7 }, "-=.6"],
          [".quote-form", { autoAlpha: 0, y: 20, duration: .7 }, "-=.5"],
          [".quick", { autoAlpha: 0, duration: .5 }, "-=.3"],
          [".phases", { autoAlpha: 0, y: 10, duration: .5 }, "<"],
        ].forEach(([sel, vars, pos]) => { if (all(sel).length) entrance.from(sel, vars, pos); });

        /* Scenes */
        setups.forEach((setup) => {
          const s = setup({ wide }) || {};
          const tl = s.timeline;
          const labels = s.labels || [];
          const base = s.labelPhase || 0;
          const first = s.intro ? (s.introPhase || 0) : base;
          const marks = tl ? labels.map((l) => tl.labels[l] / tl.duration()) : [];
          let progress = 0;
          const phaseAt = (p) => {
            let n = first;
            if (p > .001) marks.forEach((m, i) => { if (p >= m - .001) n = Math.max(n, base + i); });
            return n;
          };

          setPhase(0);
          if (s.intro) s.intro.eventCallback("onComplete", () => setPhase(phaseAt(progress)));
          if (!tl) return;

          ScrollTrigger.create({
            animation: tl,
            trigger: ".hero",
            // Stacked layout: pin once the scene is fully in view.
            start: wide ? "top top" : "bottom bottom",
            // Short pin: about one screen of scrolling, so the page never feels stuck.
            end: () => "+=" + Math.round(window.innerHeight * (wide ? 1.1 : .9)),
            scrub: .4,
            pin: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              progress = self.progress;
              // Scrolling before the load animation ends: finish it at once.
              if (s.intro && s.intro.progress() < 1) {
                if (progress <= .001) return;
                s.intro.progress(1);
              }
              setPhase(phaseAt(progress));
            },
          });
        });

        /* Process rail fills as you read the steps */
        if (all(".rail-fill").length) {
          gsap.fromTo(".rail-fill", { scaleX: 0 }, {
            scaleX: 1, ease: "none",
            scrollTrigger: { trigger: ".steps-wrap", start: "top 78%", end: "bottom 55%", scrub: true },
          });
        }

        /* Progress ring in the phone counts up when it comes into view */
        if (all(".ring-fg").length) {
          gsap.from(".ring-fg", {
            strokeDashoffset: 314.16, duration: 1.6, ease: "power3.out",
            scrollTrigger: { trigger: ".phone", start: "top 75%", once: true },
          });
        }

        /* Clicks: a brick is set down where you tap, with a puff of dust */
        const layer = document.createElement("div");
        layer.className = "tap-layer";
        layer.setAttribute("aria-hidden", "true");
        document.body.appendChild(layer);

        const onTap = (e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          const x = e.clientX, y = e.clientY;
          const add = (cls) => {
            const n = document.createElement("div");
            n.className = cls;
            n.style.left = x + "px";
            n.style.top = y + "px";
            layer.appendChild(n);
            return n;
          };
          const brick = add("tap-brick");
          const ring = add("tap-ring");
          const dust = Array.from({ length: 6 }, () => add("tap-dust"));

          gsap.timeline({ onComplete: () => [brick, ring, ...dust].forEach((n) => n.remove()) })
            .fromTo(brick, { y: -28, autoAlpha: 0, scale: .7, rotation: gsap.utils.random(-25, 25) },
                           { y: 0, autoAlpha: 1, scale: 1, rotation: 0, duration: .26, ease: "power3.in" })
            .fromTo(ring, { scale: .3, autoAlpha: .9 }, { scale: 1.4, autoAlpha: 0, duration: .5, ease: "power2.out" })
            .fromTo(dust, { x: 0, y: 0, autoAlpha: .9, scale: 1 }, {
              x: () => gsap.utils.random(-30, 30),
              y: () => gsap.utils.random(-18, 4),
              scale: () => gsap.utils.random(.4, 1.3),
              autoAlpha: 0, duration: .6, ease: "power2.out",
            }, "<")
            .to(brick, { autoAlpha: 0, y: 4, duration: .35, ease: "power1.in" }, "-=.2");
        };
        document.addEventListener("pointerdown", onTap, { passive: true });

        return () => {
          document.removeEventListener("pointerdown", onTap);
          layer.remove();
          stopLenis();
        };
      }
    );
  };

  // Page scripts load after this file; start once they have all registered.
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else queueMicrotask(start);
})();
