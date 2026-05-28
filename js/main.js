/* ====================================================================
   PAEDC Rucăr — JavaScript pentru interactivitate
   - meniu mobil
   - reveal la scroll (Intersection Observer)
   - countere animate (din 0 până la valoarea data-counter)
   - bare BEI animate
   - validare client-side simplă
   ==================================================================== */
(function () {
  "use strict";

  // ---- Meniu mobil ----
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primary-nav");
  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Închide meniul" : "Deschide meniul");
    });
    // Închide meniul la click pe link
    nav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      })
    );
  }

  // ---- Intersection Observer pentru reveal + bare BEI ----
  const supportsIO = "IntersectionObserver" in window;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (supportsIO && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
            // dacă are counter, animă
            const counters = entry.target.querySelectorAll("[data-counter]");
            counters.forEach(animateCounter);
          }
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -10% 0px" }
    );

    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    document.querySelectorAll(".bei-bar").forEach((el) => io.observe(el));

    // Counters care nu sunt în .reveal — declanșează la prima vizibilitate proprie
    document.querySelectorAll("[data-counter]").forEach((el) => {
      if (!el.closest(".reveal")) {
        const single = new IntersectionObserver(
          (entries) => {
            entries.forEach((e) => {
              if (e.isIntersecting) {
                animateCounter(e.target);
                single.unobserve(e.target);
              }
            });
          },
          { threshold: 0.5 }
        );
        single.observe(el);
      }
    });
  } else {
    // fără IO → totul vizibil imediat
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
    document.querySelectorAll(".bei-bar").forEach((el) => el.classList.add("is-visible"));
    document.querySelectorAll("[data-counter]").forEach(animateCounter);
  }

  // ---- Animația counter ----
  function animateCounter(el) {
    const target = Number(el.getAttribute("data-counter"));
    if (!Number.isFinite(target)) return;

    const suffix = el.getAttribute("data-suffix") || "";
    const decimals = Number(el.getAttribute("data-decimals") || 0);
    const duration = 1400;
    const start = performance.now();

    function step(now) {
      const t = Math.min((now - start) / duration, 1);
      // ease-out quart
      const eased = 1 - Math.pow(1 - t, 4);
      const value = target * eased;
      el.textContent = formatNumber(value, decimals) + suffix;
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = formatNumber(target, decimals) + suffix;
    }
    requestAnimationFrame(step);
  }

  function formatNumber(value, decimals) {
    const fixed = value.toFixed(decimals);
    const parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return parts.join(",");
  }

  // ---- Validare formular client-side: blochează submit dacă GDPR neselectat ----
  document.querySelectorAll("form").forEach((form) => {
    form.addEventListener("submit", (e) => {
      // dacă există checkbox GDPR și nu e bifat — atrage atenția
      const gdpr = form.querySelector("[name='gdpr_consent']");
      if (gdpr && gdpr.required && !gdpr.checked) {
        e.preventDefault();
        gdpr.closest(".checkbox").style.outline = "3px solid var(--danger)";
        gdpr.closest(".checkbox").scrollIntoView({ behavior: "smooth", block: "center" });
        gdpr.focus();
      }
    });
  });

  // ---- Smooth scroll pentru linkurile interne ----
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href").slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        history.pushState(null, "", "#" + id);
      }
    });
  });

  // ---- Header shadow on scroll (microdetail) ----
  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = () => {
      if (window.scrollY > 8) header.style.boxShadow = "0 2px 12px rgba(15,30,18,0.06)";
      else header.style.boxShadow = "";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
})();

/* ====================================================================
   Componente specifice Rețea — hartă interactivă, timeline, charts
   ==================================================================== */
