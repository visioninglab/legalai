/* ============================================================
   UK Water Sector Legal Wiki — script.js
   JSON-driven filtering, rendering, and page logic
   ============================================================ */
(function () {
  "use strict";

  /* ---------- shared state ---------- */
  var casesData = [];
  var outcomesData = [];
  var themesData = [];
  var activeFilters = { outcome: "all", theme: "all", court: "all", era: "all", company: "all" };
  var searchQuery = "";

  var BASE = document.querySelector('meta[name="baseurl"]');
  var baseurl = BASE ? BASE.content : "/legalai";

  /* ---------- colour palettes for cards ---------- */
  var courtColors = {
    "Supreme Court": "linear-gradient(90deg, #0065bd, #1e40af)",
    "House of Lords": "linear-gradient(90deg, #0065bd, #1e40af)",
    "Court of Appeal": "linear-gradient(90deg, #059669, #065f46)",
    "High Court": "linear-gradient(90deg, #7c3aed, #4c1d95)",
    "Competition Appeal Tribunal": "linear-gradient(90deg, #dc2626, #991b1b)",
    "Criminal Court": "linear-gradient(90deg, #b45309, #78350f)",
    "Court of Common Pleas": "linear-gradient(90deg, #6d28d9, #4c1d95)"
  };

  /* ---------- era helper ---------- */
  function getEra(year) {
    if (year < 1900) return "pre-1900";
    if (year < 1960) return "1900-1960";
    if (year < 2000) return "1960-2000";
    return "2000-present";
  }

  /* ---------- data loading ---------- */
  function loadJSON(path) {
    return fetch(baseurl + path).then(function (res) {
      if (!res.ok) throw new Error("Failed to load " + path);
      return res.json();
    });
  }

  /* ============================================================
     INDEX PAGE (Case Law)
     ============================================================ */
  function initIndex() {
    var grid = document.getElementById("studiesGrid");
    if (!grid) return;

    Promise.all([
      loadJSON("/data/cases.json"),
      loadJSON("/data/outcomes.json"),
      loadJSON("/data/themes.json")
    ]).then(function (results) {
      casesData = results[0];
      outcomesData = results[1];
      themesData = results[2];

      updateStats();
      buildFilterButtons();
      renderCards();
      initSearch();
      initFilterButtons();
      readURL();

      var resetBtn = document.getElementById("resetFilters");
      if (resetBtn) resetBtn.addEventListener("click", resetAllFilters);
    });
  }

  function updateStats() {
    var el = function (id) { return document.getElementById(id); };
    if (el("statCases")) el("statCases").textContent = casesData.length;
    if (el("statCompanies")) {
      var companies = {};
      casesData.forEach(function (c) { c.companies.forEach(function (co) { companies[co] = 1; }); });
      el("statCompanies").textContent = Object.keys(companies).length;
    }
    if (el("statThemes")) el("statThemes").textContent = themesData.length;
    if (el("statCourts")) {
      var courts = {};
      casesData.forEach(function (c) { courts[c.court] = 1; });
      el("statCourts").textContent = Object.keys(courts).length;
    }
  }

  function buildFilterButtons() {
    // Outcomes
    var outcomeGroup = document.getElementById("outcomeFilter");
    if (outcomeGroup) {
      outcomesData.forEach(function (o) {
        var btn = document.createElement("button");
        btn.className = "filter-btn";
        btn.setAttribute("data-filter", "outcome");
        btn.setAttribute("data-value", o.id);
        btn.textContent = o.name;
        outcomeGroup.appendChild(btn);
      });
    }

    // Themes
    var themeGroup = document.getElementById("themeFilter");
    if (themeGroup) {
      themesData.forEach(function (t) {
        var btn = document.createElement("button");
        btn.className = "filter-btn";
        btn.setAttribute("data-filter", "theme");
        btn.setAttribute("data-value", t.id);
        btn.textContent = t.name;
        themeGroup.appendChild(btn);
      });
    }

    // Courts (from data)
    var courtGroup = document.getElementById("courtFilter");
    if (courtGroup) {
      var courtSet = {};
      casesData.forEach(function (c) { courtSet[c.court] = 1; });
      Object.keys(courtSet).sort().forEach(function (ct) {
        var btn = document.createElement("button");
        btn.className = "filter-btn";
        btn.setAttribute("data-filter", "court");
        btn.setAttribute("data-value", ct);
        btn.textContent = ct;
        courtGroup.appendChild(btn);
      });
    }

    // Companies (from data)
    var companyGroup = document.getElementById("companyFilter");
    if (companyGroup) {
      var companySet = {};
      casesData.forEach(function (c) { c.companies.forEach(function (co) { companySet[co] = 1; }); });
      Object.keys(companySet).sort().forEach(function (co) {
        var btn = document.createElement("button");
        btn.className = "filter-btn";
        btn.setAttribute("data-filter", "company");
        btn.setAttribute("data-value", co);
        btn.textContent = co;
        companyGroup.appendChild(btn);
      });
    }
  }

  function initFilterButtons() {
    document.querySelectorAll(".filter-btn[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var dim = this.getAttribute("data-filter");
        var val = this.getAttribute("data-value");
        setFilter(dim, val);
      });
    });
  }

  function setFilter(dimension, value) {
    activeFilters[dimension] = value;

    document.querySelectorAll('.filter-btn[data-filter="' + dimension + '"]').forEach(function (btn) {
      if (btn.getAttribute("data-value") === value) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });

    applyFilters();
    updateURL();
    updateResetButton();
  }

  function resetAllFilters() {
    Object.keys(activeFilters).forEach(function (k) { activeFilters[k] = "all"; });
    searchQuery = "";
    var searchInput = document.getElementById("studySearch");
    if (searchInput) searchInput.value = "";

    document.querySelectorAll(".filter-btn[data-filter]").forEach(function (btn) {
      if (btn.getAttribute("data-value") === "all") {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });

    applyFilters();
    updateURL();
    updateResetButton();
  }

  function updateResetButton() {
    var btn = document.getElementById("resetFilters");
    if (!btn) return;
    var hasFilter = false;
    Object.keys(activeFilters).forEach(function (k) { if (activeFilters[k] !== "all") hasFilter = true; });
    if (searchQuery.length > 0) hasFilter = true;
    btn.style.display = hasFilter ? "" : "none";
  }

  function applyFilters() {
    var filtered = casesData.filter(function (c) {
      if (activeFilters.outcome !== "all" && c.outcomes.indexOf(activeFilters.outcome) === -1) return false;
      if (activeFilters.theme !== "all" && c.themes.indexOf(activeFilters.theme) === -1) return false;
      if (activeFilters.court !== "all" && c.court !== activeFilters.court) return false;
      if (activeFilters.era !== "all" && getEra(c.year) !== activeFilters.era) return false;
      if (activeFilters.company !== "all" && c.companies.indexOf(activeFilters.company) === -1) return false;
      if (searchQuery) {
        var q = searchQuery.toLowerCase();
        var haystack = (c.title + " " + c.summary + " " + c.companies.join(" ") + " " + c.legal_bases.join(" ")).toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }
      return true;
    });

    renderCards(filtered);

    var noResults = document.getElementById("noResults");
    if (noResults) noResults.style.display = filtered.length === 0 ? "" : "none";
  }

  function renderCards(cases) {
    var grid = document.getElementById("studiesGrid");
    if (!grid) return;
    if (!cases) cases = casesData;

    var outcomeMap = {};
    outcomesData.forEach(function (o) { outcomeMap[o.id] = o.name; });
    var themeMap = {};
    themesData.forEach(function (t) { themeMap[t.id] = t.name; });

    grid.innerHTML = cases.map(function (c) {
      var gradient = courtColors[c.court] || "linear-gradient(90deg, #475569, #1e293b)";
      var href = c.detail_page ? (baseurl + "/" + c.detail_page) : (baseurl + "/case.html?id=" + c.id);
      var companyText = c.companies.length ? c.companies.join(", ") : "";
      var tags = c.outcomes.map(function (id) {
        return '<span class="study-card-tag outcome-tag">' + (outcomeMap[id] || id) + '</span>';
      }).concat(c.themes.map(function (id) {
        return '<span class="study-card-tag theme-tag">' + (themeMap[id] || id) + '</span>';
      })).join("");

      return '<a href="' + href + '" class="study-card">' +
        '<div class="study-card-banner" style="background:' + gradient + ';"></div>' +
        '<div class="study-card-body">' +
          '<div class="study-card-category">' + c.court + '</div>' +
          '<div class="study-card-title">' + c.title + '</div>' +
          '<div class="study-card-desc">' + c.summary.split(". ").slice(0, 2).join(". ") + '.</div>' +
          '<div class="study-card-tags">' + tags + '</div>' +
        '</div>' +
        '<div class="study-card-footer">' +
          '<span>' + c.year + (companyText ? " &bull; " + companyText : "") + '</span>' +
          '<span class="status"><span class="status-dot active"></span> ' + c.status + '</span>' +
        '</div>' +
      '</a>';
    }).join("");

    if (typeof lucide !== "undefined") lucide.createIcons();
  }

  function initSearch() {
    var input = document.getElementById("studySearch");
    if (!input) return;
    input.addEventListener("input", function () {
      searchQuery = this.value.trim();
      applyFilters();
      updateResetButton();
    });
  }

  /* ---------- URL state ---------- */
  function updateURL() {
    var params = new URLSearchParams();
    Object.keys(activeFilters).forEach(function (k) {
      if (activeFilters[k] !== "all") params.set(k, activeFilters[k]);
    });
    if (searchQuery) params.set("q", searchQuery);
    var qs = params.toString();
    history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : ""));
  }

  function readURL() {
    var params = new URLSearchParams(window.location.search);
    var changed = false;
    ["outcome", "theme", "court", "era", "company"].forEach(function (k) {
      var v = params.get(k);
      if (v) { activeFilters[k] = v; changed = true; }
    });
    var q = params.get("q");
    if (q) {
      searchQuery = q;
      var input = document.getElementById("studySearch");
      if (input) input.value = q;
      changed = true;
    }
    if (changed) {
      Object.keys(activeFilters).forEach(function (dim) {
        var val = activeFilters[dim];
        document.querySelectorAll('.filter-btn[data-filter="' + dim + '"]').forEach(function (btn) {
          if (btn.getAttribute("data-value") === val) {
            btn.classList.add("active");
          } else {
            btn.classList.remove("active");
          }
        });
      });
      applyFilters();
      updateResetButton();
    }
  }

  /* ============================================================
     OUTCOMES PAGE
     ============================================================ */
  function initOutcomes() {
    var list = document.getElementById("outcomesList");
    if (!list) return;

    Promise.all([
      loadJSON("/data/cases.json"),
      loadJSON("/data/outcomes.json"),
      loadJSON("/data/themes.json")
    ]).then(function (results) {
      casesData = results[0];
      outcomesData = results[1];
      themesData = results[2];

      var panel = document.getElementById("outcomeDetail");

      outcomesData.forEach(function (o, i) {
        var item = document.createElement("button");
        item.className = "outcome-list-item" + (i === 0 ? " active" : "");
        item.setAttribute("data-id", o.id);
        item.innerHTML = '<span class="outcome-list-id">' + o.id + '</span> ' + o.name;
        item.addEventListener("click", function () {
          list.querySelectorAll(".outcome-list-item").forEach(function (el) { el.classList.remove("active"); });
          item.classList.add("active");
          showOutcome(o.id);
        });
        list.appendChild(item);
      });

      showOutcome("O1");

      function showOutcome(id) {
        var o = outcomesData.find(function (x) { return x.id === id; });
        if (!o || !panel) return;

        var linked = casesData.filter(function (c) { return c.outcomes.indexOf(id) !== -1; });
        var sourcesHtml = o.sources.map(function (s) {
          return '<li><a href="' + s.url + '" target="_blank" rel="noopener"><i data-lucide="external-link" style="width:13px;height:13px;display:inline;vertical-align:-2px;margin-right:5px;"></i>' + s.title + '</a></li>';
        }).join("");

        var casesHtml = linked.length ? linked.map(function (c) {
          var href = c.detail_page ? (baseurl + "/" + c.detail_page) : (baseurl + "/case.html?id=" + c.id);
          return '<a href="' + href + '" class="outcome-case-link">' +
            '<strong>' + c.title + '</strong>' +
            '<span class="outcome-case-meta">' + c.neutral_citation + ' &bull; ' + c.court + '</span>' +
          '</a>';
        }).join("") : '<p class="muted">No cases linked to this outcome yet.</p>';

        panel.innerHTML =
          '<h2>' + o.id + ' &mdash; ' + o.name + '</h2>' +
          '<p>' + o.description + '</p>' +
          (o.success_signals && o.success_signals.length ?
            '<div class="outcome-signals"><strong>Success signals:</strong> ' + o.success_signals.join(" &bull; ") + '</div>' : '') +
          '<h3>Source references</h3>' +
          '<ul class="outcome-sources">' + sourcesHtml + '</ul>' +
          '<h3>Linked cases (' + linked.length + ')</h3>' +
          '<div class="outcome-cases">' + casesHtml + '</div>';

        if (typeof lucide !== "undefined") lucide.createIcons();
      }
    });
  }

  /* ============================================================
     THEMES PAGE
     ============================================================ */
  function initThemes() {
    var grid = document.getElementById("themesGrid");
    if (!grid) return;

    Promise.all([
      loadJSON("/data/cases.json"),
      loadJSON("/data/outcomes.json"),
      loadJSON("/data/themes.json")
    ]).then(function (results) {
      casesData = results[0];
      outcomesData = results[1];
      themesData = results[2];

      var outcomeMap = {};
      outcomesData.forEach(function (o) { outcomeMap[o.id] = o.name; });

      themesData.forEach(function (t) {
        var linked = casesData.filter(function (c) { return c.themes.indexOf(t.id) !== -1; });
        var linkedOutcomes = {};
        linked.forEach(function (c) { c.outcomes.forEach(function (oid) { linkedOutcomes[oid] = 1; }); });

        var outcomePills = Object.keys(linkedOutcomes).map(function (oid) {
          return '<span class="study-card-tag outcome-tag">' + (outcomeMap[oid] || oid) + '</span>';
        }).join("");

        var caseLinks = linked.map(function (c) {
          var href = c.detail_page ? (baseurl + "/" + c.detail_page) : (baseurl + "/case.html?id=" + c.id);
          return '<a href="' + href + '" class="theme-case-link">' + c.title + ' <span class="muted">' + c.neutral_citation + '</span></a>';
        }).join("");

        var card = document.createElement("div");
        card.className = "theme-card";
        card.innerHTML =
          '<div class="theme-card-header">' +
            '<span class="theme-card-id">' + t.id + '</span>' +
            '<h3>' + t.name + '</h3>' +
          '</div>' +
          '<p>' + t.description + '</p>' +
          (outcomePills ? '<div class="theme-card-outcomes"><strong>Related outcomes:</strong><div class="study-card-tags" style="margin-top:0.4rem;">' + outcomePills + '</div></div>' : '') +
          '<div class="theme-card-cases"><strong>Cases (' + linked.length + '):</strong>' +
            '<div class="theme-case-list">' + (caseLinks || '<span class="muted">No cases linked yet.</span>') + '</div>' +
          '</div>';

        grid.appendChild(card);
      });
    });
  }

  /* ============================================================
     CASE DETAIL PAGE (querystring-based)
     ============================================================ */
  function initCaseDetail() {
    var container = document.getElementById("caseDetail");
    if (!container) return;

    Promise.all([
      loadJSON("/data/cases.json"),
      loadJSON("/data/outcomes.json"),
      loadJSON("/data/themes.json")
    ]).then(function (results) {
      casesData = results[0];
      outcomesData = results[1];
      themesData = results[2];

      var params = new URLSearchParams(window.location.search);
      var id = parseInt(params.get("id"), 10);
      var c = casesData.find(function (x) { return x.id === id; });

      if (!c) {
        container.innerHTML = '<div class="no-results"><h3>Case not found</h3><p>Return to <a href="' + baseurl + '/index.html">Case Law</a>.</p></div>';
        return;
      }

      document.title = c.title + " — UK Water Sector Legal Wiki";

      var outcomeMap = {};
      outcomesData.forEach(function (o) { outcomeMap[o.id] = o.name; });
      var themeMap = {};
      themesData.forEach(function (t) { themeMap[t.id] = t.name; });

      var outcomeTags = c.outcomes.map(function (oid) {
        return '<a href="' + baseurl + '/outcomes.html" class="study-card-tag outcome-tag">' + (outcomeMap[oid] || oid) + '</a>';
      }).join("");
      var themeTags = c.themes.map(function (tid) {
        return '<a href="' + baseurl + '/themes.html" class="study-card-tag theme-tag">' + (themeMap[tid] || tid) + '</a>';
      }).join("");

      var gradient = courtColors[c.court] || "linear-gradient(90deg, #475569, #1e293b)";

      container.innerHTML =
        '<div class="case-hero" style="background:' + gradient + ';">' +
          '<div class="case-hero-inner">' +
            '<div class="case-hero-breadcrumb"><a href="' + baseurl + '/index.html">Case Law</a> &rsaquo; ' + c.court + '</div>' +
            '<h1>' + c.title + '</h1>' +
            '<div class="case-hero-citation">' + c.neutral_citation + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="case-content">' +
          '<div class="case-stats-bar">' +
            '<div class="case-stat"><strong>Year</strong><span>' + c.year + '</span></div>' +
            '<div class="case-stat"><strong>Court</strong><span>' + c.court + '</span></div>' +
            '<div class="case-stat"><strong>Jurisdiction</strong><span>' + c.jurisdiction + '</span></div>' +
            (c.companies.length ? '<div class="case-stat"><strong>Company</strong><span>' + c.companies.join(", ") + '</span></div>' : '') +
          '</div>' +

          '<div class="case-section"><h2>Overview</h2><p>' + c.summary + '</p></div>' +

          '<div class="case-section"><h2>What it means for decision-makers</h2><ul>' +
            c.decision_takeaways.map(function (t) { return '<li>' + t + '</li>'; }).join("") +
          '</ul></div>' +

          '<div class="case-section"><h2>Ontology tags</h2>' +
            '<div class="ontology-grid">' +
              (c.assets.length ? '<div class="ontology-group"><strong>Assets</strong>' + c.assets.map(function (a) { return '<span class="ontology-tag asset">' + a + '</span>'; }).join("") + '</div>' : '') +
              (c.processes.length ? '<div class="ontology-group"><strong>Processes</strong>' + c.processes.map(function (p) { return '<span class="ontology-tag process">' + p + '</span>'; }).join("") + '</div>' : '') +
              (c.hazards.length ? '<div class="ontology-group"><strong>Hazards</strong>' + c.hazards.map(function (h) { return '<span class="ontology-tag hazard">' + h + '</span>'; }).join("") + '</div>' : '') +
              (c.impacts.length ? '<div class="ontology-group"><strong>Impacts</strong>' + c.impacts.map(function (i) { return '<span class="ontology-tag impact">' + i + '</span>'; }).join("") + '</div>' : '') +
              (c.governance.length ? '<div class="ontology-group"><strong>Governance</strong>' + c.governance.map(function (g) { return '<span class="ontology-tag governance">' + g + '</span>'; }).join("") + '</div>' : '') +
              (c.legal_bases.length ? '<div class="ontology-group"><strong>Legal basis</strong>' + c.legal_bases.map(function (l) { return '<span class="ontology-tag legal">' + l + '</span>'; }).join("") + '</div>' : '') +
            '</div>' +
            (outcomeTags ? '<div class="ontology-group" style="margin-top:1rem;"><strong>Strategic outcomes</strong><div style="margin-top:0.4rem;">' + outcomeTags + '</div></div>' : '') +
            (themeTags ? '<div class="ontology-group" style="margin-top:0.75rem;"><strong>Themes</strong><div style="margin-top:0.4rem;">' + themeTags + '</div></div>' : '') +
          '</div>' +

          '<div class="case-section"><h2>Source</h2>' +
            '<a href="' + c.source_url + '" target="_blank" rel="noopener" class="source-link">' +
              '<i data-lucide="external-link" style="width:14px;height:14px;display:inline;vertical-align:-2px;margin-right:6px;"></i>' +
              c.source_url +
            '</a>' +
            '<div class="source-type">Source type: ' + c.source_type + '</div>' +
          '</div>' +

          (c.detail_page ?
            '<div class="case-section"><a href="' + baseurl + '/' + c.detail_page + '" class="full-study-link"><i data-lucide="file-text" style="width:16px;height:16px;display:inline;vertical-align:-3px;margin-right:6px;"></i>View full case study</a></div>' : '') +
        '</div>';

      if (typeof lucide !== "undefined") lucide.createIcons();
    });
  }

  /* ============================================================
     GLOSSARY
     ============================================================ */
  function initGlossary() {
    var input = document.getElementById("glossarySearch");
    if (!input) return;
    input.addEventListener("input", function () {
      var q = this.value.toLowerCase().trim();
      document.querySelectorAll(".glossary-item").forEach(function (item) {
        var text = item.textContent.toLowerCase();
        item.style.display = text.indexOf(q) !== -1 ? "" : "none";
      });
      document.querySelectorAll(".glossary-letter-group").forEach(function (group) {
        var items = group.querySelectorAll(".glossary-item");
        var anyVisible = false;
        items.forEach(function (item) { if (item.style.display !== "none") anyVisible = true; });
        group.style.display = anyVisible ? "" : "none";
      });
    });
  }

  /* ============================================================
     CASE STUDY PAGES (existing Jekyll-rendered pages)
     ============================================================ */
  function initCaseStudyPage() {
    document.querySelectorAll(".section-header").forEach(function (header) {
      header.setAttribute("role", "button");
      header.setAttribute("tabindex", "0");
      header.setAttribute("aria-expanded", "true");
      header.addEventListener("click", function () { toggleSection(this); });
      header.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleSection(this); }
      });
    });

    initToc();
    initMobileToc();
  }

  function toggleSection(header) {
    var content = header.nextElementSibling;
    if (!content) return;
    var open = content.style.display !== "none";
    content.style.display = open ? "none" : "";
    header.setAttribute("aria-expanded", String(!open));
    var icon = header.querySelector(".section-toggle");
    if (icon) icon.style.transform = open ? "rotate(-90deg)" : "";
  }

  function initToc() {
    var links = document.querySelectorAll(".toc-sidebar a");
    if (!links.length) return;
    var sections = [];
    links.forEach(function (a) {
      var id = a.getAttribute("href");
      if (id && id.charAt(0) === "#") {
        var el = document.getElementById(id.substring(1));
        if (el) sections.push({ link: a, el: el });
      }
    });
    if (!sections.length) return;
    window.addEventListener("scroll", function () {
      var scrollY = window.scrollY + 120;
      var current = sections[0];
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].el.offsetTop <= scrollY) current = sections[i];
      }
      links.forEach(function (a) { a.classList.remove("active"); });
      current.link.classList.add("active");
    });
  }

  function initMobileToc() {
    var sidebar = document.querySelector(".toc-sidebar");
    if (!sidebar) return;
    var btn = document.createElement("button");
    btn.className = "mobile-toc-toggle";
    btn.innerHTML = '<i data-lucide="list" style="width:16px;height:16px;"></i> Contents';
    btn.addEventListener("click", function () {
      sidebar.classList.toggle("mobile-open");
    });
    sidebar.parentNode.insertBefore(btn, sidebar);
  }

  /* ============================================================
     INIT
     ============================================================ */
  document.addEventListener("DOMContentLoaded", function () {
    if (typeof lucide !== "undefined") lucide.createIcons();

    initIndex();
    initOutcomes();
    initThemes();
    initCaseDetail();
    initGlossary();
    initCaseStudyPage();
  });
})();
