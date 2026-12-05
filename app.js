/* ==========================================================================
   材料工学アトラス (Materials Engineering Atlas) — Application Controller
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.MAT_ATLAS_DATA;
  const SIMS = window.MAT_ATLAS_SIMS;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Visitor Counter Config (Abacus Global API + daily browser dedup & graceful fallback)
  const VISITOR_API_BASE = "https://abacus.jasoncameron.dev";
  const VISITOR_NAMESPACE = "materials-engineering-atlas-pg-darksan";
  const VISITOR_KEY = "visitors";
  const VISITOR_DAY_STORAGE = "mat-atlas.visitor-day.v1";
  const VISITOR_LAST_COUNT_STORAGE = "mat-atlas.visitor-last.v1";
  const PERSONAL_VISIT_STORAGE = "mat-atlas.personal-visits.v1";
  const SESSION_VISIT_FLAG = "mat-atlas.session-counted.v1";
  const THEME_STORAGE = "mat-atlas.theme.v1";

  const redrawRegistry = [];
  function registerRedraw(fn) {
    redrawRegistry.push(fn);
  }
  function redrawAll() {
    for (const fn of redrawRegistry) {
      try {
        fn();
      } catch (_) {
        // ignore detached/hidden canvas sizing edge cases
      }
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ------------------------------------------------------------------------
     1. Theme Toggle & Navigation / Scrollspy
     ------------------------------------------------------------------------ */
  function initTheme() {
    const btn = $("#theme-toggle-btn");
    const sunIcon = $("#theme-icon-sun");
    const moonIcon = $("#theme-icon-moon");

    function applyTheme(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      if (sunIcon && moonIcon) {
        sunIcon.style.display = theme === "dark" ? "none" : "block";
        moonIcon.style.display = theme === "dark" ? "block" : "none";
      }
      try {
        window.localStorage.setItem(THEME_STORAGE, theme);
      } catch (_) {}
      window.requestAnimationFrame(redrawAll);
    }

    let initial = "light";
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE);
      if (saved === "dark" || saved === "light") initial = saved;
    } catch (_) {}
    applyTheme(initial);

    btn?.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  function initNavigation() {
    const menuBtn = $("#mobile-menu-btn");
    const drawer = $("#mobile-drawer");
    const backTop = $("#back-to-top-btn");
    const navLinks = $$(".main-nav .nav-link");
    const sections = navLinks
      .map((a) => {
        const id = a.getAttribute("href")?.slice(1);
        return id ? { link: a, el: document.getElementById(id) } : null;
      })
      .filter((x) => x && x.el);

    menuBtn?.addEventListener("click", () => {
      const open = drawer.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });

    $$("#mobile-drawer a").forEach((a) => {
      a.addEventListener("click", () => {
        drawer?.classList.remove("is-open");
        menuBtn?.setAttribute("aria-expanded", "false");
      });
    });

    function onScroll() {
      const y = window.scrollY;
      if (backTop) backTop.classList.toggle("is-visible", y > 480);

      let active = null;
      for (const s of sections) {
        if (s.el.offsetTop - 130 <= y) active = s;
      }
      navLinks.forEach((a) => a.classList.toggle("is-active", active && a === active.link));
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    backTop?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(redrawAll, 120);
    });
  }

  /* ------------------------------------------------------------------------
     2. Hero 3D Crystal Lattice Visualizer
     ------------------------------------------------------------------------ */
  function initHeroCrystal() {
    const canvas = $("#hero-crystal-canvas");
    const wrap = $("#hero-crystal-wrap");
    const modeBtn = $("#hero-lattice-mode-btn");
    if (!canvas) return;

    const state = {
      type: "bcc",
      packed: false,
      rotX: 0.36,
      rotY: 0.58,
      dragging: false,
      lastX: 0,
      lastY: 0
    };

    function updateInfo() {
      const info = DATA.LATTICES[state.type];
      $("#hero-lattice-title").textContent = info.name;
      $("#hero-lattice-examples").textContent = info.examples;
      $("#hero-stat-cn").textContent = String(info.cn);
      $("#hero-stat-apf").textContent = info.apf;
      $("#hero-stat-z").textContent = String(info.z);
      $("#hero-stat-rel").textContent = info.relation;
      $("#hero-lattice-note").textContent = info.note;
    }

    function draw() {
      SIMS.drawCrystalLattice3D(canvas, state);
    }

    $$("[data-lattice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.type = btn.dataset.lattice;
        $$("[data-lattice]").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
        updateInfo();
        draw();
      });
    });

    modeBtn?.addEventListener("click", () => {
      state.packed = !state.packed;
      modeBtn.classList.toggle("is-active", state.packed);
      modeBtn.textContent = state.packed ? "ボール＆スティック" : "剛体球モード";
      draw();
    });

    // Pointer drag rotation
    wrap.addEventListener("pointerdown", (e) => {
      state.dragging = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      wrap.setPointerCapture?.(e.pointerId);
    });
    wrap.addEventListener("pointermove", (e) => {
      if (!state.dragging) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.rotY += dx * 0.011;
      state.rotX = Math.max(-1.35, Math.min(1.35, state.rotX + dy * 0.011));
      draw();
    });
    const endDrag = () => {
      state.dragging = false;
    };
    wrap.addEventListener("pointerup", endDrag);
    wrap.addEventListener("pointercancel", endDrag);

    // Gentle auto-rotation unless reduced motion is preferred
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) {
      function tick() {
        if (!state.dragging && !document.hidden) {
          state.rotY += 0.0045;
          draw();
        }
        window.requestAnimationFrame(tick);
      }
      window.requestAnimationFrame(tick);
    }

    updateInfo();
    draw();
    registerRedraw(draw);
  }

  /* ------------------------------------------------------------------------
     3. Chapter 01: Tetrahedron, 5 Material Classes, Atomic Bonding Table
     ------------------------------------------------------------------------ */
  function initChapter1() {
    function selectTetra(key) {
      const d = DATA.TETRAHEDRON[key] || DATA.TETRAHEDRON.process;
      $("#tetra-code").textContent = d.code;
      $("#tetra-title").textContent = d.title;
      $("#tetra-summary").textContent = d.summary;
      $("#tetra-relation").textContent = d.relation;
      $("#tetra-examples").innerHTML = d.examples.map((ex) => `<li>${escapeHtml(ex)}</li>`).join("");

      $$("#tetra-tabs .tab-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.tetra === key));
      $$("[data-tetra-node]").forEach((g) => {
        const active = g.dataset.tetraNode === key;
        g.classList.toggle("is-active", active);
        const circle = g.querySelector("circle");
        const txt = g.querySelector("text");
        if (circle && txt) {
          circle.setAttribute("r", active ? "26" : "24");
          circle.setAttribute("fill", active ? "var(--accent-primary)" : "var(--bg-surface)");
          txt.setAttribute("fill", active ? "#ffffff" : "var(--text-primary)");
        }
      });
    }

    $$("#tetra-tabs .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => selectTetra(btn.dataset.tetra));
    });
    $$("[data-tetra-node]").forEach((node) => {
      node.addEventListener("click", () => selectTetra(node.dataset.tetraNode));
    });
    selectTetra("process");

    // 5 Material Classes Grid
    const matGrid = $("#material-classes-grid");
    if (matGrid) {
      matGrid.innerHTML = DATA.MATERIAL_CLASSES.map(
        (m) => `
        <article class="mat-card" data-tone="${m.tone}">
          <div class="mat-card-top">
            <span class="mat-code">${escapeHtml(m.code)}</span>
            <span style="font-size:0.71rem;color:var(--text-muted);">${escapeHtml(m.en)}</span>
          </div>
          <h3>${escapeHtml(m.name)}</h3>
          <p>${escapeHtml(m.desc)}</p>
          <div class="mat-prop-list">
            <div><strong>結合：</strong>${escapeHtml(m.bond)}</div>
            <div><strong>代表：</strong>${escapeHtml(m.examples)}</div>
            <div><strong>強み：</strong>${escapeHtml(m.strengths)}</div>
            <div><strong>弱点：</strong>${escapeHtml(m.limits)}</div>
          </div>
        </article>`
      ).join("");
    }

    // Atomic Bonding Table
    const tbody = $("#bonding-table-body");
    if (tbody) {
      tbody.innerHTML = DATA.BONDING_TABLE.map(
        (row) => `
        <tr>
          <td><strong>${escapeHtml(row.type)}</strong><br/><span class="mono" style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(row.en)}</span></td>
          <td>${escapeHtml(row.mechanism)}</td>
          <td class="mono">${escapeHtml(row.energy)}</td>
          <td>${escapeHtml(row.melting)}</td>
          <td>${escapeHtml(row.ductility)}</td>
          <td>${escapeHtml(row.conductivity)}</td>
          <td class="mono" style="font-size:0.78rem;">${escapeHtml(row.examples)}</td>
        </tr>`
      ).join("");
    }
  }

  /* ------------------------------------------------------------------------
     4. Chapter 02: XRD Bragg Simulator & Fick Carburizing Simulator
     ------------------------------------------------------------------------ */
  function initChapter2() {
    // XRD
    const xrdCanvas = $("#xrd-canvas");
    const presetSel = $("#xrd-preset");
    const aSlider = $("#xrd-a-slider");
    const aVal = $("#xrd-a-val");
    const summaryEl = $("#xrd-peaks-summary");

    let currentLambda = 1.5406;
    let currentLattice = "fcc";
    let currentCA = 1.0;

    function renderXrd() {
      const a = parseFloat(aSlider.value);
      const c = currentLattice === "hcp" ? a * currentCA : a;
      aVal.textContent = `${a.toFixed(3)} Å`;
      const peaks = SIMS.drawXrdPattern(xrdCanvas, currentLattice, a, c, currentLambda);
      const top3 = peaks.slice(0, 3);
      if (top3.length === 0) {
        summaryEl.innerHTML = "<strong>回折ピークなし：</strong> 現在の波長 λ と格子定数 a では 20°〜100° の範囲にブラッグ反射が現れません。";
      } else {
        const listStr = top3
          .map((p) => `<code>${p.hkl}</code>: 2θ = ${p.twoTheta.toFixed(1)}° (d = ${p.d.toFixed(2)} Å)`)
          .join(" ／ ");
        summaryEl.innerHTML = `<strong>主回折ピーク（${currentLattice.toUpperCase()} 消滅則）：</strong> ${listStr}`;
      }
    }

    presetSel?.addEventListener("change", () => {
      const p = DATA.XRD_PRESETS[presetSel.value];
      if (!p) return;
      currentLattice = p.lattice;
      currentCA = p.c / p.a;
      aSlider.value = String(p.a);
      renderXrd();
    });

    aSlider?.addEventListener("input", renderXrd);

    $$("#xrd-lambda-tabs .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentLambda = parseFloat(btn.dataset.lambda);
        $$("#xrd-lambda-tabs .tab-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderXrd();
      });
    });

    renderXrd();
    registerRedraw(renderXrd);

    // Fick's Law Diffusion
    const diffCanvas = $("#diffusion-canvas");
    const tempSlider = $("#diff-temp-slider");
    const timeSlider = $("#diff-time-slider");

    function renderDiff() {
      const tempC = parseFloat(tempSlider.value);
      const hours = parseFloat(timeSlider.value);
      $("#diff-temp-val").textContent = `${tempC} °C`;
      $("#diff-time-val").textContent = `${hours.toFixed(1)} 時間`;
      const res = SIMS.drawDiffusionProfile(diffCanvas, tempC, hours);
      $("#diff-d-val").textContent = res.D.toExponential(2);
      $("#diff-depth-val").textContent = `${res.caseDepthMm.toFixed(2)} mm`;
    }

    tempSlider?.addEventListener("input", renderDiff);
    timeSlider?.addEventListener("input", renderDiff);
    renderDiff();
    registerRedraw(renderDiff);
  }

  /* ------------------------------------------------------------------------
     5. Chapter 03: Multi-Material Tensile Stress-Strain Simulator
     ------------------------------------------------------------------------ */
  function initChapter3() {
    const chartCanvas = $("#tensile-chart-canvas");
    const specCanvas = $("#tensile-specimen-canvas");
    const togglesWrap = $("#tensile-mat-toggles");
    const focusSel = $("#tensile-focus-select");
    const strainSlider = $("#tensile-strain-slider");
    const playBtn = $("#tensile-play-btn");
    const resetBtn = $("#tensile-reset-btn");

    const allMats = Object.values(DATA.TENSILE_MATERIALS);
    let selectedIds = ["ss400", "scm435", "al6061"];
    let activeId = "ss400";
    let currentStrain = 0.06;
    let playing = false;
    let rafId = 0;

    function rebuildFocusSelect() {
      if (!selectedIds.includes(activeId)) activeId = selectedIds[0];
      focusSel.innerHTML = selectedIds
        .map((id) => {
          const m = DATA.TENSILE_MATERIALS[id];
          return `<option value="${m.id}" ${m.id === activeId ? "selected" : ""}>${escapeHtml(m.name)}</option>`;
        })
        .join("");

      const activeMat = DATA.TENSILE_MATERIALS[activeId];
      const maxPct = Math.max(2, Math.ceil(activeMat.ef * 112));
      strainSlider.max = String(maxPct);
      strainSlider.step = activeMat.brittle ? "0.01" : "0.05";
      if (currentStrain * 100 > maxPct) {
        currentStrain = activeMat.ef * 0.5;
      }
      strainSlider.value = (currentStrain * 100).toFixed(2);
    }

    function renderToggles() {
      togglesWrap.innerHTML = allMats
        .map((m) => {
          const on = selectedIds.includes(m.id);
          return `<button type="button" class="mat-toggle ${on ? "is-selected" : ""}" data-tmat="${m.id}">
            <span class="swatch-dot" style="background:${m.color};"></span>
            <span>${escapeHtml(m.short)}</span>
          </button>`;
        })
        .join("");

      $$("[data-tmat]", togglesWrap).forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.tmat;
          if (selectedIds.includes(id)) {
            if (selectedIds.length === 1) return; // keep at least 1
            selectedIds = selectedIds.filter((x) => x !== id);
          } else {
            if (selectedIds.length >= 3) selectedIds.shift();
            selectedIds.push(id);
            activeId = id;
          }
          renderToggles();
          rebuildFocusSelect();
          renderTensile();
        });
      });
    }

    function renderTensile() {
      const mat = DATA.TENSILE_MATERIALS[activeId];
      $("#tensile-active-name").textContent = mat.name;
      $("#tensile-strain-val").textContent = `${(currentStrain * 100).toFixed(2)}%`;

      SIMS.drawTensileChart(chartCanvas, selectedIds, activeId, currentStrain);
      SIMS.drawTensileSpecimen(specCanvas, mat, currentStrain);

      const cur = SIMS.evalStressStrain(mat, currentStrain);
      const badge = $("#tensile-regime-badge");
      badge.textContent = cur.regime;
      badge.className = `regime-badge ${cur.regimeClass || ""}`;

      $("#tensile-cur-stress").textContent = cur.broken ? "0 (破断)" : Math.round(cur.stress).toLocaleString("ja-JP");
      $("#tensile-e-val").textContent = String(mat.E);
      $("#tensile-sy-val").textContent = String(mat.sy);
      $("#tensile-uts-val").textContent = String(mat.uts);
      $("#tensile-ef-val").textContent = mat.brittle ? (mat.ef * 100).toFixed(2) : (mat.ef * 100).toFixed(1);
      $("#tensile-tough-val").textContent = SIMS.computeToughnessMJ(mat).toFixed(1);
      $("#tensile-mat-note").innerHTML = `<strong>${escapeHtml(mat.name)}：</strong> ${escapeHtml(mat.note)}`;
    }

    function stopPlay() {
      playing = false;
      window.cancelAnimationFrame(rafId);
      playBtn.textContent = "▶ 引張試験を再生";
    }

    playBtn?.addEventListener("click", () => {
      if (playing) {
        stopPlay();
        return;
      }
      const mat = DATA.TENSILE_MATERIALS[activeId];
      if (currentStrain >= mat.ef) currentStrain = 0;
      playing = true;
      playBtn.textContent = "⏸ 一時停止";
      const targetEnd = mat.ef * 1.06;
      const stepPerFrame = targetEnd / 150;

      function animate() {
        if (!playing) return;
        currentStrain += stepPerFrame;
        if (currentStrain >= targetEnd) {
          currentStrain = targetEnd;
          strainSlider.value = (currentStrain * 100).toFixed(2);
          renderTensile();
          stopPlay();
          return;
        }
        strainSlider.value = (currentStrain * 100).toFixed(2);
        renderTensile();
        rafId = window.requestAnimationFrame(animate);
      }
      rafId = window.requestAnimationFrame(animate);
    });

    resetBtn?.addEventListener("click", () => {
      stopPlay();
      currentStrain = 0;
      strainSlider.value = "0";
      renderTensile();
    });

    focusSel?.addEventListener("change", () => {
      stopPlay();
      activeId = focusSel.value;
      const mat = DATA.TENSILE_MATERIALS[activeId];
      currentStrain = mat.ef * 0.35;
      rebuildFocusSelect();
      renderTensile();
    });

    strainSlider?.addEventListener("input", () => {
      stopPlay();
      currentStrain = parseFloat(strainSlider.value) / 100;
      renderTensile();
    });

    renderToggles();
    rebuildFocusSelect();
    renderTensile();
    registerRedraw(renderTensile);
  }

  /* ------------------------------------------------------------------------
     6. Chapter 04: Fe-Fe3C Phase Diagram & TTT Heat Treatment
     ------------------------------------------------------------------------ */
  function initChapter4() {
    const phaseCanvas = $("#phase-canvas");
    const microCanvas = $("#micro-canvas");
    const cSlider = $("#phase-c-slider");
    const tSlider = $("#phase-t-slider");
    const presetBar = $("#phase-preset-bar");

    let phaseGeom = null;

    if (presetBar) {
      presetBar.innerHTML = DATA.PHASE_PRESETS.map(
        (p, idx) => `<button type="button" class="chip-btn" data-ppreset="${idx}">${escapeHtml(p.label)}</button>`
      ).join("");
      $$("[data-ppreset]", presetBar).forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = DATA.PHASE_PRESETS[Number(btn.dataset.ppreset)];
          cSlider.value = String(p.c);
          tSlider.value = String(p.t);
          renderPhase();
        });
      });
    }

    function renderPhase() {
      const c = parseFloat(cSlider.value);
      const t = parseFloat(tSlider.value);
      $("#phase-c-val").textContent = `${c.toFixed(2)} wt%`;
      $("#phase-t-val").textContent = `${Math.round(t)} °C`;

      phaseGeom = SIMS.drawFeCPhaseDiagram(phaseCanvas, c, t);
      const info = phaseGeom.info;
      SIMS.drawMicrostructure(microCanvas, info);

      $("#phase-steel-type").textContent = info.steelType;
      $("#phase-region-name").textContent = info.region;
      $("#phase-desc").textContent = info.desc;

      $("#lever-seg-a").style.width = `${info.fracA.toFixed(1)}%`;
      $("#lever-seg-b").style.width = `${info.fracB.toFixed(1)}%`;
      $("#lever-legend-a").textContent = `${info.phaseA}: ${info.fracA.toFixed(1)}%`;
      $("#lever-legend-b").textContent = info.fracB > 0 ? `${info.phaseB}: ${info.fracB.toFixed(1)}%` : "単相 (100%)";
      $("#lever-summary-label").textContent = info.fracB > 0 ? "2相共存" : "単相平衡";
    }

    function pickPhasePoint(e) {
      if (!phaseGeom) return;
      const rect = phaseCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const { pad, pw, ph, minT, maxT, maxC } = phaseGeom;
      const c = ((x - pad.left) / pw) * maxC;
      const t = maxT - ((y - pad.top) / ph) * (maxT - minT);
      if (c >= 0 && c <= maxC && t >= minT && t <= maxT) {
        cSlider.value = Math.max(0.01, Math.min(6.6, c)).toFixed(2);
        tSlider.value = String(Math.round(Math.max(420, Math.min(1590, t)) / 5) * 5);
        renderPhase();
      }
    }

    let draggingPhase = false;
    phaseCanvas?.addEventListener("pointerdown", (e) => {
      draggingPhase = true;
      pickPhasePoint(e);
    });
    phaseCanvas?.addEventListener("pointermove", (e) => {
      if (draggingPhase) pickPhasePoint(e);
    });
    window.addEventListener("pointerup", () => {
      draggingPhase = false;
    });

    cSlider?.addEventListener("input", renderPhase);
    tSlider?.addEventListener("input", renderPhase);
    renderPhase();
    registerRedraw(renderPhase);

    // TTT Heat Treatment
    const tttCanvas = $("#ttt-canvas");
    let currentTtt = "water";

    function renderTtt() {
      const tr = DATA.HEAT_TREATMENTS[currentTtt];
      SIMS.drawTTTDiagram(tttCanvas, currentTtt);
      $("#ttt-en").textContent = tr.en;
      $("#ttt-name").textContent = tr.name;
      $("#ttt-hrc").textContent = tr.hrc;
      $("#ttt-uts").textContent = tr.uts;
      $("#ttt-micro").textContent = tr.microstructure;
      $("#ttt-rate").textContent = `冷却条件：${tr.coolingRate}`;
      $("#ttt-tough").textContent = tr.toughness;
      $("#ttt-mechanism").innerHTML = `<strong>変態メカニズム：</strong> ${escapeHtml(tr.mechanism)}`;
    }

    $$("#ttt-tabs .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentTtt = btn.dataset.ttt;
        $$("#ttt-tabs .tab-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderTtt();
      });
    });

    renderTtt();
    registerRedraw(renderTtt);
  }

  /* ------------------------------------------------------------------------
     7. Chapter 05: Hall-Petch & Fracture Mechanics / S-N Curve
     ------------------------------------------------------------------------ */
  function initChapter5() {
    const hpCanvas = $("#hallpetch-canvas");
    const hpSlider = $("#hp-grain-slider");

    function renderHP() {
      const dUm = parseFloat(hpSlider.value);
      $("#hp-grain-val").textContent = `${dUm} μm`;
      const dM = dUm * 1e-6;
      const sigma0 = 70;
      const ky = 0.74;
      const delta = ky / Math.sqrt(dM);
      const sy = sigma0 + delta;
      $("#hp-sy-val").textContent = `${Math.round(sy)} MPa`;
      $("#hp-delta-val").textContent = `+${Math.round(delta)} MPa`;
      SIMS.drawHallPetchGrain(hpCanvas, dUm);
    }

    hpSlider?.addEventListener("input", renderHP);
    renderHP();
    registerRedraw(renderHP);

    // Fracture mechanics & S-N Curve
    const snCanvas = $("#sn-canvas");
    const fracMatSel = $("#frac-mat-select");
    const fracStressSlider = $("#frac-stress-slider");

    function renderFracSn() {
      const kic = parseFloat(fracMatSel.value);
      const sigma = parseFloat(fracStressSlider.value);
      $("#frac-stress-val").textContent = `${sigma} MPa`;

      // a_c = (1 / pi) * (K_IC / (Y * sigma))^2  [meters]
      const Y = 1.12;
      const acMeters = (1 / Math.PI) * Math.pow(kic / (Y * sigma), 2);
      const acMm = acMeters * 1000;
      const acText =
        acMm >= 1
          ? `${acMm.toFixed(1)} mm`
          : `${(acMm * 1000).toFixed(0)} μm`;
      $("#frac-ac-val").textContent = acText;

      const snStatus = $("#sn-status-val");
      if (sigma <= 260) {
        snStatus.textContent = "無限寿命域（疲労破壊しない）";
        snStatus.style.color = "var(--accent-teal)";
      } else {
        snStatus.textContent = "有限寿命域（繰り返しで破断）";
        snStatus.style.color = "var(--accent-warm)";
      }

      SIMS.drawSNCurve(snCanvas, sigma);
    }

    fracMatSel?.addEventListener("change", renderFracSn);
    fracStressSlider?.addEventListener("input", renderFracSn);
    renderFracSn();
    registerRedraw(renderFracSn);
  }

  /* ------------------------------------------------------------------------
     8. Chapter 06: Ashby Material Selection Chart & Composite ROM
     ------------------------------------------------------------------------ */
  function initChapter6() {
    const ashbyCanvas = $("#ashby-canvas");
    const guideSlider = $("#ashby-guide-slider");

    let mode = "E_rho";
    let family = "all";
    let selectedId = "cfrp";
    let hitTargets = [];

    function renderAshbyDetail() {
      const m = DATA.ASHBY_MATERIALS.find((x) => x.id === selectedId) || DATA.ASHBY_MATERIALS[0];
      $("#ashby-det-family").textContent = m.familyLabel;
      $("#ashby-det-name").textContent = m.name;
      $("#ashby-det-en").textContent = m.en;
      $("#ashby-det-rho").textContent = `${m.rho.toFixed(2)} g/cm³`;
      $("#ashby-det-e").textContent = `${m.E} GPa`;
      $("#ashby-det-sy").textContent = `${m.sy} MPa`;
      $("#ashby-det-kic").textContent = `${m.kic} MPa√m`;
      $("#ashby-det-spec-e").textContent = `${(m.E / m.rho).toFixed(1)} GPa/(g/cm³)`;
      $("#ashby-det-spec-sy").textContent = `${Math.round(m.sy / m.rho)} MPa/(g/cm³)`;
      $("#ashby-det-summary").textContent = m.summary;
      $("#ashby-det-apps").textContent = m.apps;
    }

    function renderAshby() {
      const lv = parseFloat(guideSlider.value);
      $("#ashby-guide-val").textContent = lv > 68 ? "厳しい要件" : lv < 35 ? "緩い要件" : "標準";
      hitTargets = SIMS.drawAshbyChart(ashbyCanvas, mode, family, selectedId, lv);
      renderAshbyDetail();
    }

    $$("#ashby-mode-tabs .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.ashby;
        $$("#ashby-mode-tabs .tab-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderAshby();
      });
    });

    $$("#ashby-family-chips .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        family = btn.dataset.family;
        $$("#ashby-family-chips .chip-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderAshby();
      });
    });

    guideSlider?.addEventListener("input", renderAshby);

    ashbyCanvas?.addEventListener("click", (e) => {
      const rect = ashbyCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      let nearest = null;
      let bestDist = 28;
      for (const h of hitTargets) {
        const d = Math.hypot(h.x - x, h.y - y);
        if (d < bestDist) {
          bestDist = d;
          nearest = h;
        }
      }
      if (nearest) {
        selectedId = nearest.id;
        renderAshby();
      }
    });

    renderAshby();
    registerRedraw(renderAshby);

    // Composite Rule of Mixtures (ROM)
    const fiberSel = $("#rom-fiber");
    const matrixSel = $("#rom-matrix");
    const vfSlider = $("#rom-vf-slider");

    function renderRom() {
      const f = DATA.COMPOSITE_FIBERS[fiberSel.value];
      const m = DATA.COMPOSITE_MATRICES[matrixSel.value];
      const vf = parseFloat(vfSlider.value) / 100;
      $("#rom-vf-val").textContent = `${Math.round(vf * 100)}%`;

      const E1 = vf * f.E + (1 - vf) * m.E;
      const E2 = 1 / (vf / f.E + (1 - vf) / m.E);
      const rhoC = vf * f.rho + (1 - vf) * m.rho;
      const steelSpecStiff = 210 / 7.85;
      const compSpecStiff = E1 / rhoC;

      $("#rom-e1-val").textContent = `${E1.toFixed(1)} GPa`;
      $("#rom-e2-val").textContent = `${E2.toFixed(1)} GPa`;
      $("#rom-rho-val").textContent = `${rhoC.toFixed(2)} g/cm³`;
      $("#rom-ratio-val").textContent = `${(compSpecStiff / steelSpecStiff).toFixed(2)} × 鋼`;
    }

    fiberSel?.addEventListener("change", renderRom);
    matrixSel?.addEventListener("change", renderRom);
    vfSlider?.addEventListener("input", renderRom);
    renderRom();
  }

  /* ------------------------------------------------------------------------
     9. Chapter 07: Quiz (15 Questions) & Glossary (40 Terms)
     ------------------------------------------------------------------------ */
  function initQuizAndGlossary() {
    const quizBody = $("#quiz-body");
    const statusLine = $("#quiz-status-line");
    const progressFill = $("#quiz-progress-fill");

    let activeCat = "all";
    let pool = [...DATA.QUIZ_QUESTIONS];
    let idx = 0;
    let score = 0;
    let answered = false;

    function resetQuiz(cat) {
      activeCat = cat;
      pool = cat === "all" ? [...DATA.QUIZ_QUESTIONS] : DATA.QUIZ_QUESTIONS.filter((q) => q.cat === cat);
      idx = 0;
      score = 0;
      answered = false;
      renderQuiz();
    }

    function renderQuiz() {
      const total = pool.length;
      if (idx >= total) {
        const pct = Math.round((score / total) * 100);
        const rank =
          pct >= 90
            ? "材料工学マスター（研究室リーダー級）"
            : pct >= 70
            ? "冶金・マテリアルエキスパート"
            : pct >= 50
            ? "材料エンジニア見習い"
            : "基礎固めフェーズ（シミュレーターで再確認！）";
        statusLine.textContent = `完了 · 最終スコア ${score} / ${total} 問正解 (${pct}%)`;
        progressFill.style.width = "100%";
        quizBody.innerHTML = `
          <div style="text-align:center;padding:16px 8px;">
            <div style="font-family:var(--font-mono);font-size:0.78rem;color:var(--accent-warm);font-weight:700;margin-bottom:6px;">QUIZ RESULT</div>
            <h4 style="font-size:1.35rem;margin-bottom:8px;">${score} / ${total} 問正解（正答率 ${pct}%）</h4>
            <p style="font-size:0.95rem;color:var(--accent-primary);font-weight:700;margin-bottom:18px;">称号：${escapeHtml(rank)}</p>
            <button type="button" class="btn btn-primary" id="quiz-retry-btn">もう一度挑戦する</button>
          </div>`;
        $("#quiz-retry-btn")?.addEventListener("click", () => resetQuiz(activeCat));
        return;
      }

      const item = pool[idx];
      statusLine.textContent = `問題 ${idx + 1} / ${total}（${item.cat}） · 現在のスコア ${score} 点`;
      progressFill.style.width = `${((idx + (answered ? 1 : 0)) / total) * 100}%`;

      const keys = ["A", "B", "C", "D"];
      quizBody.innerHTML = `
        <div class="quiz-question">Q${idx + 1}. ${escapeHtml(item.q)}</div>
        <div class="quiz-options">
          ${item.options
            .map(
              (opt, i) => `
            <button type="button" class="quiz-opt" data-opt="${i}">
              <span class="quiz-opt-key">${keys[i]}</span>
              <span>${escapeHtml(opt)}</span>
            </button>`
            )
            .join("")}
        </div>
        <div class="quiz-feedback" id="quiz-feedback" hidden></div>
        <div class="quiz-actions">
          <span style="font-size:0.78rem;color:var(--text-muted);">選択肢をクリックすると即座に解説が表示されます</span>
          <button type="button" class="btn btn-primary btn-sm" id="quiz-next-btn" hidden>${idx + 1 === total ? "結果を見る" : "次の問題へ →"}</button>
        </div>`;

      $$("[data-opt]", quizBody).forEach((btn) => {
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const pick = Number(btn.dataset.opt);
          const correct = pick === item.answer;
          if (correct) score += 1;

          $$("[data-opt]", quizBody).forEach((b, i) => {
            b.disabled = true;
            if (i === item.answer) b.classList.add("is-correct");
            else if (i === pick && !correct) b.classList.add("is-wrong");
          });

          const fb = $("#quiz-feedback");
          fb.hidden = false;
          fb.innerHTML = `<strong style="color:${correct ? "var(--accent-teal)" : "var(--accent-danger)"};">${
            correct ? "正解！" : "惜しい！"
          }</strong> ${escapeHtml(item.explain)}`;

          const nextBtn = $("#quiz-next-btn");
          nextBtn.hidden = false;
          statusLine.textContent = `問題 ${idx + 1} / ${total}（${item.cat}） · 現在のスコア ${score} 点`;
          progressFill.style.width = `${((idx + 1) / total) * 100}%`;
        });
      });

      $("#quiz-next-btn")?.addEventListener("click", () => {
        idx += 1;
        answered = false;
        renderQuiz();
      });
    }

    $$("#quiz-cat-tabs .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("#quiz-cat-tabs .chip-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        resetQuiz(btn.dataset.qcat);
      });
    });

    resetQuiz("all");

    // Glossary
    const gGrid = $("#glossary-grid");
    const gInput = $("#glossary-search-input");
    const gCount = $("#glossary-count-label");
    let gCat = "all";

    function renderGlossary() {
      const q = (gInput?.value || "").trim().toLowerCase();
      const filtered = DATA.GLOSSARY.filter((item) => {
        const matchCat = gCat === "all" || item.cat === gCat;
        const matchQ =
          !q ||
          item.term.toLowerCase().includes(q) ||
          item.en.toLowerCase().includes(q) ||
          item.def.toLowerCase().includes(q);
        return matchCat && matchQ;
      });

      gCount.textContent = `${filtered.length} / ${DATA.GLOSSARY.length} 語を表示中`;
      if (filtered.length === 0) {
        gGrid.innerHTML = `<p style="grid-column:1/-1;color:var(--text-muted);text-align:center;padding:24px;">該当する用語が見つかりませんでした。</p>`;
        return;
      }

      gGrid.innerHTML = filtered
        .map(
          (item) => `
          <article class="glossary-item">
            <span class="glossary-cat">${escapeHtml(item.cat)}</span>
            <div class="glossary-item-head">
              <span class="glossary-term">${escapeHtml(item.term)}</span>
            </div>
            <span class="glossary-en">${escapeHtml(item.en)}</span>
            <p class="glossary-def">${escapeHtml(item.def)}</p>
          </article>`
        )
        .join("");
    }

    $$("#glossary-cat-chips .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        gCat = btn.dataset.gcat;
        $$("#glossary-cat-chips .chip-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderGlossary();
      });
    });

    gInput?.addEventListener("input", renderGlossary);
    renderGlossary();
  }

  /* ------------------------------------------------------------------------
     10. Global Search Modal (Ctrl+K / '/')
     ------------------------------------------------------------------------ */
  function initSearchModal() {
    const openBtn = $("#open-search-btn");
    const closeBtn = $("#close-search-btn");
    const backdrop = $("#search-modal-backdrop");
    const input = $("#global-search-input");
    const resultsEl = $("#global-search-results");
    if (!backdrop || !input || !resultsEl) return;

    const searchIndex = [
      ...DATA.SEARCH_CHAPTERS.map((c) => ({ kind: "CHAPTER", title: c.title, desc: c.desc, href: c.href })),
      ...DATA.ASHBY_MATERIALS.map((m) => ({
        kind: "MATERIAL",
        title: `${m.name} (${m.en})`,
        desc: `ρ=${m.rho} / E=${m.E}GPa / σy=${m.sy}MPa — ${m.apps}`,
        href: "#lab"
      })),
      ...DATA.GLOSSARY.map((g) => ({
        kind: "GLOSSARY",
        title: `${g.term} (${g.en})`,
        desc: g.def,
        href: "#quiz-glossary",
        glossaryTerm: g.term
      }))
    ];

    function openModal() {
      backdrop.hidden = false;
      input.value = "";
      renderResults("");
      window.setTimeout(() => input.focus(), 20);
    }

    function closeModal() {
      backdrop.hidden = true;
    }

    function renderResults(query) {
      const q = query.trim().toLowerCase();
      const hits = q
        ? searchIndex
            .filter(
              (item) =>
                item.title.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
            )
            .slice(0, 14)
        : searchIndex.slice(0, 7);

      if (hits.length === 0) {
        resultsEl.innerHTML = `<p style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.86rem;">一致する項目がありません。</p>`;
        return;
      }

      resultsEl.innerHTML = hits
        .map(
          (item, i) => `
          <a class="search-result-item" href="${item.href}" data-sidx="${i}">
            <div class="search-result-top">
              <span class="search-result-title">${escapeHtml(item.title)}</span>
              <span class="search-result-kind">${escapeHtml(item.kind)}</span>
            </div>
            <span class="search-result-desc">${escapeHtml(item.desc)}</span>
          </a>`
        )
        .join("");

      $$(".search-result-item", resultsEl).forEach((el) => {
        el.addEventListener("click", () => {
          const item = hits[Number(el.dataset.sidx)];
          if (item?.glossaryTerm) {
            const gInput = $("#glossary-search-input");
            if (gInput) {
              gInput.value = item.glossaryTerm;
              gInput.dispatchEvent(new Event("input"));
            }
          }
          closeModal();
        });
      });
    }

    openBtn?.addEventListener("click", openModal);
    closeBtn?.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });
    input.addEventListener("input", () => renderResults(input.value));

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openModal();
      } else if (
        e.key === "/" &&
        backdrop.hidden &&
        !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")
      ) {
        e.preventDefault();
        openModal();
      } else if (e.key === "Escape" && !backdrop.hidden) {
        closeModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. Visitor Counter (Abacus Global API + Personal Visit Counter)
     ------------------------------------------------------------------------ */
  function initVisitorCounter() {
    const headerCountEl = $("#header-visitor-count");
    const footerCountEl = $("#footer-visitor-count");
    const personalEl = $("#personal-visit-count");
    const statusDot = $("#vc-status-dot");
    const statusNote = $("#vc-status-note");

    // 1) Personal browser visit count (increment once per browser session)
    let personalVisits = 1;
    try {
      const prev = parseInt(window.localStorage.getItem(PERSONAL_VISIT_STORAGE) || "0", 10);
      const validPrev = Number.isFinite(prev) && prev >= 0 ? prev : 0;
      const alreadyInSession = window.sessionStorage.getItem(SESSION_VISIT_FLAG) === "1";
      personalVisits = alreadyInSession ? Math.max(1, validPrev) : validPrev + 1;
      if (!alreadyInSession) {
        window.localStorage.setItem(PERSONAL_VISIT_STORAGE, String(personalVisits));
        window.sessionStorage.setItem(SESSION_VISIT_FLAG, "1");
      }
    } catch (_) {
      personalVisits = 1;
    }
    if (personalEl) personalEl.textContent = personalVisits.toLocaleString("ja-JP");

    function renderGlobalCount(num, isLive, noteText) {
      const formatted = Math.max(1, Math.floor(num)).toLocaleString("ja-JP");
      if (headerCountEl) headerCountEl.textContent = formatted;
      if (footerCountEl) footerCountEl.textContent = formatted;
      if (statusDot) statusDot.classList.toggle("is-fallback", !isLive);
      if (statusNote) statusNote.textContent = noteText;
    }

    // 2) Global visitor counter via Abacus API (once per browser per day)
    const now = new Date();
    const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    let lastDay = null;
    let cachedCount = null;
    try {
      lastDay = window.localStorage.getItem(VISITOR_DAY_STORAGE);
      const rawCache = parseInt(window.localStorage.getItem(VISITOR_LAST_COUNT_STORAGE) || "", 10);
      if (Number.isFinite(rawCache) && rawCache > 0) cachedCount = rawCache;
    } catch (_) {
      lastDay = null;
    }

    const isLocalHost =
      !/^https?:$/.test(window.location.protocol) ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const alreadyCountedToday = lastDay === today;

    function applyFallback() {
      const fallbackVal = cachedCount ? Math.max(cachedCount, personalVisits) : personalVisits;
      renderGlobalCount(
        fallbackVal,
        false,
        isLocalHost ? "ローカル環境（公開後に全体集計）" : "オフライン記録（ローカル表示）"
      );
    }

    if (typeof window.fetch !== "function" || !/^https?:$/.test(window.location.protocol)) {
      applyFallback();
      return;
    }

    function callAbacus(mode) {
      const url = `${VISITOR_API_BASE}/${mode}/${VISITOR_NAMESPACE}/${VISITOR_KEY}`;
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 7000) : 0;

      return window
        .fetch(url, {
          cache: "no-store",
          credentials: "omit",
          signal: controller ? controller.signal : undefined
        })
        .then((res) => {
          if (res.status === 404 && mode === "get" && !isLocalHost) {
            return callAbacus("hit");
          }
          if (!res.ok) return null;
          return res.json();
        })
        .then((data) => {
          if (!data) {
            applyFallback();
            return;
          }
          const raw = data.value !== undefined ? data.value : data.count;
          const n = Number(raw);
          if (!Number.isFinite(n) || n < 0) {
            applyFallback();
            return;
          }
          const displayNum = Math.max(1, Math.floor(n));
          renderGlobalCount(
            displayNum,
            true,
            isLocalHost ? "全体集計（ローカル閲覧は非加算）" : "全訪問者リアルタイム集計"
          );
          try {
            window.localStorage.setItem(VISITOR_LAST_COUNT_STORAGE, String(displayNum));
            if (mode === "hit" && !alreadyCountedToday) {
              window.localStorage.setItem(VISITOR_DAY_STORAGE, today);
            }
          } catch (_) {}
        })
        .catch(() => {
          applyFallback();
        })
        .finally(() => {
          if (timer) window.clearTimeout(timer);
        });
    }

    const initialMode = isLocalHost || alreadyCountedToday ? "get" : "hit";
    callAbacus(initialMode);
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavigation();
    initHeroCrystal();
    initChapter1();
    initChapter2();
    initChapter3();
    initChapter4();
    initChapter5();
    initChapter6();
    initQuizAndGlossary();
    initSearchModal();
    initVisitorCounter();
  });
})();
