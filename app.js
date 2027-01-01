(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const themeToggle = document.getElementById("theme-toggle");
  const themeColorMeta = document.getElementById("theme-color-meta");
  const viewerPosterImg = document.getElementById("viewer-poster-img");

  const PALETTE = {
    light: {
      bg: "#ffffff",
      outline: "#1a1a1a",
      fat10: "#8B8F98",
      mad2: "#D9DBE0",
      lit: "#2457D6",
      md: "#D92D20",
      dim: "#E5E7EB",
    },
    dark: {
      bg: "#0C0C0D",
      outline: "#000000",
      fat10: "#C3C8D1",
      mad2: "#7B818D",
      lit: "#2457D6",
      md: "#D92D20",
      dim: "#252830",
    },
  };

  const REPLAY_STEPS = [
    {
      text: "Searches PubMed and finds the paper that reported FAT10 binding MAD2.",
      mode: "none",
      focus: null,
    },
    {
      text: "Reads the published site: FAT10's first ubiquitin-like domain, residues 6–81.",
      mode: "lit",
      focus: null,
    },
    {
      text: "Loads the simulation: 15 FAT10 residues touch MAD2 during 100 ns.",
      mode: "md",
      focus: null,
    },
    {
      text: "Checks all 15 against UniProt. The six persistent contacts, 160–165, fall outside the published site.",
      mode: "md",
      focus: [160, 161, 162, 163, 164, 165],
    },
    {
      text: "Stages a debate: one advocate for the structure, one for the literature. The judge names no winner.",
      mode: "both",
      focus: null,
    },
    {
      text: "Reports the conflict with low confidence (0.3) and recommends an experiment. 22.1 s, $0.0021.",
      mode: "both",
      focus: null,
    },
  ];

  const ICD_EXAMPLES = [
    {
      diagnosis: "SEPSIS;PNEUMONIA;TELEMETRY",
      status: "needs review",
      rows: [
        { quote: '"SEPSIS"', icd9: "995.91", title: "Sepsis", icd10: "A41.9" },
        { quote: '"PNEUMONIA"', icd9: "486", title: "Pneumonia, organism unspecified", icd10: "J18.9" },
      ],
      note: "Both codes match the text, but the rules do not allow 995.91 to come first, so a person checks it.",
    },
    {
      diagnosis: "PNEUMONIA/HYPOGLCEMIA/SYNCOPE",
      status: "needs review",
      rows: [
        { quote: '"PNEUMONIA"', icd9: "486", title: "Pneumonia, organism unspecified", icd10: "J18.9" },
        { quote: '"HYPOGLCEMIA"', icd9: "251.2", title: "Hypoglycemia, unspecified", icd10: "E16.2" },
        { quote: '"SYNCOPE"', icd9: "780.2", title: "Syncope and collapse", icd10: "R55" },
      ],
    },
    {
      diagnosis: "VF ARREST",
      status: "high confidence",
      rows: [
        { quote: '"VF"', icd9: "427.41", title: "Ventricular fibrillation", icd10: "I49.01" },
        { quote: '"ARREST"', icd9: "427.5", title: "Cardiac arrest", icd10: "I46.9" },
      ],
    },
    {
      diagnosis: "UROSEPSIS",
      status: "needs review",
      rows: [],
      empty: "No code fits. Sent to a person.",
    },
  ];

  const DEFAULT_STATUS_HTML =
    '<span class="hero-status-inner">Published NMR work puts the binding site on the <span class="text-lit">blue domain</span>. The AlphaFold 3 model, simulated for 100 ns, keeps it on the <span class="text-md">red tail</span>. Click any residue to look closer.</span>';

  function isDarkTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function getPalette() {
    return isDarkTheme() ? PALETTE.dark : PALETTE.light;
  }

  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", next === "dark" ? "#0c0c0d" : "#ffffff");
    }
    if (themeToggle) {
      themeToggle.textContent = next === "dark" ? "Light" : "Dark";
      themeToggle.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
    }
    if (viewerPosterImg) {
      viewerPosterImg.src = next === "dark" ? "assets/hero-protein-dark.webp" : "assets/hero-protein-light.webp";
    }
    if (typeof updateStripVisuals === "function" && orderedResidues.length) {
      updateStripVisuals(replayStepIndex >= 0 ? REPLAY_STEPS[replayStepIndex].mode : filterMode);
    }
    if (viewer && metaData) {
      applyProteinStyles(
        replayStepIndex >= 0 ? REPLAY_STEPS[replayStepIndex].mode : filterMode,
        replayStepIndex >= 0 ? REPLAY_STEPS[replayStepIndex].focus : null
      );
    }
  }

  function setupThemeToggle() {
    applyTheme("light");
    if (!themeToggle) return;
    themeToggle.addEventListener("click", () => {
      applyTheme(isDarkTheme() ? "light" : "dark");
    });
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function blendHex(hexA, hexB, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    const r = Math.round(r1 + (r2 - r1) * clamped);
    const g = Math.round(g1 + (g2 - g1) * clamped);
    const b = Math.round(b1 + (b2 - b1) * clamped);
    return (
      "#" +
      [r, g, b]
        .map((v) => v.toString(16).padStart(2, "0"))
        .join("")
    );
  }

  function displayResi(protein, rawResi) {
    return protein === "MAD2" ? rawResi - 165 : rawResi;
  }

  function residueLabel(r) {
    return `${r.protein} ${r.code}${displayResi(r.protein, r.resi)}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* =========================================================
     1. HERO 3D PROTEIN VIEWER + FULL-WIDTH EVIDENCE STRIP
     ========================================================= */
  let viewer = null;
  let metaData = null;
  let residueByRaw = new Map();
  let orderedResidues = [];
  let cellByRaw = new Map();

  let filterMode = "both"; // "both" | "lit" | "md"
  let selectedRawResi = null;
  let hoveredRawResi = null;

  let replayTimer = null;
  let replayStepIndex = -1;

  // Oscillation state
  let swayRaf = null;
  let swayStopped = false;
  let swayInView = true;
  let swayStartMs = 0;
  let swayLastAngle = 0;
  const SWAY_MAX_DEG = 12;
  const SWAY_PERIOD_MS = 14000;
  const SWAY_TIMEOUT_MS = 40000;

  const statusEl = document.getElementById("hero-status-text");
  const filterLitBtn = document.getElementById("filter-lit");
  const filterMdBtn = document.getElementById("filter-md");
  const replayBtn = document.getElementById("replay-btn");
  const seqFocusEl = document.getElementById("sequence-focus");
  const stageEl = document.getElementById("viewer-stage");
  const viewerEl = document.getElementById("protein-viewer");

  function stopSway(permanent) {
    if (swayRaf !== null) {
      cancelAnimationFrame(swayRaf);
      swayRaf = null;
    }
    if (permanent) {
      swayStopped = true;
    }
  }

  function startSway() {
    if (swayStopped || !viewer || !swayInView || prefersReducedMotion.matches) {
      return;
    }
    if (swayRaf !== null) return;
    if (!swayStartMs) {
      swayStartMs = performance.now();
    }

    const tick = (now) => {
      if (swayStopped || !swayInView || !viewer) {
        swayRaf = null;
        return;
      }
      const elapsed = now - swayStartMs;
      if (elapsed >= SWAY_TIMEOUT_MS) {
        stopSway(true);
        return;
      }
      const angle = SWAY_MAX_DEG * Math.sin((elapsed / SWAY_PERIOD_MS) * Math.PI * 2);
      const delta = angle - swayLastAngle;
      swayLastAngle = angle;
      viewer.rotate(delta, "y");
      viewer.render();
      swayRaf = requestAnimationFrame(tick);
    };

    swayRaf = requestAnimationFrame(tick);
  }

  function setInitialCamera() {
    if (!viewer) return;
    viewer.zoomTo();
    const [x, y, z] = viewer.getView();
    viewer.setView([x, y, z, 0, -0.6551, -0.3034, -0.332, 0.6071]);
    viewer.zoomTo();
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    const zoom = Math.min(1.7, 1.13 * w / h);
    viewer.zoom(zoom);
    viewer.translate(0.046 * zoom * h, 0);
    swayLastAngle = 0;
  }

  function residueColor(r, mode, palette) {
    if (r.protein === "MAD2") {
      return palette.mad2;
    }
    if (mode === "none") {
      return palette.fat10;
    }
    if (mode === "lit") {
      return r.inLit ? palette.lit : palette.fat10;
    }
    if (mode === "md") {
      return r.md > 0 ? blendHex(palette.fat10, palette.md, r.md) : palette.fat10;
    }
    // mode === "both"
    if (r.inLit) {
      return palette.lit;
    }
    if (r.md > 0) {
      return blendHex(palette.fat10, palette.md, r.md);
    }
    return palette.fat10;
  }

  function applyProteinStyles(activeMode = filterMode, replayFocus = null) {
    if (!viewer || !metaData) return;
    const p = getPalette();

    viewer.setBackgroundColor(p.bg, 1);
    viewer.setViewStyle({ style: "outline", color: p.outline, width: 0.05 });
    viewer.removeAllLabels();

    // Base cartoons
    viewer.setStyle(
      { resi: rangeList(1, 165) },
      { cartoon: { style: "oval", arrows: true, thickness: 0.4, color: p.fat10 } }
    );
    viewer.setStyle(
      { resi: rangeList(166, 370) },
      { cartoon: { style: "oval", arrows: true, thickness: 0.4, color: p.mad2 } }
    );

    const showLit = activeMode === "both" || activeMode === "lit";
    const showMd = activeMode === "both" || activeMode === "md";

    if (showLit) {
      viewer.setStyle(
        { resi: rangeList(6, 81) },
        { cartoon: { style: "oval", arrows: true, thickness: 0.4, color: p.lit } }
      );
    }

    if (showMd) {
      for (const r of orderedResidues) {
        if (r.protein !== "FAT10" || r.md <= 0) continue;
        if (activeMode === "both" && r.inLit) continue;
        const c = blendHex(p.fat10, p.md, r.md);
        const isTail = r.resi >= 160 && r.resi <= 165;
        const styleSpec = {
          cartoon: { style: "oval", arrows: true, thickness: 0.4, color: c },
        };
        if (isTail) {
          styleSpec.stick = { radius: 0.14, color: c };
        }
        viewer.setStyle({ resi: r.resi }, styleSpec);
      }
    }

    if (replayFocus && replayFocus.length > 0) {
      for (const raw of replayFocus) {
        const r = residueByRaw.get(raw);
        if (!r) continue;
        const c = blendHex(p.fat10, p.md, r.md);
        viewer.setStyle(
          { resi: raw },
          {
            cartoon: { style: "oval", arrows: true, thickness: 0.4, color: c },
            stick: { radius: 0.2, color: c },
          }
        );
      }
    }

    // Highlight selected or hovered residue
    const activeRaw = selectedRawResi !== null ? selectedRawResi : hoveredRawResi;
    if (activeRaw !== null) {
      const r = residueByRaw.get(activeRaw);
      if (r) {
        const c = residueColor(r, activeMode, p);
        viewer.addStyle(
          { resi: activeRaw },
          { stick: { radius: 0.22, color: c } }
        );
        const atoms = viewer.selectedAtoms({ resi: activeRaw, atom: "CA" });
        if (atoms && atoms.length > 0) {
          const a = atoms[0];
          viewer.addLabel(residueLabel(r), {
            position: { x: a.x, y: a.y, z: a.z },
            backgroundColor: isDarkTheme() ? "rgba(12,12,13,0.88)" : "rgba(255,255,255,0.92)",
            fontColor: isDarkTheme() ? "#f3f4f6" : "#111317",
            fontSize: 12,
            borderColor: isDarkTheme() ? "#343844" : "#d0d5dd",
            borderThickness: 1,
            inFront: true,
          });
        }
      }
    }

    viewer.render();
  }

  function rangeList(start, end) {
    const out = [];
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }

  function updateStripVisuals(activeMode = filterMode) {
    const p = getPalette();
    const showMd = activeMode === "both" || activeMode === "md";

    for (const r of orderedResidues) {
      const cell = cellByRaw.get(r.resi);
      if (!cell) continue;
      const tick = cell.querySelector(".res-tick");
      const bar = cell.querySelector(".res-bar");
      tick.style.background = residueColor(r, activeMode, p);
      if (bar) {
        bar.style.opacity = showMd ? "1" : "0.14";
      }
      cell.classList.toggle("is-selected", r.resi === selectedRawResi);
      cell.classList.toggle("is-hovered", r.resi === hoveredRawResi);
    }

    if (filterLitBtn && filterMdBtn) {
      filterLitBtn.setAttribute("aria-pressed", String(filterMode === "lit"));
      filterMdBtn.setAttribute("aria-pressed", String(filterMode === "md"));
      filterLitBtn.classList.toggle("is-dimmed", filterMode === "md");
      filterMdBtn.classList.toggle("is-dimmed", filterMode === "lit");
    }

    if (seqFocusEl) {
      if (selectedRawResi !== null) {
        seqFocusEl.setAttribute("aria-activedescendant", `res-${selectedRawResi}`);
      } else {
        seqFocusEl.setAttribute("aria-activedescendant", "");
      }
    }
  }

  function formatResidueStatus(r) {
    const num = displayResi(r.protein, r.resi);
    const head = `<strong>${r.protein} ${r.code}${num}</strong> (${r.resn})`;

    if (r.protein === "MAD2") {
      // MD contacts were only computed on the FAT10 side: show ONLY opposite-protein neighbors, never 0%
      if (r.neighbors && r.neighbors.length > 0) {
        const list = r.neighbors
          .slice(0, 4)
          .map((n) => `${n.code}${displayResi(n.protein, n.resi)} (${n.dist.toFixed(1)} &Aring;)`)
          .join(", ");
        return `<span class="hero-status-inner">${head} &mdash; Nearby FAT10 residues: ${list}. <button type="button" class="status-reset" id="status-reset">Reset</button></span>`;
      }
      return `<span class="hero-status-inner">${head} &mdash; No FAT10 residues within 12 &Aring; in the simulated complex. <button type="button" class="status-reset" id="status-reset">Reset</button></span>`;
    }

    // FAT10 residue
    const parts = [];
    if (r.inLit) {
      parts.push('<span class="text-lit">in published site (6&ndash;81)</span>');
    } else {
      parts.push("outside published site (6&ndash;81)");
    }

    if (r.md > 0) {
      const pct = Math.round(r.md * 100);
      parts.push(`<span class="text-md">${pct}% MD contact</span>`);
    } else {
      parts.push("no MD contact");
    }

    if (r.neighbors && r.neighbors.length > 0) {
      const list = r.neighbors
        .slice(0, 3)
        .map((n) => `${n.code}${displayResi(n.protein, n.resi)} (${n.dist.toFixed(1)} &Aring;)`)
        .join(", ");
      parts.push(`near MAD2 ${list}`);
    }

    return `<span class="hero-status-inner">${head} &mdash; ${parts.join(" &middot; ")}. <button type="button" class="status-reset" id="status-reset">Reset</button></span>`;
  }

  function updateStatusBar() {
    if (!statusEl) return;
    if (replayStepIndex >= 0 && replayStepIndex < REPLAY_STEPS.length) {
      const step = REPLAY_STEPS[replayStepIndex];
      statusEl.innerHTML = `<span class="hero-status-inner"><span class="status-step">${replayStepIndex + 1}/6</span> ${escapeHtml(step.text)}</span>`;
      return;
    }
    if (selectedRawResi !== null) {
      const r = residueByRaw.get(selectedRawResi);
      if (r) {
        statusEl.innerHTML = formatResidueStatus(r);
        const resetBtn = document.getElementById("status-reset");
        if (resetBtn) {
          resetBtn.addEventListener("click", () => {
            selectedRawResi = null;
            updateStripVisuals();
            applyProteinStyles();
            updateStatusBar();
          });
        }
        return;
      }
    }
    statusEl.innerHTML = DEFAULT_STATUS_HTML;
  }

  function selectResidue(rawResi) {
    stopSway(true);
    if (replayTimer !== null) {
      stopReplay(false);
    }
    selectedRawResi = rawResi;
    updateStripVisuals();
    applyProteinStyles();
    updateStatusBar();
  }

  function hoverResidue(rawResi) {
    if (hoveredRawResi === rawResi) return;
    hoveredRawResi = rawResi;
    updateStripVisuals(replayStepIndex >= 0 ? REPLAY_STEPS[replayStepIndex].mode : filterMode);
    if (replayStepIndex < 0) {
      applyProteinStyles();
    }
  }

  function buildSequenceStrip() {
    const fat10Container = document.getElementById("fat10-cells");
    const mad2Container = document.getElementById("mad2-cells");
    if (!fat10Container || !mad2Container || !metaData) return;

    fat10Container.innerHTML = "";
    mad2Container.innerHTML = "";
    cellByRaw.clear();

    for (const r of orderedResidues) {
      const cell = document.createElement("div");
      cell.className = "res-cell";
      cell.id = `res-${r.resi}`;
      cell.setAttribute("role", "option");
      cell.setAttribute("aria-selected", "false");
      cell.dataset.resi = String(r.resi);
      cell.title =
        r.protein === "MAD2"
          ? `MAD2 ${r.code}${displayResi("MAD2", r.resi)}`
          : `FAT10 ${r.code}${r.resi}${r.md > 0 ? ` · ${Math.round(r.md * 100)}% MD contact` : ""}`;

      const barWrap = document.createElement("div");
      barWrap.className = "res-bar-wrap";
      if (r.protein === "FAT10" && r.md > 0) {
        const bar = document.createElement("div");
        bar.className = "res-bar";
        bar.style.height = `${Math.max(8, Math.round(r.md * 100))}%`;
        barWrap.appendChild(bar);
      }

      const tick = document.createElement("div");
      tick.className = "res-tick";

      cell.appendChild(barWrap);
      cell.appendChild(tick);

      cell.addEventListener("mouseenter", () => hoverResidue(r.resi));
      cell.addEventListener("mouseleave", () => hoverResidue(null));
      cell.addEventListener("click", () => selectResidue(r.resi));

      cellByRaw.set(r.resi, cell);
      if (r.protein === "FAT10") {
        fat10Container.appendChild(cell);
      } else {
        mad2Container.appendChild(cell);
      }
    }

    updateStripVisuals();
  }

  function setupStripInteractions() {
    if (filterLitBtn) {
      filterLitBtn.addEventListener("click", () => {
        stopSway(true);
        if (replayTimer !== null) stopReplay(false);
        filterMode = filterMode === "lit" ? "both" : "lit";
        updateStripVisuals();
        applyProteinStyles();
      });
    }

    if (filterMdBtn) {
      filterMdBtn.addEventListener("click", () => {
        stopSway(true);
        if (replayTimer !== null) stopReplay(false);
        filterMode = filterMode === "md" ? "both" : "md";
        updateStripVisuals();
        applyProteinStyles();
      });
    }

    if (seqFocusEl) {
      seqFocusEl.addEventListener("keydown", (e) => {
        if (!orderedResidues.length) return;
        const currentIdx =
          selectedRawResi !== null
            ? orderedResidues.findIndex((r) => r.resi === selectedRawResi)
            : -1;

        if (e.key === "ArrowRight") {
          e.preventDefault();
          const nextIdx = currentIdx < 0 ? 0 : Math.min(orderedResidues.length - 1, currentIdx + 1);
          selectResidue(orderedResidues[nextIdx].resi);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          const prevIdx = currentIdx <= 0 ? 0 : currentIdx - 1;
          selectResidue(orderedResidues[prevIdx].resi);
        } else if (e.key === "Home") {
          e.preventDefault();
          selectResidue(orderedResidues[0].resi);
        } else if (e.key === "End") {
          e.preventDefault();
          selectResidue(orderedResidues[orderedResidues.length - 1].resi);
        } else if (e.key === "Escape") {
          e.preventDefault();
          selectedRawResi = null;
          updateStripVisuals();
          applyProteinStyles();
          updateStatusBar();
        }
      });
    }
  }

  function stopReplay(restoreDefault = true) {
    if (replayTimer !== null) {
      clearTimeout(replayTimer);
      replayTimer = null;
    }
    replayStepIndex = -1;
    if (replayBtn) {
      replayBtn.textContent = "Replay the agent’s run";
    }
    if (restoreDefault) {
      updateStripVisuals(filterMode);
      applyProteinStyles(filterMode, null);
      updateStatusBar();
    }
  }

  function runReplayStep(idx) {
    if (idx >= REPLAY_STEPS.length) {
      stopReplay(true);
      return;
    }
    replayStepIndex = idx;
    const step = REPLAY_STEPS[idx];
    if (replayBtn) {
      replayBtn.textContent = "Stop replay";
    }
    updateStripVisuals(step.mode);
    applyProteinStyles(step.mode, step.focus);
    updateStatusBar();

    replayTimer = setTimeout(() => {
      runReplayStep(idx + 1);
    }, idx === REPLAY_STEPS.length - 1 ? 4200 : 3200);
  }

  function setupReplayButton() {
    if (!replayBtn) return;
    replayBtn.addEventListener("click", () => {
      stopSway(true);
      if (replayTimer !== null) {
        stopReplay(true);
        return;
      }
      selectedRawResi = null;
      runReplayStep(0);
    });
  }

  async function initHeroProtein() {
    try {
      const [metaRes, pdbRes] = await Promise.all([
        fetch("data/protein_meta.json"),
        fetch("data/complex_protein_noH.pdb"),
      ]);
      metaData = await metaRes.json();
      const pdbText = await pdbRes.text();

      orderedResidues = metaData.residues;
      for (const r of orderedResidues) {
        residueByRaw.set(r.resi, r);
      }

      buildSequenceStrip();
      setupStripInteractions();
      setupReplayButton();

      if (!viewerEl || typeof window.$3Dmol === "undefined") {
        return;
      }

      const p = getPalette();
      viewer = window.$3Dmol.createViewer(viewerEl, {
        backgroundColor: p.bg,
        antialias: true,
        cartoonQuality: 10,
      });

      viewer.addModel(pdbText, "pdb");
      applyProteinStyles("both", null);
      setInitialCamera();

      viewer.setClickable({}, true, (atom) => {
        if (!atom || typeof atom.resi !== "number") return;
        if (residueByRaw.has(atom.resi)) {
          selectResidue(atom.resi);
        }
      });

      viewer.render();
      if (stageEl) {
        stageEl.classList.add("is-ready");
      }

      viewerEl.addEventListener("wheel", (e) => {
        if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
      }, { capture: true, passive: true });
      let touchX = null;
      viewerEl.addEventListener("touchstart", (e) => {
        if (e.touches.length !== 1) { touchX = null; return; }
        touchX = e.touches[0].clientX;
        e.stopPropagation();
      }, { capture: true, passive: true });
      viewerEl.addEventListener("touchmove", (e) => {
        if (touchX === null || e.touches.length !== 1) return;
        e.stopPropagation();
        stopSway(true);
        const x = e.touches[0].clientX;
        viewer.rotate((x - touchX) * 0.6, "y");
        touchX = x;
        viewer.render();
      }, { capture: true, passive: true });
      viewerEl.addEventListener("touchend", (e) => {
        if (touchX === null) return;
        touchX = null;
        e.stopPropagation();
      }, { capture: true, passive: true });

      // Stop sway on any user pointer/wheel interaction
      ["pointerdown", "mousedown", "touchstart", "wheel"].forEach((evt) => {
        viewerEl.addEventListener(evt, () => stopSway(true), { passive: true });
      });

      // Pause/stop sway when scrolled out of viewport
      if ("IntersectionObserver" in window && stageEl) {
        const io = new IntersectionObserver(
          (entries) => {
            const visible = entries[0]?.isIntersecting ?? false;
            swayInView = visible;
            if (!visible) {
              stopSway(false);
            } else if (!swayStopped) {
              startSway();
            }
          },
          { threshold: 0.15 }
        );
        io.observe(stageEl);
      }

      startSway();

      let resizeTimer = null;
      let lastStageWidth = stageEl ? stageEl.clientWidth : 0;
      window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          if (viewer) {
            viewer.resize();
            const nextWidth = stageEl ? stageEl.clientWidth : lastStageWidth;
            if (nextWidth !== lastStageWidth) {
              lastStageWidth = nextWidth;
              setInitialCamera();
            }
            viewer.render();
          }
        }, 120);
      });
    } catch (err) {
      console.error("Failed to initialize protein viewer:", err);
    }
  }

  /* =========================================================
     2. PROJECT 1: COPY CLI COMMAND
     ========================================================= */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    }
  }

  function initCopyUvx() {
    const btn = document.getElementById("copy-uvx");
    const cmd = document.getElementById("uvx-cmd");
    const status = document.getElementById("copy-uvx-status");
    if (!btn || !cmd) return;

    btn.addEventListener("click", async () => {
      await copyText(cmd.textContent.trim());
      if (status) status.textContent = "Copied";
      setTimeout(() => {
        if (status) status.textContent = "";
      }, 1800);
    });
  }

  /* mailto: does nothing on computers without a mail app, so a click also
     copies the address and says so. The mail app still opens where there is one. */
  function initEmailLinks() {
    document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
      const address = link.getAttribute("href").slice("mailto:".length);
      const status = document.createElement("span");
      status.className = "email-feedback";
      status.setAttribute("role", "status");
      link.after(status);
      link.parentElement.classList.add("has-email-feedback");
      let timer;
      link.addEventListener("click", async () => {
        const ok = await copyText(address);
        status.textContent = ok ? `Copied ${address}` : address;
        clearTimeout(timer);
        timer = setTimeout(() => {
          status.textContent = "";
        }, 4000);
      });
    });
  }

  /* =========================================================
     3. PROJECT 2: INTERACTIVE ICD-9 EXAMPLES (MAIN OUTPUTS)
     ========================================================= */
  function initIcdDemo() {
    const tabs = Array.from(document.querySelectorAll(".icd-tab"));
    const panel = document.getElementById("icd-panel");
    if (!tabs.length || !panel) return;

    function render(index) {
      const ex = ICD_EXAMPLES[index] || ICD_EXAMPLES[0];
      const statusClass =
        ex.status === "high confidence" ? "icd-status--high" : "icd-status--review";

      const rows = (ex.rows || [])
        .map(
          (row) => `
          <tr>
            <td class="code-cell col-quote">${escapeHtml(row.quote)}</td>
            <td class="code-cell">${escapeHtml(row.icd9)}</td>
            <td><span class="icd-quote-inline">${escapeHtml(row.quote)}</span>${escapeHtml(row.title)}</td>
            <td class="code-cell">${escapeHtml(row.icd10)}</td>
          </tr>`
        )
        .join("");

      const body = ex.empty
        ? `<p class="icd-empty">${escapeHtml(ex.empty)}</p>`
        : `<table class="icd-table">
          <thead>
            <tr>
              <th class="col-quote">From the text</th>
              <th>ICD-9</th>
              <th>Description</th>
              <th class="col-icd10">ICD-10-CM</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>`;

      const note = ex.note
        ? `<p class="icd-note">${escapeHtml(ex.note)}</p>`
        : "";

      panel.innerHTML = `
        <div class="icd-meta">
          <span class="icd-status ${statusClass}">${escapeHtml(ex.status)}</span>
        </div>
        ${body}
        ${note}
      `;

      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        render(Number(tab.dataset.icdIndex || 0));
      });
    });

    render(0);
  }

  /* =========================================================
     4. PROJECT 3: RNA-SEQ 24.7x RACE BARS (PLAY ONCE ON VIEW)
     ========================================================= */
  function initRnaSeqRace() {
    const container = document.getElementById("rnaseq-visual");
    if (!container) return;
    const fills = Array.from(container.querySelectorAll(".race-fill"));

    const trigger = () => {
      fills.forEach((el) => {
        el.style.width = el.dataset.targetWidth || "0%";
      });
    };

    if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
      trigger();
      return;
    }

    let played = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (played) return;
        if (entries[0]?.isIntersecting) {
          played = true;
          requestAnimationFrame(trigger);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(container);
  }

  /* =========================================================
     5. PROJECT 4: DLBCL 1,001 DOTS (77 x 13)
     ========================================================= */
  function initCohortGrid() {
    const svg = document.getElementById("cohort-grid");
    if (!svg) return;

    const cols = 77;
    const rows = 13;
    const step = 8;
    const radius = 2.6;
    const offsetX = 4;
    const offsetY = 5;

    const frag = document.createDocumentFragment();
    const ns = "http://www.w3.org/2000/svg";

    // Fill column-by-column so cohorts read cleanly left-to-right
    let idx = 0;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const dot = document.createElementNS(ns, "circle");
        dot.setAttribute("cx", String(offsetX + c * step));
        dot.setAttribute("cy", String(offsetY + r * step));
        dot.setAttribute("r", String(radius));
        let cls = "cohort-dot--miss";
        if (idx < 75) {
          cls = "cohort-dot--fish";
        } else if (idx < 523) {
          cls = "cohort-dot--clin";
        }
        dot.setAttribute("class", cls);
        frag.appendChild(dot);
        idx++;
      }
    }
    svg.appendChild(frag);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupThemeToggle();
    initCopyUvx();
    initEmailLinks();
    initIcdDemo();
    initRnaSeqRace();
    initCohortGrid();
    initHeroProtein();
  });
})();
