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

  var WALKTHROUGH = {
    convergent: {
      pdb: "A complex structure is present and consistent with the other sources.",
      uniprot: "Binding annotations align with the structural call.",
      pubmed: "Citations support the same interface interpretation.",
      outcome: "Grounded call. PDB, UniProt, and PubMed align, so the agent returns a binding-interface statement with explicit provenance."
    },
    conflicting: {
      pdb: "Structural contacts suggest one interface region.",
      uniprot: "Binding annotations remain compatible with more than one reading.",
      pubmed: "Literature reports a different expected binding region.",
      outcome: "Conflict flagged. Structural and literature evidence disagree, so the agent returns the competing sources instead of inventing a single answer."
    }
  };

  var themeToggle = document.getElementById("theme-toggle");
  var filterEmpty = document.getElementById("filter-empty");
  var unit = "s";
  var scenario = "convergent";

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
    var next = theme === "dark" ? "Light" : "Dark";
    themeToggle.textContent = next;
    themeToggle.setAttribute("aria-label", "Switch to " + next.toLowerCase() + " mode");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0A0A0A" : "#FFFFFF");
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

  function renderWalkthrough() {
    var copy = WALKTHROUGH[scenario];
    var root = document.getElementById("adjudication-walkthrough");
    root.innerHTML =
      '<p><span class="mono">PDB</span> ' + copy.pdb + "</p>" +
      '<p><span class="mono">UniProt</span> ' + copy.uniprot + "</p>" +
      '<p><span class="mono">PubMed</span> ' + copy.pubmed + "</p>" +
      '<p class="outcome">' + copy.outcome + "</p>";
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

  document.querySelectorAll(".panel").forEach(function (panel) {
    panel.inert = true;
    panel.setAttribute("aria-hidden", "true");
  });

  applyTheme(currentTheme());

  themeToggle.addEventListener("click", function () {
    applyTheme(currentTheme() === "dark" ? "light" : "dark");
  });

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

  document.querySelectorAll("[data-scenario]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      scenario = btn.getAttribute("data-scenario");
      document.querySelectorAll("[data-scenario]").forEach(function (other) {
        var active = other.getAttribute("data-scenario") === scenario;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderWalkthrough();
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
          copyInstall.textContent = "Copied";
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
})();