(function () {
  "use strict";

  // ---- Timeline interactivă ----
  const tlItems = document.querySelectorAll(".network-timeline__item");
  const tlDetail = document.getElementById("timeline-detail");
  if (tlItems.length && tlDetail) {
    function showTimelineDetail(idx) {
      // citesc datele din data attributes
      const item = tlItems[idx];
      if (!item) return;
      const phase = item.dataset.phase || "";
      const year = item.dataset.year || "";
      const title = item.dataset.title || "";
      const description = item.dataset.description || "";
      const milestonesJson = item.dataset.milestones || "[]";
      let milestones;
      try { milestones = JSON.parse(milestonesJson); } catch (e) { milestones = []; }

      tlDetail.innerHTML = `
        <span class="kicker" style="color: var(--green-700);">${phase} · ${year}</span>
        <h3 style="margin-top: 0.5rem;">${title}</h3>
        <p style="color: var(--ink-700); margin-top: 0.5rem;">${description}</p>
        <ul class="network-timeline__detail-milestones">
          ${milestones.map(m => `<li>${m}</li>`).join("")}
        </ul>
      `;
      // marchez ca activ
      tlItems.forEach(i => i.classList.remove("is-active"));
      item.classList.add("is-active");
    }

    tlItems.forEach((item, idx) => {
      item.addEventListener("click", () => showTimelineDetail(idx));
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          showTimelineDetail(idx);
        }
      });
      item.setAttribute("tabindex", "0");
      item.setAttribute("role", "button");
    });

    // Afișez primul element default
    showTimelineDetail(0);
  }

  // ---- Harta interactivă SVG — click pe pilot redirectează ----
  document.querySelectorAll(".network-map__pilot").forEach((el) => {
    el.addEventListener("click", () => {
      const url = el.dataset.url;
      if (url) window.location.href = url;
    });
    el.addEventListener("mouseenter", () => {
      const tooltip = el.querySelector(".pilot-tooltip");
      if (tooltip) tooltip.style.opacity = "1";
    });
    el.addEventListener("mouseleave", () => {
      const tooltip = el.querySelector(".pilot-tooltip");
      if (tooltip) tooltip.style.opacity = "0";
    });
    el.style.cursor = "pointer";
  });

  // ---- Chart.js charts (dacă există canvas) ----
  function initCharts() {
    if (typeof Chart === "undefined") return;

    // Chart 1: BEI 2021 comparativ pe sectoare
    const bei = document.getElementById("chart-bei");
    if (bei) {
      new Chart(bei, {
        type: "bar",
        data: {
          labels: ["Rezidențial", "Transport", "Sector economic", "Iluminat public", "Clădiri publice", "Agricultură"],
          datasets: [
            {
              label: "Rucăr (tCO₂)",
              data: [7100, 6843, 2530, 33, 20, 71],
              backgroundColor: "#1B5E20",
              borderRadius: 4,
            },
            {
              label: "Țițești (tCO₂)",
              data: [3352, 3683, 4617, 13, 15, 15],
              backgroundColor: "#43A047",
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { position: "top" },
            tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toLocaleString("ro-RO")} t` } },
          },
          scales: {
            y: { beginAtZero: true, title: { display: true, text: "tCO₂ / an" } },
          },
        },
      });
    }

    // Chart 2: CAPEX comparativ (donut)
    const capex = document.getElementById("chart-capex");
    if (capex) {
      new Chart(capex, {
        type: "doughnut",
        data: {
          labels: ["Rucăr — 39 mil €", "Țițești — 35,6 mil €"],
          datasets: [{
            data: [39, 35.6],
            backgroundColor: ["#1B5E20", "#43A047"],
            borderColor: "#fff",
            borderWidth: 4,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          cutout: "60%",
          plugins: {
            legend: { position: "bottom" },
            tooltip: { callbacks: { label: (ctx) => `${ctx.label}` } },
          },
        },
      });
    }

    // Chart 3: BEI energie — pondere sectoare agregate Rețea
    const energy = document.getElementById("chart-energy");
    if (energy) {
      new Chart(energy, {
        type: "polarArea",
        data: {
          labels: ["Rezidențial", "Transport", "Sector economic", "Alte sectoare"],
          datasets: [{
            data: [61554, 39275, 26973, 297],   // MWh agregate Rucăr+Țițești
            backgroundColor: [
              "rgba(46, 125, 50, 0.7)",
              "rgba(2, 136, 209, 0.7)",
              "rgba(94, 53, 177, 0.7)",
              "rgba(251, 192, 45, 0.7)",
            ],
            borderColor: "#fff",
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { position: "right" },
            tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.parsed.r.toLocaleString("ro-RO")} MWh` } },
          },
        },
      });
    }
  }

  // Așteaptă ca Chart.js să se încarce de pe CDN
  if (typeof Chart !== "undefined") {
    initCharts();
  } else {
    // încarcă-l dynamic
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.0/chart.umd.min.js";
    s.onload = initCharts;
    document.head.appendChild(s);
  }
})();

/* ====================================================================
   Lightbox galerie — Alianța GREEN 4 LIFE
   ==================================================================== */
(function () {
  "use strict";

  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;

  const mediaEl = lightbox.querySelector(".lightbox__media");
  const btnClose = lightbox.querySelector(".lightbox__close");
  const btnPrev = lightbox.querySelector(".lightbox__prev");
  const btnNext = lightbox.querySelector(".lightbox__next");

  let items = [];
  let currentIdx = 0;

  function openLightbox(allItems, idx) {
    items = allItems;
    currentIdx = idx;
    renderMedia();
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
    // Stop any playing video
    const vid = mediaEl.querySelector("video");
    if (vid) vid.pause();
  }

  function renderMedia() {
    const item = items[currentIdx];
    if (!item) return;
    if (item.type === "video") {
      mediaEl.innerHTML = `<video src="${item.src}" controls autoplay playsinline style="max-height:80vh;border-radius:var(--radius-md);"></video>`;
    } else {
      mediaEl.innerHTML = `<img src="${item.src}" alt="${item.alt || ''}" />`;
    }
    // Actualizez nav-ul
    if (btnPrev) btnPrev.style.display = items.length > 1 ? "flex" : "none";
    if (btnNext) btnNext.style.display = items.length > 1 ? "flex" : "none";
  }

  if (btnClose) btnClose.addEventListener("click", closeLightbox);

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") { currentIdx = (currentIdx - 1 + items.length) % items.length; renderMedia(); }
    if (e.key === "ArrowRight") { currentIdx = (currentIdx + 1) % items.length; renderMedia(); }
  });

  if (btnPrev) btnPrev.addEventListener("click", () => {
    currentIdx = (currentIdx - 1 + items.length) % items.length;
    renderMedia();
  });
  if (btnNext) btnNext.addEventListener("click", () => {
    currentIdx = (currentIdx + 1) % items.length;
    renderMedia();
  });

  // Delegare click pe .media-item
  document.querySelectorAll(".activity-section").forEach((section) => {
    const mediaItems = Array.from(section.querySelectorAll(".media-item"));
    const mediaData = mediaItems.map((el) => ({
      type: el.dataset.mediaType || "image",
      src: el.dataset.src,
      alt: el.dataset.alt || "",
    }));

    mediaItems.forEach((el, idx) => {
      el.addEventListener("click", () => openLightbox(mediaData, idx));
    });
  });
})();
