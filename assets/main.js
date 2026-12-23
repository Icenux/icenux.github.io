/* =========================================================
   Icenux — interactions
   ========================================================= */

(function () {
  "use strict";

  var doc = document;
  var header = doc.getElementById("siteHeader");
  var menuBtn = doc.getElementById("menuBtn");
  var navLinks = doc.getElementById("navLinks");
  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header state ---------- */

  function onScroll() {
    if (header) {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */

  function closeMenu() {
    if (!menuBtn || !navLinks) return;
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
    navLinks.classList.remove("is-open");
  }

  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", function () {
      var open = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!open));
      menuBtn.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      navLinks.classList.toggle("is-open", !open);
    });

    navLinks.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu();
    });

    doc.addEventListener("click", function (event) {
      if (!navLinks.classList.contains("is-open")) return;
      if (navLinks.contains(event.target) || menuBtn.contains(event.target)) return;
      closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  /* ---------- Scroll reveal ---------- */

  var revealEls = doc.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window && !prefersReduced) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        // Stagger only the elements that appear together (a row of cards), never by list position:
        // a card that scrolls into view on its own must not wait for the ones above it.
        var batch = 0;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var el = entry.target;
            if (batch > 0) {
              el.style.transitionDelay = Math.min(batch, 4) * 70 + "ms";
              setTimeout(function () { el.style.transitionDelay = ""; }, 900);
            }
            batch++;
            el.classList.add("is-visible");
            revealObserver.unobserve(el);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -50px 0px" }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- Card spotlight ---------- */

  if (window.matchMedia("(hover: hover)").matches) {
    doc.querySelectorAll(".app-card").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((event.clientX - rect.left) / rect.width) * 100 + "%");
        card.style.setProperty("--my", ((event.clientY - rect.top) / rect.height) * 100 + "%");
      });
    });
  }

  /* ---------- Copy buttons ---------- */

  doc.querySelectorAll(".copy-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      var value = button.getAttribute("data-copy") || "";
      var label = button.querySelector("span");
      var original = label ? label.textContent : "";

      function done(ok) {
        button.classList.toggle("is-copied", ok);
        button.classList.toggle("is-error", !ok);
        if (label) label.textContent = ok ? "Copied" : "Press Ctrl+C";
        window.setTimeout(function () {
          button.classList.remove("is-copied", "is-error");
          if (label) label.textContent = original;
        }, 1800);
      }

      function fallbackCopy() {
        var field = doc.createElement("textarea");
        field.value = value;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.top = "-1000px";
        field.style.opacity = "0";
        doc.body.appendChild(field);
        field.select();
        var ok = false;
        try {
          ok = doc.execCommand("copy");
        } catch (error) {
          ok = false;
        }
        doc.body.removeChild(field);
        done(ok);
      }

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(value).then(function () {
          done(true);
        }, fallbackCopy);
        return;
      }

      fallbackCopy();
    });
  });

  /* ---------- Screenshot zoom ---------- */

  // One shared modal: a click or tap on a screenshot opens it, a second one anywhere closes it.
  // Escape and the system Back gesture close it natively.
  var lightbox = null;
  var zoomTargets = doc.querySelectorAll(".shot img, .shot-frame img");

  if (zoomTargets.length && typeof HTMLDialogElement === "function") {
    var lightboxImg = doc.createElement("img");
    var lightboxTrigger = null;

    lightbox = doc.createElement("dialog");
    lightbox.className = "lightbox";
    lightbox.setAttribute("aria-label", "Enlarged screenshot. Click or press Escape to close.");
    lightbox.tabIndex = -1;
    lightboxImg.className = "lightbox__img";
    lightboxImg.decoding = "async";
    lightbox.appendChild(lightboxImg);
    doc.body.appendChild(lightbox);

    var openLightbox = function (img) {
      lightboxTrigger = img;
      lightboxImg.src = img.currentSrc || img.src;
      lightboxImg.alt = img.alt;
      if (img.naturalWidth) {
        lightboxImg.style.setProperty("--shot-w", img.naturalWidth + "px");
        lightboxImg.style.setProperty("--shot-h", img.naturalHeight + "px");
      }
      doc.body.classList.add("is-locked");
      lightbox.showModal();
      lightbox.focus();
    };

    lightbox.addEventListener("click", function () {
      lightbox.close();
    });

    lightbox.addEventListener("keydown", function (event) {
      if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
        event.preventDefault();
        lightbox.close();
      }
    });

    lightbox.addEventListener("close", function () {
      lightbox.scrollTop = 0;
      lightbox.scrollLeft = 0;
      doc.body.classList.remove("is-locked");
      if (lightboxTrigger) lightboxTrigger.focus({ preventScroll: true });
      lightboxTrigger = null;
    });

    zoomTargets.forEach(function (img) {
      img.classList.add("is-zoomable");
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-haspopup", "dialog");
      img.setAttribute("aria-label", img.alt ? "Enlarge screenshot: " + img.alt : "Enlarge screenshot");

      img.addEventListener("click", function () {
        openLightbox(img);
      });

      img.addEventListener("keydown", function (event) {
        if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
          event.preventDefault();
          openLightbox(img);
        }
      });
    });
  }

  /* ---------- Footer year ---------- */

  var year = doc.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Search ---------- */

  var searchOverlay = doc.getElementById("searchOverlay");
  var searchOpen = doc.getElementById("searchOpen");
  var searchClose = doc.getElementById("searchClose");
  var searchInput = doc.getElementById("searchInput");
  var searchResults = doc.getElementById("searchResults");

  if (!searchOverlay || !searchOpen || !searchInput || !searchResults) return;

  var shortcutKbd = doc.querySelector(".search-btn__kbd");

  if (shortcutKbd && !/Mac|iPhone|iPad|iPod/.test(navigator.platform)) {
    shortcutKbd.textContent = "Ctrl K";
  }

  // Each icon is a list of [SVG tag, attributes].
  var ICONS = {
    home: [["path", { d: "M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" }]],
    book: [["path", { d: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z" }], ["path", { d: "M4 5.5v15M8 7h8M8 11h6" }]],
    image: [["rect", { x: "3", y: "4", width: "18", height: "16", rx: "2.5" }], ["circle", { cx: "8.5", cy: "9.5", r: "1.7" }], ["path", { d: "m4 17 5-5 4 4 3-3 4 4" }]],
    download: [["path", { d: "M12 3v11" }], ["path", { d: "m7.5 9.5 4.5 4.5 4.5-4.5" }], ["path", { d: "M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" }]],
    layers: [["path", { d: "m12 3 9 5-9 5-9-5z" }], ["path", { d: "m3 12 9 5 9-5" }], ["path", { d: "m3 16 9 5 9-5" }]],
    mail: [["rect", { x: "3", y: "5", width: "18", height: "14", rx: "2" }], ["path", { d: "m3 7 9 6 9-6" }]],
    sparkle: [["path", { d: "M12 2 14.4 9.6 22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" }]],
    shield: [["path", { d: "M12 3 4 6v5c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6z" }], ["path", { d: "m9 12 2 2 4-4" }]],
    terminal: [["path", { d: "M4 5h16v14H4z" }], ["path", { d: "m7 9 3 3-3 3M13 15h4" }]],
    stethoscope: [["path", { d: "M5 3v6a5 5 0 0 0 10 0V3" }], ["path", { d: "M10 14v3a4 4 0 0 0 8 0v-2" }], ["circle", { cx: "18", cy: "12", r: "2.5" }]],
    panel: [["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2.5" }], ["path", { d: "M3 15h18M8 15V9M13 15v3M18 15v-5" }]],
    pencil: [["path", { d: "M12 20h9" }], ["path", { d: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" }]]
  };

  var SITE_INDEX = window.SITE_INDEX || [];

  var activeIndex = 0;
  var renderedResults = [];
  var lastFocused = null;
  var currentQuery = "";

  // Results are built from DOM nodes, never from HTML strings, so no text can turn into markup.
  function textEl(tag, className, text) {
    var el = doc.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function iconEl(name) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = doc.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    (ICONS[name] || ICONS.sparkle).forEach(function (shape) {
      var node = doc.createElementNS(ns, shape[0]);
      Object.keys(shape[1]).forEach(function (attr) {
        node.setAttribute(attr, shape[1][attr]);
      });
      svg.appendChild(node);
    });
    return svg;
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function tokens(query) {
    return query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(function (token) {
        return token.length > 0;
      });
  }

  function appendHighlighted(el, text, parts) {
    if (!parts.length) {
      el.textContent = text;
      return;
    }

    var pattern = new RegExp("(" + parts.map(escapeRegExp).join("|") + ")", "ig");

    text.split(pattern).forEach(function (segment, index) {
      if (!segment) return;
      el.appendChild(index % 2 === 1 ? textEl("mark", "", segment) : doc.createTextNode(segment));
    });
  }

  function score(item, parts, query) {
    var title = item.title.toLowerCase();
    var haystack = (item.title + " " + item.description + " " + item.type).toLowerCase();
    var total = 0;

    for (var i = 0; i < parts.length; i++) {
      if (haystack.indexOf(parts[i]) === -1) return -1;
      if (title.indexOf(parts[i]) !== -1) total += 30;
      if (title.indexOf(parts[i]) === 0) total += 40;
    }

    if (title === query) total += 60;
    if (title.indexOf(query) !== -1) total += 25;

    return total;
  }

  function render(query) {
    currentQuery = query;
    var parts = tokens(query);
    var matches;

    if (!parts.length) {
      matches = SITE_INDEX.slice(0, 8);
    } else {
      matches = SITE_INDEX.map(function (item) {
        return { item: item, score: score(item, parts, query.trim().toLowerCase()) };
      })
        .filter(function (entry) {
          return entry.score > -1;
        })
        .sort(function (a, b) {
          return b.score - a.score;
        })
        .map(function (entry) {
          return entry.item;
        });
    }

    searchResults.textContent = "";
    renderedResults = [];
    activeIndex = 0;

    if (!matches.length) {
      var empty = doc.createElement("div");
      empty.className = "search-empty";
      empty.appendChild(textEl("strong", "", "Nothing found for “" + query.trim() + "”"));
      empty.appendChild(textEl("span", "", "Try “repo-doctor”, “downloads” or “swaystat”."));
      searchResults.appendChild(empty);
      return;
    }

    var groups = {};

    matches.forEach(function (item) {
      if (!groups[item.group]) groups[item.group] = [];
      groups[item.group].push(item);
    });

    Object.keys(groups).forEach(function (groupName) {
      var groupEl = doc.createElement("div");
      groupEl.className = "search-group";
      groupEl.textContent = groupName;
      searchResults.appendChild(groupEl);

      groups[groupName].forEach(function (item) {
        var result = doc.createElement("a");
        var index = renderedResults.length;

        result.className = "search-result";
        result.href = item.url;
        result.setAttribute("role", "option");
        result.setAttribute("aria-selected", "false");
        result.dataset.index = String(index);

        var icon = textEl("span", "search-result__icon");
        icon.appendChild(iconEl(item.icon));

        var title = textEl("span", "search-result__title");
        appendHighlighted(title, item.title, parts);
        var desc = textEl("span", "search-result__desc");
        appendHighlighted(desc, item.description, parts);
        var text = textEl("span", "search-result__text");
        text.appendChild(title);
        text.appendChild(desc);

        result.appendChild(icon);
        result.appendChild(text);
        result.appendChild(textEl("span", "search-result__type", item.type));

        result.addEventListener("click", function () {
          closeSearch(false);
        });

        searchResults.appendChild(result);
        renderedResults.push(result);
      });
    });

    setActiveResult(0, false);
  }

  function setActiveResult(index, scrollIntoView) {
    if (!renderedResults.length) return;

    if (index < 0) index = renderedResults.length - 1;
    if (index >= renderedResults.length) index = 0;

    activeIndex = index;

    renderedResults.forEach(function (result, i) {
      var isActive = i === activeIndex;
      result.classList.toggle("is-active", isActive);
      result.setAttribute("aria-selected", String(isActive));
    });

    if (scrollIntoView) {
      renderedResults[activeIndex].scrollIntoView({ block: "nearest" });
    }
  }

  function openSearch() {
    if (!searchOverlay.hidden) return;

    lastFocused = doc.activeElement;
    searchOverlay.hidden = false;
    doc.body.classList.add("is-locked");

    window.requestAnimationFrame(function () {
      searchOverlay.classList.add("is-open");
      searchInput.focus();
      searchInput.select();
    });
  }

  function closeSearch(restoreFocus) {
    if (searchOverlay.hidden) return;

    searchOverlay.classList.remove("is-open");
    doc.body.classList.remove("is-locked");
    searchInput.value = "";
    render("");

    window.setTimeout(function () {
      searchOverlay.hidden = true;
      if (restoreFocus !== false && lastFocused && lastFocused.focus) {
        lastFocused.focus();
      }
    }, prefersReduced ? 0 : 220);
  }

  searchOpen.addEventListener("click", openSearch);
  if (searchClose) {
    searchClose.addEventListener("click", function () {
      closeSearch(true);
    });
  }

  searchOverlay.addEventListener("mousedown", function (event) {
    if (event.target === searchOverlay) closeSearch(true);
  });

  searchInput.addEventListener("input", function () {
    render(searchInput.value);
  });

  searchInput.addEventListener("keydown", function (event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveResult(activeIndex + 1, true);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveResult(activeIndex - 1, true);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (renderedResults[activeIndex]) {
        window.location.href = renderedResults[activeIndex].getAttribute("href");
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeSearch(true);
    }
  });

  searchOverlay.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSearch(true);
    }

    if (event.key === "Tab") {
      var focusables = searchOverlay.querySelectorAll(
        "input, button, a[href]"
      );
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];

      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  doc.addEventListener("keydown", function (event) {
    var key = event.key.toLowerCase();
    var target = event.target;
    var isTyping =
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable);

    // An open screenshot keeps the page behind it inert, so search would open out of reach.
    if (lightbox && lightbox.open) return;

    if ((event.metaKey || event.ctrlKey) && key === "k") {
      event.preventDefault();
      if (searchOverlay.hidden) openSearch();
      else closeSearch(true);
      return;
    }

    if (key === "/" && !isTyping && searchOverlay.hidden) {
      event.preventDefault();
      openSearch();
    }
  });

  render("");
})();
