const links = {
  attribution: "https://time-objection-review.pages.dev/",
  orders: "https://main.new-world-training.pages.dev/data-analysis/",
  template: "https://7d61cb86.new-world-internal-workbench.pages.dev/home",
  attendance: "https://my.feishu.cn/share/base/webpage/shrcnh2q9KZIKNFUDsiqb58P8Sh",
  onboarding: "https://xinshijie-training-camp-day1-day7.netlify.app/",
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function renderResult(panel, html) {
  panel.querySelector(".lab-result").innerHTML = html;
}

function resultPanel(title) {
  return `<div class="lab-result-card"><h3>${title}</h3><div class="lab-result" aria-live="polite" aria-atomic="true"></div></div>`;
}

function controls(values, selected = values[0][0]) {
  return values.map(([value, label]) =>
    `<option value="${escapeHtml(value)}"${value === selected ? " selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

function exampleButtons(examples, label) {
  return `<div class="lab-pills" aria-label="${label}">${examples.map(([key, name]) =>
    `<button type="button" data-example="${key}">${name}</button>`).join("")}</div>`;
}

function downloadCSV(text, filename) {
  const objectURL = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = objectURL;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectURL), 1000);
}

function mountAttribution(panel, t) {
  const scenarios = {
    schedule: t("孩子周三有补习，开课时间和原来的安排撞了，先不报名了。", "My child already has tutoring on Wednesdays. The class time clashes, so we won't enroll yet."),
    price: t("这个价格超出预算，我还想比较一下同价位包含哪些服务。", "The price is beyond our budget. I'd like to compare what services are included."),
    unclear: t("我回去和家人商量一下，有消息再说。", "I'll discuss it with my family and let you know."),
  };
  const rules = [
    {
      label: t("时间冲突", "Schedule conflict"),
      words: [/时间|时段|撞课|撞了|周[一二三四五六日天]|没空|档期/g, /\b(?:schedule|time conflict|clash\w*|Wednesday|not available)\b/gi],
      ask: t("追问是单次冲突，还是课程时段长期不合适。记录下次可联系的节点。", "Check whether this is a one-time or recurring conflict. Ask when a follow-up would help."),
    },
    {
      label: t("预算与权益", "Budget / scope"),
      words: [/价格|预算|太贵|收费|同价位|权益|性价比/g, /\b(?:price|pricing|budget|cost|expensive)\b/gi],
      ask: t("区分预算不足与权益没讲清。逐项核对对方关心的服务。", "Distinguish an actual budget limit from unclear benefits. Verify what the customer expects to be included."),
    },
    {
      label: t("已有替代方案", "Existing alternative"),
      words: [/已有|已经.*补习|有补习|换机构|别的机构|别的地方|报了别/g, /\b(?:already (?:has|have).*?tutoring|another provider|existing tutor|another course)\b/gi],
      ask: t("核实当前方案解决了什么、还有哪些不满意。", "Confirm what the existing arrangement solves and where it falls short."),
    },
    {
      label: t("信任与证据", "Trust / evidence"),
      words: [/效果|口碑|案例|资质|靠谱吗|能不能提高|体验课/g, /\b(?:proof|results|reviews|credible|trial|credentials)\b/gi],
      ask: t("确认需要哪类证据，再提供与对方需求相符的案例。", "Ask what evidence would help before sharing a relevant example."),
    },
  ];
  panel.innerHTML = `
    <div class="lab-grid"><form class="lab-form">
      <label>${t("客户原话或模拟对话", "Customer statement or mock dialogue")}
        <textarea name="utterance" rows="5" maxlength="1200" required>${escapeHtml(scenarios.schedule)}</textarea>
      </label>
      ${exampleButtons([["schedule", t("时间", "Schedule")], ["price", t("价格", "Price")], ["unclear", t("信号不明", "Unclear")]], t("填入模拟场景", "Load a mock example"))}
      <button class="lab-action" type="submit">${t("初筛归因", "Classify statement")}</button>
      <small>${t("规则在浏览器中运行，支持中英文关键词。请使用模拟话术。", "Chinese and English keyword rules run in your browser. Use mock dialogue.")}</small>
    </form>${resultPanel(t("候选归因与人工复核", "Candidate labels and human review"))}</div>`;
  const form = panel.querySelector("form");
  const field = form.elements.utterance;
  function classify() {
    const text = field.value.trim();
    if (!text) {
      renderResult(panel, `<p>${t("请输入一条客户原话。", "Enter a customer statement.")}</p>`);
      return;
    }
    const scored = rules.map((rule) => ({
      ...rule,
      matches: [...new Set(rule.words.flatMap((pattern) => text.match(pattern) ?? []))],
    })).filter((rule) => rule.matches.length).sort((left, right) => right.matches.length - left.matches.length);
    if (!scored.length) {
      renderResult(panel, `<p class="lab-flag">${t("暂无法归因 · 待人工复核", "Unresolved · human review needed")}</p><p>${t("未识别到明确的异议信号。可追问：现在主要卡在哪一点？", "No clear objection signal. Ask which issue is holding the decision up.")}</p>`);
      return;
    }
    renderResult(panel, `
      <p class="lab-flag">${scored.length > 1 ? t("多重信号 · 确认主因", "Mixed signals · confirm primary reason") : t("候选结果 · 待人工确认", "Candidate · confirm manually")}</p>
      <ol class="lab-ranked">${scored.map((item) => `<li><strong>${item.label}</strong><small>${t("命中", "Matched")}: ${escapeHtml(item.matches.join(" · "))}</small><p>${item.ask}</p></li>`).join("")}</ol>`);
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    classify();
  });
  form.querySelectorAll("[data-example]").forEach((button) => button.addEventListener("click", () => {
    field.value = scenarios[button.dataset.example];
    classify();
  }));
  classify();
}

// Mock order ledger. Each recognized order ID represents one eligible record.
const mockOrders = [
  ["M01", "P01", "organic", 199, "paid"], ["M02", "P01", "organic", 0, "pending"],
  ["M03", "P01", "organic", 199, "paid"], ["M03", "P01", "organic", 199, "paid"],
  ["M04", "P01", "partner", 199, "paid"], ["M05", "P01", "partner", 0, "pending"],
  ["M06", "P01", "partner", 0, "pending"], ["M07", "P01", "partner", 199, "refunded"],
  ["M08", "P02", "organic", 299, "paid"], ["M09", "P02", "organic", 299, "paid"],
  ["M10", "P02", "organic", 0, "pending"], ["M11", "P02", "organic", -10, "paid"],
  ["M12", "P02", "partner", 299, "paid"], ["M13", "P02", "partner", 299, "paid"],
  ["M14", "P02", "partner", 0, "pending"], ["", "P02", "partner", 0, "pending"],
];

function mountOrders(panel, t, locale) {
  const channelNames = { organic: t("自然流量", "Organic"), partner: t("合作渠道", "Partner") };
  const stateNames = { paid: t("已支付", "Paid"), pending: t("待支付", "Pending"), refunded: t("已退款", "Refunded") };
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "CNY", maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  panel.innerHTML = `
    <div class="lab-grid"><form class="lab-form">
      <label>${t("期次", "Period")}<select name="period">${controls([["all", t("全部期次", "All periods")], ["P01", "P01"], ["P02", "P02"]])}</select></label>
      <label>${t("渠道", "Channel")}<select name="channel">${controls([["all", t("全部渠道", "All channels")], ...Object.entries(channelNames)])}</select></label>
      <div class="lab-actions"><button class="lab-action" type="submit">${t("清洗与分析", "Clean and analyze")}</button><button class="lab-secondary" type="button" data-export>${t("下载清洗后的 CSV", "Download clean CSV")}</button></div>
      <small>${t("模拟规则：删除空编号、重复行和负金额。支付率按有效订单口径计算，成交额排除退款。", "Mock rules: remove missing IDs, duplicate rows and negative amounts. Conversion uses valid orders. GMV excludes refunds.")}</small>
    </form>${resultPanel(t("清洗结果", "Cleaning result"))}</div>
    <details class="lab-table-drawer" open><summary>${t("查看有效订单", "View valid orders")}</summary><div class="lab-table" tabindex="0" role="region" aria-label="${t("有效订单表", "Valid orders table")}"></div></details>`;
  const form = panel.querySelector("form");
  const table = panel.querySelector(".lab-table");
  let cleanRows = [];
  function run() {
    const rows = mockOrders.filter(([, period, channel]) =>
      [period, "all"].includes(form.elements.period.value) && [channel, "all"].includes(form.elements.channel.value));
    const seen = new Set();
    cleanRows = rows.filter(([id, period, , amount]) => {
      const key = `${period}:${id}`;
      if (!id || seen.has(key) || amount < 0) return false;
      seen.add(key);
      return true;
    });
    const settled = cleanRows.filter((row) => row[4] === "paid");
    const gmv = settled.reduce((sum, row) => sum + row[3], 0);
    const bars = Object.entries(channelNames).flatMap(([key, name]) => {
      const all = cleanRows.filter((row) => row[2] === key).length;
      const paid = settled.filter((row) => row[2] === key).length;
      return all ? [`<div class="lab-bar"><span>${name}</span><meter min="0" max="100" value="${100 * paid / all}" aria-label="${name}"></meter><b>${percent.format(paid / all)} · ${paid}/${all}</b></div>`] : [];
    });
    renderResult(panel, `
      <dl class="lab-metrics">
        <div><dt>${t("有效 / 原始", "Valid / raw")}</dt><dd>${cleanRows.length} / ${rows.length}</dd></div>
        <div><dt>${t("支付率", "Paid rate")}</dt><dd>${cleanRows.length ? percent.format(settled.length / cleanRows.length) : "—"}</dd></div>
        <div><dt>${t("已支付成交额", "Paid GMV")}</dt><dd>${money.format(gmv)}</dd></div>
      </dl>
      <p><strong>${t("清洗剔除", "Rows removed")}: ${rows.length - cleanRows.length}</strong></p>
      <div class="lab-bars">${bars.join("")}</div>`);
    const headings = [t("订单", "Order"), t("期次", "Period"), t("渠道", "Channel"), t("金额", "Amount"), t("状态", "Status")];
    table.innerHTML = `<table><thead><tr>${headings.map((heading) => `<th scope="col">${heading}</th>`).join("")}</tr></thead>
      <tbody>${cleanRows.map(([id, period, channel, amount, state]) =>
        `<tr><td>${id}</td><td>${period}</td><td>${channelNames[channel]}</td><td>${money.format(amount)}</td><td>${stateNames[state]}</td></tr>`).join("")}</tbody></table>`;
  }
  form.addEventListener("submit", (event) => { event.preventDefault(); run(); });
  form.addEventListener("change", run);
  form.querySelector("[data-export]").addEventListener("click", () => {
    const csv = [["mock_id", "period", "channel", "amount_cny", "status"], ...cleanRows]
      .map((row) => row.join(",")).join("\r\n");
    downloadCSV(csv, "sample-orders-clean.csv");
  });
  run();
}

function mountTemplate(panel, t) {
  const formats = {
    sop: {
      title: t("工作流程 SOP", "Workflow SOP"),
      steps: t("1. 记录输入及口径\n2. 执行标准步骤并留痕\n3. 标记异常，转人工复核", "1. Confirm inputs and definitions\n2. Run the standard steps and log changes\n3. Flag exceptions for manual review"),
    },
    experiment: {
      title: t("增长实验简报", "Growth experiment brief"),
      steps: t("1. 保存基线及观察窗口\n2. 明确实验与对照组\n3. 核对核心指标和风险护栏", "1. Record the baseline and time window\n2. Define test and control groups\n3. Check primary metrics and guardrails"),
    },
    review: {
      title: t("周度经营复盘", "Weekly business review"),
      steps: t("1. 与前期统一分母及口径\n2. 按期次或渠道定位波动\n3. 记录原因、负责人及验证时间", "1. Align denominators and definitions\n2. Isolate shifts by period or channel\n3. Record cause, owner and review date"),
    },
  };
  panel.innerHTML = `
    <div class="lab-grid"><form class="lab-form">
      <label>${t("模板", "Template")}<select name="format">${controls(Object.entries(formats).map(([key, format]) => [key, format.title]))}</select></label>
      <label>${t("业务场景", "Business context")}<input name="context" maxlength="120" required value="${t("新班开营后的订单复盘", "Order review after a new cohort launch")}"></label>
      <label>${t("核心指标", "Primary metric")}<input name="metric" maxlength="60" value="${t("有效订单支付率", "Paid rate among valid orders")}"></label>
      <label>${t("负责人", "Owner")}<input name="owner" maxlength="60" value="${t("增长运营", "Growth operations")}"></label>
      <button class="lab-action" type="submit">${t("生成草稿", "Generate draft")}</button>
    </form><div class="lab-result-card"><label class="lab-output-label">${t("可编辑草稿", "Editable draft")}
      <textarea rows="12" spellcheck="false"></textarea></label>
      <div class="lab-actions"><button class="lab-secondary" type="button" data-copy>${t("复制草稿", "Copy draft")}</button><small data-copy-status role="status"></small></div>
    </div></div>`;
  const form = panel.querySelector("form");
  const output = panel.querySelector(".lab-result-card textarea");
  const status = panel.querySelector("[data-copy-status]");
  function generate() {
    const format = formats[form.elements.format.value];
    const empty = t("待补充", "To be defined");
    output.value = [
      format.title,
      `${t("业务场景", "Context")}: ${form.elements.context.value.trim() || empty}`,
      `${t("核心指标", "Primary metric")}: ${form.elements.metric.value.trim() || empty}`,
      `${t("负责人", "Owner")}: ${form.elements.owner.value.trim() || empty}`,
      "", format.steps, "",
      `${t("复核与交付", "Review and delivery")}: ${t("核验数据口径、样本及例外后再交付。", "Verify the metrics, sample and exceptions before delivery.")}`,
    ].join("\n");
    status.textContent = t("草稿已生成", "Draft generated");
  }
  form.addEventListener("submit", (event) => { event.preventDefault(); generate(); });
  panel.querySelector("[data-copy]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = t("已复制", "Copied");
    } catch {
      output.select();
      status.textContent = t("已选中草稿，请手动复制。", "Draft selected. Copy it manually.");
    }
  });
  generate();
}

function mountAttendance(panel, t, locale) {
  const presets = {
    normal: { count: "200", rate: "52.8", type: "live", matched: true, duplicate: false, confirmed: false },
    missing: { count: "200", rate: "", type: "live", matched: true, duplicate: false, confirmed: false },
    duplicate: { count: "240", rate: "52.8", type: "live", matched: true, duplicate: true, confirmed: false },
    pseudo: { count: "200", rate: "52.8", type: "replay", matched: true, duplicate: false, confirmed: false },
    zero: { count: "200", rate: "0", type: "live", matched: true, duplicate: false, confirmed: false },
  };
  panel.innerHTML = `
    <div class="lab-grid"><form class="lab-form">
      ${exampleButtons([["normal", t("常规", "Standard")], ["missing", t("无历史数据", "Missing rate")], ["duplicate", t("跨期重复", "Duplicate")], ["pseudo", t("伪直播", "Replay")], ["zero", t("历史 0 值", "Zero rate")]], t("填入模拟异常", "Load a mock exception"))}
      <div class="lab-input-grid">
        <label>${t("报名人数", "Registrants")}<input type="number" name="count" min="0" max="100000" step="1" required></label>
        <label>${t("历史到课率 (%)", "Historical attendance (%)")}<input type="number" name="rate" min="0" max="100" step="0.01"></label>
      </div>
      <label>${t("课程类型", "Class type")}<select name="type">${controls([["live", t("真实直播", "Live class")], ["replay", t("伪直播／回放", "Simulated live / replay")]])}</select></label>
      <label class="lab-check"><input name="matched" type="checkbox">${t("已匹配课程与期次", "Course and period matched")}</label>
      <label class="lab-check"><input name="duplicate" type="checkbox">${t("存在跨期重复行", "Cross-period duplicate present")}</label>
      <label class="lab-check"><input name="confirmed" type="checkbox">${t("人工确认历史 0% 为有效值", "Historical 0% manually confirmed")}</label>
      <button class="lab-action" type="submit">${t("校验并预测", "Validate and estimate")}</button>
    </form>${resultPanel(t("校验结果", "Validation result"))}</div>`;
  const form = panel.querySelector("form");
  const number = new Intl.NumberFormat(locale);
  function run() {
    const { count, rate, type, matched, duplicate, confirmed } = form.elements;
    const countValue = count.valueAsNumber;
    const rateValue = rate.valueAsNumber;
    const issues = [];
    if (!Number.isInteger(countValue) || countValue < 0 || countValue > 100000) issues.push(t("请核对有效报名人数。", "Enter a valid registrant count."));
    if (!matched.checked) issues.push(t("课程和期次不匹配，先核对主键。", "Check the course and period keys before proceeding."));
    if (duplicate.checked) issues.push(t("跨期重复行需要去重确认。", "Review and deduplicate the cross-period record."));
    if (type.value !== "live") issues.push(t("回放与伪直播不纳入直播到课率分母。", "Replay records do not belong in the live attendance denominator."));
    if (!rate.value || !Number.isFinite(rateValue) || rateValue < 0 || rateValue > 100) issues.push(t("历史到课率缺失或无效，请补充。", "Supply a valid historical attendance rate."));
    if (rateValue === 0 && !confirmed.checked) issues.push(t("0% 可能是未刷新数据，须人工确认。", "0% may indicate stale data. Verify before using it."));
    if (issues.length) {
      renderResult(panel, `<p class="lab-flag lab-flag--blocked">${t("暂缓生成 · 待人工复核", "Blocked · human review needed")}</p><ul>${issues.map((issue) => `<li>${issue}</li>`).join("")}</ul>`);
      return;
    }
    const estimate = Math.round(countValue * rateValue / 100);
    renderResult(panel, `<strong class="lab-big-number">${number.format(estimate)}</strong>
      <p>${t("预计到课人数", "Estimated attendees")}</p>
      <p class="lab-formula">${number.format(countValue)} × ${number.format(rateValue)}% = ${number.format(estimate)} ${t("（四舍五入）", "(rounded)")}</p>
      <p class="lab-flag">${t("校验通过 · 可生成模拟出勤卡", "Validation passed · sample card ready")}</p>`);
  }
  function load(key) {
    for (const [field, value] of Object.entries(presets[key])) {
      if (typeof value === "boolean") form.elements[field].checked = value;
      else form.elements[field].value = value;
    }
    run();
  }
  form.addEventListener("submit", (event) => { event.preventDefault(); run(); });
  form.querySelectorAll("[data-example]").forEach((button) => button.addEventListener("click", () => load(button.dataset.example)));
  load("normal");
}

const onboardingTasks = [
  [["走读业务链路", "Walk through the funnel"], ["确认岗位分工", "Map role ownership"], ["整理关键名词", "Create a glossary"]],
  [["练习字段对齐", "Align input fields"], ["确认分母口径", "Verify denominator definitions"], ["写出数据核验清单", "Write a data QA checklist"]],
  [["清洗模拟订单", "Clean sample orders"], ["对比两类渠道", "Compare two channels"], ["记录付费断点", "Identify payment bottlenecks"]],
  [["标记对话异议", "Tag conversation objections"], ["区分机器候选与人工结论", "Separate rule labels and human findings"], ["编写追问", "Draft follow-up questions"]],
  [["填写模拟出勤卡", "Fill a mock attendance card"], ["复核重复与缺失", "Review duplicates and missing data"], ["复算预计人数", "Recalculate expected attendance"]],
  [["用模板生成周报", "Draft a review from the template"], ["写下下一步动作", "Document the next action"], ["核对负责人及时间", "Confirm owner and timing"]],
  [["独立跑通一次流程", "Run the workflow independently"], ["列交付物", "List deliverables"], ["复盘待改事项", "Review improvements"]],
];

function mountOnboarding(panel, t) {
  const storageKey = "portfolio-v3-lab-onboarding";
  let stored = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(parsed)) stored = parsed;
  } catch { /* This demo also works with storage disabled. */ }
  const completed = new Set(stored.filter((key) => /^([1-7])-[0-2]$/.test(key)));
  panel.innerHTML = `
    <div class="lab-onboarding">
      <div class="lab-pills" aria-label="${t("七天安排", "Seven-day schedule")}">
        ${onboardingTasks.map((_, index) => `<button type="button" data-day="${index}">${t("第 " + (index + 1) + " 天", "Day " + (index + 1))}</button>`).join("")}
      </div>
      <p class="lab-progress-label" aria-live="polite"></p>
      <progress value="0" max="${onboardingTasks.length * 3}" aria-label="${t("练习进度", "Practice completion")}"></progress>
      <fieldset class="lab-day-tasks"></fieldset>
      <small>${t("示例任务勾选保留在当前浏览器。", "Sample task completion is saved in this browser.")}</small>
    </div>`;
  const progress = panel.querySelector("progress");
  const label = panel.querySelector(".lab-progress-label");
  const list = panel.querySelector(".lab-day-tasks");
  const dayButtons = [...panel.querySelectorAll("[data-day]")];
  let current = 0;
  function updateProgress() {
    progress.value = completed.size;
    label.textContent = t(`已完成 ${completed.size} / ${progress.max} 项`, `${completed.size} / ${progress.max} completed`);
  }
  function show(day) {
    current = day;
    for (const button of dayButtons) button.setAttribute("aria-pressed", String(Number(button.dataset.day) === current));
    list.innerHTML = `<legend>${t("第 " + (current + 1) + " 天任务", "Day " + (current + 1) + " tasks")}</legend>
      ${onboardingTasks[current].map(([zh, en], index) => {
        const key = `${current + 1}-${index}`;
        return `<label class="lab-check"><input type="checkbox" data-task="${key}"${completed.has(key) ? " checked" : ""}>${t(zh, en)}</label>`;
      }).join("")}`;
  }
  list.addEventListener("change", (event) => {
    const task = event.target.dataset.task;
    if (!task) return;
    if (event.target.checked) completed.add(task);
    else completed.delete(task);
    try { localStorage.setItem(storageKey, JSON.stringify([...completed])); }
    catch { /* Progress stays available for the session. */ }
    updateProgress();
  });
  dayButtons.forEach((button) => button.addEventListener("click", () => show(Number(button.dataset.day))));
  show(0);
  updateProgress();
}

function mountStoryboard(panel, t) {
  const evidence = [
    ["opening", t("前半段分镜 · 0–20 秒", "Opening storyboard · 0–20s"), "assets/evidence/portfolio-storyboard-a.png",
      t("开场钩子、材质和功能证明。原图包含镜头、口播、画面及生成要求。", "Opening hook, materials and evidence of function. The original lists shots, narration, visuals and generation requirements.")],
    ["closing", t("后半段分镜", "Closing storyboard"), "assets/evidence/portfolio-storyboard-b.png",
      t("多场景使用及转化收口。", "Usage across settings and the conversion close.")],
    ["film", t("最终成片", "Finished film"), "assets/videos/aigc-wipes-commercial.mp4",
      t("湿纸巾 AIGC 产品带货短视频。", "AIGC short commercial video for wet wipes.")],
  ];
  panel.innerHTML = `
    <div class="lab-pills" aria-label="${t("观看分镜或成片", "View a storyboard or the film")}">
      ${evidence.map(([key, title]) => `<button type="button" data-step="${key}">${title}</button>`).join("")}
    </div><div class="lab-media" aria-live="polite"></div>`;
  const buttons = [...panel.querySelectorAll("[data-step]")];
  const media = panel.querySelector(".lab-media");
  function show(index) {
    const [key, title, source, caption] = evidence[index];
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.step === key)));
    const asset = key === "film"
      ? `<video controls playsinline preload="metadata" poster="assets/evidence/aigc-wipes-poster.jpg" src="${source}" aria-label="${title}"></video>`
      : `<a href="${source}" target="_blank" rel="noopener" aria-label="${t("查看分镜原图", "Open full-size storyboard")}"><img src="${source}" alt="${title}" loading="lazy" decoding="async"></a>`;
    media.innerHTML = `<figure>${asset}<figcaption><strong>${title}</strong><p>${caption}</p>
      <a href="${source}" target="_blank" rel="noopener">${key === "film" ? t("打开原视频", "Open original video") : t("打开原图", "Open full-size original")}</a></figcaption></figure>`;
  }
  buttons.forEach((button, index) => button.addEventListener("click", () => show(index)));
  show(0);
}

const demos = {
  attribution: ["归因初筛", "Objection triage", "输入一条典型话术，查看关键词命中、候选归因与人工追问。", "Enter a mock statement to see rule matches, candidate labels and human follow-up.", mountAttribution],
  orders: ["订单分析", "Order analysis", "筛选模拟订单，查看清洗结果、渠道支付率和可下载的数据。", "Filter mock orders, inspect cleaning results and conversion, and export the cleaned rows.", mountOrders],
  template: ["运营模板", "Operations templates", "把业务场景、指标与负责人整理成可编辑的工作草稿。", "Turn a business context, metric and owner into an editable working draft.", mountTemplate],
  attendance: ["出勤卡", "Attendance card", "填入模拟报名数据，观察哪些条件会拦截预测。", "Enter mock enrollment figures and check which conditions block the estimate.", mountAttendance],
  onboarding: ["实习生地图", "Onboarding map", "走完七天示例任务，按进度练习一轮业务交付。", "Follow seven days of sample tasks and track completion in your browser.", mountOnboarding],
  storyboard: ["AIGC 分镜", "AIGC storyboard", "对照湿纸巾短片的原始分镜与成片，查看从设计到交付的材料。", "Compare the original storyboards and finished wet-wipes video.", mountStoryboard],
};

export function mountLab(root, language = "zh", initialDemo = "attribution") {
  const isEnglish = language.toLowerCase().startsWith("en");
  const t = (zh, en) => isEnglish ? en : zh;
  const locale = isEnglish ? "en-US" : "zh-CN";
  root.innerHTML = `
    <section class="product-lab" aria-labelledby="lab-title">
      <h1 id="lab-title">AI Product Lab</h1>
      <p>${t("动手试用业务规则、数据口径与交付流程。", "Try the rules, metrics and workflows behind the projects.")}</p>
      <nav class="lab-menu" aria-label="${t("演示项目", "Lab demos")}">
        ${Object.entries(demos).map(([key, [zh, en]]) => `<button type="button" data-lab-demo="${key}">${t(zh, en)}</button>`).join("")}
      </nav>
      <div class="lab-active">
        <div class="lab-demo-heading"></div>
        <div class="lab-demo-panel"></div>
      </div>
    </section>`;
  const buttons = [...root.querySelectorAll("[data-lab-demo]")];
  const heading = root.querySelector(".lab-demo-heading");
  const panel = root.querySelector(".lab-demo-panel");
  function selectDemo(key) {
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.labDemo === key));
    const [zh, en, introZh, introEn, mount] = demos[key];
    let source = links[key] ? `<a href="${links[key]}" target="_blank" rel="noopener">${t("打开原工具（可能需业务权限）", "Open original tool (access may be required)")}</a>` : "";
    if (key === "attendance") {
      source += `<span>${t("分享链接可能已失效，可直接使用下方站内演示。", "The shared link may no longer be available. Use the local demo below.")}</span>`;
    }
    const label = key === "storyboard" ? t("原始作品材料", "Original work") : t("模拟演示 · 浏览器内运行", "Mock demo · runs in your browser");
    heading.innerHTML = `<div><h2>${t(zh, en)}</h2><p>${t(introZh, introEn)}</p></div><div class="lab-source"><span>${label}</span>${source}</div>`;
    mount(panel, t, locale);
  }
  buttons.forEach((button) => button.addEventListener("click", () => selectDemo(button.dataset.labDemo)));
  selectDemo(Object.hasOwn(demos, initialDemo) ? initialDemo : "attribution");
}
