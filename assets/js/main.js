/* ==========================================================================
   PERSPECTIVE SCT — MOTOR INTERACTIVO FRONTEND (VANILLA JS + GSAP + LENIS)
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.PERSPECTIVE_DATA;
  const STORAGE_CART_KEY = "perspective_sct_quote_bag_v2";
  const STORAGE_COOKIE_KEY = "perspective_sct_cookies_v2";

  // Estado Global Reactivo
  const state = {
    activeCarouselTab: "paquetes",
    activeVerticalCategory: "all",
    verticalSearch: "",
    uvpMode: "perspective",
    cart: loadCart(),
    calc: {
      devHours: 20,
      designHours: 10,
      stratHours: 10,
      retWebPromo: false,
      retTech: false,
      retEco: false
    }
  };

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(state.cart));
    } catch (e) {
      // ignore storage quota errors
    }
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.entries(attrs).forEach(([key, val]) => {
        if (val === undefined || val === null) return;
        if (key === "className") {
          node.className = val;
        } else if (key === "textContent") {
          node.textContent = val;
        } else if (key.startsWith("data-") || key.startsWith("aria-") || key === "type" || key === "title" || key === "role") {
          node.setAttribute(key, String(val));
        } else {
          node[key] = val;
        }
      });
    }
    if (Array.isArray(children)) {
      children.forEach((child) => {
        if (child === null || child === undefined) return;
        node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
      });
    } else if (typeof children === "string") {
      node.textContent = children;
    }
    return node;
  }

  function scrollToElement(target) {
    if (!target) return;
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start"
    });
  }

  function flashElement(node) {
    if (!node || prefersReducedMotion()) return;
    node.classList.remove("catalog-flash");
    void node.offsetWidth;
    node.classList.add("catalog-flash");
    setTimeout(() => node.classList.remove("catalog-flash"), 950);
  }

  function formatMXN(amount) {
    return "$" + Math.round(amount).toLocaleString("es-MX");
  }

  // ==========================================================================
  // 1. PRISM COSMIC CANVAS (LIGERO EN DESKTOP, DESACTIVADO EN MÓVIL Y OCULTO)
  // ==========================================================================
  function initPrismCanvas() {
    const canvas = document.getElementById("prism-canvas");
    const isCoarse = Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    if (!canvas || prefersReducedMotion() || isCoarse || window.innerWidth < 1024) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const colors = ["#ffe07d", "#22eefc", "#ff3b94", "#a78bfa", "#34d399"];
    const count = Math.min(14, Math.max(8, Math.floor(width / 120)));
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2 + 1,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: Math.random() * 0.4 + 0.2
    }));

    let rafId = null;

    function draw() {
      rafId = null;
      if (document.hidden || window.innerWidth < 1024) return;

      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    }

    function startLoop() {
      if (!rafId && !document.hidden && window.innerWidth >= 1024) {
        rafId = requestAnimationFrame(draw);
      }
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      if (width < 1024) {
        stopLoop();
      } else {
        startLoop();
      }
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    });

    startLoop();
  }

  // ==========================================================================
  // 2. NAVEGACIÓN SUAVE NATIVA + INTERSECTION OBSERVER + HUD 60 FPS
  // ==========================================================================
  function initSmoothScrollAndGSAP() {
    const reduced = prefersReducedMotion();

    // Navegación suave unificada para todos los enlaces internos (#verticales, etc.)
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const mobilePanel = document.getElementById("mobile-menu-panel");
        const mobileBtn = document.getElementById("mobile-menu-btn");
        if (mobilePanel && !mobilePanel.classList.contains("hidden")) {
          mobilePanel.classList.add("hidden");
          mobileBtn?.setAttribute("aria-expanded", "false");
        }
        scrollToElement(target);
      });
    });

    const revealNodes = document.querySelectorAll(".reveal-up");
    if (reduced || typeof window.IntersectionObserver === "undefined") {
      revealNodes.forEach((node) => {
        node.style.opacity = "1";
        node.style.transform = "none";
      });
      return;
    }

    const revealObserver = new window.IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = "1";
          entry.target.style.transform = "none";
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

    revealNodes.forEach((node) => {
      revealObserver.observe(node);
    });
  }

  function initHudNavigation() {
    const header = document.getElementById("main-header");
    const progressBar = document.getElementById("hud-scroll-progress");
    const navLinks = Array.from(document.querySelectorAll("[data-nav-link]"));
    const trackedIds = ["inicio", "productos", "promo-mantenimiento", "verticales", "calculadora", "metodologia", "contacto"];
    const sections = trackedIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    let scrollTicking = false;
    let isScrolledState = false;
    let lastPct = "";

    function recalcMaxScroll() {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    }

    function updateScrollHud() {
      scrollTicking = false;
      const y = window.scrollY;

      const shouldScrollClass = y > 36;
      if (header && shouldScrollClass !== isScrolledState) {
        isScrolledState = shouldScrollClass;
        header.classList.toggle("is-scrolled", shouldScrollClass);
      }

      if (progressBar) {
        const pct = `${Math.min(100, Math.max(0, (y / maxScroll) * 100)).toFixed(1)}%`;
        if (pct !== lastPct) {
          lastPct = pct;
          progressBar.style.width = pct;
        }
      }
    }

    window.addEventListener("scroll", () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollHud);
      }
    }, { passive: true });

    window.addEventListener("resize", () => {
      recalcMaxScroll();
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollHud);
      }
    }, { passive: true });

    updateScrollHud();

    if (sections.length === 0 || navLinks.length === 0 || typeof window.IntersectionObserver === "undefined") return;

    function setActiveLink(activeId) {
      navLinks.forEach((link) => {
        const isCurrent = link.getAttribute("data-nav-link") === activeId;
        link.classList.toggle("active", isCurrent);
        if (isCurrent) {
          link.setAttribute("aria-current", "page");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    const navObserver = new window.IntersectionObserver((entries) => {
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          setActiveLink(entries[i].target.id);
          break;
        }
      }
    }, { rootMargin: "-25% 0px -60% 0px", threshold: 0.01 });

    sections.forEach((sec) => navObserver.observe(sec));
  }

  // ==========================================================================
  // 3. CARRUSEL DE PRODUCTOS ESTILO PARANICE (OPTIMIZADO MÓVIL + ESCRITORIO)
  // ==========================================================================
  function renderPedestalCarousel() {
    const track = document.getElementById("pedestal-track");
    if (!track) return;

    let items = DATA.packages;
    if (state.activeCarouselTab === "retainers") items = DATA.retainers;
    if (state.activeCarouselTab === "tarifas") items = DATA.featuredRates;

    track.innerHTML = items.map((item) => {
      const mascotSvg = DATA.mascotSVGs[item.mascot] || DATA.mascotSVGs.prismBot;
      const oldPriceHtml = item.oldPrice
        ? `<span class="line-through text-slate-500 font-bold text-xs sm:text-sm mr-1.5">${formatMXN(item.oldPrice)}</span>`
        : "";
      const mainPriceHtml = item.customPriceLabel
        ? item.customPriceLabel
        : formatMXN(item.price);

      return `
        <article class="pedestal-card snap-center shrink-0 w-[276px] sm:w-[325px] pt-7 pb-3 select-none flex flex-col justify-between">
          <div class="relative">
            <!-- Etiqueta Superior Flotante -->
            <span class="absolute -top-4 left-3 z-20 px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-extrabold tracking-wide shadow-md ${item.badgeColor}">
              ${item.badge}
            </span>

            <!-- Mascota Ilustrada Sentada Sobre el Pedestal -->
            <div class="relative z-20 -mb-6 pointer-events-none">
              ${mascotSvg}
            </div>

            <!-- Respaldo Colorido del Producto -->
            <div class="pedestal-backdrop ${item.backdropBg} pt-8 pb-11 px-4 sm:px-5 mx-2.5 sm:mx-3 relative z-10">
              <div class="bg-[#151130] text-white rounded-2xl p-3.5 sm:p-4 border-2 border-slate-900 shadow-xl">
                <div class="flex items-center justify-between text-[11px] sm:text-xs font-mono-code text-cyan-300 mb-2">
                  <span class="font-bold">PERSPECTIVE</span>
                  <span class="px-2.5 py-0.5 rounded-full bg-white/15 text-amber-300 font-bold">${item.hours}</span>
                </div>
                <p class="text-xs sm:text-[13.5px] text-slate-100 leading-relaxed min-h-[54px]">
                  ${item.description}
                </p>
                <ul class="mt-2.5 space-y-1.5 border-t border-white/15 pt-2.5">
                  ${item.highlights.map((h) => `
                    <li class="text-[11.5px] sm:text-xs text-slate-100 flex items-start gap-1.5 leading-snug">
                      <span class="text-amber-300 font-bold shrink-0">✦</span>
                      <span>${h}</span>
                    </li>
                  `).join("")}
                </ul>
              </div>
            </div>

            <!-- Cuerpo Nube Blanco de Máximo Contraste -->
            <div class="pedestal-cloud-body -mt-6 mx-1.5 sm:mx-2 px-4 sm:px-5 py-4 sm:py-5 text-center relative z-20">
              <div class="relative z-10">
                <h3 class="font-display font-bold text-lg sm:text-[22px] text-slate-950 tracking-tight leading-snug">
                  ${item.title}
                </h3>
                <div class="inline-block mt-1.5 mb-2 px-3.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-extrabold border border-slate-900/15 ${item.pillBg}">
                  ${item.subtitle}
                </div>
                <div class="font-tech font-extrabold text-2xl sm:text-[26px] text-slate-950 flex items-baseline justify-center gap-1">
                  ${oldPriceHtml}
                  <span>${mainPriceHtml}</span>
                </div>
                <p class="text-[11px] sm:text-xs text-slate-600 font-semibold mt-1">
                  ${item.priceNote}
                </p>
              </div>
            </div>
          </div>

          <!-- Botón Cápsula Inferior -->
          <div class="mt-3.5 px-3 sm:px-4 relative z-20">
            <button
              type="button"
              data-add-id="${item.id}"
              data-add-title="${item.title} (${item.subtitle})"
              data-add-price="${item.price}"
              data-add-custom="${item.customPriceLabel || ""}"
              class="pedestal-cta-btn w-full py-3 sm:py-3.5 px-4 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>${item.ctaText}</span>
            </button>
          </div>
        </article>
      `;
    }).join("");

    track.querySelectorAll("[data-add-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-add-id");
        const title = btn.getAttribute("data-add-title");
        const price = Number(btn.getAttribute("data-add-price")) || 0;
        const customLabel = btn.getAttribute("data-add-custom");
        addToCart({ id, title, price, customLabel, qty: 1 });

        const originalHtml = btn.innerHTML;
        btn.innerHTML = `<span>✓ ¡En tu Bolsa!</span>`;
        btn.classList.add("ring-2", "ring-cyan-300");
        setTimeout(() => {
          btn.innerHTML = originalHtml;
          btn.classList.remove("ring-2", "ring-cyan-300");
        }, 1100);
      });
    });
  }

  function initCarouselControls() {
    const track = document.getElementById("pedestal-track");
    const prevBtn = document.getElementById("carousel-prev");
    const nextBtn = document.getElementById("carousel-next");
    const tabBtns = document.querySelectorAll("[data-carousel-tab]");

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeCarouselTab = btn.getAttribute("data-carousel-tab");
        tabBtns.forEach((b) => {
          const active = b === btn;
          b.className = active
            ? "shrink-0 min-h-[44px] px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-sm font-extrabold bg-amber-300 text-slate-950 border-2 border-slate-950 shadow-md transition cursor-pointer"
            : "shrink-0 min-h-[44px] px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-sm font-bold bg-white/10 text-white hover:bg-white/20 transition cursor-pointer";
        });
        renderPedestalCarousel();
        if (track) track.scrollTo({ left: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      });
    });

    prevBtn?.addEventListener("click", () => {
      track?.scrollBy({ left: -320, behavior: "smooth" });
    });
    nextBtn?.addEventListener("click", () => {
      track?.scrollBy({ left: 320, behavior: "smooth" });
    });

    if (track) {
      let isDown = false;
      let startX = 0;
      let scrollLeft = 0;
      track.addEventListener("mousedown", (e) => {
        if (e.target.closest("button")) return;
        isDown = true;
        startX = e.pageX - track.offsetLeft;
        scrollLeft = track.scrollLeft;
      });
      window.addEventListener("mouseup", () => { isDown = false; });
      track.addEventListener("mousemove", (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - track.offsetLeft;
        const walk = (x - startX) * 1.4;
        track.scrollLeft = scrollLeft - walk;
      });
    }
  }

  // ==========================================================================
  // 4. CATÁLOGO DE 17 SERVICIOS + SELECTOR DE MISIÓN EN 1 CLIC (DOM SEGURO)
  // ==========================================================================
  function getCategoryMeta(cat) {
    if (cat === "Desarrollo") {
      return {
        label: "Web, Software y Nube",
        badgeClass: "bg-cyan-400/20 text-cyan-100 border-cyan-300/45",
        accentText: "text-cyan-300"
      };
    }
    if (cat === "Diseno") {
      return {
        label: "Diseño, Arte y Video",
        badgeClass: "bg-fuchsia-400/20 text-fuchsia-100 border-fuchsia-300/45",
        accentText: "text-fuchsia-300"
      };
    }
    return {
      label: "Logística y Estrategia",
      badgeClass: "bg-amber-400/20 text-amber-100 border-amber-300/45",
      accentText: "text-amber-300"
    };
  }

  function resetCatalogFilters() {
    state.activeVerticalCategory = "all";
    state.verticalSearch = "";
    const searchInput = document.getElementById("vertical-search-input");
    if (searchInput) searchInput.value = "";
    document.querySelectorAll("[data-mission-filter], [data-mission-target]").forEach((m) => {
      m.classList.remove("is-active");
    });
    updateVerticalFilterButtons();
    renderVerticals();
  }

  function renderVerticals() {
    const grid = document.getElementById("verticals-grid");
    const countLabel = document.getElementById("verticals-count");
    const clearBtn = document.getElementById("verticals-clear-filter");
    const totalCount = DATA.verticals.length;
    if (!grid) return;

    const q = state.verticalSearch.trim().toLowerCase();
    const filtered = DATA.verticals.filter((v) => {
      const matchCat = state.activeVerticalCategory === "all" || v.category === state.activeVerticalCategory;
      const matchQuery = !q || v.name.toLowerCase().includes(q) || v.desc.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });

    const isFiltered = state.activeVerticalCategory !== "all" || q.length > 0;
    if (clearBtn) {
      clearBtn.classList.toggle("hidden", !isFiltered);
    }

    if (countLabel) {
      countLabel.textContent = `Mostrando ${filtered.length} de ${totalCount} servicios disponibles`;
    }

    grid.textContent = "";

    if (filtered.length === 0) {
      const resetBtn = el("button", {
        type: "button",
        id: "reset-verticals-btn",
        className: "min-h-[44px] px-6 py-2.5 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-base font-extrabold border-2 border-slate-950 cursor-pointer",
        textContent: "Ver los 17 servicios"
      });
      resetBtn.addEventListener("click", resetCatalogFilters);

      const emptyBox = el("div", {
        className: "col-span-full text-center py-10 bento-tech-card hud-inventory-card p-6 sm:p-8"
      }, [
        el("p", {
          className: "text-xl font-display font-bold text-white mb-2",
          textContent: "No encontramos servicios con ese término"
        }),
        el("p", {
          className: "text-base text-slate-200 mb-5",
          textContent: 'Prueba buscando "Web", "IA", "Cloud", "Logística", "Apps" o "Tienda".'
        }),
        resetBtn
      ]);
      grid.appendChild(emptyBox);
      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((v) => {
      const meta = getCategoryMeta(v.category);
      const numStr = String(v.num).padStart(2, "0");

      const headerRow = el("div", { className: "catalog-card-header flex items-center justify-between gap-1.5 mb-2.5" }, [
        el("span", {
          className: "font-mono-code text-xs font-bold px-2 py-0.5 rounded-lg bg-white/10 text-white border border-white/20 shrink-0",
          textContent: `#${numStr}`
        }),
        el("span", {
          className: `catalog-card-badge text-xs font-extrabold px-2.5 py-0.5 rounded-full border truncate ${meta.badgeClass}`,
          textContent: meta.label
        })
      ]);

      const iconBox = el("div", {
        className: "catalog-card-icon w-10 h-10 rounded-xl bg-white/10 border border-white/25 flex items-center justify-center shrink-0"
      }, [
        el("i", {
          "data-lucide": v.icon,
          className: `w-4 h-4 sm:w-5 sm:h-5 ${meta.accentText}`
        })
      ]);

      const titleRow = el("div", { className: "flex items-start gap-2 sm:gap-3 mb-2 sm:mb-3 min-w-0" }, [
        iconBox,
        el("h3", {
          className: "catalog-card-title font-display font-bold text-white group-hover:text-cyan-200 transition-colors min-w-0",
          textContent: v.name
        })
      ]);

      const descEl = el("p", {
        className: "catalog-card-desc text-sm sm:text-base text-slate-100 leading-relaxed mb-3 sm:mb-4",
        textContent: v.desc
      });

      const priceWrap = el("div", { className: "min-w-0" }, [
        el("span", {
          className: "block text-[11px] sm:text-xs uppercase tracking-wider text-slate-300 font-semibold",
          textContent: "Por Hora"
        }),
        el("span", { className: "catalog-card-price font-tech font-extrabold text-lg sm:text-xl text-white" }, [
          `${formatMXN(v.price)} `,
          el("small", { className: "text-xs font-semibold text-slate-300", textContent: "MXN" })
        ])
      ]);

      const addBtn = el("button", {
        type: "button",
        "data-vert-id": `vert-${v.num}`,
        "data-vert-name": `Servicio #${numStr}: ${v.name} (5h base)`,
        "data-vert-price": String(v.price * 5),
        className: "catalog-card-btn px-3.5 py-2 rounded-full bg-white text-slate-950 hover:bg-amber-300 text-sm font-extrabold border-2 border-slate-950 transition-colors cursor-pointer shrink-0 flex items-center justify-center",
        textContent: "+ Cotizar 5h"
      });

      addBtn.addEventListener("click", () => {
        addToCart({
          id: `vert-${v.num}`,
          title: `Servicio #${numStr}: ${v.name} (5h base)`,
          price: v.price * 5,
          qty: 1
        });
        addBtn.textContent = "✓ Agregado";
        setTimeout(() => {
          addBtn.textContent = "+ Cotizar 5h";
        }, 1100);
      });

      const footerRow = el("div", {
        className: "catalog-card-footer pt-3 border-t border-white/15"
      }, [priceWrap, addBtn]);

      const card = el("article", {
        className: "bento-tech-card hud-inventory-card catalog-card flex flex-col justify-between group"
      }, [
        el("div", { className: "min-w-0" }, [headerRow, titleRow, descEl]),
        footerRow
      ]);

      fragment.appendChild(card);
    });

    grid.appendChild(fragment);

    if (typeof window.lucide !== "undefined") {
      window.lucide.createIcons();
    }
  }

  function updateVerticalFilterButtons() {
    document.querySelectorAll("[data-vert-filter]").forEach((b) => {
      const active = b.getAttribute("data-vert-filter") === state.activeVerticalCategory;
      b.className = active
        ? "shrink-0 min-h-[44px] px-4 py-2 rounded-full text-sm font-extrabold bg-amber-300 text-slate-950 border-2 border-slate-950 shadow-md transition cursor-pointer"
        : "shrink-0 min-h-[44px] px-4 py-2 rounded-full text-sm font-bold bg-white/10 text-white border border-white/15 hover:bg-white/20 transition cursor-pointer";
    });
  }

  function initVerticalFilters() {
    document.querySelectorAll("[data-vert-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeVerticalCategory = btn.getAttribute("data-vert-filter") || "all";
        updateVerticalFilterButtons();
        renderVerticals();
      });
    });

    document.getElementById("verticals-clear-filter")?.addEventListener("click", resetCatalogFilters);

    const searchInput = document.getElementById("vertical-search-input");
    searchInput?.addEventListener("input", (e) => {
      state.verticalSearch = e.target.value;
      renderVerticals();
    });
  }

  function initMissionSelector() {
    const filterButtons = document.querySelectorAll("[data-mission-filter]");
    const targetButtons = document.querySelectorAll("[data-mission-target]");

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const category = btn.getAttribute("data-mission-filter") || "all";
        state.activeVerticalCategory = category;
        state.verticalSearch = "";
        const searchInput = document.getElementById("vertical-search-input");
        if (searchInput) searchInput.value = "";

        filterButtons.forEach((m) => m.classList.toggle("is-active", m === btn));
        targetButtons.forEach((m) => m.classList.remove("is-active"));

        updateVerticalFilterButtons();
        renderVerticals();

        const catalogSection = document.getElementById("verticales");
        const catalogGrid = document.getElementById("verticals-grid");
        scrollToElement(catalogSection);
        flashElement(catalogGrid);
      });
    });

    targetButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const selector = btn.getAttribute("data-mission-target");
        const target = selector ? document.querySelector(selector) : null;
        filterButtons.forEach((m) => m.classList.remove("is-active"));
        targetButtons.forEach((m) => m.classList.toggle("is-active", m === btn));
        scrollToElement(target);
        flashElement(target);
      });
    });
  }

  // ==========================================================================
  // 5. PROMO BANNER $2,000 MXN/MES & CALCULADORA GAMIFICADA (MÓVIL + PC)
  // ==========================================================================
  function initPromoSectionEvents() {
    const promoAddBtn = document.getElementById("btn-add-web-promo");
    promoAddBtn?.addEventListener("click", () => {
      addToCart({
        id: "ret-web-promo",
        title: "Promoción Mantenimiento Mensual para Páginas Web (Todo Incluido)",
        price: 2000,
        qty: 1
      });
      openCartDrawer();
    });

    const customMaintBtn = document.getElementById("btn-ask-other-maint");
    customMaintBtn?.addEventListener("click", () => {
      const msgField = document.getElementById("contact-message");
      const selField = document.getElementById("contact-vertical");
      if (selField) selField.value = "Mantenimiento de Otros Servicios Digitales (Cotización según plataforma)";
      if (msgField) {
        msgField.value = "Hola equipo Perspective SCT, me interesa cotizar un plan de mantenimiento mensual personalizado para otro servicio o plataforma digital (especificar app, tienda en línea, software interno, automatización o servidor): ";
      }
      scrollToElement(document.getElementById("contacto"));
      setTimeout(() => msgField?.focus(), 550);
    });
  }

  function getTierByHours(totalHours) {
    if (totalHours >= 120) return { name: "Enterprise Custom (120h+)", short: "20% OFF", discount: 0.20, anticipation: "50% anticipo / 50% contra avances", mood: "🚀 ¡Modo Full Hub Activado! (20% OFF)" };
    if (totalHours >= 80) return { name: "Business Partner (80h+)", short: "15% OFF", discount: 0.15, anticipation: "50% anticipo / 50% contra avances", mood: "🛸 ¡Célula Tecnológica Dedicada! (15% OFF)" };
    if (totalHours >= 40) return { name: "Pro Scale (40h+)", short: "12% OFF", discount: 0.12, anticipation: "50% anticipo / 50% contra avances", mood: "⚡ ¡Escalamiento Digital Acelerado! (12% OFF)" };
    if (totalHours >= 20) return { name: "Growth Pack (20h+)", short: "8% OFF", discount: 0.08, anticipation: "100% anticipo • Arranque inmediato", mood: "✨ ¡Impulso & Automatización! (8% OFF)" };
    if (totalHours >= 5) return { name: "Starter / Jumpstart (5h+)", short: "5% OFF", discount: 0.05, anticipation: "100% anticipo • Arranque inmediato", mood: "🎯 ¡Validación Rápida Jumpstart! (5% OFF)" };
    return { name: "Horas Sueltas (<5h)", short: "0% OFF", discount: 0, anticipation: "100% anticipo", mood: "💡 Elige 5+ horas para activar descuento Starter (5% OFF)" };
  }

  let calcEls = null;
  let calcRaf = null;
  const calcPrevText = Object.create(null);

  function setCalcText(key, txt) {
    const node = calcEls && calcEls[key];
    if (!node || calcPrevText[key] === txt) return;
    calcPrevText[key] = txt;
    node.textContent = txt;
  }

  function updateCalculatorUI() {
    calcRaf = null;
    if (!calcEls) return;

    const { devHours, designHours, stratHours, retWebPromo, retTech, retEco } = state.calc;
    const totalHours = devHours + designHours + stratHours;

    const devSubtotal = devHours * DATA.hourlyRates.Desarrollo;
    const designSubtotal = designHours * DATA.hourlyRates.Diseno;
    const stratSubtotal = stratHours * DATA.hourlyRates.Estrategicas;
    const rawHoursSubtotal = devSubtotal + designSubtotal + stratSubtotal;

    const tier = getTierByHours(totalHours);
    const discountAmount = rawHoursSubtotal * tier.discount;
    const netHoursTotal = rawHoursSubtotal - discountAmount;

    const monthlyRetainers =
      (retWebPromo ? 2000 : 0) +
      (retTech ? 499 : 0) +
      (retEco ? 999 : 0);

    const grandTotal = netHoursTotal + monthlyRetainers;
    const estimatedSavings30 = Math.round((rawHoursSubtotal / 0.7) * 0.3);

    setCalcText("valDevHours", `${devHours} h`);
    setCalcText("valDesignHours", `${designHours} h`);
    setCalcText("valStratHours", `${stratHours} h`);
    setCalcText("valDevMxn", formatMXN(devSubtotal));
    setCalcText("valDesignMxn", formatMXN(designSubtotal));
    setCalcText("valStratMxn", formatMXN(stratSubtotal));

    if (calcEls.sDev && Number(calcEls.sDev.value) !== devHours) calcEls.sDev.value = devHours;
    if (calcEls.sDes && Number(calcEls.sDes.value) !== designHours) calcEls.sDes.value = designHours;
    if (calcEls.sStr && Number(calcEls.sStr.value) !== stratHours) calcEls.sStr.value = stratHours;

    setCalcText("calcTotalHours", `${totalHours} hrs`);
    setCalcText("calcTierBadge", tier.name);
    setCalcText("calcSubtotal", formatMXN(rawHoursSubtotal));
    setCalcText("calcDiscount", `-${formatMXN(discountAmount)} (${Math.round(tier.discount * 100)}%)`);
    setCalcText("calcRetainersSum", `${formatMXN(monthlyRetainers)} / mes`);
    setCalcText("calcFinalPrice", formatMXN(grandTotal));
    setCalcText("calcAnticipationNote", tier.anticipation);
    setCalcText("calcHiddenSavings", formatMXN(estimatedSavings30));
    setCalcText("calcMascotMood", tier.mood);

    setCalcText("mobileCalcHours", `${totalHours} hrs`);
    setCalcText("mobileCalcTier", tier.short);
    setCalcText("mobileCalcPrice", formatMXN(grandTotal));

    const capPct = Math.min(100, Math.round((totalHours / DATA.brand.monthlyCapHours) * 100));
    const capWidth = `${capPct}%`;
    if (calcEls.capBar && calcPrevText.capWidth !== capWidth) {
      calcPrevText.capWidth = capWidth;
      calcEls.capBar.style.width = capWidth;
    }
    setCalcText("calcCapLabel", `${totalHours} / 120 hrs (${capPct}%)`);
  }

  function scheduleCalculatorUI() {
    if (!calcRaf) {
      calcRaf = requestAnimationFrame(updateCalculatorUI);
    }
  }

  function addCurrentCalculatorToCart() {
    const { devHours, designHours, stratHours, retWebPromo, retTech, retEco } = state.calc;
    const totalHours = devHours + designHours + stratHours;
    if (totalHours === 0 && !retWebPromo && !retTech && !retEco) return;

    if (totalHours > 0) {
      const raw =
        devHours * DATA.hourlyRates.Desarrollo +
        designHours * DATA.hourlyRates.Diseno +
        stratHours * DATA.hourlyRates.Estrategicas;
      const tier = getTierByHours(totalHours);
      const finalBagPrice = Math.round(raw * (1 - tier.discount));

      addToCart({
        id: `custom-bag-${devHours}-${designHours}-${stratHours}`,
        title: `Bolsa a Medida ${totalHours}h (${devHours}h Dev / ${designHours}h Diseño / ${stratHours}h Estrategia Ops) • ${tier.name}`,
        price: finalBagPrice,
        qty: 1
      });
    }
    if (retWebPromo) addToCart({ id: "ret-web-promo", title: "Promo Mantenimiento Mensual Páginas Web", price: 2000, qty: 1 });
    if (retTech) addToCart({ id: "ret-tech-support", title: "Soporte Servidores TI (95% Uptime)", price: 499, qty: 1 });
    if (retEco) addToCart({ id: "ret-ecosystem", title: "Gestión Ecosistema Digital", price: 999, qty: 1 });

    openCartDrawer();
  }

  function initCalculator() {
    calcEls = {
      valDevHours: document.getElementById("val-dev-hours"),
      valDesignHours: document.getElementById("val-design-hours"),
      valStratHours: document.getElementById("val-strat-hours"),
      valDevMxn: document.getElementById("val-dev-mxn"),
      valDesignMxn: document.getElementById("val-design-mxn"),
      valStratMxn: document.getElementById("val-strat-mxn"),
      sDev: document.getElementById("slider-dev"),
      sDes: document.getElementById("slider-design"),
      sStr: document.getElementById("slider-strat"),
      calcTotalHours: document.getElementById("calc-total-hours"),
      calcTierBadge: document.getElementById("calc-tier-badge"),
      calcSubtotal: document.getElementById("calc-subtotal"),
      calcDiscount: document.getElementById("calc-discount"),
      calcRetainersSum: document.getElementById("calc-retainers-sum"),
      calcFinalPrice: document.getElementById("calc-final-price"),
      calcAnticipationNote: document.getElementById("calc-anticipation-note"),
      calcHiddenSavings: document.getElementById("calc-hidden-savings"),
      calcMascotMood: document.getElementById("calc-mascot-mood"),
      mobileCalcHours: document.getElementById("mobile-calc-hours"),
      mobileCalcTier: document.getElementById("mobile-calc-tier"),
      mobileCalcPrice: document.getElementById("mobile-calc-price"),
      capBar: document.getElementById("calc-cap-bar"),
      calcCapLabel: document.getElementById("calc-cap-label")
    };

    const bindSlider = (sliderEl, key) => {
      sliderEl?.addEventListener("input", (e) => {
        state.calc[key] = Number(e.target.value);
        scheduleCalculatorUI();
      });
    };

    bindSlider(calcEls.sDev, "devHours");
    bindSlider(calcEls.sDes, "designHours");
    bindSlider(calcEls.sStr, "stratHours");

    // Botones táctiles +/-5h para facilitar ajuste fino en pantallas móviles
    document.querySelectorAll("[data-step-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-step-target");
        const delta = Number(btn.getAttribute("data-step-delta")) || 0;
        const max = Number(btn.getAttribute("data-step-max")) || 80;
        state.calc[key] = Math.min(max, Math.max(0, (state.calc[key] || 0) + delta));
        scheduleCalculatorUI();
      });
    });

    const bindCheck = (id, key) => {
      document.getElementById(id)?.addEventListener("change", (e) => {
        state.calc[key] = e.target.checked;
        scheduleCalculatorUI();
      });
    };

    bindCheck("chk-ret-web-promo", "retWebPromo");
    bindCheck("chk-ret-tech", "retTech");
    bindCheck("chk-ret-eco", "retEco");

    document.getElementById("btn-add-custom-bag")?.addEventListener("click", addCurrentCalculatorToCart);
    document.getElementById("btn-mobile-quick-add")?.addEventListener("click", addCurrentCalculatorToCart);

    updateCalculatorUI();
  }

  // ==========================================================================
  // 6. COMPARADOR INTERACTIVO UVP (AHORRO 30% COSTOS OPERATIVOS OCULTOS)
  // ==========================================================================
  function initUVPComparator() {
    const btnPersp = document.getElementById("uvp-btn-perspective");
    const btnTrad = document.getElementById("uvp-btn-traditional");
    const panelPersp = document.getElementById("uvp-panel-perspective");
    const panelTrad = document.getElementById("uvp-panel-traditional");
    if (!btnPersp || !btnTrad || !panelPersp || !panelTrad) return;

    btnPersp.addEventListener("click", () => {
      panelPersp.classList.remove("hidden");
      panelTrad.classList.add("hidden");
      btnPersp.className = "px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-extrabold bg-amber-300 text-slate-950 border-2 border-slate-950 shadow-lg cursor-pointer transition";
      btnTrad.className = "px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold text-slate-200 hover:text-white cursor-pointer transition";
    });

    btnTrad.addEventListener("click", () => {
      panelTrad.classList.remove("hidden");
      panelPersp.classList.add("hidden");
      btnTrad.className = "px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-extrabold bg-rose-500 text-white border-2 border-slate-950 shadow-lg cursor-pointer transition";
      btnPersp.className = "px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold text-slate-200 hover:text-white cursor-pointer transition";
    });
  }

  // ==========================================================================
  // 7. BOLSA DE PROYECTO / COTIZADOR DRAWER
  // ==========================================================================
  function addToCart(newItem) {
    const existing = state.cart.find((i) => i.id === newItem.id);
    if (existing) {
      existing.qty += newItem.qty || 1;
    } else {
      state.cart.push({
        id: newItem.id,
        title: newItem.title,
        price: newItem.price || 0,
        customLabel: newItem.customLabel || "",
        qty: newItem.qty || 1
      });
    }
    saveCart();
    renderCartUI(true);
  }

  function renderCartUI(animateBadge) {
    const totalCount = state.cart.reduce((acc, i) => acc + i.qty, 0);
    const totalAmount = state.cart.reduce((acc, i) => acc + i.price * i.qty, 0);

    document.querySelectorAll(".cart-count-badge").forEach((el) => {
      el.textContent = totalCount;
      if (animateBadge) {
        el.classList.remove("cart-pop");
        void el.offsetWidth;
        el.classList.add("cart-pop");
      }
    });

    const listEl = document.getElementById("cart-items-list");
    const totalEl = document.getElementById("cart-total-amount");
    if (totalEl) totalEl.textContent = `${formatMXN(totalAmount)} MXN`;
    if (!listEl) return;

    listEl.textContent = "";

    if (state.cart.length === 0) {
      const emptyWrap = el("div", { className: "text-center py-10 px-4" }, [
        el("div", {
          className: "w-20 h-20 mx-auto mb-3 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-3xl",
          textContent: "🛸"
        }),
        el("p", {
          className: "font-display font-bold text-white text-lg mb-1",
          textContent: "Tu Bolsa de Innovación está vacía"
        }),
        el("p", {
          className: "text-base text-slate-300 leading-relaxed",
          textContent: "Agrega paquetes con descuento, la promo de Mantenimiento Web ($2,000/mes) o servicios por hora para armar tu cotización."
        })
      ]);
      listEl.appendChild(emptyWrap);
      return;
    }

    const fragment = document.createDocumentFragment();
    state.cart.forEach((item) => {
      const decBtn = el("button", {
        type: "button",
        "aria-label": `Quitar una unidad de ${item.title}`,
        className: "min-w-[44px] min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white text-base font-bold cursor-pointer flex items-center justify-center",
        textContent: "-"
      });
      decBtn.addEventListener("click", () => {
        const it = state.cart.find((x) => x.id === item.id);
        if (it) {
          it.qty--;
          if (it.qty <= 0) state.cart = state.cart.filter((x) => x.id !== item.id);
          saveCart();
          renderCartUI(false);
        }
      });

      const incBtn = el("button", {
        type: "button",
        "aria-label": `Agregar una unidad de ${item.title}`,
        className: "min-w-[44px] min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white text-base font-bold cursor-pointer flex items-center justify-center",
        textContent: "+"
      });
      incBtn.addEventListener("click", () => {
        const it = state.cart.find((x) => x.id === item.id);
        if (it) {
          it.qty++;
          saveCart();
          renderCartUI(false);
        }
      });

      const delBtn = el("button", {
        type: "button",
        title: "Quitar",
        "aria-label": `Eliminar ${item.title} de la bolsa`,
        className: "min-w-[44px] min-h-[44px] rounded-full bg-rose-500/25 hover:bg-rose-500/45 text-rose-200 text-sm font-bold cursor-pointer flex items-center justify-center",
        textContent: "✕"
      });
      delBtn.addEventListener("click", () => {
        state.cart = state.cart.filter((x) => x.id !== item.id);
        saveCart();
        renderCartUI(false);
      });

      const row = el("div", {
        className: "p-3.5 sm:p-4 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-between gap-2.5"
      }, [
        el("div", { className: "min-w-0 flex-1" }, [
          el("p", { className: "text-sm sm:text-base font-bold text-white leading-snug", textContent: item.title }),
          el("p", {
            className: "text-sm text-cyan-300 font-mono-code font-bold mt-1",
            textContent: item.customLabel ? item.customLabel : `${formatMXN(item.price * item.qty)} MXN`
          })
        ]),
        el("div", { className: "flex items-center gap-1 shrink-0" }, [
          decBtn,
          el("span", { className: "text-sm font-mono-code w-6 text-center text-white font-bold", textContent: String(item.qty) }),
          incBtn,
          delBtn
        ])
      ]);

      fragment.appendChild(row);
    });

    listEl.appendChild(fragment);
  }

  function openCartDrawer() {
    document.getElementById("cart-backdrop")?.classList.add("open");
    document.getElementById("cart-drawer")?.classList.add("open");
  }

  function closeCartDrawer() {
    document.getElementById("cart-backdrop")?.classList.remove("open");
    document.getElementById("cart-drawer")?.classList.remove("open");
  }

  function initCartDrawerEvents() {
    document.querySelectorAll("[data-open-cart]").forEach((b) => b.addEventListener("click", openCartDrawer));
    document.getElementById("close-cart-btn")?.addEventListener("click", closeCartDrawer);
    document.getElementById("cart-backdrop")?.addEventListener("click", closeCartDrawer);

    document.getElementById("clear-cart-btn")?.addEventListener("click", () => {
      state.cart = [];
      saveCart();
      renderCartUI(false);
    });

    document.getElementById("cart-to-contact-btn")?.addEventListener("click", () => {
      const summary = buildCartSummaryText();
      const msgField = document.getElementById("contact-message");
      if (msgField && summary) {
        msgField.value = summary;
      }
      closeCartDrawer();
      scrollToElement(document.getElementById("contacto"));
    });

    renderCartUI(false);
  }

  function buildCartSummaryText() {
    if (state.cart.length === 0) {
      return "Hola equipo Perspective SCT, me gustaría agendar mi Diagnóstico Técnico y Operativo Gratuito para evaluar soluciones digitales en mi empresa.";
    }
    const total = state.cart.reduce((acc, i) => acc + i.price * i.qty, 0);
    const lines = state.cart.map((i) => `• (${i.qty}x) ${i.title} — ${i.customLabel || formatMXN(i.price * i.qty) + " MXN"}`);
    return `Hola Perspective SCT, deseo cotizar los siguientes servicios tecnológicos y digitales:\n\n${lines.join("\n")}\n\nTotal estimado en bolsa: ${formatMXN(total)} MXN.`;
  }

  // ==========================================================================
  // 8. MODAL DE POLÍTICAS DE SERVICIO, PRIVACIDAD Y SLAs + COOKIES
  // ==========================================================================
  function openPolicyModal(tabKey) {
    const modal = document.getElementById("policy-modal");
    if (!modal) return;
    modal.classList.add("open");
    renderPolicyTab(tabKey || "privacidad");
  }

  function closePolicyModal() {
    document.getElementById("policy-modal")?.classList.remove("open");
  }

  function renderPolicyTab(tabKey) {
    const doc = DATA.policyDocs[tabKey] || DATA.policyDocs.privacidad;
    const titleEl = document.getElementById("policy-doc-title");
    const updatedEl = document.getElementById("policy-doc-updated");
    const bodyEl = document.getElementById("policy-doc-body");

    if (titleEl) titleEl.textContent = doc.title;
    if (updatedEl) updatedEl.textContent = doc.updated;
    if (bodyEl) bodyEl.innerHTML = doc.content;

    document.querySelectorAll("[data-policy-tab]").forEach((btn) => {
      const isAct = btn.getAttribute("data-policy-tab") === tabKey;
      btn.className = isAct
        ? "shrink-0 min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-sm font-extrabold bg-amber-300 text-slate-950 border-2 border-slate-950 cursor-pointer transition"
        : "shrink-0 min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-sm font-bold bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer transition";
    });
  }

  function initPoliciesAndCookies() {
    document.querySelectorAll("[data-open-policy]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        openPolicyModal(el.getAttribute("data-open-policy"));
      });
    });

    document.querySelectorAll("[data-policy-tab]").forEach((btn) => {
      btn.addEventListener("click", () => renderPolicyTab(btn.getAttribute("data-policy-tab")));
    });

    document.getElementById("close-policy-btn")?.addEventListener("click", closePolicyModal);
    document.getElementById("policy-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "policy-modal") closePolicyModal();
    });

    const cookieBanner = document.getElementById("cookie-banner");
    if (cookieBanner) {
      let accepted = null;
      try { accepted = localStorage.getItem(STORAGE_COOKIE_KEY); } catch (e) {}
      if (!accepted) {
        setTimeout(() => cookieBanner.classList.remove("hidden"), 1200);
      }
      document.getElementById("cookie-accept-all")?.addEventListener("click", () => {
        try { localStorage.setItem(STORAGE_COOKIE_KEY, "all"); } catch (e) {}
        cookieBanner.classList.add("hidden");
      });
      document.getElementById("cookie-essential")?.addEventListener("click", () => {
        try { localStorage.setItem(STORAGE_COOKIE_KEY, "essential"); } catch (e) {}
        cookieBanner.classList.add("hidden");
      });
    }
  }

  // ==========================================================================
  // 9. COMMAND PALETTE (CTRL+K) & CRT BOT ASSISTANT
  // ==========================================================================
  function initCommandPaletteAndBot() {
    const cmdModal = document.getElementById("cmd-modal");
    const cmdInput = document.getElementById("cmd-input");
    const cmdResults = document.getElementById("cmd-results");

    function openCmd() {
      if (!cmdModal) return;
      document.getElementById("mobile-menu-panel")?.classList.add("hidden");
      cmdModal.classList.add("open");
      renderCmdResults("");
      setTimeout(() => cmdInput?.focus(), 60);
    }
    function closeCmd() {
      cmdModal?.classList.remove("open");
    }

    document.querySelectorAll("[data-open-cmd]").forEach((b) => b.addEventListener("click", openCmd));
    document.getElementById("close-cmd-btn")?.addEventListener("click", closeCmd);
    cmdModal?.addEventListener("click", (e) => {
      if (e.target === cmdModal) closeCmd();
    });

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openCmd();
      }
      if (e.key === "Escape") {
        closeCmd();
        closePolicyModal();
        closeCartDrawer();
        document.getElementById("crt-bot-popover")?.classList.add("hidden");
        document.getElementById("mobile-menu-panel")?.classList.add("hidden");
      }
    });

    function renderCmdResults(query) {
      if (!cmdResults) return;
      const q = query.trim().toLowerCase();
      const pool = [
        { type: "Promo", title: "Mantenimiento Mensual para Páginas Web", sub: "$2,000 MXN/mes", href: "#promo-mantenimiento" },
        ...DATA.packages.map((p) => ({ type: "Paquete", title: `${p.title} (${p.badge})`, sub: `${formatMXN(p.price)} MXN`, href: "#productos" })),
        ...DATA.retainers.map((r) => ({ type: "Plan Mensual", title: r.title, sub: r.customPriceLabel || `${formatMXN(r.price)}/mes`, href: "#productos" })),
        ...DATA.verticals.map((v) => ({ type: `Servicio #${v.num}`, title: v.name, sub: `${formatMXN(v.price)} MXN/h`, href: "#verticales" })),
        { type: "Política", title: "Aviso de Privacidad y Resguardo Técnico AES-256", sub: "Seguridad", policy: "privacidad" },
        { type: "Política", title: "Condiciones de Alcance y Pagos", sub: "Transparencia", policy: "alcance" },
        { type: "Política", title: "Entrega 100% de Código y Activos", sub: "Titularidad", policy: "propiedad" }
      ];

      const matches = pool.filter((item) => !q || item.title.toLowerCase().includes(q) || item.type.toLowerCase().includes(q)).slice(0, 8);

      cmdResults.textContent = "";
      if (matches.length === 0) {
        cmdResults.appendChild(
          el("p", {
            className: "px-3.5 py-4 text-sm text-slate-300 text-center",
            textContent: "No encontramos coincidencias. Prueba con Web, Software, Cloud o Privacidad."
          })
        );
        return;
      }

      const fragment = document.createDocumentFragment();
      matches.forEach((m) => {
        const resultBtn = el("button", {
          type: "button",
          className: "w-full min-h-[44px] text-left px-3.5 py-3 rounded-xl hover:bg-white/10 flex items-center justify-between gap-3 transition cursor-pointer"
        }, [
          el("div", { className: "min-w-0" }, [
            el("span", {
              className: "text-xs font-mono-code uppercase px-2 py-0.5 rounded bg-violet-500/25 text-violet-200 mr-2 font-bold",
              textContent: m.type
            }),
            el("span", {
              className: "text-sm font-bold text-white",
              textContent: m.title
            })
          ]),
          el("span", {
            className: "text-xs sm:text-sm font-mono-code text-cyan-300 font-bold shrink-0",
            textContent: m.sub
          })
        ]);

        resultBtn.addEventListener("click", () => {
          closeCmd();
          if (m.policy) {
            openPolicyModal(m.policy);
          } else if (m.href) {
            scrollToElement(document.querySelector(m.href));
          }
        });
        fragment.appendChild(resultBtn);
      });

      cmdResults.appendChild(fragment);
    }

    cmdInput?.addEventListener("input", (e) => renderCmdResults(e.target.value));

    const botBtn = document.getElementById("crt-bot-trigger");
    const botPopover = document.getElementById("crt-bot-popover");
    const closeBotBtn = document.getElementById("close-crt-bot");

    botBtn?.addEventListener("click", () => {
      botPopover?.classList.toggle("hidden");
    });
    closeBotBtn?.addEventListener("click", () => {
      botPopover?.classList.add("hidden");
    });

    document.querySelectorAll("[data-bot-prompt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const promptText = btn.getAttribute("data-bot-prompt");
        const msgField = document.getElementById("contact-message");
        if (msgField) msgField.value = promptText;
        botPopover?.classList.add("hidden");
        scrollToElement(document.getElementById("contacto"));
      });
    });

    document.querySelectorAll("[data-speech-topic]").forEach((bubble) => {
      bubble.addEventListener("click", () => {
        const topic = bubble.getAttribute("data-speech-topic");
        const msgField = document.getElementById("contact-message");
        if (msgField) msgField.value = topic;
        scrollToElement(document.getElementById("contacto"));
        msgField?.focus();
      });
    });
  }

  // ==========================================================================
  // 10. FORMULARIO EJECUTIVO DE CONTACTO (VALIDACIÓN + HONEYPOT) & MENÚ MÓVIL
  // ==========================================================================
  function showContactFeedback(feedbackEl, isError, titleText, detailText) {
    if (!feedbackEl) return;
    feedbackEl.classList.remove("hidden");
    feedbackEl.textContent = "";

    const box = el("div", {
      className: isError
        ? "p-4 rounded-2xl bg-rose-500/20 border-2 border-rose-400/70 text-rose-100 text-base leading-relaxed"
        : "p-4 rounded-2xl bg-emerald-500/20 border-2 border-emerald-400/60 text-emerald-100 text-base leading-relaxed"
    }, [
      el("strong", { className: "text-white block mb-1", textContent: titleText }),
      el("span", { textContent: detailText })
    ]);

    feedbackEl.appendChild(box);
  }

  function initContactFormAndMobileNav() {
    const mobileBtn = document.getElementById("mobile-menu-btn");
    const mobilePanel = document.getElementById("mobile-menu-panel");
    mobileBtn?.addEventListener("click", () => {
      if (!mobilePanel) return;
      const isHidden = mobilePanel.classList.toggle("hidden");
      mobileBtn.setAttribute("aria-expanded", String(!isHidden));
    });
    mobilePanel?.querySelectorAll("a, button").forEach((item) => {
      item.addEventListener("click", () => {
        mobilePanel.classList.add("hidden");
        mobileBtn?.setAttribute("aria-expanded", "false");
      });
    });

    // Cerrar menú móvil al tocar fuera
    document.addEventListener("click", (e) => {
      if (!mobilePanel || mobilePanel.classList.contains("hidden")) return;
      if (!mobilePanel.contains(e.target) && !mobileBtn?.contains(e.target)) {
        mobilePanel.classList.add("hidden");
        mobileBtn?.setAttribute("aria-expanded", "false");
      }
    });

    const form = document.getElementById("perspective-contact-form");
    const feedback = document.getElementById("contact-feedback");
    const copyBriefBtn = document.getElementById("copy-brief-btn");

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();

        const hpInput = document.getElementById("contact-website-hp");
        if (hpInput && hpInput.value.trim().length > 0) {
          showContactFeedback(
            feedback,
            false,
            "✓ Solicitud recibida",
            "Gracias por comunicarte con Perspective SCT."
          );
          return;
        }

        const nameInput = document.getElementById("contact-name");
        const companyInput = document.getElementById("contact-company");
        const emailInput = document.getElementById("contact-email");
        const verticalInput = document.getElementById("contact-vertical");
        const ndaInput = document.getElementById("contact-nda");
        const msgInput = document.getElementById("contact-message");

        [nameInput, emailInput, msgInput, ndaInput].forEach((field) => {
          field?.removeAttribute("aria-invalid");
        });

        const name = nameInput?.value.trim() || "";
        const company = companyInput?.value.trim() || "";
        const email = emailInput?.value.trim() || "";
        const vertical = verticalInput?.value || "Diagnóstico Tecnológico";
        const nda = Boolean(ndaInput?.checked);
        const msg = msgInput?.value.trim() || "";

        if (name.length < 2) {
          nameInput?.setAttribute("aria-invalid", "true");
          showContactFeedback(feedback, true, "Falta tu nombre", "Por favor escribe tu nombre para poder atenderte.");
          nameInput?.focus();
          return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailRegex.test(email)) {
          emailInput?.setAttribute("aria-invalid", "true");
          showContactFeedback(feedback, true, "Revisa tu correo", "Por favor escribe un correo electrónico válido (por ejemplo: nombre@correo.com).");
          emailInput?.focus();
          return;
        }

        if (msg.length < 10) {
          msgInput?.setAttribute("aria-invalid", "true");
          showContactFeedback(feedback, true, "Cuéntanos un poco más", "Por favor cuéntanos brevemente qué necesitas (mínimo 10 caracteres).");
          msgInput?.focus();
          return;
        }

        if (!nda) {
          ndaInput?.setAttribute("aria-invalid", "true");
          showContactFeedback(feedback, true, "Aviso de Privacidad", "Por favor marca la casilla para aceptar el Aviso de Privacidad antes de enviar.");
          ndaInput?.focus();
          return;
        }

        const subject = encodeURIComponent(`[Perspective SCT] Solicitud: ${vertical} — ${company || name}`);
        const body = encodeURIComponent(
          `SOLICITUD DE SERVICIOS TECNOLÓGICOS — PERSPECTIVE SCT\n` +
          `======================================================\n` +
          `Nombre / Cargo: ${name}\n` +
          `Empresa / Proyecto: ${company || "Por definir"}\n` +
          `Correo de Contacto: ${email}\n` +
          `Servicio o Motivo: ${vertical}\n` +
          `Confidencialidad y Aviso de Privacidad: Aceptado\n\n` +
          `Detalles del Proyecto o Consulta:\n${msg}\n`
        );

        window.location.href = `mailto:${DATA.brand.email}?subject=${subject}&body=${body}`;

        showContactFeedback(
          feedback,
          false,
          "✓ ¡Solicitud Lista para Enviar!",
          `Se abrió tu aplicación de correo hacia ${DATA.brand.email}. Tiempo de respuesta garantizado: 24–48h hábiles (Emergencias técnicas: 1–2h).`
        );
      });
    }

    copyBriefBtn?.addEventListener("click", () => {
      const text = buildCartSummaryText();
      navigator.clipboard?.writeText(text).then(() => {
        const orig = copyBriefBtn.textContent;
        copyBriefBtn.textContent = "✓ ¡Copiado al portapapeles!";
        setTimeout(() => { copyBriefBtn.textContent = orig; }, 1600);
      });
    });
  }

  // ==========================================================================
  // BOOTSTRAP
  // ==========================================================================
  document.addEventListener("DOMContentLoaded", () => {
    renderPedestalCarousel();
    initCarouselControls();
    renderVerticals();
    initVerticalFilters();
    initMissionSelector();
    initPromoSectionEvents();
    initCalculator();
    initUVPComparator();
    initCartDrawerEvents();
    initPoliciesAndCookies();
    initCommandPaletteAndBot();
    initContactFormAndMobileNav();
    initPrismCanvas();
    initSmoothScrollAndGSAP();
    initHudNavigation();

    if (typeof window.lucide !== "undefined") {
      window.lucide.createIcons();
    }
  });
})();
