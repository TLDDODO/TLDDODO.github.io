(function () {
  "use strict";

  var THEME_KEY = "yc-theme";
  var EMAIL = "e1546946@u.nus.edu";
  var INSTALL = "pip install interface-adjudicator";

  var BIBTEX = {
    "jafc-probiotics": document.querySelector("#bibtex-jafc-probiotics code").textContent,
    "foods-rpa": document.querySelector("#bibtex-foods-rpa code").textContent,
    "lwt-buns": document.querySelector("#bibtex-lwt-buns code").textContent
  };

  var REPLAY_STEPS = [
    {
      title: "1/6 · search_literature",
      desc: "PubMed live search (PMID 10200259) retrieves primary FAT10–MAD2 interaction literature.",
      mode: "overview",
      zoom: "all",
      select: null
    },
    {
      title: "2/6 · get_expected_interface_region",
      desc: "Literature and NMR evidence expects the FAT10 UBL1 domain (residues 6–81, Cited) to mediate binding.",
      mode: "literature",
      zoom: "lit",
      select: null
    },
    {
      title: "3/6 · 100 ns MD + PDBe (O15205)",
      desc: "15 MD contact fractions loaded (Live) with 4 PDBe entries (Cited; no binary FAT10–MAD2 complex structure).",
      mode: "md",
      zoom: "md",
      select: null
    },
    {
      title: "4/6 · validate_residues & map_residues",
      desc: "15/15 residues matched UniProt O15205 (0 mismatches); all 6 persistent contacts (C160–G165) lie outside 6–81.",
      mode: "both",
      zoom: "all",
      select: null
    },
    {
      title: "5/6 · Adversarial debate & Judge",
      desc: "MD/structure vs Literature/NMR advocates debate; Judge declares no winner, notes the G164/G165 Gly-Gly tail and isolated-domain NMR 2MBE, and recommends NMR CSP / XL-MS / cryo-EM.",
      mode: "both",
      zoom: "cterm",
      select: 163
    },
    {
      title: "6/6 · submit_adjudication",
      desc: "Reports C160–G165, flags the contradiction with 6–81, and emits calibrated low confidence.",
      mode: "both",
      zoom: "all",
      select: null,
      summary: [
        "Confidence 0.3",
        "22.1 s",
        "$0.0021",
        "5 model calls",
        "2 DBs",
        "4 API calls",
        "32 records"
      ]
    }
  ];

  var themeToggle = document.getElementById("theme-toggle");
  var filterEmpty = document.getElementById("filter-empty");
  var unit = "s";

  // 3D Viewer state
  var viewer = null;
  var metaByResi = {};
  var litResis = [];
  var mdResis = [];
  var persistentMdResis = [];
  var mad2Resis = [];
  var viewMode = "both";
  var selectedResi = null;
  var seqCellsByResi = {};
  var autoRotateAllowed = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var userInteracted = false;
  var isStageVisible = true;
  var rafId = null;
  var lastFrameTs = 0;
  var replayTimer = null;
  var replayPlaying = false;
  var replayIndex = -1;
  var viewerReady = false;
  var pendingReplayStart = false;

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
    var next = theme === "dark" ? "light" : "dark";
    themeToggle.setAttribute("aria-label", "Switch to " + next + " mode");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0B0B0C" : "#FFFFFF");
    if (viewer && viewerReady) {
      viewer.setBackgroundColor(theme === "dark" ? "#141416" : "#F8F8F8", 1);
      applyProteinStyle();
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        resolve();
      } catch (err) {
        reject(err);
      }
      document.body.removeChild(area);
    });
  }

  function flashStatus(node, message) {
    if (!node) return;
    node.textContent = message;
    window.setTimeout(function () {
      if (node.textContent === message) node.textContent = "";
    }, 2200);
  }

  function formatRuntime(seconds) {
    if (unit === "min") return (seconds / 60).toFixed(1) + " min";
    if (unit === "h") return (seconds / 3600).toFixed(2) + " h";
    return seconds.toLocaleString("en-US") + " s";
  }

  function renderRuntimes() {
    document.querySelectorAll("[data-runtime]").forEach(function (node) {
      node.textContent = formatRuntime(Number(node.getAttribute("data-runtime")));
    });
  }

  function setExpanded(button, panel, open) {
    button.setAttribute("aria-expanded", open ? "true" : "false");
    panel.classList.toggle("is-open", open);
    panel.inert = !open;
    panel.setAttribute("aria-hidden", open ? "false" : "true");
  }

  function applyFilter(category) {
    var rows = document.querySelectorAll(".project");
    var visible = 0;
    rows.forEach(function (row) {
      var match = category === "all" || row.getAttribute("data-category") === category;
      row.hidden = !match;
      if (match) visible += 1;
    });
    filterEmpty.hidden = visible !== 0;
    document.querySelectorAll("[data-filter]").forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === category;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  // --- Power-saving auto-rotation ---
  function stopAutoRotate(permanent) {
    if (permanent) userInteracted = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function maybeStartAutoRotate() {
    if (!viewerReady || !autoRotateAllowed || userInteracted || !isStageVisible || document.hidden || replayPlaying) {
      return;
    }
    if (rafId !== null) return;
    lastFrameTs = 0;
    function tick(ts) {
      if (!viewerReady || userInteracted || !isStageVisible || document.hidden || replayPlaying) {
        rafId = null;
        return;
      }
      if (!lastFrameTs || ts - lastFrameTs >= 33) {
        var dt = lastFrameTs ? Math.min(ts - lastFrameTs, 100) : 33;
        lastFrameTs = ts;
        viewer.rotate(dt * 0.0085, "y");
        viewer.render();
      }
      rafId = window.requestAnimationFrame(tick);
    }
    rafId = window.requestAnimationFrame(tick);
  }

  // --- 3D Styling & Sequence Track Sync ---
  function updateModeButtons(activeMode) {
    document.querySelectorAll("[data-view-mode]").forEach(function (btn) {
      var active = btn.getAttribute("data-view-mode") === activeMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function updateSequenceColors() {
    var showLit = viewMode === "literature" || viewMode === "both";
    var showMd = viewMode === "md" || viewMode === "both";
    Object.keys(seqCellsByResi).forEach(function (key) {
      var resi = Number(key);
      var cell = seqCellsByResi[resi];
      var r = metaByResi[resi];
      if (!cell || !r) return;
      cell.classList.remove("is-lit", "is-md");
      if (showMd && r.md > 0) {
        cell.classList.add("is-md");
      } else if (showLit && r.inLit) {
        cell.classList.add("is-lit");
      }
    });
  }

  function updateSequenceSelection() {
    Object.keys(seqCellsByResi).forEach(function (key) {
      var resi = Number(key);
      var cell = seqCellsByResi[resi];
      if (!cell) return;
      var active = resi === selectedResi;
      cell.classList.toggle("is-selected", active);
      cell.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function applyProteinStyle() {
    if (!viewer || !viewerReady) return;
    var dark = currentTheme() === "dark";
    var fatGray = dark ? "#71717A" : "#9CA3AF";
    var madGray = dark ? "#52525B" : "#CBD5E1";
    var selColor = dark ? "#F4F4F5" : "#111111";

    viewer.removeAllLabels();
    viewer.setStyle({}, { cartoon: { color: fatGray, thickness: 0.34 } });
    viewer.setStyle({ resi: mad2Resis }, { cartoon: { color: madGray, thickness: 0.34 } });

    if (viewMode === "literature" || viewMode === "both") {
      viewer.setStyle({ resi: litResis }, { cartoon: { color: "#2563EB", thickness: 0.38 } });
    }

    if (viewMode === "md" || viewMode === "both") {
      viewer.setStyle({ resi: mdResis }, { cartoon: { color: "#DC2626", thickness: 0.4 } });
      viewer.addStyle({ resi: persistentMdResis }, { stick: { color: "#DC2626", radius: 0.14 } });
    }

    if (selectedResi !== null && metaByResi[selectedResi]) {
      var r = metaByResi[selectedResi];
      viewer.addStyle(
        { resi: selectedResi },
        {
          stick: { color: selColor, radius: 0.23 },
          sphere: { color: selColor, radius: 0.32 }
        }
      );
      var atoms = viewer.selectedAtoms({ resi: selectedResi, atom: "CA" });
      if (!atoms || !atoms.length) {
        atoms = viewer.selectedAtoms({ resi: selectedResi });
      }
      if (atoms && atoms.length) {
        var a = atoms[0];
        viewer.addLabel(r.resn + " " + r.resi, {
          position: { x: a.x, y: a.y, z: a.z },
          backgroundColor: dark ? "#141416" : "#FFFFFF",
          backgroundOpacity: 0.92,
          fontColor: dark ? "#F4F4F5" : "#111111",
          borderColor: dark ? "#52525B" : "#111111",
          borderThickness: 1,
          fontSize: 11,
          font: "JetBrains Mono, monospace",
          inFront: true
        });
      }
    }

    updateSequenceColors();
    updateSequenceSelection();
    viewer.render();
  }

  function renderInspector(resi) {
    var root = document.getElementById("residue-inspector");
    if (!root) return;
    if (resi === null || !metaByResi[resi]) {
      root.innerHTML =
        '<p class="inspector-placeholder">Click any residue in 3D or on the sequence tracks below to inspect MD contact occupancy and opposite-protein neighbors.</p>';
      return;
    }

    var r = metaByResi[resi];
    var mdText = r.md > 0 ? (r.md * 100).toFixed(1) + "% (" + r.md.toFixed(3) + ")" : "0%";
    var tags = "";
    if (r.inLit) tags += '<span class="inspector-tag is-lit">Lit 6–81</span>';
    if (r.md > 0) tags += '<span class="inspector-tag is-md">MD contact</span>';

    var oppName = r.protein === "FAT10" ? "MAD2" : "FAT10";
    var neighborHtml = "";
    if (r.neighbors && r.neighbors.length) {
      neighborHtml =
        "<span>Near " + oppName + ":</span>" +
        r.neighbors
          .map(function (n) {
            return (
              '<button type="button" class="neighbor-chip" data-jump-resi="' +
              n.resi +
              '">' +
              n.resn +
              " " +
              n.resi +
              " (" +
              n.dist.toFixed(1) +
              " Å)</button>"
            );
          })
          .join("");
    } else {
      neighborHtml = "<span>Near " + oppName + ": none within 12 Å</span>";
    }

    root.innerHTML =
      '<div class="inspector-head">' +
      '<span class="inspector-id">' +
      r.resn +
      " " +
      r.resi +
      ' <span class="inspector-tag">' +
      r.protein +
      "</span>" +
      tags +
      "</span>" +
      '<span class="inspector-md">MD contact: <strong>' +
      mdText +
      "</strong></span>" +
      "</div>" +
      '<div class="inspector-neighbors">' +
      neighborHtml +
      "</div>";

    root.querySelectorAll("[data-jump-resi]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = Number(btn.getAttribute("data-jump-resi"));
        selectResidue(target, true);
      });
    });
  }

  function selectResidue(resi, doZoom) {
    if (!metaByResi[resi]) return;
    stopAutoRotate(true);
    selectedResi = resi;
    renderInspector(resi);
    applyProteinStyle();

    if (doZoom && viewer && viewerReady) {
      var r = metaByResi[resi];
      var zoomSet = [resi];
      if (r.neighbors && r.neighbors.length) {
        for (var i = 0; i < Math.min(2, r.neighbors.length); i++) {
          zoomSet.push(r.neighbors[i].resi);
        }
      } else {
        for (var d = -3; d <= 3; d++) {
          var cand = resi + d;
          if (cand >= 1 && cand <= 370 && cand !== resi) zoomSet.push(cand);
        }
      }
      viewer.zoomTo({ resi: zoomSet }, 420);
    }
  }

  function setViewMode(mode, fromReplay) {
    viewMode = mode;
    updateModeButtons(mode);
    applyProteinStyle();
    if (!fromReplay) {
      stopAutoRotate(true);
    }
  }

  // --- Replay Agent Run ---
  function setReplayButtonState(playing) {
    var btn = document.getElementById("replay-btn");
    var lbl = document.getElementById("replay-btn-label");
    if (!btn || !lbl) return;
    btn.classList.toggle("is-playing", playing);
    btn.setAttribute("aria-pressed", playing ? "true" : "false");
    lbl.textContent = playing ? "Stop replay" : "Replay agent run";
  }

  function stopReplay(hideBar) {
    replayPlaying = false;
    if (replayTimer !== null) {
      window.clearTimeout(replayTimer);
      replayTimer = null;
    }
    setReplayButtonState(false);
    if (hideBar) {
      var bar = document.getElementById("replay-bar");
      if (bar) bar.hidden = true;
      replayIndex = -1;
    }
  }

  function applyReplayStep(index) {
    var step = REPLAY_STEPS[index];
    if (!step) return;
    replayIndex = index;

    var bar = document.getElementById("replay-bar");
    var titleEl = document.getElementById("replay-step-title");
    var descEl = document.getElementById("replay-step-desc");
    if (bar) bar.hidden = false;
    if (titleEl) titleEl.textContent = step.title;
    if (descEl) {
      var extra = "";
      if (step.summary) {
        extra =
          '<div class="replay-summary-badge">' +
          step.summary
            .map(function (item) {
              return "<span>" + item + "</span>";
            })
            .join("") +
          "</div>";
      }
      descEl.innerHTML = step.desc + extra;
    }

    document.querySelectorAll("[data-replay-step]").forEach(function (dot) {
      var active = Number(dot.getAttribute("data-replay-step")) === index;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", active ? "true" : "false");
    });

    selectedResi = step.select;
    renderInspector(selectedResi);
    setViewMode(step.mode, true);

    if (viewer && viewerReady) {
      if (step.zoom === "lit") {
        viewer.zoomTo({ resi: litResis }, 480);
      } else if (step.zoom === "md") {
        viewer.zoomTo({ resi: mdResis }, 480);
      } else if (step.zoom === "cterm") {
        viewer.zoomTo({ resi: [159, 160, 161, 162, 163, 164, 165, 229, 319, 320, 332] }, 480);
      } else {
        viewer.zoomTo({}, 480);
      }
    }
  }

  function startReplay() {
    if (!viewerReady) {
      pendingReplayStart = true;
      return;
    }
    stopAutoRotate(true);
    stopReplay(false);
    replayPlaying = true;
    setReplayButtonState(true);

    function runStep(i) {
      if (!replayPlaying) return;
      applyReplayStep(i);
      if (i + 1 < REPLAY_STEPS.length) {
        replayTimer = window.setTimeout(function () {
          runStep(i + 1);
        }, 3100);
      } else {
        replayPlaying = false;
        replayTimer = null;
        setReplayButtonState(false);
      }
    }

    runStep(0);
  }

  // --- Sequence Track Construction ---
  function buildSequenceTracks(residues) {
    var fatTrack = document.getElementById("seq-fat10");
    var madTrack = document.getElementById("seq-mad2");
    if (!fatTrack || !madTrack) return;

    var fatFrag = document.createDocumentFragment();
    var madFrag = document.createDocumentFragment();

    residues.forEach(function (r) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seq-cell";
      btn.setAttribute("data-resi", String(r.resi));
      btn.setAttribute("aria-pressed", "false");
      var mdPct = r.md > 0 ? " · MD " + (r.md * 100).toFixed(0) + "%" : "";
      var label = r.protein + " " + r.resn + " " + r.resi + mdPct;
      btn.setAttribute("aria-label", label);
      btn.title = label;
      btn.addEventListener("click", function () {
        stopReplay(false);
        selectResidue(r.resi, true);
      });

      seqCellsByResi[r.resi] = btn;
      if (r.protein === "FAT10") {
        fatFrag.appendChild(btn);
      } else {
        madFrag.appendChild(btn);
      }
    });

    fatTrack.innerHTML = "";
    madTrack.innerHTML = "";
    fatTrack.appendChild(fatFrag);
    madTrack.appendChild(madFrag);
  }

  // --- Page Scroll Protection on Viewer Stage ---
  function attachStageGuards(stage) {
    // 1. Wheel always scrolls page; never let 3Dmol hijack wheel zoom
    stage.addEventListener(
      "wheel",
      function (e) {
        e.stopPropagation();
      },
      { capture: true, passive: true }
    );

    // 2. Stop auto-rotation immediately on any pointer interaction
    ["pointerdown", "mousedown", "touchstart"].forEach(function (evt) {
      stage.addEventListener(
        evt,
        function () {
          stopAutoRotate(true);
        },
        { capture: true, passive: true }
      );
    });

    // 3. Mobile vertical swipe scrolls page cleanly; horizontal drag rotates 3D
    var touchStartX = 0;
    var touchStartY = 0;
    var touchMode = null;

    stage.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches && e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
          touchMode = null;
        }
      },
      { capture: true, passive: true }
    );

    stage.addEventListener(
      "touchmove",
      function (e) {
        if (!e.touches || e.touches.length !== 1) return;
        var dx = e.touches[0].clientX - touchStartX;
        var dy = e.touches[0].clientY - touchStartY;
        if (touchMode === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
          touchMode = Math.abs(dy) >= Math.abs(dx) ? "scroll" : "rotate";
        }
        if (touchMode === "scroll") {
          e.stopPropagation();
        }
      },
      { capture: true, passive: true }
    );

    stage.addEventListener(
      "touchend",
      function () {
        touchMode = null;
      },
      { capture: true, passive: true }
    );
  }

  // --- Deferred Script & Data Loader ---
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (window.$3Dmol) {
        resolve();
        return;
      }
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = function () {
        reject(new Error("Failed to load " + src));
      };
      document.body.appendChild(s);
    });
  }

  function initProteinViewer() {
    var stage = document.getElementById("viewer-stage");
    var viewport = document.getElementById("protein-viewport");
    var loading = document.getElementById("viewer-loading");
    if (!stage || !viewport) return;

    attachStageGuards(stage);

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          isStageVisible = entries[0] ? entries[0].isIntersecting : true;
          if (!isStageVisible) {
            stopAutoRotate(false);
          } else {
            maybeStartAutoRotate();
          }
        },
        { threshold: 0.05 }
      );
      io.observe(stage);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopAutoRotate(false);
      } else {
        maybeStartAutoRotate();
      }
    });

    Promise.all([
      loadScript("assets/vendor/3Dmol-min.js"),
      fetch("data/complex_protein_noH.pdb").then(function (r) {
        if (!r.ok) throw new Error("PDB HTTP " + r.status);
        return r.text();
      }),
      fetch("data/protein_meta.json").then(function (r) {
        if (!r.ok) throw new Error("Meta HTTP " + r.status);
        return r.json();
      })
    ])
      .then(function (results) {
        var pdbText = results[1];
        var meta = results[2];

        meta.residues.forEach(function (r) {
          metaByResi[r.resi] = r;
          if (r.inLit) litResis.push(r.resi);
          if (r.md > 0) mdResis.push(r.resi);
          if (r.md >= 0.5) persistentMdResis.push(r.resi);
          if (r.protein === "MAD2") mad2Resis.push(r.resi);
        });

        buildSequenceTracks(meta.residues);

        var bg = currentTheme() === "dark" ? "#141416" : "#F8F8F8";
        viewer = window.$3Dmol.createViewer(viewport, {
          backgroundColor: bg,
          antialias: true,
          disableFog: true
        });

        viewer.addModel(pdbText, "pdb");
        viewer.setClickable({}, true, function (atom) {
          if (atom && typeof atom.resi === "number") {
            stopReplay(false);
            selectResidue(atom.resi, true);
          }
        });

        viewerReady = true;
        applyProteinStyle();
        viewer.zoomTo();
        viewer.zoom(1.06);
        viewer.render();

        if (loading) loading.hidden = true;

        if (pendingReplayStart) {
          pendingReplayStart = false;
          startReplay();
        } else {
          maybeStartAutoRotate();
        }
      })
      .catch(function (err) {
        if (loading) {
          loading.textContent = "3D structure unavailable (" + err.message + ")";
        }
      });
  }

  // --- Wire UI Controls ---
  document.querySelectorAll(".panel").forEach(function (panel) {
    panel.inert = true;
    panel.setAttribute("aria-hidden", "true");
  });

  applyTheme(currentTheme());
  applyFilter("all");

  themeToggle.addEventListener("click", function () {
    applyTheme(currentTheme() === "dark" ? "light" : "dark");
  });

  document.querySelectorAll("[data-view-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      stopReplay(true);
      setViewMode(btn.getAttribute("data-view-mode"), false);
    });
  });

  var replayBtn = document.getElementById("replay-btn");
  if (replayBtn) {
    replayBtn.addEventListener("click", function () {
      if (replayPlaying) {
        stopReplay(false);
      } else {
        startReplay();
      }
    });
  }

  document.querySelectorAll("[data-replay-step]").forEach(function (dot) {
    dot.addEventListener("click", function () {
      stopAutoRotate(true);
      stopReplay(false);
      applyReplayStep(Number(dot.getAttribute("data-replay-step")));
    });
  });

  var zoomInBtn = document.getElementById("viewer-zoom-in");
  if (zoomInBtn) {
    zoomInBtn.addEventListener("click", function () {
      stopAutoRotate(true);
      if (viewer && viewerReady) viewer.zoom(1.22, 200);
    });
  }

  var zoomOutBtn = document.getElementById("viewer-zoom-out");
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener("click", function () {
      stopAutoRotate(true);
      if (viewer && viewerReady) viewer.zoom(0.82, 200);
    });
  }

  var resetBtn = document.getElementById("viewer-reset");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      stopAutoRotate(true);
      stopReplay(true);
      selectedResi = null;
      renderInspector(null);
      viewMode = "both";
      updateModeButtons("both");
      applyProteinStyle();
      if (viewer && viewerReady) {
        viewer.zoomTo({}, 360);
      }
    });
  }

  var jumpReplayBtn = document.getElementById("jump-replay");
  if (jumpReplayBtn) {
    jumpReplayBtn.addEventListener("click", function () {
      var hero = document.getElementById("about");
      if (hero) hero.scrollIntoView({ behavior: "smooth" });
      startReplay();
    });
  }

  document.querySelectorAll("[data-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-filter"));
    });
  });

  document.querySelectorAll("[data-details]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-details");
      var panel = document.getElementById("details-" + id);
      var open = btn.getAttribute("aria-expanded") !== "true";
      setExpanded(btn, panel, open);
    });
  });

  document.querySelectorAll("[data-bibtex]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-bibtex");
      var panel = document.getElementById("bibtex-" + key);
      var open = btn.getAttribute("aria-expanded") !== "true";
      setExpanded(btn, panel, open);
    });
  });

  document.querySelectorAll("[data-copy-bibtex]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-copy-bibtex");
      var status = document.querySelector('[data-bibtex-status="' + key + '"]');
      copyText(BIBTEX[key]).then(
        function () {
          flashStatus(status, "Copied");
          btn.textContent = "Copied";
          window.setTimeout(function () {
            btn.textContent = "Copy";
          }, 1800);
        },
        function () {
          flashStatus(status, "Copy failed");
        }
      );
    });
  });

  document.querySelectorAll("[data-unit]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      unit = btn.getAttribute("data-unit");
      document.querySelectorAll("[data-unit]").forEach(function (other) {
        var active = other.getAttribute("data-unit") === unit;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderRuntimes();
    });
  });

  var copyInstall = document.getElementById("copy-install");
  if (copyInstall) {
    copyInstall.addEventListener("click", function () {
      copyText(INSTALL).then(
        function () {
          flashStatus(document.getElementById("copy-install-status"), "Copied");
          copyInstall.textContent = "Copy";
          window.setTimeout(function () {
            copyInstall.textContent = "Copy";
          }, 1800);
        },
        function () {
          flashStatus(document.getElementById("copy-install-status"), "Copy failed");
        }
      );
    });
  }

  document.querySelectorAll("[data-copy-email]").forEach(function (link) {
    link.addEventListener("click", function () {
      var statusId = link.closest("#contact") ? "contact-email-status" : "hero-email-status";
      copyText(EMAIL).then(
        function () {
          flashStatus(document.getElementById(statusId), "Copied " + EMAIL);
        },
        function () {
          flashStatus(document.getElementById(statusId), "Copy failed");
        }
      );
    });
  });

  // Defer 3Dmol.js & PDB/JSON loading strictly until after window load
  if (document.readyState === "complete") {
    window.setTimeout(initProteinViewer, 60);
  } else {
    window.addEventListener("load", function () {
      window.setTimeout(initProteinViewer, 60);
    });
  }
})();
