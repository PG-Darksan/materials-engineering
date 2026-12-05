/* ==========================================================================
   材料工学アトラス (Materials Engineering Atlas) — Interactive Scientific Engines
   Pure HTML5 Canvas visualizers & physics calculators (zero external deps)
   ========================================================================== */

window.MAT_ATLAS_SIMS = (function () {
  "use strict";

  const DATA = window.MAT_ATLAS_DATA;

  function cssVar(name, fallback) {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  }

  function prepCanvas(canvas, cssHeight) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || canvas.clientWidth || 540));
    const h = Math.round(cssHeight || rect.height || canvas.clientHeight || 300);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // Numerical error function erf(x) (Abramowitz & Stegun 7.1.26, max err < 1.5e-7)
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y =
      1 -
      (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
        0.254829592) *
        t) *
        Math.exp(-ax * ax);
    return sign * y;
  }

  /* ------------------------------------------------------------------------
     1. 3D Crystal Lattice Visualizer (BCC / FCC / HCP)
     ------------------------------------------------------------------------ */
  function buildLatticeGeometry(type) {
    const atoms = [];
    const edges = [];

    if (type === "bcc" || type === "fcc") {
      const s = 0.62;
      const corners = [
        [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
        [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]
      ];
      corners.forEach((p) => atoms.push({ x: p[0], y: p[1], z: p[2], role: "corner" }));
      const edgePairs = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7]
      ];
      edgePairs.forEach(([a, b]) => edges.push([corners[a], corners[b]]));

      if (type === "bcc") {
        atoms.push({ x: 0, y: 0, z: 0, role: "special" });
        // subtle body diagonals to center
        [0, 2, 5, 7].forEach((idx) => edges.push([corners[idx], [0, 0, 0], true]));
      } else {
        const faces = [
          [0, 0, -s], [0, 0, s],
          [0, -s, 0], [0, s, 0],
          [-s, 0, 0], [s, 0, 0]
        ];
        faces.forEach((p) => atoms.push({ x: p[0], y: p[1], z: p[2], role: "special" }));
      }
    } else {
      // HCP Hexagonal Prism
      const R = 0.72;
      const H = 0.74;
      const topHex = [];
      const botHex = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + Math.PI / 6;
        const x = R * Math.cos(ang);
        const z = R * Math.sin(ang);
        topHex.push([x, -H, z]);
        botHex.push([x, H, z]);
        atoms.push({ x, y: -H, z, role: "corner" });
        atoms.push({ x, y: H, z, role: "corner" });
      }
      // Top & bottom centers
      atoms.push({ x: 0, y: -H, z: 0, role: "center" });
      atoms.push({ x: 0, y: H, z: 0, role: "center" });

      // 3 interior B-plane atoms (at radius R / sqrt(3), rotated 30 deg)
      const rMid = R / Math.sqrt(3);
      for (let i = 0; i < 3; i++) {
        const ang = (i * 2 * Math.PI) / 3;
        atoms.push({
          x: rMid * Math.cos(ang),
          y: 0,
          z: rMid * Math.sin(ang),
          role: "special"
        });
      }

      for (let i = 0; i < 6; i++) {
        const next = (i + 1) % 6;
        edges.push([topHex[i], topHex[next]]);
        edges.push([botHex[i], botHex[next]]);
        edges.push([topHex[i], botHex[i]]);
      }
    }
    return { atoms, edges };
  }

  function rotate3D(p, rx, ry) {
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const x1 = p[0] * cosY + p[2] * sinY;
    const z1 = -p[0] * sinY + p[2] * cosY;

    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const y2 = p[1] * cosX - z1 * sinX;
    const z2 = p[1] * sinX + z1 * cosX;
    return [x1, y2, z2];
  }

  function drawCrystalLattice3D(canvas, state) {
    const { ctx, w, h } = prepCanvas(canvas, 300);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const axisColor = cssVar("--canvas-axis", "rgba(40,52,66,0.45)");
    const primary = cssVar("--accent-primary", "#225f8f");
    const warm = cssVar("--accent-warm", "#c25420");
    const teal = cssVar("--accent-teal", "#23826c");
    const textMuted = cssVar("--text-muted", "#687482");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const { atoms, edges } = buildLatticeGeometry(state.type);
    const scale = Math.min(w, h) * 0.42;
    const cx = w * 0.5;
    const cy = h * 0.51;
    const fov = 4.4;

    function project(pt) {
      const r = rotate3D(pt, state.rotX, state.rotY);
      const persp = fov / (fov + r[2] + 1.8);
      return {
        x: cx + r[0] * scale * persp,
        y: cy + r[1] * scale * persp,
        z: r[2],
        persp
      };
    }

    // Draw wireframe edges
    edges.forEach((edge) => {
      const a = project(edge[0]);
      const b = project(edge[1]);
      const dashed = Boolean(edge[2]);
      ctx.save();
      ctx.beginPath();
      if (dashed) ctx.setLineDash([4, 4]);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = axisColor;
      ctx.lineWidth = dashed ? 1.1 : 1.5;
      ctx.globalAlpha = dashed ? 0.55 : 0.72;
      ctx.stroke();
      ctx.restore();
    });

    // Sort atoms far to near (Painter's algorithm)
    const projectedAtoms = atoms
      .map((a) => {
        const p = project([a.x, a.y, a.z]);
        return { ...a, sx: p.x, sy: p.y, sz: p.z, persp: p.persp };
      })
      .sort((a, b) => b.sz - a.sz);

    // Base atomic radius depends on display mode (ball-stick vs space-filling)
    let baseRadius = 15;
    if (state.packed) {
      if (state.type === "bcc") baseRadius = 31;
      else if (state.type === "fcc") baseRadius = 27;
      else baseRadius = 24;
    }

    projectedAtoms.forEach((a) => {
      const r = baseRadius * a.persp * (Math.min(w, h) / 300);
      let baseCol = primary;
      if (a.role === "special") baseCol = warm;
      else if (a.role === "center") baseCol = teal;

      // Soft shadow halo
      ctx.save();
      const grad = ctx.createRadialGradient(
        a.sx - r * 0.34,
        a.sy - r * 0.34,
        r * 0.08,
        a.sx,
        a.sy,
        r
      );
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.32, baseCol);
      grad.addColorStop(1, "#122130");

      ctx.beginPath();
      ctx.arc(a.sx, a.sy, Math.max(4, r), 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.globalAlpha = state.packed ? 0.94 : 0.97;
      ctx.fill();

      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    });

    // Legend with matching color dots for every atom role
    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", "Noto Sans JP", monospace';
    const items =
      state.type === "bcc"
        ? [
            { col: primary, text: "頂点原子 (8×1/8)" },
            { col: warm, text: "体心原子 (1)" }
          ]
        : state.type === "fcc"
        ? [
            { col: primary, text: "頂点原子 (8×1/8)" },
            { col: warm, text: "面心原子 (6×1/2)" }
          ]
        : [
            { col: primary, text: "六角頂点" },
            { col: teal, text: "上下面心" },
            { col: warm, text: "中間B層 (3)" }
          ];
    let lx = 14;
    const ly = h - 13;
    items.forEach((it) => {
      ctx.beginPath();
      ctx.arc(lx + 4, ly - 3.5, 4, 0, Math.PI * 2);
      ctx.fillStyle = it.col;
      ctx.fill();
      lx += 13;
      ctx.fillStyle = textMuted;
      ctx.fillText(it.text, lx, ly);
      lx += ctx.measureText(it.text).width + 16;
    });
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     2. XRD Bragg Diffraction Simulator
     ------------------------------------------------------------------------ */
  function computeXrdPeaks(lattice, a, c, lambda) {
    const planes = [];
    if (lattice === "bcc") {
      const list = [
        [1, 1, 0, 12],
        [2, 0, 0, 6],
        [2, 1, 1, 24],
        [2, 2, 0, 12],
        [3, 1, 0, 24],
        [2, 2, 2, 8],
        [3, 2, 1, 48]
      ];
      list.forEach(([h, k, l, mult]) => {
        const d = a / Math.sqrt(h * h + k * k + l * l);
        planes.push({ hkl: `(${h}${k}${l})`, d, mult });
      });
    } else if (lattice === "fcc") {
      const list = [
        [1, 1, 1, 8],
        [2, 0, 0, 6],
        [2, 2, 0, 12],
        [3, 1, 1, 24],
        [2, 2, 2, 8],
        [4, 0, 0, 6],
        [3, 3, 1, 24]
      ];
      list.forEach(([h, k, l, mult]) => {
        const d = a / Math.sqrt(h * h + k * k + l * l);
        planes.push({ hkl: `(${h}${k}${l})`, d, mult });
      });
    } else {
      // HCP
      const cVal = c || a * 1.633;
      const list = [
        [1, 0, 0, 6, 0.25],
        [0, 0, 2, 2, 1.0],
        [1, 0, 1, 12, 0.75],
        [1, 0, 2, 12, 0.25],
        [1, 1, 0, 6, 1.0],
        [1, 0, 3, 12, 0.75],
        [1, 1, 2, 12, 1.0],
        [2, 0, 1, 12, 0.75]
      ];
      list.forEach(([h, k, l, mult, sf]) => {
        const invD2 = (4 / 3) * ((h * h + h * k + k * k) / (a * a)) + (l * l) / (cVal * cVal);
        const d = 1 / Math.sqrt(invD2);
        planes.push({ hkl: `(${h}${k}${l})`, d, mult: mult * sf });
      });
    }

    const peaks = [];
    planes.forEach((p) => {
      const sinT = lambda / (2 * p.d);
      if (sinT > 0.05 && sinT < 0.995) {
        const thetaRad = Math.asin(sinT);
        const twoTheta = (2 * thetaRad * 180) / Math.PI;
        if (twoTheta >= 18 && twoTheta <= 105) {
          // Approximate Lorentz-Polarization + form-factor decay
          const cosT = Math.cos(thetaRad);
          const cos2T = Math.cos(2 * thetaRad);
          const lp = (1 + cos2T * cos2T) / (sinT * sinT * cosT);
          const formDecay = Math.exp(-1.4 * sinT * sinT);
          const rawI = p.mult * lp * formDecay;
          peaks.push({ ...p, twoTheta, rawI });
        }
      }
    });

    const maxI = peaks.reduce((m, p) => Math.max(m, p.rawI), 1);
    return peaks
      .map((p) => ({ ...p, relI: (p.rawI / maxI) * 100 }))
      .sort((x, y) => x.twoTheta - y.twoTheta);
  }

  function drawXrdPattern(canvas, lattice, a, c, lambda) {
    const { ctx, w, h } = prepCanvas(canvas, 270);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const grid = cssVar("--canvas-grid", "rgba(0,0,0,0.08)");
    const axis = cssVar("--canvas-axis", "rgba(0,0,0,0.45)");
    const text = cssVar("--canvas-text", "#2b3540");
    const primary = cssVar("--accent-primary", "#225f8f");
    const warm = cssVar("--accent-warm", "#c25420");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 28, right: 20, bottom: 42, left: 48 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const minX = 20;
    const maxX = 100;
    const xOf = (deg) => pad.left + ((deg - minX) / (maxX - minX)) * pw;
    const yOf = (val) => pad.top + ph - (val / 112) * ph;

    // Grid
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let deg = 20; deg <= 100; deg += 10) {
      const x = xOf(deg);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + ph);
      ctx.stroke();
    }
    for (let yv = 0; yv <= 100; yv += 25) {
      const y = yOf(yv);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
    }

    const peaks = computeXrdPeaks(lattice, a, c, lambda);

    // Continuous synthetic XRD spectrum (Lorentzian profile + slight background)
    ctx.beginPath();
    const steps = 420;
    const gamma = 0.55;
    for (let i = 0; i <= steps; i++) {
      const deg = minX + (i / steps) * (maxX - minX);
      let val = 2.0 + 1.5 * Math.exp(-(deg - 20) / 35);
      for (const p of peaks) {
        const dx = deg - p.twoTheta;
        val += p.relI * (gamma * gamma) / (dx * dx + gamma * gamma);
      }
      val = Math.min(106, val);
      const x = xOf(deg);
      const y = yOf(val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Fill subtle area under spectrum
    ctx.lineTo(xOf(maxX), yOf(0));
    ctx.lineTo(xOf(minX), yOf(0));
    ctx.closePath();
    ctx.fillStyle = cssVar("--accent-primary-soft", "rgba(34,95,143,0.12)");
    ctx.fill();

    // Peak markers & Miller labels
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    let lastLabelX = -100;
    peaks.forEach((p, idx) => {
      if (p.twoTheta < minX || p.twoTheta > maxX) return;
      const x = xOf(p.twoTheta);
      const y = yOf(Math.min(104, p.relI + 3));
      ctx.fillStyle = idx === 0 ? warm : primary;
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();

      if (Math.abs(x - lastLabelX) > 28) {
        ctx.fillStyle = idx === 0 ? warm : text;
        ctx.fillText(p.hkl, x, Math.max(15, y - 7));
        lastLabelX = x;
      }
    });

    // Axes
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top + ph);
    ctx.stroke();

    // Tick labels
    ctx.fillStyle = text;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    for (let deg = 20; deg <= 100; deg += 10) {
      ctx.fillText(`${deg}°`, xOf(deg), pad.top + ph + 16);
    }
    ctx.fillText("回折角 2θ (deg)", pad.left + pw / 2, h - 8);

    ctx.save();
    ctx.translate(15, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("相対強度 (%)", 0, 0);
    ctx.restore();

    return peaks;
  }

  /* ------------------------------------------------------------------------
     3. Fick's 2nd Law Carburizing (Diffusion) Simulator
     ------------------------------------------------------------------------ */
  function drawDiffusionProfile(canvas, tempC, hours) {
    const { ctx, w, h } = prepCanvas(canvas, 250);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const grid = cssVar("--canvas-grid", "rgba(0,0,0,0.08)");
    const axis = cssVar("--canvas-axis", "rgba(0,0,0,0.45)");
    const text = cssVar("--canvas-text", "#2b3540");
    const primary = cssVar("--accent-primary", "#225f8f");
    const warm = cssVar("--accent-warm", "#c25420");
    const teal = cssVar("--accent-teal", "#23826c");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Carbon in gamma-Fe (Austenite): D0 = 2.3e-5 m^2/s, Q = 148 kJ/mol
    const D0 = 2.3e-5;
    const Q = 148000;
    const R = 8.314;
    const T = tempC + 273.15;
    const D = D0 * Math.exp(-Q / (R * T));
    const tSec = hours * 3600;
    const sqrtDtMm = Math.sqrt(D * tSec) * 1000; // mm

    const Cs = 1.0; // Surface carbon wt%
    const C0 = 0.2; // Base steel carbon wt%
    const targetC = 0.4; // Effective case depth threshold (0.40 wt% C)

    // Find effective case depth numerically
    let caseDepthMm = 0;
    const maxDepth = 3.0;
    for (let x = 0; x <= 6.0; x += 0.005) {
      const cVal = C0 + (Cs - C0) * (1 - erf(x / (2 * Math.max(sqrtDtMm, 1e-6))));
      if (cVal <= targetC) {
        caseDepthMm = x;
        break;
      }
      caseDepthMm = x;
    }

    const pad = { top: 24, right: 20, bottom: 42, left: 52 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const xOf = (mm) => pad.left + (mm / maxDepth) * pw;
    const yOf = (cPct) => pad.top + ph - (cPct / 1.15) * ph;

    // Grid
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let mm = 0; mm <= 3.0; mm += 0.5) {
      const x = xOf(mm);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + ph);
      ctx.stroke();
    }
    for (let cp = 0; cp <= 1.0; cp += 0.2) {
      const y = yOf(cp);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
    }

    // Effective threshold line (0.40 wt% C)
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = teal;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pad.left, yOf(targetC));
    ctx.lineTo(pad.left + pw, yOf(targetC));
    ctx.stroke();

    if (caseDepthMm <= maxDepth) {
      ctx.strokeStyle = warm;
      ctx.beginPath();
      ctx.moveTo(xOf(caseDepthMm), yOf(targetC));
      ctx.lineTo(xOf(caseDepthMm), yOf(0));
      ctx.stroke();
    }
    ctx.restore();

    // Concentration curve C(x, t)
    ctx.beginPath();
    const nSteps = 200;
    for (let i = 0; i <= nSteps; i++) {
      const mm = (i / nSteps) * maxDepth;
      const cVal = C0 + (Cs - C0) * (1 - erf(mm / (2 * Math.max(sqrtDtMm, 1e-6))));
      const x = xOf(mm);
      const y = yOf(cVal);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Fill above base carbon C0
    ctx.lineTo(xOf(maxDepth), yOf(C0));
    ctx.lineTo(xOf(0), yOf(C0));
    ctx.closePath();
    ctx.fillStyle = cssVar("--accent-primary-soft", "rgba(34,95,143,0.12)");
    ctx.fill();

    // Highlight intersection point
    if (caseDepthMm <= maxDepth) {
      ctx.fillStyle = warm;
      ctx.beginPath();
      ctx.arc(xOf(caseDepthMm), yOf(targetC), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = caseDepthMm > 2.2 ? "right" : "left";
      const offset = caseDepthMm > 2.2 ? -8 : 8;
      ctx.fillText(`有効深さ ${caseDepthMm.toFixed(2)} mm`, xOf(caseDepthMm) + offset, yOf(targetC) - 8);
    }

    // Axes
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top + ph);
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    for (let mm = 0; mm <= 3.0; mm += 0.5) {
      ctx.fillText(mm.toFixed(1), xOf(mm), pad.top + ph + 16);
    }
    ctx.fillText("表面からの深さ x (mm)", pad.left + pw / 2, h - 8);

    ctx.textAlign = "right";
    for (let cp = 0; cp <= 1.01; cp += 0.2) {
      ctx.fillText(cp.toFixed(1), pad.left - 8, yOf(cp) + 4);
    }

    ctx.save();
    ctx.translate(14, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText("炭素濃度 C (wt%)", 0, 0);
    ctx.restore();

    return { D, sqrtDtMm, caseDepthMm };
  }

  /* ------------------------------------------------------------------------
     4. Tensile Stress-Strain Simulator & Specimen Necking Visualizer
     ------------------------------------------------------------------------ */
  function evalStressStrain(mat, eps) {
    if (eps <= 0) return { stress: 0, regime: "無負荷", regimeClass: "" };
    if (eps > mat.ef) {
      return { stress: 0, regime: "破断 (Fracture)", regimeClass: "is-fracture", broken: true };
    }

    const E_mpa = mat.E * 1000;
    const ey = mat.sy / E_mpa;

    if (mat.brittle) {
      const s = Math.min(mat.uts, E_mpa * eps);
      return {
        stress: s,
        regime: eps >= mat.ef * 0.96 ? "脆性破断直前" : "弾性域（フックの法則）",
        regimeClass: eps >= mat.ef * 0.96 ? "is-fracture" : ""
      };
    }

    if (eps <= ey) {
      return {
        stress: E_mpa * eps,
        regime: "弾性域（可逆変形）",
        regimeClass: ""
      };
    }

    if (mat.polymerDraw) {
      if (eps <= mat.eu) {
        const u = (eps - ey) / Math.max(mat.eu - ey, 1e-4);
        const s = mat.sy + (mat.uts - mat.sy) * Math.sin((u * Math.PI) / 2);
        return { stress: s, regime: "降伏開始（分子鎖すべり）", regimeClass: "is-yield" };
      }
      const p = (eps - mat.eu) / Math.max(mat.ef - mat.eu, 1e-4);
      // Slight drop then cold-drawing plateau & orientation hardening
      const dip = 0.84 + 0.16 * Math.exp(-p * 9) + 0.14 * Math.pow(p, 2.2);
      return {
        stress: mat.uts * dip,
        regime: p < 0.72 ? "冷延伸（分子配向）" : "配向硬化・破断直前",
        regimeClass: p < 0.72 ? "is-yield" : "is-neck"
      };
    }

    // Low carbon steel yield plateau (Lüders band)
    const plateauEnd = mat.yieldPlateau ? ey + 0.018 : ey;
    if (mat.yieldPlateau && eps <= plateauEnd) {
      const t = (eps - ey) / (plateauEnd - ey);
      const upperDrop = Math.exp(-t * 10) * 18;
      const ripple = Math.sin(t * Math.PI * 5) * 3;
      return {
        stress: mat.sy - 8 + upperDrop + ripple,
        regime: "降伏棚（リューダース帯）",
        regimeClass: "is-yield"
      };
    }

    if (eps <= mat.eu) {
      const startE = plateauEnd;
      const u = (eps - startE) / Math.max(mat.eu - startE, 1e-4);
      const startS = mat.yieldPlateau ? mat.sy - 8 : mat.sy;
      const s = startS + (mat.uts - startS) * Math.pow(u, 0.45);
      return {
        stress: s,
        regime: "加工硬化域（一様伸び）",
        regimeClass: "is-yield"
      };
    }

    // Necking region (eu -> ef)
    const n = (eps - mat.eu) / Math.max(mat.ef - mat.eu, 1e-4);
    const fractureRatio = mat.id === "ss400" ? 0.76 : 0.82;
    const s = mat.uts * (1 - (1 - fractureRatio) * Math.pow(n, 1.8));
    return {
      stress: s,
      regime: "局部収縮（ネッキング）",
      regimeClass: "is-neck"
    };
  }

  function computeToughnessMJ(mat) {
    const N = 200;
    const de = mat.ef / N;
    let area = 0;
    for (let i = 0; i < N; i++) {
      const s1 = evalStressStrain(mat, i * de).stress;
      const s2 = evalStressStrain(mat, (i + 1) * de).stress;
      area += 0.5 * (s1 + s2) * de;
    }
    return area; // MPa * strain = MJ/m^3
  }

  function drawTensileChart(canvas, selectedIds, activeId, currentStrain) {
    const { ctx, w, h } = prepCanvas(canvas, 320);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const grid = cssVar("--canvas-grid", "rgba(0,0,0,0.08)");
    const axis = cssVar("--canvas-axis", "rgba(0,0,0,0.45)");
    const text = cssVar("--canvas-text", "#2b3540");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const mats = selectedIds.map((id) => DATA.TENSILE_MATERIALS[id]).filter(Boolean);
    const activeMat = DATA.TENSILE_MATERIALS[activeId] || mats[0];

    let maxStress = 500;
    let maxStrain = 0.05;
    mats.forEach((m) => {
      if (m.uts > maxStress) maxStress = m.uts;
      if (m.ef > maxStrain) maxStrain = m.ef;
    });
    // Nice axis ceilings
    maxStress = Math.ceil((maxStress * 1.14) / 100) * 100;
    maxStrain = Math.max(0.02, Math.ceil((maxStrain * 1.12) * 100) / 100);

    const pad = { top: 24, right: 24, bottom: 44, left: 60 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const xOf = (e) => pad.left + (e / maxStrain) * pw;
    const yOf = (s) => pad.top + ph - (s / maxStress) * ph;

    // Grid
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    const xTicks = 5;
    for (let i = 0; i <= xTicks; i++) {
      const e = (i / xTicks) * maxStrain;
      const x = xOf(e);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + ph);
      ctx.stroke();
    }
    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const s = (i / yTicks) * maxStress;
      const y = yOf(s);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
    }

    // Draw each selected curve with collision-free labels
    const placedTensileLabels = [];
    mats.forEach((m) => {
      const isActive = m.id === activeMat.id;
      const steps = m.brittle ? 40 : 220;

      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const e = (i / steps) * m.ef;
        const { stress } = evalStressStrain(m, e);
        const x = xOf(e);
        const y = yOf(stress);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = m.color;
      ctx.lineWidth = isActive ? 3 : 1.8;
      ctx.globalAlpha = isActive ? 1 : 0.55;
      ctx.stroke();

      // Fracture cross mark at end
      const endRes = evalStressStrain(m, m.ef);
      const ex = xOf(m.ef);
      const ey = yOf(endRes.stress);
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey - 4);
      ctx.lineTo(ex + 4, ey + 4);
      ctx.moveTo(ex + 4, ey - 4);
      ctx.lineTo(ex - 4, ey + 4);
      ctx.lineWidth = isActive ? 2.2 : 1.4;
      ctx.stroke();

      // Label near peak with vertical collision avoidance
      ctx.font = `${isActive ? "700" : "500"} 11px "Noto Sans JP", sans-serif`;
      ctx.fillStyle = m.color;
      const alignRight = m.eu / maxStrain > 0.72;
      ctx.textAlign = alignRight ? "right" : "left";
      const lx = xOf(m.eu) + (alignRight ? -6 : 6);
      let ly = Math.max(pad.top + 12, yOf(m.uts) - 7);
      const lw = ctx.measureText(m.short).width + 8;
      const boxLeft = alignRight ? lx - lw : lx;
      for (let tries = 0; tries < 5; tries++) {
        const clash = placedTensileLabels.some(
          (b) => Math.abs(b.y - ly) < 14 && !(boxLeft + lw < b.x || boxLeft > b.x + b.w)
        );
        if (!clash) break;
        ly = ly + 15 < pad.top + ph - 8 ? ly + 15 : ly - 15;
      }
      placedTensileLabels.push({ x: boxLeft, y: ly, w: lw });
      ctx.fillText(m.short, lx, ly);
      ctx.restore();
    });

    // Shaded energy absorption up to currentStrain on active material
    const clampedE = Math.min(currentStrain, activeMat.ef);
    if (clampedE > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(0));
      const steps = 100;
      for (let i = 0; i <= steps; i++) {
        const e = (i / steps) * clampedE;
        const { stress } = evalStressStrain(activeMat, e);
        ctx.lineTo(xOf(e), yOf(stress));
      }
      ctx.lineTo(xOf(clampedE), yOf(0));
      ctx.closePath();
      ctx.fillStyle = activeMat.color;
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.restore();

      // Live tracking dot
      const cur = evalStressStrain(activeMat, currentStrain);
      const px = xOf(clampedE);
      const py = yOf(cur.broken ? 0 : cur.stress);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = activeMat.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, pad.top + ph);
      ctx.lineTo(px, py);
      ctx.lineTo(pad.left, py);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = activeMat.color;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top + ph);
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    for (let i = 0; i <= xTicks; i++) {
      const e = (i / xTicks) * maxStrain;
      ctx.fillText(`${(e * 100).toFixed(1)}%`, xOf(e), pad.top + ph + 17);
    }
    ctx.fillText("公称ひずみ ε (%)", pad.left + pw / 2, h - 8);

    ctx.textAlign = "right";
    for (let i = 0; i <= yTicks; i++) {
      const s = Math.round((i / yTicks) * maxStress);
      ctx.fillText(String(s), pad.left - 8, yOf(s) + 4);
    }

    ctx.save();
    ctx.translate(16, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText("公称応力 σ (MPa)", 0, 0);
    ctx.restore();

    return { maxStrain };
  }

  function drawTensileSpecimen(canvas, mat, currentStrain) {
    const { ctx, w, h } = prepCanvas(canvas, 96);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const textMuted = cssVar("--text-muted", "#687482");
    const borderStrong = cssVar("--border-strong", "#8895a3");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const broken = currentStrain > mat.ef;
    const effStrain = Math.min(currentStrain, mat.ef);
    // Exaggerate visual stretch slightly so elastic/small-strain materials are still legible
    const visualStretch = Math.min(0.45, effStrain * (mat.brittle ? 4.0 : 1.15));
    const neckRatio =
      !mat.brittle && effStrain > mat.eu
        ? Math.min(0.44, ((effStrain - mat.eu) / Math.max(mat.ef - mat.eu, 1e-4)) * 0.44)
        : 0;
    const uniformThin = Math.min(0.14, effStrain * 0.35);

    const cy = h * 0.52;
    const baseGauge = Math.min(w * 0.44, 210);
    const gaugeLen = baseGauge * (1 + visualStretch);
    const gripW = 34;
    const gripH = 38;
    const halfGaugeH = 11 * (1 - uniformThin);
    const neckH = halfGaugeH * (1 - neckRatio);

    const totalLen = gaugeLen + gripW * 2 + (broken ? 22 : 0);
    const startX = (w - totalLen) / 2;

    // Metallic gradient
    const grad = ctx.createLinearGradient(0, cy - gripH / 2, 0, cy + gripH / 2);
    grad.addColorStop(0, "#dbe2ea");
    grad.addColorStop(0.35, mat.color);
    grad.addColorStop(0.75, mat.color);
    grad.addColorStop(1, "#1e2730");

    function drawHalf(isRight) {
      ctx.save();
      ctx.fillStyle = grad;
      ctx.strokeStyle = borderStrong;
      ctx.lineWidth = 1.2;

      const midX = w / 2;
      const gap = broken ? 11 : 0;
      const halfG = gaugeLen / 2;

      if (!isRight) {
        const x0 = startX;
        const x1 = x0 + gripW;
        const xMid = midX - gap;
        ctx.beginPath();
        ctx.moveTo(x0, cy - gripH / 2);
        ctx.lineTo(x1, cy - gripH / 2);
        ctx.quadraticCurveTo(x1 + 10, cy - halfGaugeH, x1 + 18, cy - halfGaugeH);
        // Neck curve toward middle
        ctx.lineTo(xMid - Math.max(12, halfG * 0.35), cy - halfGaugeH);
        ctx.quadraticCurveTo(xMid - 8, cy - neckH, xMid, cy - neckH);
        // Fracture edge (cup-cone or flat brittle)
        if (broken) {
          if (mat.brittle) {
            ctx.lineTo(xMid, cy + neckH);
          } else {
            ctx.lineTo(xMid + 4, cy - neckH * 0.4);
            ctx.lineTo(xMid - 3, cy + neckH * 0.4);
            ctx.lineTo(xMid, cy + neckH);
          }
        } else {
          ctx.lineTo(xMid, cy + neckH);
        }
        ctx.quadraticCurveTo(xMid - 8, cy + neckH, xMid - Math.max(12, halfG * 0.35), cy + halfGaugeH);
        ctx.lineTo(x1 + 18, cy + halfGaugeH);
        ctx.quadraticCurveTo(x1 + 10, cy + halfGaugeH, x1, cy + gripH / 2);
        ctx.lineTo(x0, cy + gripH / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const xEnd = startX + totalLen;
        const xGripStart = xEnd - gripW;
        const xMid = midX + gap;
        ctx.beginPath();
        ctx.moveTo(xEnd, cy - gripH / 2);
        ctx.lineTo(xGripStart, cy - gripH / 2);
        ctx.quadraticCurveTo(xGripStart - 10, cy - halfGaugeH, xGripStart - 18, cy - halfGaugeH);
        ctx.lineTo(xMid + Math.max(12, halfG * 0.35), cy - halfGaugeH);
        ctx.quadraticCurveTo(xMid + 8, cy - neckH, xMid, cy - neckH);
        if (broken) {
          if (mat.brittle) {
            ctx.lineTo(xMid, cy + neckH);
          } else {
            ctx.lineTo(xMid + 4, cy - neckH * 0.4);
            ctx.lineTo(xMid - 3, cy + neckH * 0.4);
            ctx.lineTo(xMid, cy + neckH);
          }
        } else {
          ctx.lineTo(xMid, cy + neckH);
        }
        ctx.quadraticCurveTo(xMid + 8, cy + neckH, xMid + Math.max(12, halfG * 0.35), cy + halfGaugeH);
        ctx.lineTo(xGripStart - 18, cy + halfGaugeH);
        ctx.quadraticCurveTo(xGripStart - 10, cy + halfGaugeH, xGripStart, cy + gripH / 2);
        ctx.lineTo(xEnd, cy + gripH / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    drawHalf(false);
    drawHalf(true);

    // Pull force arrows
    ctx.save();
    ctx.strokeStyle = textMuted;
    ctx.fillStyle = textMuted;
    ctx.lineWidth = 1.6;
    const arrowLeft = Math.max(12, startX - 24);
    const arrowRight = Math.min(w - 12, startX + totalLen + 24);
    // Left arrow
    ctx.beginPath();
    ctx.moveTo(startX - 5, cy);
    ctx.lineTo(arrowLeft, cy);
    ctx.moveTo(arrowLeft + 6, cy - 4);
    ctx.lineTo(arrowLeft, cy);
    ctx.lineTo(arrowLeft + 6, cy + 4);
    ctx.stroke();
    // Right arrow
    ctx.beginPath();
    ctx.moveTo(startX + totalLen + 5, cy);
    ctx.lineTo(arrowRight, cy);
    ctx.moveTo(arrowRight - 6, cy - 4);
    ctx.lineTo(arrowRight, cy);
    ctx.lineTo(arrowRight - 6, cy + 4);
    ctx.stroke();

    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(
      broken
        ? mat.brittle
          ? "脆性破断（塑性伸びなし・平らな破面）"
          : "延性破断（カップ＆コーン破面）"
        : `標点伸び ε = ${(currentStrain * 100).toFixed(2)}%`,
      w / 2,
      h - 8
    );
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     5. Fe-Fe3C Iron-Carbon Phase Diagram, Lever Rule & Microstructure
     ------------------------------------------------------------------------ */
  function feCLiquidus(c) {
    if (c <= 4.3) {
      // Smooth curve from (0, 1538) to (4.3, 1147)
      const u = c / 4.3;
      return 1538 - 391 * Math.pow(u, 1.18);
    }
    // (4.3, 1147) to (6.67, 1580)
    const u = (c - 4.3) / (6.67 - 4.3);
    return 1147 + 433 * Math.pow(u, 0.92);
  }

  function feCSolidusGamma(c) {
    // (0, 1538) -> (2.11, 1147)
    const u = Math.min(1, Math.max(0, c / 2.11));
    return 1538 - 391 * u;
  }

  function feCA3(c) {
    // (0, 912) -> (0.77, 727)
    const u = Math.min(1, Math.max(0, c / 0.77));
    return 912 - 185 * Math.pow(u, 0.85);
  }

  function feCAcm(c) {
    // (0.77, 727) -> (2.11, 1147)
    const u = Math.min(1, Math.max(0, (c - 0.77) / (2.11 - 0.77)));
    return 727 + 420 * Math.pow(u, 0.95);
  }

  function feCAlphaLimit(t) {
    if (t >= 912) return 0;
    if (t >= 727) return 0.022 * ((912 - t) / (912 - 727));
    return 0.008 + 0.014 * Math.max(0, (t - 400) / (727 - 400));
  }

  function invLiquidusLeft(t) {
    const clamped = Math.max(1147, Math.min(1538, t));
    return 4.3 * Math.pow((1538 - clamped) / 391, 1 / 1.18);
  }

  function invLiquidusRight(t) {
    const clamped = Math.max(1147, Math.min(1580, t));
    return 4.3 + 2.37 * Math.pow((clamped - 1147) / 433, 1 / 0.92);
  }

  function invSolidusGamma(t) {
    const clamped = Math.max(1147, Math.min(1538, t));
    return 2.11 * ((1538 - clamped) / 391);
  }

  function invA3(t) {
    const clamped = Math.max(727, Math.min(912, t));
    return 0.77 * Math.pow((912 - clamped) / 185, 1 / 0.85);
  }

  function invAcm(t) {
    const clamped = Math.max(727, Math.min(1147, t));
    return 0.77 + 1.34 * Math.pow((clamped - 727) / 420, 1 / 0.95);
  }

  function evaluateFeCPhase(c, t) {
    const Tliq = feCLiquidus(c);
    const steelType =
      c < 0.022
        ? "純鉄（極低炭素鋼）"
        : c < 0.77
        ? "亜共析鋼 (Hypoeutectoid)"
        : Math.abs(c - 0.77) < 0.04
        ? "共析鋼 (Eutectoid)"
        : c < 2.11
        ? "過共析鋼 (Hypereutectoid)"
        : c < 4.3
        ? "亜共晶白鋳鉄"
        : Math.abs(c - 4.3) < 0.08
        ? "共晶白鋳鉄"
        : "過共晶白鋳鉄";

    if (t >= Tliq) {
      return {
        region: "L（液相・溶融鉄）",
        steelType,
        phaseA: "液相 L",
        fracA: 100,
        compA: c,
        phaseB: "—",
        fracB: 0,
        compB: 0,
        micro: "liquid",
        desc: "全体が均一に溶けた溶湯（液相）です。鋳造・製鋼プロセスが行われる温度域です。"
      };
    }

    if (t >= 1147) {
      if (c <= 2.11 && t <= feCSolidusGamma(c)) {
        return {
          region: "γ（オーステナイト単相）",
          steelType,
          phaseA: "γ-オーステナイト",
          fracA: 100,
          compA: c,
          phaseB: "—",
          fracB: 0,
          compB: 0,
          micro: "gamma",
          desc: "FCC構造のオーステナイト単相。炭素が均一に固溶しており、熱間鍛造・圧延や焼入れ加熱に最適な状態です。"
        };
      }
      if (c <= 4.3) {
        const cGamma = invSolidusGamma(t);
        const cLiq = invLiquidusLeft(t);
        const fGamma = Math.min(100, Math.max(0, ((cLiq - c) / Math.max(cLiq - cGamma, 0.01)) * 100));
        return {
          region: "γ + L（オーステナイト＋液相）",
          steelType,
          phaseA: `γ (${cGamma.toFixed(2)}% C)`,
          fracA: fGamma,
          compA: cGamma,
          phaseB: `L (${cLiq.toFixed(2)}% C)`,
          fracB: 100 - fGamma,
          compB: cLiq,
          micro: "liquid_gamma",
          desc: "凝固途中の固液共存領域です。液相中から初晶オーステナイト樹枝状晶（デンドライト）が成長します。"
        };
      }
      const cLiq = invLiquidusRight(t);
      const fFe3C = Math.min(100, Math.max(0, ((c - cLiq) / Math.max(6.67 - cLiq, 0.01)) * 100));
      return {
        region: "L + Fe3C（液相＋初晶セメンタイト）",
        steelType,
        phaseA: `L (${cLiq.toFixed(2)}% C)`,
        fracA: 100 - fFe3C,
        compA: cLiq,
        phaseB: "Fe3C (6.67% C)",
        fracB: fFe3C,
        compB: 6.67,
        micro: "liquid_fe3c",
        desc: "過共晶鋳鉄の固液共存領域。液相から粗大な針状・板状の初晶セメンタイトが晶出します。"
      };
    }

    if (t >= 727) {
      const alphaMax = feCAlphaLimit(t);
      if (c <= alphaMax) {
        return {
          region: "α（フェライト単相）",
          steelType,
          phaseA: "α-フェライト",
          fracA: 100,
          compA: c,
          phaseB: "—",
          fracB: 0,
          compB: 0,
          micro: "alpha",
          desc: "BCC構造の軟質なフェライト単相です。炭素固溶限は最大0.022%と極めて小さいのが特徴です。"
        };
      }
      if (c < 0.77 && t < feCA3(c)) {
        const cGamma = invA3(t);
        const fAlpha = Math.min(100, Math.max(0, ((cGamma - c) / Math.max(cGamma - alphaMax, 0.01)) * 100));
        return {
          region: "α + γ（フェライト＋オーステナイト）",
          steelType,
          phaseA: `α (${alphaMax.toFixed(3)}% C)`,
          fracA: fAlpha,
          compA: alphaMax,
          phaseB: `γ (${cGamma.toFixed(2)}% C)`,
          fracB: 100 - fAlpha,
          compB: cGamma,
          micro: "gamma_alpha",
          desc: "A3線とA1線の間の2相域。オーステナイト粒界から初析フェライトが析出し、残ったγ相の炭素濃度が0.77%へ濃縮されていきます。"
        };
      }
      if (c <= 2.11 && t >= feCAcm(c)) {
        return {
          region: "γ（オーステナイト単相）",
          steelType,
          phaseA: "γ-オーステナイト",
          fracA: 100,
          compA: c,
          phaseB: "—",
          fracB: 0,
          compB: 0,
          micro: "gamma",
          desc: "FCC構造のオーステナイト単相領域。ここから水冷・油冷すればマルテンサイト焼入れが可能です。"
        };
      }
      const cGamma = invAcm(t);
      const fGamma = Math.min(100, Math.max(0, ((6.67 - c) / Math.max(6.67 - cGamma, 0.01)) * 100));
      return {
        region: c > 2.11 ? "γ + レデブライト (γ + Fe3C)" : "γ + Fe3C（オーステナイト＋初析セメンタイト）",
        steelType,
        phaseA: `γ (${cGamma.toFixed(2)}% C)`,
        fracA: fGamma,
        compA: cGamma,
        phaseB: "Fe3C (6.67% C)",
        fracB: 100 - fGamma,
        compB: 6.67,
        micro: c > 2.11 ? "ledeburite" : "gamma_fe3c",
        desc:
          c > 2.11
            ? "共晶反応（1147°C）完了後の白鋳鉄領域。γ相とセメンタイトが微細に混ざった共晶組織「レデブライト」が存在します。"
            : "Acm線以下の過共析鋼領域。オーステナイト粒界に沿って網目状の初析セメンタイトが析出します。"
      };
    }

    // Below A1 (727°C) — Room temperature equilibrium phases
    const cAlpha = feCAlphaLimit(t);
    if (c <= cAlpha) {
      return {
        region: "α（フェライト単相）",
        steelType,
        phaseA: "α-フェライト",
        fracA: 100,
        compA: c,
        phaseB: "—",
        fracB: 0,
        compB: 0,
        micro: "alpha",
        desc: "純鉄に近い軟質・高延性のフェライト単相組織。電磁鉄心や深絞り用極低炭素鋼板に用いられます。"
      };
    }

    const fTotalAlpha = Math.min(100, Math.max(0, ((6.67 - c) / (6.67 - cAlpha)) * 100));
    const fTotalFe3C = 100 - fTotalAlpha;

    if (c < 0.77) {
      const fPearlite = Math.min(100, Math.max(0, ((c - cAlpha) / (0.77 - cAlpha)) * 100));
      const fProAlpha = 100 - fPearlite;
      return {
        region: "α + パーライト（亜共析鋼組織）",
        steelType,
        phaseA: `初析フェライト (${fProAlpha.toFixed(1)}%)`,
        fracA: fProAlpha,
        compA: cAlpha,
        phaseB: `パーライト (${fPearlite.toFixed(1)}%)`,
        fracB: fPearlite,
        compB: 0.77,
        totalAlpha: fTotalAlpha,
        totalFe3C: fTotalFe3C,
        micro: "alpha_pearlite",
        desc: `軟質な初析フェライトと強固な層状パーライトの複合組織（全相分率：α ${fTotalAlpha.toFixed(1)}% / Fe3C ${fTotalFe3C.toFixed(1)}%）。炭素量が増えるほどパーライト比率が増え硬く強くなります。`
      };
    }
    if (Math.abs(c - 0.77) < 0.04) {
      return {
        region: "100% パーライト（共析組織）",
        steelType,
        phaseA: `α-フェライト (${fTotalAlpha.toFixed(1)}%)`,
        fracA: fTotalAlpha,
        compA: cAlpha,
        phaseB: `セメンタイト Fe3C (${fTotalFe3C.toFixed(1)}%)`,
        fracB: fTotalFe3C,
        compB: 6.67,
        micro: "pearlite",
        desc: "フェライト（約88.7%）とセメンタイト（約11.3%）が交互に重なる100%層状パーライト組織。鉄道レールやピアノ線材に利用されます。"
      };
    }
    if (c <= 2.11) {
      const fProFe3C = Math.min(100, Math.max(0, ((c - 0.77) / (6.67 - 0.77)) * 100));
      const fPearlite = 100 - fProFe3C;
      return {
        region: "パーライト + 初析セメンタイト（過共析鋼）",
        steelType,
        phaseA: `パーライト (${fPearlite.toFixed(1)}%)`,
        fracA: fPearlite,
        compA: 0.77,
        phaseB: `初析 Fe3C (${fProFe3C.toFixed(1)}%)`,
        fracB: fProFe3C,
        compB: 6.67,
        micro: "pearlite_fe3c",
        desc: `パーライト粒の周囲を硬い網目状セメンタイトが囲む組織（全相分率：α ${fTotalAlpha.toFixed(1)}% / Fe3C ${fTotalFe3C.toFixed(1)}%）。刃物・ヤスリ・軸受鋼の母材となります。`
      };
    }
    return {
      region: "パーライト + レデブライト（白鋳鉄）",
      steelType,
      phaseA: `α-フェライト (${fTotalAlpha.toFixed(1)}%)`,
      fracA: fTotalAlpha,
      compA: cAlpha,
      phaseB: `セメンタイト Fe3C (${fTotalFe3C.toFixed(1)}%)`,
      fracB: fTotalFe3C,
      compB: 6.67,
      micro: "ledeburite",
      desc: "多量の硬質セメンタイトを含む白鋳鉄組織。極めて硬く耐摩耗性に優れますが脆い特徴があります（Siを添加して徐冷すると黒鉛が晶出するねずみ鋳鉄になります）。"
    };
  }

  function drawFeCPhaseDiagram(canvas, cPct, tempC) {
    const { ctx, w, h } = prepCanvas(canvas, 345);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const grid = cssVar("--canvas-grid", "rgba(0,0,0,0.08)");
    const axis = cssVar("--canvas-axis", "rgba(0,0,0,0.48)");
    const text = cssVar("--canvas-text", "#2b3540");
    const primary = cssVar("--accent-primary", "#225f8f");
    const warm = cssVar("--accent-warm", "#c25420");
    const teal = cssVar("--accent-teal", "#23826c");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 22, right: 20, bottom: 44, left: 56 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const minT = 400;
    const maxT = 1620;
    const maxC = 6.67;

    const xOf = (c) => pad.left + (c / maxC) * pw;
    const yOf = (t) => pad.top + ph - ((t - minT) / (maxT - minT)) * ph;

    // Subtle shaded phase regions
    // Liquid region
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(maxT));
    for (let c = 0; c <= 6.67; c += 0.1) ctx.lineTo(xOf(c), yOf(feCLiquidus(c)));
    ctx.lineTo(xOf(6.67), yOf(maxT));
    ctx.closePath();
    ctx.fillStyle = "rgba(194, 84, 32, 0.08)";
    ctx.fill();

    // Austenite gamma region
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(912));
    ctx.lineTo(xOf(0), yOf(1538));
    ctx.lineTo(xOf(2.11), yOf(1147));
    for (let c = 2.11; c >= 0.77; c -= 0.05) ctx.lineTo(xOf(c), yOf(feCAcm(c)));
    for (let c = 0.77; c >= 0; c -= 0.04) ctx.lineTo(xOf(c), yOf(feCA3(c)));
    ctx.closePath();
    ctx.fillStyle = "rgba(34, 95, 143, 0.12)";
    ctx.fill();

    // Below A1 region
    ctx.fillStyle = "rgba(35, 130, 108, 0.06)";
    ctx.fillRect(xOf(0), yOf(727), xOf(6.67) - xOf(0), yOf(minT) - yOf(727));
    ctx.restore();

    // Grid lines
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let c = 1; c <= 6; c++) {
      const x = xOf(c);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + ph);
      ctx.stroke();
    }
    for (let t = 500; t <= 1600; t += 200) {
      const y = yOf(t);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
    }

    // Steel / Cast Iron vertical reference line (2.11% C)
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = axis;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(xOf(2.11), pad.top);
    ctx.lineTo(xOf(2.11), pad.top + ph);
    ctx.stroke();
    ctx.restore();

    // Phase boundary lines
    ctx.strokeStyle = text;
    ctx.lineWidth = 2;

    // Liquidus
    ctx.beginPath();
    for (let c = 0; c <= 6.67; c += 0.05) {
      const x = xOf(c);
      const y = yOf(feCLiquidus(c));
      if (c === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Solidus gamma
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(1538));
    ctx.lineTo(xOf(2.11), yOf(1147));
    ctx.stroke();

    // Eutectic horizontal (1147°C, 2.11 -> 6.67)
    ctx.beginPath();
    ctx.moveTo(xOf(2.11), yOf(1147));
    ctx.lineTo(xOf(6.67), yOf(1147));
    ctx.stroke();

    // A3 line
    ctx.beginPath();
    for (let c = 0; c <= 0.77; c += 0.02) {
      const x = xOf(c);
      const y = yOf(feCA3(c));
      if (c === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Acm line
    ctx.beginPath();
    for (let c = 0.77; c <= 2.11; c += 0.03) {
      const x = xOf(c);
      const y = yOf(feCAcm(c));
      if (c === 0.77) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // A1 Eutectoid line (727°C)
    ctx.beginPath();
    ctx.moveTo(xOf(0.022), yOf(727));
    ctx.lineTo(xOf(6.67), yOf(727));
    ctx.stroke();

    // Alpha solubility line
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(912));
    ctx.lineTo(xOf(0.022), yOf(727));
    ctx.lineTo(xOf(0.008), yOf(minT));
    ctx.stroke();

    // Key invariant points
    const invPoints = [
      { c: 0.77, t: 727, label: "共析点 (0.77%, 727°C)", dy: 14, dx: 4 },
      { c: 4.3, t: 1147, label: "共晶点 (4.30%, 1147°C)", dy: -10, dx: 0 }
    ];
    invPoints.forEach((pt) => {
      ctx.fillStyle = teal;
      ctx.beginPath();
      ctx.arc(xOf(pt.c), yOf(pt.t), 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Region annotations
    ctx.fillStyle = text;
    ctx.font = '700 11.5px "Noto Sans JP", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("L (液相)", xOf(2.6), yOf(1480));
    ctx.fillText("γ (オーステナイト)", xOf(0.92), yOf(1020));
    ctx.font = '600 10.5px "Noto Sans JP", sans-serif';
    ctx.fillText("γ + L", xOf(2.25), yOf(1290));
    ctx.fillText("L + Fe3C", xOf(5.55), yOf(1260));
    ctx.fillText("γ + Fe3C", xOf(3.8), yOf(930));
    ctx.fillText("α + Fe3C（パーライト域）", xOf(3.4), yOf(560));

    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = primary;
    ctx.fillText("← 鋼 (Steel < 2.11%) | 鋳鉄 (Cast Iron) →", xOf(2.6), pad.top + 11);

    // Draw active tie-line (Lever Rule visualization) when in 2-phase region
    const info = evaluateFeCPhase(cPct, tempC);
    if (info.fracB > 0 && info.fracA > 0 && info.compB > info.compA) {
      ctx.save();
      ctx.strokeStyle = warm;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(xOf(info.compA), yOf(tempC));
      ctx.lineTo(xOf(info.compB), yOf(tempC));
      ctx.stroke();
      ctx.fillStyle = warm;
      ctx.beginPath();
      ctx.arc(xOf(info.compA), yOf(tempC), 3.5, 0, Math.PI * 2);
      ctx.arc(xOf(info.compB), yOf(tempC), 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Active crosshair point
    const px = xOf(cPct);
    const py = yOf(tempC);
    ctx.save();
    ctx.strokeStyle = warm;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(px, pad.top);
    ctx.lineTo(px, pad.top + ph);
    ctx.moveTo(pad.left, py);
    ctx.lineTo(pad.left + pw, py);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = warm;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Axes frame
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top);
    ctx.stroke();

    // Axis ticks
    ctx.fillStyle = text;
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    [0, 0.77, 2.11, 4.3, 6.67].forEach((c) => {
      ctx.fillText(c === 0 ? "0" : c.toFixed(2), xOf(c), pad.top + ph + 16);
    });
    ctx.fillText("炭素濃度 C (wt%)  [Fe → Fe3C]", pad.left + pw / 2, h - 8);

    ctx.textAlign = "right";
    [400, 727, 912, 1147, 1400, 1538].forEach((t) => {
      ctx.fillText(`${t}`, pad.left - 7, yOf(t) + 4);
    });
    ctx.save();
    ctx.translate(14, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText("温度 T (°C)", 0, 0);
    ctx.restore();

    return { info, pad, pw, ph, minT, maxT, maxC };
  }

  function drawMicrostructure(canvas, info) {
    const { ctx, w, h } = prepCanvas(canvas, 120);
    const primary = cssVar("--accent-primary", "#225f8f");
    const warm = cssVar("--accent-warm", "#c25420");
    const lightBase = "#ece6dc";
    const darkInk = "#26323e";

    ctx.clearRect(0, 0, w, h);

    if (info.micro === "liquid") {
      const g = ctx.createRadialGradient(w * 0.4, h * 0.35, 10, w / 2, h / 2, w * 0.65);
      g.addColorStop(0, "#f5a55b");
      g.addColorStop(0.6, warm);
      g.addColorStop(1, "#6b260b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      return;
    }

    ctx.fillStyle = lightBase;
    ctx.fillRect(0, 0, w, h);

    // Deterministic polygons representing grains
    const centers = [
      [25, 25], [72, 20], [105, 38],
      [22, 68], [62, 60], [98, 86],
      [35, 104], [76, 105]
    ];

    function drawLamellae(cx, cy, radius, angle) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#dfd7ca";
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.6;
      for (let y = -radius; y <= radius; y += 4.2) {
        ctx.beginPath();
        ctx.moveTo(-radius, y);
        ctx.lineTo(radius, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (info.micro === "pearlite") {
      centers.forEach((pt, idx) => drawLamellae(pt[0], pt[1], 32, (idx * 0.9) % Math.PI));
    } else if (info.micro === "alpha_pearlite") {
      const pearliteCount = Math.max(1, Math.round((info.fracB / 100) * centers.length));
      // Draw grain boundaries first
      ctx.strokeStyle = "#7a746a";
      ctx.lineWidth = 1.1;
      centers.forEach((pt, idx) => {
        if (idx < pearliteCount) {
          drawLamellae(pt[0], pt[1], 24, idx * 0.8);
        }
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 25, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (info.micro === "pearlite_fe3c") {
      centers.forEach((pt, idx) => drawLamellae(pt[0], pt[1], 29, idx * 0.7));
      // Thick bright white cementite network at grain boundaries
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.2;
      centers.forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 26, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (info.micro === "gamma" || info.micro === "gamma_fe3c" || info.micro === "gamma_alpha") {
      ctx.fillStyle = info.micro === "gamma_alpha" ? "#dce5ee" : "#d3dfeb";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = info.micro === "gamma_fe3c" ? "#ffffff" : primary;
      ctx.lineWidth = info.micro === "gamma_fe3c" ? 3 : 1.4;
      centers.forEach((pt, idx) => {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3 + (idx % 2) * 0.25;
          const x = pt[0] + 24 * Math.cos(ang);
          const y = pt[1] + 24 * Math.sin(ang);
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
        // Annealing twin lines inside austenite grains
        ctx.save();
        ctx.strokeStyle = primary;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pt[0] - 12, pt[1] - 8);
        ctx.lineTo(pt[0] + 12, pt[1] + 6);
        ctx.stroke();
        ctx.restore();
      });
    } else if (info.micro === "liquid_gamma" || info.micro === "liquid_fe3c") {
      ctx.fillStyle = "#e5894b";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = info.micro === "liquid_gamma" ? "#d3dfeb" : "#f7f5f0";
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1;
      centers.slice(0, 5).forEach((pt, idx) => {
        ctx.save();
        ctx.translate(pt[0], pt[1]);
        ctx.rotate(idx * 0.7);
        if (info.micro === "liquid_gamma") {
          // Dendrite cross
          ctx.fillRect(-16, -4, 32, 8);
          ctx.fillRect(-4, -16, 8, 32);
        } else {
          // Cementite needle
          ctx.fillRect(-26, -2.5, 52, 5);
        }
        ctx.restore();
      });
    } else if (info.micro === "ledeburite") {
      ctx.fillStyle = "#f4f1ea";
      ctx.fillRect(0, 0, w, h);
      // Fine speckled eutectic matrix
      ctx.fillStyle = darkInk;
      for (let i = 0; i < 65; i++) {
        const x = ((i * 37) % 108) + 6;
        const y = ((i * 53) % 108) + 6;
        ctx.beginPath();
        ctx.ellipse(x, y, 4.5, 2.5, (i % 5) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Pure ferrite alpha
      ctx.strokeStyle = "#6c7682";
      ctx.lineWidth = 1.2;
      centers.forEach((pt, idx) => {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3 + idx * 0.2;
          const x = pt[0] + 25 * Math.cos(ang);
          const y = pt[1] + 25 * Math.sin(ang);
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. TTT Heat Treatment & Cooling Curve Diagram
     ------------------------------------------------------------------------ */
  function drawTTTDiagram(canvas, treatmentId) {
    const { ctx, w, h } = prepCanvas(canvas, 310);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const grid = cssVar("--canvas-grid", "rgba(0,0,0,0.08)");
    const axis = cssVar("--canvas-axis", "rgba(0,0,0,0.48)");
    const text = cssVar("--canvas-text", "#2b3540");
    const primary = cssVar("--accent-primary", "#225f8f");
    const teal = cssVar("--accent-teal", "#23826c");
    const warm = cssVar("--accent-warm", "#c25420");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 24, right: 20, bottom: 44, left: 54 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const minLogT = -1; // 0.1 s
    const maxLogT = 5;  // 10^5 s
    const minTemp = 0;
    const maxTemp = 840;

    const xOf = (sec) => pad.left + ((Math.log10(Math.max(0.1, sec)) - minLogT) / (maxLogT - minLogT)) * pw;
    const yOf = (temp) => pad.top + ph - ((temp - minTemp) / (maxTemp - minTemp)) * ph;

    // Grid
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let p = -1; p <= 5; p++) {
      const x = xOf(Math.pow(10, p));
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + ph);
      ctx.stroke();
    }
    for (let temp = 100; temp <= 800; temp += 100) {
      const y = yOf(temp);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
    }

    // Horizontal critical temperature lines (A1 = 727, Ms = 230, Mf = 80)
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    [727, 230, 80].forEach((temp) => {
      ctx.beginPath();
      ctx.moveTo(pad.left, yOf(temp));
      ctx.lineTo(pad.left + pw, yOf(temp));
      ctx.stroke();
    });
    ctx.restore();

    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = text;
    ctx.textAlign = "left";
    ctx.fillText("A1 (727°C)", pad.left + 6, yOf(727) - 5);
    ctx.fillText("Ms (230°C · マルテンサイト開始)", pad.left + 6, yOf(230) - 5);
    ctx.fillText("Mf (80°C)", pad.left + 6, yOf(80) - 5);

    // Classic Eutectoid C-Curves (Start & Finish)
    const startPts = [
      [5000, 710], [80, 680], [8, 635], [1.2, 550], [3.5, 460], [18, 370], [140, 290], [600, 240]
    ];
    const finishPts = [
      [55000, 705], [1200, 675], [80, 630], [10, 550], [40, 460], [260, 365], [2200, 285], [12000, 240]
    ];

    // Shaded transformation zone
    ctx.save();
    ctx.beginPath();
    startPts.forEach(([sec, temp], i) => {
      if (i === 0) ctx.moveTo(xOf(sec), yOf(temp));
      else ctx.lineTo(xOf(sec), yOf(temp));
    });
    for (let i = finishPts.length - 1; i >= 0; i--) {
      ctx.lineTo(xOf(finishPts[i][0]), yOf(finishPts[i][1]));
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(34, 95, 143, 0.12)";
    ctx.fill();

    // Draw Start & Finish curves
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    startPts.forEach(([sec, temp], i) => (i === 0 ? ctx.moveTo(xOf(sec), yOf(temp)) : ctx.lineTo(xOf(sec), yOf(temp))));
    ctx.stroke();

    ctx.strokeStyle = teal;
    ctx.beginPath();
    finishPts.forEach(([sec, temp], i) => (i === 0 ? ctx.moveTo(xOf(sec), yOf(temp)) : ctx.lineTo(xOf(sec), yOf(temp))));
    ctx.stroke();
    ctx.restore();

    // Region labels
    ctx.font = '600 10.5px "Noto Sans JP", sans-serif';
    ctx.fillStyle = text;
    ctx.textAlign = "center";
    ctx.fillText("A (過冷γ)", xOf(0.45), yOf(480));
    ctx.fillText("パーライト", xOf(800), yOf(610));
    ctx.fillText("ベイナイト", xOf(4000), yOf(380));
    ctx.fillStyle = warm;
    ctx.fillText("マルテンサイト域", xOf(45), yOf(155));

    // Selected cooling path
    const tr = DATA.HEAT_TREATMENTS[treatmentId] || DATA.HEAT_TREATMENTS.water;
    ctx.save();
    ctx.strokeStyle = tr.color;
    ctx.lineWidth = 3.2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    tr.curvePoints.forEach(([sec, temp], i) => {
      const x = xOf(sec);
      const y = yOf(temp);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Nodes along trajectory
    const last = tr.curvePoints[tr.curvePoints.length - 1];
    ctx.fillStyle = tr.color;
    ctx.beginPath();
    ctx.arc(xOf(last[0]), yOf(last[1]), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    // Axes
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top + ph);
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    const powLabels = ["0.1", "1", "10", "10²", "10³", "10⁴", "10⁵"];
    for (let p = -1; p <= 5; p++) {
      ctx.fillText(powLabels[p + 1], xOf(Math.pow(10, p)), pad.top + ph + 16);
    }
    ctx.fillText("時間 t (秒 · 対数スケール)", pad.left + pw / 2, h - 8);

    ctx.textAlign = "right";
    for (let temp = 0; temp <= 800; temp += 200) {
      ctx.fillText(`${temp}`, pad.left - 7, yOf(temp) + 4);
    }
    ctx.save();
    ctx.translate(14, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText("温度 T (°C)", 0, 0);
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     7. Hall-Petch Polycrystal Microstructure & S-N Fatigue Curve
     ------------------------------------------------------------------------ */
  function drawHallPetchGrain(canvas, grainUm) {
    const { ctx, w, h } = prepCanvas(canvas, 170);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const primary = cssVar("--accent-primary", "#225f8f");
    const warm = cssVar("--accent-warm", "#c25420");
    const text = cssVar("--canvas-text", "#2b3540");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Map grainUm (1 -> 200) to cell size on canvas (10px -> 54px)
    const t = Math.log10(grainUm) / Math.log10(200);
    const cell = 11 + t * 44;
    const cols = Math.ceil(w / cell) + 2;
    const rows = Math.ceil(h / cell) + 2;

    // Deterministic jittered Voronoi-like polygon grid
    const pts = [];
    for (let r = 0; r < rows; r++) {
      pts[r] = [];
      for (let c = 0; c < cols; c++) {
        const seed = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
        const jx = (seed - Math.floor(seed) - 0.5) * cell * 0.58;
        const seed2 = Math.sin(r * 269.5 + c * 183.3) * 43758.5453;
        const jy = (seed2 - Math.floor(seed2) - 0.5) * cell * 0.58;
        pts[r][c] = [c * cell + jx, r * cell + jy];
      }
    }

    ctx.strokeStyle = primary;
    ctx.lineWidth = 1.25;
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const shade = ((r * 7 + c * 13) % 5) * 0.03;
        ctx.fillStyle = `rgba(34, 95, 143, ${0.04 + shade})`;
        ctx.beginPath();
        ctx.moveTo(pts[r][c][0], pts[r][c][1]);
        ctx.lineTo(pts[r][c + 1][0], pts[r][c + 1][1]);
        ctx.lineTo(pts[r + 1][c + 1][0], pts[r + 1][c + 1][1]);
        ctx.lineTo(pts[r + 1][c][0], pts[r + 1][c][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Scale bar & grain info badge
    ctx.fillStyle = bg;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(10, h - 30, 175, 22);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = warm;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, h - 19);
    ctx.lineTo(54, h - 19);
    ctx.stroke();
    ctx.fillStyle = text;
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillText(`平均粒径 d = ${grainUm} μm`, 62, h - 15);
  }

  function drawSNCurve(canvas, appliedStress) {
    const { ctx, w, h } = prepCanvas(canvas, 235);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const grid = cssVar("--canvas-grid", "rgba(0,0,0,0.08)");
    const axis = cssVar("--canvas-axis", "rgba(0,0,0,0.48)");
    const text = cssVar("--canvas-text", "#2b3540");
    const primary = cssVar("--accent-primary", "#225f8f");
    const teal = cssVar("--accent-teal", "#23826c");
    const warm = cssVar("--accent-warm", "#c25420");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 22, right: 20, bottom: 42, left: 54 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const minLogN = 3; // 10^3
    const maxLogN = 8; // 10^8
    const maxS = 600;

    const xOf = (logN) => pad.left + ((logN - minLogN) / (maxLogN - minLogN)) * pw;
    const yOf = (s) => pad.top + ph - (s / maxS) * ph;

    // Grid
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let p = 3; p <= 8; p++) {
      ctx.beginPath();
      ctx.moveTo(xOf(p), pad.top);
      ctx.lineTo(xOf(p), pad.top + ph);
      ctx.stroke();
    }
    for (let s = 100; s <= 600; s += 100) {
      ctx.beginPath();
      ctx.moveTo(pad.left, yOf(s));
      ctx.lineTo(pad.left + pw, yOf(s));
      ctx.stroke();
    }

    // Steel S-N curve (knee at 10^6, endurance limit 260 MPa)
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(xOf(3), yOf(520));
    ctx.lineTo(xOf(6), yOf(260));
    ctx.lineTo(xOf(8), yOf(260));
    ctx.stroke();

    // Al alloy S-N curve (no knee, slopes continuously down)
    ctx.strokeStyle = teal;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xOf(3), yOf(310));
    ctx.lineTo(xOf(5), yOf(205));
    ctx.lineTo(xOf(7), yOf(125));
    ctx.lineTo(xOf(8), yOf(95));
    ctx.stroke();

    // Applied stress horizontal line
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = warm;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pad.left, yOf(appliedStress));
    ctx.lineTo(pad.left + pw, yOf(appliedStress));
    ctx.stroke();
    ctx.restore();

    // Labels
    ctx.font = '700 10.5px "Noto Sans JP", sans-serif';
    ctx.fillStyle = primary;
    ctx.textAlign = "right";
    ctx.fillText("炭素鋼（疲労限度 260 MPa）", xOf(7.95), yOf(272));

    ctx.fillStyle = teal;
    ctx.fillText("アルミ合金（疲労限度なし）", xOf(7.95), yOf(148));

    ctx.fillStyle = warm;
    ctx.textAlign = "left";
    ctx.fillText(`作用応力 ${appliedStress} MPa`, pad.left + 8, Math.max(pad.top + 14, yOf(appliedStress) - 6));

    // Axes
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top + ph);
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    for (let p = 3; p <= 8; p++) {
      ctx.fillText(`10^${p}`, xOf(p), pad.top + ph + 16);
    }
    ctx.fillText("破断繰り返し数 N (回 · 対数)", pad.left + pw / 2, h - 8);

    ctx.textAlign = "right";
    for (let s = 0; s <= 600; s += 150) {
      ctx.fillText(String(s), pad.left - 7, yOf(s) + 4);
    }
  }

  /* ------------------------------------------------------------------------
     8. Ashby Material Selection Chart (Log-Log Interactive)
     ------------------------------------------------------------------------ */
  const FAMILY_COLORS = {
    metals: "#225f8f",
    ceramics: "#c25420",
    polymers: "#23826c",
    composites: "#9c6b17",
    natural: "#597a33"
  };

  function drawAshbyChart(canvas, mode, familyFilter, selectedId, guideLevel) {
    const { ctx, w, h } = prepCanvas(canvas, 370);
    const bg = cssVar("--canvas-bg", "#faf8f4");
    const grid = cssVar("--canvas-grid", "rgba(0,0,0,0.08)");
    const axis = cssVar("--canvas-axis", "rgba(0,0,0,0.48)");
    const text = cssVar("--canvas-text", "#2b3540");
    const warm = cssVar("--accent-warm", "#c25420");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cfg =
      mode === "E_rho"
        ? {
            xMin: 0.3,
            xMax: 12,
            yMin: 0.5,
            yMax: 800,
            xLabel: "密度 ρ (Mg/m³ · g/cm³)",
            yLabel: "ヤング率 E (GPa)",
            xOfMat: (m) => m.rho,
            yOfMat: (m) => m.E,
            slope: 2, // E^(1/2)/rho = const => log(E) = 2*log(rho) + c
            guideLabel: "軽量梁の性能指数 E^(1/2) / ρ = 一定（左上が優秀）"
          }
        : mode === "sy_rho"
        ? {
            xMin: 0.3,
            xMax: 12,
            yMin: 15,
            yMax: 2000,
            xLabel: "密度 ρ (Mg/m³ · g/cm³)",
            yLabel: "降伏強さ / 強度 σ_y (MPa)",
            xOfMat: (m) => m.rho,
            yOfMat: (m) => m.sy,
            slope: 1, // sy/rho = const
            guideLabel: "比強度ガイドライン σ_y / ρ = 一定（左上が高比強度）"
          }
        : {
            xMin: 15,
            xMax: 2000,
            yMin: 0.4,
            yMax: 250,
            xLabel: "降伏強さ / 強度 σ_y (MPa)",
            yLabel: "破壊靭性 K_IC (MPa√m)",
            xOfMat: (m) => m.sy,
            yOfMat: (m) => m.kic,
            slope: 1, // K_IC / sy = const (Leak-before-break)
            guideLabel: "耐き裂設計ライン K_IC / σ_y = 一定（右上が強靭）"
          };

    const pad = { top: 28, right: 24, bottom: 46, left: 60 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const lxMin = Math.log10(cfg.xMin);
    const lxMax = Math.log10(cfg.xMax);
    const lyMin = Math.log10(cfg.yMin);
    const lyMax = Math.log10(cfg.yMax);

    const xOf = (v) => pad.left + ((Math.log10(v) - lxMin) / (lxMax - lxMin)) * pw;
    const yOf = (v) => pad.top + ph - ((Math.log10(v) - lyMin) / (lyMax - lyMin)) * ph;

    // Log grid ticks
    const xTickVals = mode === "kic_sy" ? [20, 50, 100, 200, 500, 1000] : [0.5, 1, 2, 5, 10];
    const yTickVals =
      mode === "E_rho"
        ? [1, 3, 10, 30, 100, 300]
        : mode === "sy_rho"
        ? [20, 50, 100, 200, 500, 1000]
        : [1, 3, 10, 30, 100];

    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    xTickVals.forEach((v) => {
      const x = xOf(v);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + ph);
      ctx.stroke();
    });
    yTickVals.forEach((v) => {
      const y = yOf(v);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
    });

    // Performance index guide line (controlled by guideLevel 0..100)
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, pw, ph);
    ctx.clip();

    const midX = (lxMin + lxMax) / 2;
    const shift = ((guideLevel - 50) / 50) * ((lyMax - lyMin) * 0.45);
    const midY = (lyMin + lyMax) / 2 + shift;
    const yAtLeft = midY + cfg.slope * (lxMin - midX);
    const yAtRight = midY + cfg.slope * (lxMax - midX);

    const gx1 = pad.left;
    const gy1 = pad.top + ph - ((yAtLeft - lyMin) / (lyMax - lyMin)) * ph;
    const gx2 = pad.left + pw;
    const gy2 = pad.top + ph - ((yAtRight - lyMin) / (lyMax - lyMin)) * ph;

    // Subtle highlight region above performance line
    ctx.beginPath();
    ctx.moveTo(gx1, gy1);
    ctx.lineTo(gx2, gy2);
    ctx.lineTo(gx2, pad.top);
    ctx.lineTo(gx1, pad.top);
    ctx.closePath();
    ctx.fillStyle = "rgba(35, 130, 108, 0.06)";
    ctx.fill();

    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = warm;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(gx1, gy1);
    ctx.lineTo(gx2, gy2);
    ctx.stroke();
    ctx.restore();

    // Guide label
    ctx.font = '600 10.5px "Noto Sans JP", sans-serif';
    ctx.fillStyle = warm;
    ctx.textAlign = "left";
    ctx.fillText(cfg.guideLabel, pad.left + 8, pad.top + 15);

    // Pass 1: Draw material bubbles & collect hit targets
    const hits = [];
    const labelQueue = [];
    DATA.ASHBY_MATERIALS.forEach((m) => {
      const visible = familyFilter === "all" || m.family === familyFilter;
      const mx = xOf(cfg.xOfMat(m));
      const my = yOf(cfg.yOfMat(m));
      const col = FAMILY_COLORS[m.family] || "#225f8f";
      const isSelected = m.id === selectedId;
      const r = isSelected ? 10.5 : 7.5;

      ctx.save();
      ctx.globalAlpha = visible ? (isSelected ? 1 : 0.85) : 0.16;

      // Bubble halo
      ctx.beginPath();
      ctx.arc(mx, my, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.globalAlpha = visible ? (isSelected ? 0.25 : 0.14) : 0.04;
      ctx.fill();

      // Core bubble
      ctx.globalAlpha = visible ? 0.95 : 0.18;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      if (isSelected) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(mx, my, r + 3, 0, Math.PI * 2);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      ctx.restore();

      if (visible) {
        hits.push({ id: m.id, x: mx, y: my, r: r + 8 });
        const shortName = m.name
          .replace("（炭素繊維複合材）", "")
          .replace("（ガラス繊維複合材）", "")
          .replace("（スーパーエンプラ）", "")
          .replace("（スギ・ヒノキ）", "")
          .replace("・低合金鋼", "")
          .replace("・黄銅", "")
          .replace("高密度ポリエチレン", "HDPE")
          .replace("ソーダライムガラス", "ガラス")
          .replace("構造用木材", "木材")
          .split("（")[0]
          .split(" (")[0];
        labelQueue.push({ m, mx, my, r, col, isSelected, shortName });
      }
    });

    // Pass 2: Place labels with bounding-box collision avoidance (selected first)
    labelQueue.sort((a, b) => (b.isSelected ? 1 : 0) - (a.isSelected ? 1 : 0));
    const placedBoxes = [];
    const lh = 13;

    function overlapsAny(box) {
      if (
        box.x1 < pad.left + 2 ||
        box.x2 > pad.left + pw - 2 ||
        box.y1 < pad.top + 18 ||
        box.y2 > pad.top + ph - 2
      ) {
        return true;
      }
      return placedBoxes.some(
        (b) => !(box.x2 + 3 < b.x1 || box.x1 - 3 > b.x2 || box.y2 + 2 < b.y1 || box.y1 - 2 > b.y2)
      );
    }

    labelQueue.forEach((item) => {
      ctx.save();
      ctx.font = `${item.isSelected ? "700" : "500"} 10.5px "Noto Sans JP", sans-serif`;
      const tw = ctx.measureText(item.shortName).width;
      const { mx, my, r } = item;

      // Candidate positions around bubble
      const candidates = [
        { dx: r + 5, dy: 4, align: "left", shifted: false },
        { dx: -(r + 5), dy: 4, align: "right", shifted: false },
        { dx: 0, dy: -(r + 6), align: "center", shifted: false },
        { dx: 0, dy: r + 13, align: "center", shifted: false },
        { dx: r + 8, dy: -11, align: "left", shifted: true },
        { dx: -(r + 8), dy: -11, align: "right", shifted: true },
        { dx: r + 8, dy: 16, align: "left", shifted: true },
        { dx: -(r + 8), dy: 16, align: "right", shifted: true },
        { dx: 0, dy: -(r + 20), align: "center", shifted: true },
        { dx: 0, dy: r + 26, align: "center", shifted: true }
      ];

      let chosen = candidates[0];
      let chosenBox = null;
      for (const c of candidates) {
        const tx = mx + c.dx;
        const ty = my + c.dy;
        const x1 = c.align === "left" ? tx : c.align === "right" ? tx - tw : tx - tw / 2;
        const box = { x1, x2: x1 + tw, y1: ty - lh + 2, y2: ty + 2 };
        if (!overlapsAny(box)) {
          chosen = c;
          chosenBox = box;
          break;
        }
      }

      const tx = mx + chosen.dx;
      const ty = my + chosen.dy;
      if (!chosenBox) {
        const x1 = chosen.align === "left" ? tx : chosen.align === "right" ? tx - tw : tx - tw / 2;
        chosenBox = { x1, x2: x1 + tw, y1: ty - lh + 2, y2: ty + 2 };
      }
      placedBoxes.push(chosenBox);

      if (chosen.shifted) {
        ctx.strokeStyle = item.col;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo((chosenBox.x1 + chosenBox.x2) / 2, (chosenBox.y1 + chosenBox.y2) / 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Subtle text halo for legibility over grid/bubbles
      ctx.textAlign = chosen.align;
      ctx.lineWidth = 3;
      ctx.strokeStyle = bg;
      ctx.lineJoin = "round";
      ctx.strokeText(item.shortName, tx, ty);
      ctx.fillStyle = item.isSelected ? item.col : text;
      ctx.fillText(item.shortName, tx, ty);
      ctx.restore();
    });

    // Axes
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + ph);
    ctx.lineTo(pad.left + pw, pad.top + ph);
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    xTickVals.forEach((v) => {
      ctx.fillText(String(v), xOf(v), pad.top + ph + 16);
    });
    ctx.fillText(cfg.xLabel, pad.left + pw / 2, h - 8);

    ctx.textAlign = "right";
    yTickVals.forEach((v) => {
      ctx.fillText(String(v), pad.left - 8, yOf(v) + 4);
    });
    ctx.save();
    ctx.translate(15, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText(cfg.yLabel, 0, 0);
    ctx.restore();

    return hits;
  }

  return {
    drawCrystalLattice3D,
    drawXrdPattern,
    drawDiffusionProfile,
    evalStressStrain,
    computeToughnessMJ,
    drawTensileChart,
    drawTensileSpecimen,
    evaluateFeCPhase,
    drawFeCPhaseDiagram,
    drawMicrostructure,
    drawTTTDiagram,
    drawHallPetchGrain,
    drawSNCurve,
    drawAshbyChart
  };
})();
