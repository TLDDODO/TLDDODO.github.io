(function () {
  "use strict";

  var THEME_KEY = "yc-theme";
  var EMAIL = "e1546946@u.nus.edu";
  var INSTALL = "pip install interface-adjudicator";
  var BIBTEX = {
    "jafc-probiotics":
      "@article{chen2026multiomics,\n" +
      "  author  = {Chen, Yu and Xing, Zhuqing and Sheng, Jiachuan and Liu, Xiaoning and Ding, Wenke and Chen, Xinya},\n" +
      "  title   = {Trends in the Application of Multiomics Based on Machine Learning in the Development of Probiotics},\n" +
      "  journal = {Journal of Agricultural and Food Chemistry},\n" +
      "  year    = {2026},\n" +
      "  volume  = {74},\n" +
      "  number  = {10},\n" +
      "  pages   = {8070--8084},\n" +
      "  doi     = {10.1021/acs.jafc.5c15387}\n" +
      "}",
    "foods-rpa":
      "@article{sun2025rpa,\n" +
      "  author  = {Sun, Yifei and Li, Han and Ma, Tianqi and Xie, Tingting and Ni, Yuqin and Chen, Yu and Chen, Xinya and Ding, Wenke and Xing, Zhuqing},\n" +
      "  title   = {Rapid Detection of Animal-Derived Components in Plant-Based Meat Alternatives Using Recombinase Polymerase Amplification},\n" +
      "  journal = {Foods},\n" +
      "  year    = {2025},\n" +
      "  volume  = {14},\n" +
      "  number  = {23},\n" +
      "  pages   = {3992},\n" +
      "  doi     = {10.3390/foods14233992}\n" +
      "}",
    "lwt-buns":
      "@article{chen2024buns,\n" +
      "  author  = {Chen, Yu and Guo, Qi and Sun, Yifei and Ni, Yuqin and Ma, Tianqi and Xie, Tingting and Li, Chao and Li, Haijie and Xing, Zhuqing},\n" +
      "  title   = {Development of prebiotic steamed buns and their influence on gut microbiota and the glycemic index in simulated digestion},\n" +
      "  journal = {LWT},\n" +
      "  year    = {2024},\n" +
      "  volume  = {212},\n" +
      "  pages   = {116978},\n" +
      "  doi     = {10.1016/j.lwt.2024.116978}\n" +
      "}"
  };

  var PROJECTS = {
    "interface-adjudicator": {
      category: "Bio × LLM Agents",
      title: "interface-adjudicator",
      summary:
        "LLM agent + MCP server that tells you where two proteins bind, from real evidence, and says so when the evidence conflicts.",
      tags: ["Python", "MCP Server", "ReAct Agent", "RAG", "PubMed", "UniProt", "PDB"],
      links: [
        { href: "https://github.com/TLDDODO/interface-adjudicator", label: "GitHub repository" },
        { href: "https://pypi.org/project/interface-adjudicator/", label: "PyPI package" }
      ],
      facts: [
        "Published package: interface-adjudicator on PyPI.",
        "Install command: pip install interface-adjudicator.",
        "Evidence sources named in the project stack: PubMed, UniProt, and PDB."
      ]
    },
    "rnaseq-hpc-benchmark": {
      category: "Bioinformatics & HPC",
      title: "rnaseq-hpc-benchmark",
      summary: "Bulk RNA-seq pipeline on NUS HPC: 5.8 h → 14 min (24.7×) with Nextflow.",
      tags: ["Nextflow", "PBS", "STAR", "RNA-seq", "HPC"],
      links: [{ href: "https://github.com/TLDDODO/rnaseq-hpc-benchmark", label: "GitHub repository" }],
      facts: [
        "Source: results/summary.txt, 3-run mean.",
        "Serial L1: 20,796 s.",
        "Nextflow 48-core: 843 s.",
        "Speedup: 24.7×."
      ]
    },
    "icd9-mapper": {
      category: "Real-World Data",
      title: "icd9-mapper",
      summary: "ICD-9 chapter mapping pipeline using NLP embeddings with human-in-the-loop validation.",
      tags: ["Clinical NLP", "MIMIC-III", "MiniLM", "ClinicalBERT", "Human-in-the-Loop", "Python"],
      links: [{ href: "https://github.com/TLDDODO/icd9-mapper", label: "GitHub repository" }],
      facts: [
        "Dataset: MIMIC-III Clinical Database Demo v1.4, SHA-256 verified.",
        "D_ICD_DIAGNOSES.csv: 14,567 rows.",
        "DIAGNOSES_ICD.csv: 1,761 rows, 100 subjects, 129 admissions.",
        "Split: 11,653 train / 2,914 test.",
        "MiniLM: Top-1 0.4423, Top-3 0.6935, Macro F1 0.4119.",
        "ClinicalBERT: Top-1 0.4348, Top-3 0.6496, Macro F1 0.3926."
      ]
    },
    "survival-analysis-dlbcl": {
      category: "Real-World Data",
      title: "survival-analysis-dlbcl",
      summary:
        "Survival analysis comparing CoxPH and MTLR for DLBCL overall survival prediction under real-world molecular missingness.",
      tags: ["Survival Analysis", "CoxPH", "MTLR", "cBioPortal", "Real-World Data", "Python"],
      links: [{ href: "https://github.com/TLDDODO/survival-analysis-dlbcl", label: "GitHub repository" }],
      facts: [
        "Cohort: cBioPortal dlbcl_duke_2017, 1,001 source patients.",
        "FISH cytogenetics observed in 125 / 1,001 patients (87.5% missing).",
        "Route 1, complete-case clinical, n = 505: CoxPH test C-index 0.885.",
        "Route 2, complete-case FISH subset, n = 69: CoxPH test C-index 0.500.",
        "Route 3, multimodal clinical + FISH subset, n = 69: CoxPH test C-index 0.542.",
        "MTLR training is unseeded and varies across runs."
      ]
    }
  };

  var RNASEQ = {
    serial: 20796,
    nextflow: 843
  };

  var ICD9 = {
    MiniLM: { top1: 0.4423, top3: 0.6935, f1: 0.4119 },
    ClinicalBERT: { top1: 0.4348, top3: 0.6496, f1: 0.3926 }
  };

  var ROUTES = {
    1: {
      name: "Route 1",
      detail: "Complete-case clinical",
      n: 505,
      cindex: "0.885",
      note: "Clinical complete cases from the source cohort. FISH is not required on this route."
    },
    2: {
      name: "Route 2",
      detail: "Complete-case FISH subset",
      n: 69,
      cindex: "0.500",
      note: "Clinical features only, restricted to the complete-case FISH subset."
    },
    3: {
      name: "Route 3",
      detail: "Multimodal clinical + FISH subset",
      n: 69,
      cindex: "0.542",
      note: "Clinical plus FISH features on the same complete-case FISH subset."
    }
  };

  var state = {
    lastFocus: null,
    metric: "top1",
    unit: "seconds",
    route: 1,
    scenario: "convergent",
    hitl: 0.55
  };

  var els = {
    themeToggle: document.getElementById("theme-toggle"),
    navToggle: document.getElementById("nav-toggle"),
    nav: document.getElementById("site-nav"),
    modalRoot: document.getElementById("modal-root"),
    modalPanel: document.getElementById("modal-panel"),
    modalBody: document.getElementById("modal-body"),
    modalKicker: document.getElementById("modal-kicker"),
    copyEmail: document.getElementById("copy-email"),
    copyEmailStatus: document.getElementById("copy-email-status"),
    filterEmpty: document.getElementById("filter-empty"),
    pubEmpty: document.getElementById("pub-empty")
  };

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
    var next = theme === "dark" ? "light" : "dark";
    els.themeToggle.setAttribute("aria-label", "Switch to " + next + " mode");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#10151b" : "#f4f1ea");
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
    node.textContent = message;
    window.setTimeout(function () {
      if (node.textContent === message) node.textContent = "";
    }, 2200);
  }

  function formatRuntime(seconds, unit) {
    if (unit === "minutes") return (seconds / 60).toFixed(1) + " min";
    if (unit === "hours") return (seconds / 3600).toFixed(2) + " h";
    return seconds.toLocaleString("en-US") + " s";
  }

  function metricLabel(key) {
    if (key === "top3") return "Top-3";
    if (key === "f1") return "Macro F1";
    return "Top-1";
  }

  function illustrativeReviewShare(threshold) {
    var share = Math.round(18 + threshold * 62);
    if (share > 92) share = 92;
    return share;
  }

  function tagsHtml(tags) {
    return (
      '<ul class="tag-row">' +
      tags
        .map(function (tag) {
          return "<li>" + tag + "</li>";
        })
        .join("") +
      "</ul>"
    );
  }

  function linksHtml(links) {
    return (
      '<div class="modal-links">' +
      links
        .map(function (link) {
          return (
            '<a href="' +
            link.href +
            '" rel="noopener noreferrer">' +
            link.label +
            "</a>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function factsHtml(facts) {
    return (
      '<div class="fact-block"><h3>Verified record</h3><ul class="fact-list">' +
      facts
        .map(function (fact) {
          return "<li>" + fact + "</li>";
        })
        .join("") +
      "</ul></div>"
    );
  }

  function adjudicationWidget() {
    var convergent = state.scenario === "convergent";
    return (
      '<section class="widget" id="widget-adjudication">' +
      '<span class="badge-illust">Illustrative Workflow</span>' +
      "<h3>Evidence Adjudication Walkthrough</h3>" +
      '<p class="note">This walkthrough is a concept demo of how the agent treats agreement and conflict. It is not a live query and not an empirical benchmark.</p>' +
      '<div class="scenario-row" role="group" aria-label="Adjudication scenario">' +
      '<button class="chip-btn' +
      (convergent ? " is-active" : "") +
      '" type="button" data-scenario="convergent">Convergent Evidence</button>' +
      '<button class="chip-btn' +
      (!convergent ? " is-active" : "") +
      '" type="button" data-scenario="conflicting">Conflicting Evidence</button>' +
      "</div>" +
      '<div class="evidence-grid">' +
      evidenceCard("PDB", convergent ? "A complex structure is present and consistent with the other sources." : "Structural contacts suggest one interface region.") +
      evidenceCard("UniProt", convergent ? "Binding annotations align with the structural call." : "Binding annotations remain compatible with more than one reading.") +
      evidenceCard("PubMed", convergent ? "Citations support the same interface interpretation." : "Literature reports a different expected binding region.") +
      "</div>" +
      '<div class="outcome' +
      (convergent ? "" : " is-conflict") +
      '" id="adjudication-outcome">' +
      (convergent
        ? "<strong>Grounded call.</strong> PDB, UniProt, and PubMed align, so the agent returns a binding-interface statement with explicit provenance."
        : "<strong>Conflict flagged.</strong> Structural and literature evidence disagree, so the agent returns the competing sources instead of inventing a single answer.") +
      "</div></section>"
    );
  }

  function evidenceCard(title, text) {
    return '<article class="evidence-card"><strong>' + title + "</strong><p>" + text + "</p></article>";
  }

  function rnaseqWidget() {
    var serial = RNASEQ.serial;
    var nextflow = RNASEQ.nextflow;
    var max = serial;
    return (
      '<section class="widget" id="widget-rnaseq">' +
      "<h3>Runtime &amp; Speedup Explorer</h3>" +
      '<p class="note">Verified 3-run means from results/summary.txt. Serial L1 20,796 s versus Nextflow 48-core 843 s (24.7×).</p>' +
      '<div class="unit-row" role="group" aria-label="Runtime unit">' +
      unitButton("seconds", "Seconds") +
      unitButton("minutes", "Minutes") +
      unitButton("hours", "Hours") +
      "</div>" +
      '<div class="bar-chart" id="rnaseq-bars">' +
      barRow("Serial L1", formatRuntime(serial, state.unit), (serial / max) * 100, false) +
      barRow("Nextflow 48-core", formatRuntime(nextflow, state.unit), (nextflow / max) * 100, true) +
      "</div>" +
      '<p class="metric-hero">24.7× speedup</p>' +
      "<h3>Pipeline stage flow</h3>" +
      '<div class="pipeline">' +
      pipeStep("01", "PBS", "NUS HPC job submission") +
      pipeStep("02", "Nextflow", "Workflow orchestration") +
      pipeStep("03", "STAR", "RNA-seq alignment") +
      pipeStep("04", "RNA-seq", "Bulk quantification pipeline") +
      "</div></section>"
    );
  }

  function unitButton(unit, label) {
    return (
      '<button class="chip-btn' +
      (state.unit === unit ? " is-active" : "") +
      '" type="button" data-unit="' +
      unit +
      '">' +
      label +
      "</button>"
    );
  }

  function barRow(label, value, width, alt) {
    return (
      '<div class="bar-row"><div class="bar-meta"><span>' +
      label +
      "</span><strong>" +
      value +
      '</strong></div><div class="bar-track"><div class="bar-fill' +
      (alt ? " alt" : "") +
      '" style="width:' +
      width.toFixed(2) +
      '%"></div></div></div>'
    );
  }

  function pipeStep(index, title, detail) {
    return '<div class="pipe-step"><span>' + index + "</span><strong>" + title + "</strong><span>" + detail + "</span></div>";
  }

  function icd9Widget() {
    var key = state.metric;
    var mini = ICD9.MiniLM[key];
    var bert = ICD9.ClinicalBERT[key];
    var review = illustrativeReviewShare(state.hitl);
    return (
      '<section class="widget" id="widget-icd9">' +
      "<h3>Model Benchmark Comparison</h3>" +
      '<p class="note">Held-out metrics on 2,914 test titles. Toggle the reported score.</p>' +
      '<div class="metric-row" role="group" aria-label="Metric">' +
      metricButton("top1", "Top-1") +
      metricButton("top3", "Top-3") +
      metricButton("f1", "Macro F1") +
      "</div>" +
      '<div class="bar-chart" id="icd9-bars">' +
      barRow("MiniLM · " + metricLabel(key), mini.toFixed(4), mini * 100, false) +
      barRow("ClinicalBERT · " + metricLabel(key), bert.toFixed(4), bert * 100, true) +
      "</div></section>" +
      '<section class="widget" id="widget-hitl">' +
      '<span class="badge-illust">Illustrative HITL Concept</span>' +
      "<h3>HITL Confidence Threshold Slider</h3>" +
      '<p class="note">This slider is a concept illustration. It does not report measured routing rates from the mapper. A stricter threshold sends more ambiguous diagnoses to clinician review.</p>' +
      '<div class="slider-block">' +
      '<label for="hitl-threshold"><span>Confidence threshold</span><strong id="hitl-value">' +
      state.hitl.toFixed(2) +
      "</strong></label>" +
      '<input id="hitl-threshold" type="range" min="0.20" max="0.90" step="0.01" value="' +
      state.hitl.toFixed(2) +
      '">' +
      '<div class="bar-chart">' +
      barRow("Illustrative share routed to review", review + "%", review, false) +
      barRow("Illustrative share auto-accepted", 100 - review + "%", 100 - review, true) +
      "</div></div></section>"
    );
  }

  function metricButton(metric, label) {
    return (
      '<button class="chip-btn' +
      (state.metric === metric ? " is-active" : "") +
      '" type="button" data-metric="' +
      metric +
      '">' +
      label +
      "</button>"
    );
  }

  function survivalWidget() {
    var route = ROUTES[state.route];
    return (
      '<section class="widget" id="widget-survival">' +
      "<h3>RWD Cohort &amp; Route Explorer</h3>" +
      '<p class="note">Switch routes to compare reproduced CoxPH test C-index values. MTLR training is unseeded and varies across runs, so those scores are not shown as headline figures.</p>' +
      '<div class="route-row" role="group" aria-label="Analysis route">' +
      routeButton(1) +
      routeButton(2) +
      routeButton(3) +
      "</div>" +
      "<p><strong>" +
      route.name +
      "</strong> · " +
      route.detail +
      " · n = " +
      route.n +
      "</p>" +
      '<p class="metric-hero">CoxPH test C-index ' +
      route.cindex +
      "</p>" +
      "<p>" +
      route.note +
      "</p>" +
      "<h3>Cohort attrition funnel</h3>" +
      '<div class="funnel" id="survival-funnel">' +
      funnelStep("1,001 source patients", 100) +
      funnelStep("125 FISH observed", 12.5) +
      funnelStep("69 complete-case FISH subset", 6.9) +
      "</div>" +
      '<p class="note">FISH cytogenetics are missing for 87.5% of the 1,001-patient source cohort. Restricting to the FISH-tested complete-case subset leaves n = 69, and naive multimodal use of those sparse molecular fields sits on a much smaller test set than Route 1 (n = 505, C-index 0.885).</p>' +
      "</section>"
    );
  }

  function routeButton(id) {
    return (
      '<button class="chip-btn' +
      (state.route === id ? " is-active" : "") +
      '" type="button" data-route="' +
      id +
      '">Route ' +
      id +
      "</button>"
    );
  }

  function funnelStep(label, width) {
    return (
      '<div class="funnel-step">' +
      '<div class="funnel-label">' +
      label +
      "</div>" +
      '<div class="funnel-track"><div class="funnel-bar" style="width:' +
      width +
      '%"></div></div>' +
      "</div>"
    );
  }

  function widgetHtml(id) {
    if (id === "interface-adjudicator") {
      return (
        '<div class="install-row"><code id="install-cmd">' +
        INSTALL +
        '</code><button class="btn btn-small" type="button" id="copy-install">Copy install</button><span class="copy-status" id="copy-install-status" role="status" aria-live="polite"></span></div>' +
        adjudicationWidget()
      );
    }
    if (id === "rnaseq-hpc-benchmark") return rnaseqWidget();
    if (id === "icd9-mapper") return icd9Widget();
    if (id === "survival-analysis-dlbcl") return survivalWidget();
    return "";
  }

  function renderModal(id) {
    var project = PROJECTS[id];
    if (!project) return;
    els.modalKicker.textContent = project.category;
    els.modalBody.innerHTML =
      '<h2 id="modal-title">' +
      project.title +
      "</h2>" +
      '<p class="modal-summary">' +
      project.summary +
      "</p>" +
      linksHtml(project.links) +
      tagsHtml(project.tags) +
      factsHtml(project.facts) +
      widgetHtml(id);
    bindModalWidgets(id);
  }

  function bindModalWidgets(id) {
    if (id === "interface-adjudicator") {
      els.modalBody.querySelectorAll("[data-scenario]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.scenario = btn.getAttribute("data-scenario");
          renderModal(id);
        });
      });
      var copyInstall = document.getElementById("copy-install");
      var copyInstallStatus = document.getElementById("copy-install-status");
      if (copyInstall) {
        copyInstall.addEventListener("click", function () {
          copyText(INSTALL).then(
            function () {
              flashStatus(copyInstallStatus, "Copied");
              copyInstall.textContent = "Copied";
              window.setTimeout(function () {
                copyInstall.textContent = "Copy install";
              }, 1800);
            },
            function () {
              flashStatus(copyInstallStatus, "Copy failed");
            }
          );
        });
      }
    }

    if (id === "rnaseq-hpc-benchmark") {
      els.modalBody.querySelectorAll("[data-unit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.unit = btn.getAttribute("data-unit");
          renderModal(id);
        });
      });
    }

    if (id === "icd9-mapper") {
      els.modalBody.querySelectorAll("[data-metric]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.metric = btn.getAttribute("data-metric");
          renderModal(id);
        });
      });
      var slider = document.getElementById("hitl-threshold");
      if (slider) {
        slider.addEventListener("input", function () {
          state.hitl = Number(slider.value);
          var review = illustrativeReviewShare(state.hitl);
          document.getElementById("hitl-value").textContent = state.hitl.toFixed(2);
          var widget = document.getElementById("widget-hitl");
          var chart = widget.querySelector(".bar-chart");
          chart.innerHTML =
            barRow("Illustrative share routed to review", review + "%", review, false) +
            barRow("Illustrative share auto-accepted", 100 - review + "%", 100 - review, true);
        });
      }
    }

    if (id === "survival-analysis-dlbcl") {
      els.modalBody.querySelectorAll("[data-route]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.route = Number(btn.getAttribute("data-route"));
          renderModal(id);
        });
      });
    }
  }

  function openModal(id) {
    if (!PROJECTS[id]) return;
    state.lastFocus = document.activeElement;
    renderModal(id);
    els.modalRoot.hidden = false;
    document.body.classList.add("modal-open");
    els.modalPanel.focus();
  }

  function closeModal() {
    if (els.modalRoot.hidden) return;
    els.modalRoot.hidden = true;
    document.body.classList.remove("modal-open");
    els.modalBody.innerHTML = "";
    if (state.lastFocus && typeof state.lastFocus.focus === "function") {
      state.lastFocus.focus();
    }
  }

  function focusableInModal() {
    return Array.prototype.slice.call(
      els.modalPanel.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function applyFilter(category) {
    var cards = document.querySelectorAll(".project-card");
    var visible = 0;
    cards.forEach(function (card) {
      var match = category === "all" || card.getAttribute("data-category") === category;
      card.hidden = !match;
      if (match) visible += 1;
    });
    els.filterEmpty.hidden = visible !== 0;
    document.querySelectorAll("[data-filter]").forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === category;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function applyPubFilter(filter) {
    var cards = document.querySelectorAll(".pub-card");
    var visible = 0;
    cards.forEach(function (card) {
      var match =
        filter === "all" ||
        card.getAttribute("data-authorship") === filter ||
        card.getAttribute("data-type") === filter;
      card.hidden = !match;
      if (match) visible += 1;
    });
    if (els.pubEmpty) els.pubEmpty.hidden = visible !== 0;
    document.querySelectorAll("[data-pub-filter]").forEach(function (btn) {
      var active = btn.getAttribute("data-pub-filter") === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function closeNav() {
    els.nav.classList.remove("is-open");
    els.navToggle.setAttribute("aria-expanded", "false");
    els.navToggle.setAttribute("aria-label", "Open menu");
  }

  applyTheme(currentTheme());

  els.themeToggle.addEventListener("click", function () {
    applyTheme(currentTheme() === "dark" ? "light" : "dark");
  });

  els.navToggle.addEventListener("click", function () {
    var open = !els.nav.classList.contains("is-open");
    els.nav.classList.toggle("is-open", open);
    els.navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    els.navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });

  els.nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", closeNav);
  });

  document.querySelectorAll("[data-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-filter"));
    });
  });

  document.querySelectorAll("[data-pub-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyPubFilter(btn.getAttribute("data-pub-filter"));
    });
  });

  document.querySelectorAll("[data-bibtex]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-bibtex");
      var status = document.querySelector('[data-bibtex-status="' + key + '"]');
      copyText(BIBTEX[key]).then(
        function () {
          if (status) flashStatus(status, "BibTeX copied");
          btn.textContent = "Copied";
          window.setTimeout(function () {
            btn.textContent = "Copy BibTeX";
          }, 1800);
        },
        function () {
          if (status) flashStatus(status, "Copy failed");
        }
      );
    });
  });

  document.querySelectorAll("[data-open]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openModal(btn.getAttribute("data-open"));
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach(function (node) {
    node.addEventListener("click", closeModal);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeModal();
      closeNav();
    }
    if (event.key === "Tab" && !els.modalRoot.hidden) {
      var nodes = focusableInModal();
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  els.copyEmail.addEventListener("click", function () {
    copyText(EMAIL).then(
      function () {
        flashStatus(els.copyEmailStatus, "Email copied");
        els.copyEmail.textContent = "Copied";
        window.setTimeout(function () {
          els.copyEmail.textContent = "Copy email";
        }, 1800);
      },
      function () {
        flashStatus(els.copyEmailStatus, "Copy failed");
      }
    );
  });

  var sections = ["about", "projects", "publications", "contact"]
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.id;
          els.nav.querySelectorAll("a").forEach(function (link) {
            link.classList.toggle("is-current", link.getAttribute("href") === "#" + id);
          });
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0.01 }
    );
    sections.forEach(function (section) {
      observer.observe(section);
    });
  }
})();
