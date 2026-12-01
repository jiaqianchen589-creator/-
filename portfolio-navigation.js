(() => {
  const chapterLinks = [...document.querySelectorAll("[data-chapter-link]")];
  const chapters = chapterLinks
    .map((link) => document.getElementById(link.hash.slice(1)))
    .filter(Boolean);
  const progressBar = document.getElementById("chapter-progress");

  if (chapters.length && progressBar) {
    const topbar = document.querySelector(".topbar");
    const page = document.documentElement;
    let activeId;
    let updatePending = false;

    function updateReadingPosition() {
      updatePending = false;
      const viewportHeight = window.innerHeight;
      const scrollLength = page.scrollHeight - viewportHeight;
      const progress = scrollLength > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollLength)) : 0;
      progressBar.style.setProperty("--progress", progress.toFixed(4));

      const headerBottom = topbar?.getBoundingClientRect().bottom ?? 0;
      const scrollPadding = parseFloat(window.getComputedStyle(page).scrollPaddingTop) || 0;
      let current = chapters[0];
      for (const chapter of chapters) {
        const scrollMargin = parseFloat(window.getComputedStyle(chapter).scrollMarginTop) || 0;
        const readingLine = Math.max(headerBottom + 32, scrollPadding + scrollMargin + 2);
        if (chapter.getBoundingClientRect().top <= readingLine) current = chapter;
      }
      if (progress >= 0.998) current = chapters[chapters.length - 1];
      if (current.id === activeId) return;

      activeId = current.id;
      for (const link of chapterLinks) {
        if (link.hash === "#" + activeId) {
          link.setAttribute("aria-current", "location");
          const nav = link.closest("nav");
          if (nav && nav.scrollWidth > nav.clientWidth) {
            const viewport = nav.getBoundingClientRect();
            const tab = link.getBoundingClientRect();
            if (tab.right > viewport.right) nav.scrollLeft += tab.right - viewport.right;
            if (tab.left < viewport.left) nav.scrollLeft -= viewport.left - tab.left;
          }
        } else {
          link.removeAttribute("aria-current");
        }
      }
    }

    function requestReadingUpdate() {
      if (updatePending) return;
      updatePending = true;
      window.requestAnimationFrame(updateReadingPosition);
    }

    window.addEventListener("scroll", requestReadingUpdate, { passive: true });
    window.addEventListener("resize", requestReadingUpdate);
    if ("ResizeObserver" in window) {
      new ResizeObserver(requestReadingUpdate).observe(document.body);
    }
    updateReadingPosition();
  }

  const perspectives = {
    all: "业务诊断、工具交付、内容增长与商业研究，按完整路径查看。",
    ai: "把 SOP 变成规则、工具与复核流程。7 项业务工具，三类销转分析由约 2 天缩短至约 1 小时。",
    strategy: "拆解漏斗并定位付费断点。网易案例中，市场端订单 1,866 → 1,304，首周期投入产出比 2.25 → 1.57。",
    content: "用内容验证用户判断。公众号累计 38 万+ 浏览，舞蹈短视频单条 78 万播放。",
  };
  const perspectiveButtons = [...document.querySelectorAll("[data-perspective]")];
  const perspectiveNote = document.getElementById("perspective-note");
  const evidence = [...document.querySelectorAll("[data-evidence]")].map((element) => ({
    element,
    roles: element.dataset.evidence.split(/\s+/),
  }));

  function selectPerspective(role) {
    perspectiveNote.textContent = perspectives[role];
    for (const button of perspectiveButtons) {
      const selected = button.dataset.perspective === role;
      button.setAttribute("aria-pressed", String(selected));
      button.classList.toggle("active", selected);
    }
    for (const { element, roles } of evidence) {
      element.classList.toggle("is-relevant", role !== "all" && roles.includes(role));
    }
  }

  if (perspectiveNote && perspectiveButtons.length) {
    for (const button of perspectiveButtons) {
      button.addEventListener("click", () => selectPerspective(button.dataset.perspective));
    }
    const selected = perspectiveButtons.find((button) => button.getAttribute("aria-pressed") === "true");
    selectPerspective(selected?.dataset.perspective ?? "all");
  }

  const scenarios = {
    schedule: {
      quote: "孩子周三有别的课，这段时间先不报了。",
      ai: "候选归因｜时间不合适",
      review: "核实是单次冲突还是固定时段不合适，记录下次考试、假期或课程节点，再确定跟进时间。",
    },
    value: {
      quote: "这个价位有点高，我回去再考虑一下。",
      ai: "候选归因｜价格顾虑",
      review: "核实是预算有限还是课程权益尚未讲清，再把家长关心的服务与实际包含的权益逐项对照。",
    },
    compare: {
      quote: "孩子已经在别的地方补课了，暂时不打算换。",
      ai: "候选归因｜已有补习",
      review: "问清现有安排和具体不满意的地方，再判断是否有当前补习没覆盖的需求。",
    },
  };
  const scenarioButtons = [...document.querySelectorAll("[data-attribution-scenario]")];
  const quote = document.getElementById("attribution-quote");
  const candidate = document.getElementById("attribution-ai");
  const review = document.getElementById("attribution-review");

  function selectScenario(key) {
    const scenario = scenarios[key];
    quote.textContent = scenario.quote;
    candidate.textContent = scenario.ai;
    review.textContent = scenario.review;
    for (const button of scenarioButtons) {
      const selected = button.dataset.attributionScenario === key;
      button.setAttribute("aria-pressed", String(selected));
      button.classList.toggle("active", selected);
    }
  }

  if (scenarioButtons.length && quote && candidate && review) {
    for (const button of scenarioButtons) {
      button.addEventListener("click", () => selectScenario(button.dataset.attributionScenario));
    }
    const selected = scenarioButtons.find((button) => button.getAttribute("aria-pressed") === "true");
    selectScenario(selected?.dataset.attributionScenario ?? "schedule");
  }

  function revealLinkedEvidence() {
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    let unfolded = false;
    let drawer = target.closest("details");
    while (drawer) {
      if (!drawer.open) {
        drawer.open = true;
        unfolded = true;
      }
      drawer = drawer.parentElement?.closest("details");
    }
    if (unfolded) {
      window.requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    }
  }

  window.addEventListener("hashchange", revealLinkedEvidence);
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || !(event.target instanceof Element)) return;
    const link = event.target.closest("a[href^='#']");
    if (link?.hash === window.location.hash) revealLinkedEvidence();
  });
  revealLinkedEvidence();
})();
