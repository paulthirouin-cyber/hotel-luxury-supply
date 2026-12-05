// Hotel Luxury Supply — Phase 4
// GuestJourney: scroll-driven lifestyle section.
// Desktop: sticky viewport, five scenes driven by scroll progress.
// Mobile / tablet-narrow / reduced-motion: stacked scenes with simple fade-up.
//
// Both layouts are written into the page (at build time for the static site,
// or on first run for the SPA/preview). CSS shows the one that fits the
// viewport, so JavaScript only binds scroll, the tracker, and the fade.
// It does not create the scene copy on the published site.

(function GuestJourney() {
  "use strict";

  var mount = document.getElementById("guestJourney");
  var scenes = window.HL_SCENES;
  if (!mount || !scenes || !scenes.length) return;

  var COUNT = scenes.length;

  var mqDesktop = window.matchMedia("(min-width: 900px)");
  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---------- shared fragments ----------

  function slideHTML(scene, i) {
    return (
      '<div class="journey__slide ph' + (scene.image ? " ph--cover" : "") + " " + (i === 0 ? "is-active" : "") + '" data-slide="' + i + '"' +
      (i === 0 ? "" : ' aria-hidden="true"') + ">" +
      (scene.image
        ? '  <div class="ph__art ' + scene.tint + '">' +
          '<img class="ph__img" src="' + scene.image + '"' +
          // the slide is 58% wide at a 4:3.4 ratio and the photo is portrait, so cover scales it by height:
          // the needed width is ~0.85 of the slide width (0.8 photo ratio / 0.85 slot ratio × slot width)
          (scene.imageSmall ? ' srcset="' + (scene.imageMid ? scene.imageMid + ' 640w, ' : '') + scene.imageSmall + ' 960w, ' + scene.image + ' 1122w" sizes="(max-width: 899px) 85vw, 34vw"' : "") +
          ' alt="' + esc(scene.imageLabel) + '" loading="lazy" decoding="async"' +
          (scene.focus ? ' style="object-position:' + esc(scene.focus) + '"' : "") + " /></div>"
        : '  <div class="ph__art ' + scene.tint + '"><span class="jt-detail" aria-hidden="true"></span></div>' +
          '  <span class="ph__cap"></span>') +
      "</div>"
    );
  }

  function chipsHTML(scene) {
    return scene.chips
      .map(function (chip, c) {
        return '<span class="journey__chip" style="--chip:' + c + '">' + esc(chip) + "</span>";
      })
      .join("");
  }

  function textHTML(scene, i) {
    return (
      '<div class="journey__text ' + (i === 0 ? "is-active" : "") + '" data-text="' + i + '"' +
      (i === 0 ? "" : ' aria-hidden="true"') + ">" +
      '  <p class="journey__scene-label">Scene ' + scene.number + " &mdash; " + esc(scene.name) + "</p>" +
      "  <h3>" + esc(scene.headline) + "</h3>" +
      "  <p class=\"journey__copy\">" + esc(scene.copy) + "</p>" +
      '  <div class="journey__chips">' + chipsHTML(scene) + "</div>" +
      '  <a class="tlink" href="' + (window.HLRoutes ? window.HLRoutes.href("#/products") : "products.html#/products") + '">Explore Products</a>' +
      "</div>"
    );
  }

  function stickyHTML() {
    var trackerItems = scenes
      .map(function (scene, i) {
        return (
          '<li><button type="button" class="journey__stop ' + (i === 0 ? "is-active" : "") + '" data-stop="' + i + '"' +
          ' aria-label="Go to scene ' + scene.number + ", " + esc(scene.name) + '"' +
          (i === 0 ? ' aria-current="true"' : "") + ">" +
          '<span class="journey__stop-num">' + scene.number + "</span>" +
          '<span class="journey__stop-name">' + esc(scene.name) + "</span>" +
          "</button></li>"
        );
      })
      .join("");

    return (
      '<div class="journey__scroll" id="journeyScroll">' +
      '  <div class="journey__sticky">' +
      '    <div class="wrap journey__stage">' +
      '      <div class="journey__media">' + scenes.map(slideHTML).join("") + "</div>" +
      '      <div class="journey__side">' +
      '        <div class="journey__texts">' + scenes.map(textHTML).join("") + "</div>" +
      '        <nav class="journey__tracker" aria-label="Guest journey scenes">' +
      '          <span class="journey__rail" aria-hidden="true"><span class="journey__rail-dot"></span></span>' +
      "          <ol>" + trackerItems + "</ol>" +
      "        </nav>" +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "</div>"
    );
  }

  // Stacked panels reuse the index-0 template (is-active, no aria-hidden) and
  // only the data-slide / data-text index changes. Same markup as before.
  function stackedHTML() {
    return (
      '<div class="wrap journey__stack">' +
      scenes
        .map(function (scene, i) {
          return (
            '<article class="journey__panel" style="--stagger:' + i + '">' +
            slideHTML(scene, 0).replace('data-slide="0"', 'data-slide="' + i + '"') +
            textHTML(scene, 0).replace('data-text="0"', 'data-text="' + i + '"') +
            "</article>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  // ---------- desktop sticky behaviour ----------

  function bindSticky() {
    var root = mount.querySelector(".journey__scroll");
    if (!root) return;
    var scroller = root;
    var slides = root.querySelectorAll(".journey__slide");
    var texts = root.querySelectorAll(".journey__text");
    var stops = root.querySelectorAll(".journey__stop");
    var rail = root.querySelector(".journey__rail");

    var active = 0;
    var ticking = false;

    function setActive(i) {
      if (i === active) return;
      active = i;
      slides.forEach(function (el, n) {
        el.classList.toggle("is-active", n === i);
        if (n === i) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", "true");
      });
      texts.forEach(function (el, n) {
        el.classList.toggle("is-active", n === i);
        if (n === i) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", "true");
      });
      stops.forEach(function (el, n) {
        el.classList.toggle("is-active", n === i);
        if (n === i) el.setAttribute("aria-current", "true");
        else el.removeAttribute("aria-current");
      });
    }

    function update() {
      ticking = false;
      var rect = scroller.getBoundingClientRect();
      var range = scroller.offsetHeight - window.innerHeight;
      if (range <= 0) return;

      var progress = Math.min(1, Math.max(0, -rect.top / range));
      var idx = Math.min(COUNT - 1, Math.floor(progress * COUNT));
      setActive(idx);

      // rail dot position (continuous)
      if (rail) rail.style.setProperty("--jprog", progress.toFixed(4));

      // subtle parallax within the active zone: ±14px
      var zone = progress * COUNT - idx; // 0..1 within scene
      var shift = ((zone - 0.5) * 28).toFixed(2);
      slides[idx].style.setProperty("--drift", shift + "px");
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();

    // tracker shortcut (secondary to scroll)
    stops.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = parseInt(btn.getAttribute("data-stop"), 10);
        var top = scroller.getBoundingClientRect().top + window.scrollY;
        var range = scroller.offsetHeight - window.innerHeight;
        var target = top + (range * (i + 0.5)) / COUNT;
        window.scrollTo({ top: target, behavior: mqReduce.matches ? "auto" : "smooth" });
      });
    });
  }

  // ---------- stacked fade (only when JS created the markup) ----------

  function bindReveal() {
    if (mqReduce.matches || !("IntersectionObserver" in window)) return;
    var panels = mount.querySelectorAll(".journey__stack .journey__panel");
    panels.forEach(function (p) {
      p.classList.add("will-reveal");
    });

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-inview");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    panels.forEach(function (p) {
      observer.observe(p);
    });
  }

  // ---------- boot ----------

  var prerendered = mount.hasAttribute("data-prerendered")
    && mount.querySelector(".journey__scroll")
    && mount.querySelector(".journey__stack");

  if (!prerendered) {
    mount.innerHTML = stickyHTML() + stackedHTML();
    // The static build serializes this result. Mark it so the browser
    // binds behaviour and does not write the section a second time.
    if (document.documentElement.hasAttribute("data-static")) {
      mount.setAttribute("data-prerendered", "");
      prerendered = true;
    }
  }

  bindSticky();
  if (!prerendered) bindReveal();
})();
