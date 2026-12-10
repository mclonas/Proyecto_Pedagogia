(function () {
  "use strict";

  const lecturas = Array.isArray(window.LECTURAS) ? window.LECTURAS : [];

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) {
      el.className = className;
    }
    if (typeof text === "string") {
      el.textContent = text;
    }
    return el;
  }


  function initConceptSection(config) {
    const {
      sectionKey,
      cardThemeClass,
      filterBarId,
      authorsGridId,
      prevBtnId,
      nextBtnId,
      trackId,
      detailId
    } = config;

    const filterBar = document.getElementById(filterBarId);
    const authorsGrid = document.getElementById(authorsGridId);
    const prevBtn = document.getElementById(prevBtnId);
    const nextBtn = document.getElementById(nextBtnId);
    const track = document.getElementById(trackId);
    const detailPanel = document.getElementById(detailId);

    // 1. Significados por autor y filtros 
    const readingsWithAuthors = lecturas.filter(function (lectura) {
      const block = lectura[sectionKey];
      return block && Array.isArray(block.significados_por_autor) && block.significados_por_autor.length > 0;
    });

    let activeFilter = "all";

    function renderFilterButtons() {
      filterBar.innerHTML = "";

      const allBtn = createEl("button", "filter-btn is-active", "Todas");
      allBtn.type = "button";
      allBtn.dataset.filter = "all";
      allBtn.setAttribute("aria-pressed", "true");
      filterBar.appendChild(allBtn);

      readingsWithAuthors.forEach(function (lectura) {
        const btn = createEl("button", "filter-btn", "Lectura " + lectura.id);
        btn.type = "button";
        btn.dataset.filter = lectura.id;
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("title", lectura.titulo_corto);
        filterBar.appendChild(btn);
      });

      filterBar.addEventListener("click", function (event) {
        const btn = event.target.closest(".filter-btn");
        if (!btn) return;

        activeFilter = btn.dataset.filter;
        const allButtons = filterBar.querySelectorAll(".filter-btn");
        allButtons.forEach(function (item) {
          const isMatch = item.dataset.filter === activeFilter;
          item.classList.toggle("is-active", isMatch);
          item.setAttribute("aria-pressed", isMatch ? "true" : "false");
        });

        renderAuthorCards();
      });
    }

    function renderAuthorCards() {
      authorsGrid.innerHTML = "";

      const selectedReadings = activeFilter === "all"
        ? readingsWithAuthors
        : readingsWithAuthors.filter(function (l) { return l.id === activeFilter; });

      if (selectedReadings.length === 0) {
        authorsGrid.appendChild(
          createEl("p", "empty-note", "No hay significados registrados para esta selección.")
        );
        return;
      }

      selectedReadings.forEach(function (lectura) {
        const items = lectura[sectionKey].significados_por_autor;
        items.forEach(function (entry) {
          const card = createEl("article", "author-card " + cardThemeClass);

          const top = createEl("div", "author-card-top");
          const authorName = createEl("h4", "author-name", entry.autor);
          const meta = createEl("div", "author-meta");
          const readingTag = createEl("span", "author-reading-tag", lectura.titulo_corto);
          const page = createEl("span", "author-page", "Pág. " + entry.pagina);

          meta.appendChild(readingTag);
          meta.appendChild(page);
          top.appendChild(authorName);
          top.appendChild(meta);

          const definition = createEl("p", "author-definition", entry.definicion);

          card.appendChild(top);
          card.appendChild(definition);
          authorsGrid.appendChild(card);
        });
      });
    }

    renderFilterButtons();
    renderAuthorCards();

    // 2. Línea del tiempo horizontal ordenada cronológicamente
    const timelineItems = [];
    lecturas.forEach(function (lectura) {
      const block = lectura[sectionKey];
      if (block && Array.isArray(block.datos_historicos)) {
        block.datos_historicos.forEach(function (hito) {
          timelineItems.push({
            orden_cronologico: Number(hito.orden_cronologico) || 0,
            fecha_o_epoca: hito.fecha_o_epoca || "",
            evento: hito.evento || "",
            relevancia: hito.relevancia || "",
            readingId: lectura.id,
            readingTitle: lectura.titulo_corto
          });
        });
      }
    });

    timelineItems.sort(function (a, b) {
      return a.orden_cronologico - b.orden_cronologico;
    });

    if (timelineItems.length === 0) {
      track.innerHTML = "";
      track.appendChild(
        createEl("p", "empty-note", "No hay hitos históricos registrados en este bloque.")
      );
      detailPanel.innerHTML = "";
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }

    let activeIndex = 0;
    const nodeButtons = [];

    function renderTimelineTrack() {
      track.innerHTML = "";
      const rail = createEl("div", "timeline-rail");

      timelineItems.forEach(function (item, index) {
        const nodeBtn = createEl("button", "timeline-node");
        nodeBtn.type = "button";
        nodeBtn.setAttribute("role", "option");
        nodeBtn.setAttribute("aria-selected", index === 0 ? "true" : "false");
        nodeBtn.dataset.index = String(index);

        const dot = createEl("span", "timeline-dot");
        dot.setAttribute("aria-hidden", "true");

        const nodeCard = createEl("span", "timeline-node-card");
        const dateEl = createEl("span", "timeline-date", item.fecha_o_epoca);
        const eventEl = createEl("span", "timeline-event-short", item.evento);

        nodeCard.appendChild(dateEl);
        nodeCard.appendChild(eventEl);
        nodeBtn.appendChild(dot);
        nodeBtn.appendChild(nodeCard);

        nodeBtn.addEventListener("click", function () {
          selectMilestone(index, true);
        });

        nodeButtons.push(nodeBtn);
        rail.appendChild(nodeBtn);
      });

      track.appendChild(rail);
    }

    function renderTimelineDetail(item) {
      detailPanel.innerHTML = "";

      const topRow = createEl("div", "timeline-detail-top");
      const badge = createEl("span", "timeline-detail-badge", item.fecha_o_epoca);
      const source = createEl(
        "span",
        "timeline-detail-source",
        "Lectura " + item.readingId + " · " + item.readingTitle
      );

      topRow.appendChild(badge);
      topRow.appendChild(source);

      const title = createEl("h4", "timeline-detail-title", item.evento);
      const text = createEl("p", "timeline-detail-text", item.relevancia);

      detailPanel.appendChild(topRow);
      detailPanel.appendChild(title);
      detailPanel.appendChild(text);
    }

    function selectMilestone(index, shouldScroll) {
      if (index < 0 || index >= timelineItems.length) return;
      activeIndex = index;

      nodeButtons.forEach(function (btn, idx) {
        const isCurrent = idx === activeIndex;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
      });

      prevBtn.disabled = activeIndex === 0;
      nextBtn.disabled = activeIndex === timelineItems.length - 1;

      renderTimelineDetail(timelineItems[activeIndex]);

      if (shouldScroll) {
        const activeNode = nodeButtons[activeIndex];
        if (activeNode) {
          const targetLeft = Math.max(
            0,
            activeNode.offsetLeft - (track.clientWidth - activeNode.offsetWidth) / 2
          );
          track.scrollTo({ left: targetLeft, behavior: "smooth" });
        }
      }
    }

    prevBtn.addEventListener("click", function () {
      selectMilestone(activeIndex - 1, true);
    });

    nextBtn.addEventListener("click", function () {
      selectMilestone(activeIndex + 1, true);
    });

    track.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        const nextIdx = Math.min(timelineItems.length - 1, activeIndex + 1);
        selectMilestone(nextIdx, true);
        if (nodeButtons[nextIdx]) nodeButtons[nextIdx].focus();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const prevIdx = Math.max(0, activeIndex - 1);
        selectMilestone(prevIdx, true);
        if (nodeButtons[prevIdx]) nodeButtons[prevIdx].focus();
      }
    });

    renderTimelineTrack();
    selectMilestone(0, false);
  }

  
  function initLecturasSection() {
    const tabsContainer = document.getElementById("lecturas-tabs");
    const sheetContainer = document.getElementById("lectura-sheet");

    if (lecturas.length === 0) {
      sheetContainer.appendChild(
        createEl("p", "empty-note", "No se encontraron lecturas disponibles.")
      );
      return;
    }

    let activeId = lecturas[0].id;
    const tabButtons = [];

    function createCharacteristicsColumn(titleText, panelModifierClass, items) {
      const panel = createEl("section", "char-panel " + panelModifierClass);
      const header = createEl("div", "char-panel-header");
      const title = createEl("h4", "char-panel-title", titleText);
      header.appendChild(title);

      const body = createEl("div", "char-panel-body");
      if (Array.isArray(items) && items.length > 0) {
        const list = createEl("ul", "char-list");
        items.forEach(function (text) {
          list.appendChild(createEl("li", "", text));
        });
        body.appendChild(list);
      } else {
        body.appendChild(
          createEl(
            "p",
            "empty-note",
            "Esta lectura no desarrolla características específicas para este bloque."
          )
        );
      }

      panel.appendChild(header);
      panel.appendChild(body);
      return panel;
    }

    function renderSheet(lectura) {
      sheetContainer.innerHTML = "";
      sheetContainer.setAttribute("aria-labelledby", "tab-lectura-" + lectura.id);

      const head = createEl("div", "lectura-sheet-head");
      head.appendChild(createEl("span", "lectura-sheet-eyebrow", "Lectura " + lectura.id));
      head.appendChild(createEl("h3", "lectura-sheet-title", lectura.titulo_corto));
      head.appendChild(createEl("p", "lectura-sheet-ref", lectura.referencia_apa));

      const descBlock = createEl("div", "lectura-description-block");
      descBlock.appendChild(createEl("h4", "lectura-block-heading", "Descripción general"));
      descBlock.appendChild(createEl("p", "lectura-description-text", lectura.descripcion));

      const columns = createEl("div", "lectura-columns");
      const eduChars = lectura.educacion ? lectura.educacion.caracteristicas : [];
      const pedChars = lectura.pedagogia ? lectura.pedagogia.caracteristicas : [];

      columns.appendChild(
        createCharacteristicsColumn("Características — Educación", "char-panel-edu", eduChars)
      );
      columns.appendChild(
        createCharacteristicsColumn("Características — Pedagogía", "char-panel-ped", pedChars)
      );

      sheetContainer.appendChild(head);
      sheetContainer.appendChild(descBlock);
      sheetContainer.appendChild(columns);
    }

    function selectReading(id) {
      activeId = id;
      const lectura = lecturas.find(function (l) { return l.id === id; }) || lecturas[0];

      tabButtons.forEach(function (btn) {
        const isCurrent = btn.dataset.id === lectura.id;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
      });

      renderSheet(lectura);
    }

    lecturas.forEach(function (lectura, index) {
      const tab = createEl("button", "lectura-tab");
      tab.type = "button";
      tab.id = "tab-lectura-" + lectura.id;
      tab.dataset.id = lectura.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", index === 0 ? "true" : "false");

      const eyebrow = createEl("span", "lectura-tab-eyebrow", "Lectura " + lectura.id);
      const title = createEl("span", "lectura-tab-title", lectura.titulo_corto);

      tab.appendChild(eyebrow);
      tab.appendChild(title);

      tab.addEventListener("click", function () {
        selectReading(lectura.id);
      });

      tabButtons.push(tab);
      tabsContainer.appendChild(tab);
    });

    selectReading(activeId);
  }

  /**
   * Genera automáticamente la lista de Referencias APA ordenada alfabéticamente.
   */
  function initReferenciasSection() {
    const listEl = document.getElementById("referencias-list");
    const refs = [];

    lecturas.forEach(function (lectura) {
      if (lectura.referencia_apa && typeof lectura.referencia_apa === "string") {
        const cleaned = lectura.referencia_apa.trim();
        if (cleaned && refs.indexOf(cleaned) === -1) {
          refs.push(cleaned);
        }
      }
    });

    refs.sort(function (a, b) {
      return a.localeCompare(b, "es", { sensitivity: "base" });
    });

    listEl.innerHTML = "";
    if (refs.length === 0) {
      listEl.appendChild(createEl("li", "empty-note", "No hay referencias registradas."));
      return;
    }

    refs.forEach(function (refText) {
      listEl.appendChild(createEl("li", "", refText));
    });
  }

  /**
   * Navegación móvil 
   */
  function initNavigation() {
    const navToggle = document.getElementById("nav-toggle");
    const primaryNav = document.getElementById("primary-nav");
    const navLinks = Array.from(document.querySelectorAll(".nav-link"));
    const sections = Array.from(document.querySelectorAll("main > section[id]"));

    if (navToggle && primaryNav) {
      navToggle.addEventListener("click", function () {
        const isOpen = primaryNav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });

      navLinks.forEach(function (link) {
        link.addEventListener("click", function () {
          if (primaryNav.classList.contains("is-open")) {
            primaryNav.classList.remove("is-open");
            navToggle.setAttribute("aria-expanded", "false");
          }
        });
      });
    }

    function setActiveNav(sectionId) {
      navLinks.forEach(function (link) {
        link.classList.toggle("is-active", link.dataset.section === sectionId);
      });
    }

    if ("IntersectionObserver" in window && sections.length > 0) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              setActiveNav(entry.target.id);
            }
          });
        },
        {
          rootMargin: "-25% 0px -65% 0px",
          threshold: 0
        }
      );

      sections.forEach(function (sec) {
        observer.observe(sec);
      });

      window.addEventListener("scroll", function () {
        const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
        if (atBottom && sections.length > 0) {
          setActiveNav(sections[sections.length - 1].id);
        }
      }, { passive: true });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initConceptSection({
      sectionKey: "educacion",
      cardThemeClass: "author-card-edu",
      filterBarId: "edu-filter-bar",
      authorsGridId: "edu-authors-grid",
      prevBtnId: "edu-tl-prev",
      nextBtnId: "edu-tl-next",
      trackId: "edu-tl-track",
      detailId: "edu-tl-detail"
    });

    initConceptSection({
      sectionKey: "pedagogia",
      cardThemeClass: "author-card-ped",
      filterBarId: "ped-filter-bar",
      authorsGridId: "ped-authors-grid",
      prevBtnId: "ped-tl-prev",
      nextBtnId: "ped-tl-next",
      trackId: "ped-tl-track",
      detailId: "ped-tl-detail"
    });

    initLecturasSection();
    initReferenciasSection();
    initNavigation();
  });
})();
