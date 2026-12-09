(() => {
  const inEnglish = document.documentElement.lang.toLowerCase().startsWith("en");
  const t = (zh, en) => inEnglish ? en : zh;

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function labelButtons(buttons, dataKey, selected) {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset[dataKey] === selected));
    }
  }

  function mountProjectFilters() {
    const filters = document.getElementById("project-filters");
    const count = document.getElementById("project-count");
    const entries = [...document.querySelectorAll(".project-entry[data-tags]")];
    if (!filters || !entries.length) return;
    const buttons = [...filters.querySelectorAll("button[data-filter]")];
    if (!buttons.length) return;

    function select(tag) {
      const visible = entries.filter((entry) => {
        const matches = tag === "all" || entry.dataset.tags.trim().split(/\s+/).includes(tag);
        entry.hidden = !matches;
        return matches;
      }).length;
      labelButtons(buttons, "filter", tag);
      if (count) count.textContent = t(`显示 ${visible} 个项目`, `${visible} ${visible === 1 ? "project" : "projects"} shown`);
    }

    if (count) count.setAttribute("aria-live", "polite");
    buttons.forEach((button) => button.addEventListener("click", () => select(button.dataset.filter)));
    window.addEventListener("hashchange", () => {
      const target = entries.find((entry) => `#${entry.id}` === window.location.hash);
      if (target?.hidden) {
        select("all");
        target.scrollIntoView();
      }
    });
    select("all");
    filters.hidden = false;
  }

  function mountEvidenceDialog() {
    const dialog = document.getElementById("evidence-dialog");
    const title = document.getElementById("dialog-title");
    const container = document.getElementById("dialog-media");
    const copy = document.getElementById("dialog-copy");
    if (!dialog?.showModal || !title || !container || !copy) return;
    let opener;

    dialog.querySelectorAll("[data-dialog-close]").forEach((button) => {
      button.addEventListener("click", () => dialog.close());
    });
    dialog.addEventListener("close", () => {
      container.replaceChildren();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = undefined;
    });
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) {
        dialog.close();
      }
    });

    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href][data-evidence-kind]");
      if (!link || dialog.open || link.hasAttribute("download")) return;
      const kind = link.dataset.evidenceKind;
      if (kind !== "image" && kind !== "video") return;
      let asset;
      try {
        asset = new URL(link.href, document.baseURI);
      } catch {
        return;
      }
      const isLocalPreview = asset.protocol === "file:" && window.location.protocol === "file:";
      const isSameSite = ["http:", "https:"].includes(asset.protocol) && asset.origin === window.location.origin;
      if (!isLocalPreview && !isSameSite) return;
      const name = link.dataset.title || link.textContent.trim() || t("项目证据", "Project evidence");

      title.textContent = name;
      try {
        dialog.showModal();
      } catch {
        return;
      }
      event.preventDefault();
      opener = link;
      const media = node(kind === "image" ? "img" : "video");
      if (kind === "image") {
        media.alt = name;
        media.decoding = "async";
      } else {
        media.controls = true;
        media.playsInline = true;
        media.preload = "metadata";
        media.setAttribute("aria-label", name);
      }
      const original = node("a", kind === "image" ? t("打开原图", "Open original image") : t("打开原视频", "Open original video"));
      original.href = asset.href;
      original.target = "_blank";
      original.rel = "noopener";
      copy.replaceChildren(document.createTextNode(link.dataset.caption || ""), " ", original);
      container.replaceChildren(media);
      media.src = asset.href;
    });
  }

  // Representative rows used only by the contextual workflow walkthrough.
  // Eligibility needs an order ID. The first occurrence of each ID wins.
  const mockRecords = [
    { id: "S01", state: "paid", amount: 199 },
    { id: "S02", state: "open", amount: 0 },
    { id: "S01", state: "paid", amount: 199 },
    { id: "S03", state: "refund", amount: 199 },
    { id: "", state: "paid", amount: 199 },
    { id: "S04", state: "paid", amount: 299 },
  ];

  function auditRecords(records) {
    const ids = new Set();
    const valid = [];
    const review = [];
    let duplicates = 0;
    for (const record of records) {
      if (!record.id) {
        review.push(record);
      } else if (ids.has(record.id)) {
        duplicates++;
      } else {
        ids.add(record.id);
        valid.push(record);
      }
    }
    const paid = valid.filter((record) => record.state === "paid");
    return { valid, paid, review, duplicates, settled: paid.reduce((total, record) => total + record.amount, 0) };
  }

  const number = new Intl.NumberFormat(inEnglish ? "en-US" : "zh-CN");
  const percent = new Intl.NumberFormat(inEnglish ? "en-US" : "zh-CN", {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const yuan = new Intl.NumberFormat(inEnglish ? "en-US" : "zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 2,
  });

  function addMetrics(target, metrics) {
    const list = node("dl", "", "editorial-example-metrics");
    for (const [label, value] of metrics) {
      const cell = node("div");
      cell.append(node("dt", label), node("dd", value));
      list.append(cell);
    }
    target.append(list);
  }

  function recordTable() {
    const states = { paid: t("已支付", "Paid"), open: t("未支付", "Unpaid"), refund: t("已退款", "Refunded") };
    const scroll = node("div", "", "editorial-example-table");
    scroll.tabIndex = 0;
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", t("模拟订单表", "Mock order table"));
    const table = node("table");
    const header = table.createTHead().insertRow();
    for (const column of [t("订单号", "Order ID"), t("状态", "State"), t("金额", "Amount")]) {
      const cell = node("th", column);
      cell.scope = "col";
      header.append(cell);
    }
    const body = table.createTBody();
    for (const record of mockRecords) {
      const row = body.insertRow();
      for (const value of [record.id || "—", states[record.state], yuan.format(record.amount)]) {
        row.insertCell().textContent = value;
      }
    }
    scroll.append(table);
    return scroll;
  }

  function mountWalkthrough() {
    const audit = auditRecords(mockRecords);
    for (const example of document.querySelectorAll("details[data-walkthrough]")) {
      const controls = example.querySelector("[data-workflow-controls]");
      const output = example.querySelector("[data-workflow-output]");
      const buttons = [...example.querySelectorAll("button[data-workflow-mode]")];
      if (!output || !buttons.length) continue;
      output.setAttribute("aria-live", "polite");

      function show(mode) {
        const view = node("div", "", "editorial-example");
        view.append(node("p", t("流程示例 · 模拟记录", "Representative workflow · mock records"), "editorial-example-note"));
        if (mode === "raw") {
          view.append(recordTable());
        } else if (mode === "analysis") {
          const review = node("ul");
          review.append(
            node("li", t(`同一订单号仅计一次，剔除 ${audit.duplicates} 条重复记录。`, `Count each order once. Remove ${audit.duplicates} duplicate row.`)),
            node("li", t(`${audit.review.length} 条缺少订单号，留待人工核对，不纳入计算。`, `Hold ${audit.review.length} row without an ID for manual review. Exclude it from metrics.`)),
            node("li", t("退款记录保留在有效订单分母，成交额和已支付笔数均不计退款。", "Keep refunded orders in the eligible denominator. Exclude refunds from paid count and revenue.")),
          );
          view.append(review);
        } else if (mode === "output") {
          addMetrics(view, [
            [t("有效／原始", "Eligible / raw"), `${audit.valid.length} / ${mockRecords.length}`],
            [t("支付率", "Paid rate"), percent.format(audit.paid.length / audit.valid.length)],
            [t("未退款成交额", "Revenue excluding refunds"), yuan.format(audit.settled)],
          ]);
          view.append(node("p", t("支付率以未退款的支付笔数除以有效订单笔数计算。", "Paid rate divides paid, non-refunded orders by eligible orders.")));
        } else {
          return;
        }
        labelButtons(buttons, "workflowMode", mode);
        output.replaceChildren(view);
      }

      buttons.forEach((button) => button.addEventListener("click", () => show(button.dataset.workflowMode)));
      show("raw");
      if (controls) controls.hidden = false;
    }
  }

  function mountChannelExample() {
    const sales = 1000;
    const scenarios = {
      a: { fixed: 150, rate: .1 },
      b: { fixed: 0, rate: .18 },
    };
    const costOf = ({ fixed, rate }) => fixed + Math.round(sales * rate);
    for (const example of document.querySelectorAll("[data-channel-comparison]")) {
      const controls = example.querySelector("[data-channel-controls]");
      const output = example.querySelector("[data-channel-output]");
      const buttons = [...example.querySelectorAll("button[data-channel-mode]")];
      if (!output || !buttons.length) continue;
      output.setAttribute("aria-live", "polite");

      function show(mode) {
        const scenario = scenarios[mode];
        if (!scenario) return;
        const view = node("div", "", "editorial-example");
        view.append(node("p", t("算例 · 模拟数据", "Worked example · mock data"), "editorial-example-note"));
        addMetrics(view, [
          [t("固定费用", "Fixed fee"), yuan.format(scenario.fixed)],
          [t("分佣比例", "Commission rate"), percent.format(scenario.rate)],
          [t("合作费用", "Total creator fee"), yuan.format(costOf(scenario))],
        ]);
        const difference = yuan.format(costOf(scenarios.a) - costOf(scenarios.b));
        view.append(node("p", t(
          `按此示例的成交额，纯佣合作费用低 ${difference}。成交额变化时，差额也会变化。`,
          `At this sales volume, commission-only costs ${difference} less. The difference changes with sales.`,
        )));
        labelButtons(buttons, "channelMode", mode);
        output.replaceChildren(view);
      }

      buttons.forEach((button) => button.addEventListener("click", () => show(button.dataset.channelMode)));
      show("a");
      if (controls) controls.hidden = false;
    }
  }

  mountProjectFilters();
  mountEvidenceDialog();
  mountWalkthrough();
  mountChannelExample();
})();
