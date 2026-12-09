const ECON_DEFAULTS = {
  uv: 20000,
  conversion: 2.4,
  aov: 120,
  commission: 8,
  platformFee: 5,
  discount: 12,
  fulfillment: 16,
  product: 38,
  refund: 9,
  marketing: 5000,
  creatorFixed: 1000,
};

const FUNNEL_BASELINE = {
  traffic: 20000,
  handoff: 8,
  experience: 62,
  payment: 5.2,
  aov: 680,
  marketing: 25000,
};

const FUNNEL_FOLLOW_UP = {
  traffic: 23000,
  handoff: 8.2,
  experience: 60,
  payment: 4.1,
  aov: 680,
  marketing: 28000,
};

const MAXIMUM = 1000000000;
const percent = (value) => value / 100;

function tierRates(baseCommission) {
  return [
    { ceiling: 100, rate: percent(baseCommission) },
    { ceiling: 300, rate: percent(Math.min(100, baseCommission + 2)) },
    { ceiling: Infinity, rate: percent(Math.min(100, baseCommission + 4)) },
  ];
}

function steppedCommission(settledOrders, price, baseCommission) {
  let lowerBound = 0;
  let cost = 0;

  for (const { ceiling, rate } of tierRates(baseCommission)) {
    const ordersInTier = Math.max(0, Math.min(ceiling, settledOrders) - lowerBound);
    cost += ordersInTier * price * rate;
    lowerBound = ceiling;
  }

  return cost;
}

function calculateModel(assumptions, orders, model) {
  const paidAov = assumptions.aov - assumptions.discount;
  const settledOrders = orders * (1 - percent(assumptions.refund));
  const gmV = orders * paidAov;
  const netRevenue = settledOrders * paidAov;
  const creatorCommission = model === "fixed"
    ? netRevenue * percent(assumptions.commission)
    : steppedCommission(settledOrders, paidAov, assumptions.commission);
  const fixedCreatorFee = model === "fixed" ? assumptions.creatorFixed : 0;
  const platformFees = netRevenue * percent(assumptions.platformFee);
  const fulfillmentCosts = orders * assumptions.fulfillment;
  const productCosts = orders * assumptions.product;
  const acquisitionCost = assumptions.marketing + creatorCommission + fixedCreatorFee;
  const contribution = netRevenue - platformFees - fulfillmentCosts - productCosts - acquisitionCost;

  return {
    orders,
    gmV,
    netRevenue,
    creatorCommission,
    fixedCreatorFee,
    platformFees,
    fulfillmentCosts,
    productCosts,
    contribution,
    margin: netRevenue > 0 ? contribution / netRevenue : null,
    roi: acquisitionCost > 0 ? contribution / acquisitionCost : null,
  };
}

function breakEvenConversion(assumptions, model) {
  const { uv, refund, commission } = assumptions;
  if (uv === 0) return null;

  const profitAt = (orders) => calculateModel(assumptions, orders, model).contribution;
  const retained = 1 - percent(refund);
  // CPS uses marginal tiers. A later tier may have a negative slope, so solve
  // each interval separately to locate the earliest attainable break-even.
  const tierEdges = model === "stepped" && retained > 0
    ? tierRates(commission)
      .map(({ ceiling }) => ceiling / retained)
      .filter((edge) => edge < uv)
    : [];

  let lower = 0;
  let lowerProfit = profitAt(0);
  if (lowerProfit >= 0) return 0;

  for (const upper of [...tierEdges, uv]) {
    const upperProfit = profitAt(upper);
    if (upperProfit >= 0) {
      const orderThreshold = lower + (upper - lower) * (-lowerProfit) / (upperProfit - lowerProfit);
      return orderThreshold / uv;
    }
    lower = upper;
    lowerProfit = upperProfit;
  }

  return null;
}

export function calculateEconomics(assumptions) {
  const orders = assumptions.uv * percent(assumptions.conversion);
  return Object.fromEntries(["fixed", "stepped"].map((model) => [
    model,
    {
      ...calculateModel(assumptions, orders, model),
      breakEven: breakEvenConversion(assumptions, model),
    },
  ]));
}

export function calculateFunnel(assumptions) {
  const rates = ["handoff", "experience", "payment"].map((key) => percent(assumptions[key]));
  const counts = [assumptions.traffic];

  for (const rate of rates) {
    counts.push(counts.at(-1) * rate);
  }

  const loss = counts.slice(1).map((count, index) => counts[index] - count);
  const lowest = Math.min(...rates);
  const bottlenecks = rates.flatMap((rate, index) => rate === lowest && rate < 1 && counts[index] > 0 ? [index] : []);
  const orders = counts.at(-1);
  const gmV = orders * assumptions.aov;
  return {
    rates,
    counts,
    loss,
    bottlenecks,
    gmV,
    cpa: orders > 0 ? assumptions.marketing / orders : null,
    roi: assumptions.marketing > 0 ? (gmV - assumptions.marketing) / assumptions.marketing : null,
  };
}

export function mountBusiness(root, ctx) {
  const en = ctx.lang === "en";
  const t = (zh, english) => en ? english : zh;
  const number = new Intl.NumberFormat(en ? "en-US" : "zh-CN", { maximumFractionDigits: 1 });
  const currency = new Intl.NumberFormat(en ? "en-US" : "zh-CN", {
    currency: "CNY",
    style: "currency",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 2,
  });
  const percentage = new Intl.NumberFormat(en ? "en-US" : "zh-CN", {
    style: "percent",
    maximumFractionDigits: 2,
  });
  const asNumber = (value) => value === null ? "—" : number.format(value);
  const asMoney = (value) => value === null ? "—" : currency.format(value);
  const asPercent = (value) => value === null ? "—" : percentage.format(value);
  const asDelta = (value) => value > 0 ? `+${asMoney(value)}` : asMoney(value);
  const formatBreakEven = (value) => value === null
    ? t("无法达到", "Unattainable")
    : asPercent(value);
  const ecFields = [
    ["uv", t("访客数（UV）", "Unique visitors"), 1, MAXIMUM],
    ["conversion", t("访客下单率（%）", "Visitor-to-order rate (%)"), 0.01, 100],
    ["aov", t("优惠前客单价（元）", "Pre-discount AOV (CNY)"), 0.01, MAXIMUM],
    ["commission", t("达人基础佣金率（%）", "Base creator commission (%)"), 0.01, 100],
    ["platformFee", t("平台费率（%）", "Platform fee (%)"), 0.01, 100],
    ["discount", t("每单优惠（元）", "Discount per order (CNY)"), 0.01, MAXIMUM],
    ["fulfillment", t("每单履约成本（元）", "Fulfillment per order (CNY)"), 0.01, MAXIMUM],
    ["product", t("每单商品成本（元）", "Product cost per order (CNY)"), 0.01, MAXIMUM],
    ["refund", t("订单退款率（%）", "Order refund rate (%)"), 0.01, 100],
    ["marketing", t("营销投入（元）", "Marketing spend (CNY)"), 0.01, MAXIMUM],
    ["creatorFixed", t("固定达人费用（元）", "Fixed creator fee (CNY)"), 0.01, MAXIMUM],
  ];
  const fnFields = [
    ["traffic", t("流量", "Traffic"), 1, MAXIMUM],
    ["handoff", t("承接率（%）", "User handoff rate (%)"), 0.01, 100],
    ["experience", t("体验参与率（%）", "Trial participation (%)"), 0.01, 100],
    ["payment", t("体验后付费率（%）", "Trial-to-payment rate (%)"), 0.01, 100],
    ["aov", t("成交客单价（元）", "Paid AOV (CNY)"), 0.01, MAXIMUM],
    ["marketing", t("营销投入（元）", "Marketing spend (CNY)"), 0.01, MAXIMUM],
  ];

  function inputFields(prefix, fields, defaults) {
    return fields.map(([name, label, step, max]) => `
      <label class="biz-field">
        <span>${label}</span>
        <input name="${prefix}-${name}" type="number" inputmode="${step === 1 ? "numeric" : "decimal"}"
          value="${defaults[name]}" min="0" max="${max}" step="${step}" required>
      </label>`).join("");
  }

  function readInputs(form, prefix, fields) {
    const values = {};
    for (const [name] of fields) {
      const input = form.elements.namedItem(`${prefix}-${name}`);
      const valid = input.validity.valid && Number.isFinite(input.valueAsNumber);
      input.setAttribute("aria-invalid", String(!valid));
      if (!valid) continue;
      values[name] = input.valueAsNumber;
    }
    return Object.keys(values).length === fields.length ? values : null;
  }

  const scenarios = [
    ["economy", t("达人合作算账", "Creator economics")],
    ["funnel", t("转化漏斗比较", "Conversion funnel")],
  ];

  root.innerHTML = `
    <section class="biz-view" aria-labelledby="lab-heading">
      <header class="biz-header">
        <h2 id="lab-heading" tabindex="-1">Business Lab</h2>
        <p>${t("改一个变量，看看它怎样影响成交、成本和回报。两个模型使用可重置的模拟数据。",
          "Change an input to see how it affects orders, cost, and return. Both models use resettable sample data.")}</p>
      </header>
      <div class="biz-chip-group" role="group" aria-label="${t("选择模拟器", "Choose a simulator")}">
        ${scenarios.map(([id, title], index) => `<button type="button" class="biz-chip" data-lab-view="${id}"
          aria-controls="lab-${id}" aria-pressed="${index === 0}">${title}</button>`).join("")}
      </div>
      <section id="lab-economy" class="biz-pane" aria-labelledby="lab-economy-title">
        <header class="biz-subhead">
          <div><h3 id="lab-economy-title">${t("固定费 + 佣金，还是阶梯 CPS？", "Fixed fee + commission, or tiered CPS?")}</h3>
          <p>${t("用同一套流量、价格和成本假设，比较两种达人合作方式。", "Compare two creator deals using the same traffic, price, and cost assumptions.")}</p></div>
          <button type="reset" form="lab-ec-form" class="biz-secondary">${t("恢复示例", "Reset example")}</button>
        </header>
        <form id="lab-ec-form" class="biz-form" novalidate>
          <div class="biz-fields">${inputFields("ec", ecFields, ECON_DEFAULTS)}</div>
        </form>
        <p class="sr-only" data-lab-status="economy" aria-live="polite"></p>
        <div data-lab-results="economy"></div>
        <details class="biz-note">
          <summary>${t("价格、退款与费用口径", "Pricing, refunds, and fee assumptions")}</summary>
          <ul>
            <li>${t("成交额（GMV）＝预估订单 ×（客单价 − 每单优惠）。退款后净收入按相同客单价和退款率估计。",
              "GMV = expected orders × (AOV − discount). Net revenue applies the assumed refund rate to this amount.")}</li>
            <li>${t("平台费和达人佣金按退款后收入计提。商品与履约成本按所有成交订单计算，并保守地计入退款订单。",
              "Platform fees and creator commission use revenue after refunds. Product and fulfillment costs apply to all orders, including refunds.")}</li>
            <li>${t("固定合作采用同一基础佣金率，另扣固定达人费。阶梯 CPS 不扣固定达人费，按结算订单分段计佣，前 100 单用基础费率，第 101–300 单加 2 个百分点，之后加 4 个百分点，费率上限 100%。",
              "The fixed deal adds a fixed creator fee to the base commission. Tiered CPS has no fixed creator fee and applies marginal rates to settled orders: base for the first 100, base + 2 points for 101–300, and base + 4 points thereafter, capped at 100%.")}</li>
            <li>${t("贡献利润扣除商品、履约、平台费、佣金、固定达人费和营销投入。利润率以净收入为分母，ROI 以营销投入、达人佣金和固定达人费之和为分母。分母为零时显示破折号。",
              "Contribution deducts product, fulfillment, platform fees, commission, fixed creator fees, and marketing spend. Margin uses net revenue; ROI uses marketing spend plus creator commission and any fixed creator fee. A dash means the denominator is zero.")}</li>
            <li>${t("盈亏平衡转化率是使预估贡献利润首次达到零的最低转化率。无流量或 0–100% 内仍达不到时标记为无法达到。数量按期望值计算，不提前取整。",
              "Break-even is the lowest conversion rate at which expected contribution reaches zero. It is unattainable with zero traffic or when no rate up to 100% works. Expected counts are kept unrounded in calculations.")}</li>
          </ul>
        </details>
      </section>
      <section id="lab-funnel" class="biz-pane" aria-labelledby="lab-funnel-title" hidden>
        <header class="biz-subhead">
          <div><h3 id="lab-funnel-title">${t("流量上升，成交一定跟着涨吗？", "Does more traffic always mean more orders?")}</h3>
          <p>${t("示例中的 B 期流量更高，付费率更低。修改两期输入，看看成交和回报如何变化。", "Period B starts with more traffic and a lower payment rate. Edit both periods to see how orders and return change.")}</p></div>
          <button type="reset" form="lab-fn-form" class="biz-secondary">${t("恢复两期示例", "Reset both periods")}</button>
        </header>
        <form id="lab-fn-form" class="biz-form biz-periods" novalidate>
          <fieldset><legend>${t("A 期 · 基线", "Period A · Baseline")}</legend>
            <div class="biz-fields">${inputFields("fn-a", fnFields, FUNNEL_BASELINE)}</div>
          </fieldset>
          <fieldset><legend>${t("B 期 · 对照", "Period B · Comparison")}</legend>
            <div class="biz-fields">${inputFields("fn-b", fnFields, FUNNEL_FOLLOW_UP)}</div>
          </fieldset>
        </form>
        <p class="sr-only" data-lab-status="funnel" aria-live="polite"></p>
        <div data-lab-results="funnel"></div>
        <details class="biz-note">
          <summary>${t("漏斗与回报口径", "Funnel and return assumptions")}</summary>
          <ul>
            <li>${t("每一环节数量＝上一环节数量 × 本环节通过率。流失量为前后差额，最低通过率仅用于定位值得核查的环节。",
              "Each stage is the preceding stage times its pass rate. Losses are count differences; the lowest pass rate highlights where to investigate.")}</li>
            <li>${t("GMV＝预估付费人数 × 客单价。CPA＝营销投入 ÷ 预估付费人数。营销 ROI＝（GMV − 营销投入）÷ 营销投入，未扣商品与履约成本。",
              "GMV = expected paid users × AOV. CPA is marketing spend per expected paid user. Marketing ROI is (GMV − marketing spend) ÷ marketing spend, before product and fulfillment costs.")}</li>
            <li>${t("人数以期望值表示。没有付费或没有营销投入时，对应比率显示破折号。",
              "Counts are expected values. A dash means a ratio has no paid users or no spend in its denominator.")}</li>
          </ul>
        </details>
      </section>
    </section>`;

  const economy = root.querySelector("#lab-ec-form");
  const funnel = root.querySelector("#lab-fn-form");
  const economyOutput = root.querySelector('[data-lab-results="economy"]');
  const funnelOutput = root.querySelector('[data-lab-results="funnel"]');
  const economyStatus = root.querySelector('[data-lab-status="economy"]');
  const funnelStatus = root.querySelector('[data-lab-status="funnel"]');

  function invalid(message) {
    return `<p class="biz-warning" role="status">${message}</p>`;
  }

  function comparisonTable(caption, firstTitle, secondTitle, rows) {
    return `<div class="biz-table-scroll" role="region" aria-label="${caption}" tabindex="0">
      <table class="biz-table">
        <caption>${caption}</caption>
        <thead><tr><th scope="col">${t("指标", "Metric")}</th><th scope="col">${firstTitle}</th>
          <th scope="col">${secondTitle}</th></tr></thead>
        <tbody>${rows.map(([label, first, second, emphasis]) => `
          <tr${emphasis ? ' class="biz-key-row"' : ""}><th scope="row">${label}</th>
            <td>${first}</td><td>${second}</td></tr>`).join("")}</tbody>
      </table>
    </div>`;
  }

  function updateEconomics() {
    const values = readInputs(economy, "ec", ecFields);
    if (!values) {
      economyStatus.textContent = "";
      economyOutput.innerHTML = invalid(t("请把金额和人数填为非负有效数字，百分比填在 0–100 之间。",
        "Enter valid non-negative amounts and counts, and percentages between 0 and 100."));
      return;
    }
    if (values.discount > values.aov) {
      economyStatus.textContent = "";
      economy.elements.namedItem("ec-discount").setAttribute("aria-invalid", "true");
      economyOutput.innerHTML = invalid(t("每单优惠不能超过优惠前客单价。", "Discount per order cannot exceed the pre-discount AOV."));
      return;
    }

    const { fixed, stepped } = calculateEconomics(values);
    const rows = [
      [t("预估订单", "Expected orders"), "orders", asNumber],
      [t("成交额（优惠后）", "GMV after discounts"), "gmV", asMoney],
      [t("退款后净收入", "Net revenue after refunds"), "netRevenue", asMoney],
      [t("达人佣金", "Creator commission"), "creatorCommission", asMoney],
      [t("固定达人费", "Fixed creator fee"), "fixedCreatorFee", asMoney],
      [t("平台费", "Platform fees"), "platformFees", asMoney],
      [t("履约成本", "Fulfillment cost"), "fulfillmentCosts", asMoney],
      [t("商品成本", "Product cost"), "productCosts", asMoney],
      [t("贡献利润", "Contribution profit"), "contribution", asMoney, true],
      [t("贡献利润率", "Contribution margin"), "margin", asPercent, true],
      ["ROI", "roi", asPercent, true],
      [t("盈亏平衡转化率", "Break-even conversion"), "breakEven", formatBreakEven, true],
    ].map(([label, key, format, emphasis]) => [label, format(fixed[key]), format(stepped[key]), emphasis]);

    const contributionDelta = asDelta(stepped.contribution - fixed.contribution);
    economyStatus.textContent = `${t("阶梯 CPS 的贡献利润差额", "Tiered CPS contribution difference")}: ${contributionDelta}`;
    economyOutput.innerHTML = `
      <p class="biz-insight">
        <strong>${t("阶梯 CPS 的贡献利润差额", "Tiered CPS contribution difference")}</strong>
        <span>${contributionDelta} ${t("（对比固定费 + 佣金）", "vs. fixed fee + commission")}</span>
      </p>
      ${comparisonTable(t("合作方式比较", "Creator deal comparison"), t("固定费 + 佣金", "Fixed + commission"), t("阶梯 CPS", "Tiered CPS"), rows)}`;
  }

  function updateFunnel() {
    const baseline = readInputs(funnel, "fn-a", fnFields);
    const followUp = readInputs(funnel, "fn-b", fnFields);
    if (!baseline || !followUp) {
      funnelStatus.textContent = "";
      funnelOutput.innerHTML = invalid(t("请核对两期输入。人数为整数、金额为非负，百分比在 0–100 之间。",
        "Check both periods. Counts must be whole numbers, costs non-negative, and percentages between 0 and 100."));
      return;
    }
    const a = calculateFunnel(baseline);
    const b = calculateFunnel(followUp);
    const stageNames = [
      t("流量", "Traffic"),
      t("承接用户", "Users reached"),
      t("体验参与", "Trial participants"),
      t("付费用户", "Paid users"),
    ];
    const lossNames = [t("流量 → 承接", "Traffic → reached"), t("承接 → 体验", "Reached → trial"), t("体验 → 付费", "Trial → paid")];
    function largestLoss(period) {
      if (period.counts[0] === 0) return t("流量为零", "No traffic");
      if (period.bottlenecks.length === 0) return t("无流失", "No losses");
      return period.bottlenecks.map((index) => `${lossNames[index]} · ${asPercent(1 - period.rates[index])}`).join(t("、", ", "));
    }
    const rateFigure = lossNames.map((label, index) => `
      <div class="biz-stage">
        <strong>${label}</strong>
        <div><span>A</span><i aria-hidden="true" style="--lab-width:${a.rates[index] * 100}%"></i><span>${asPercent(a.rates[index])}</span></div>
        <div><span>B</span><i aria-hidden="true" style="--lab-width:${b.rates[index] * 100}%"></i><span>${asPercent(b.rates[index])}</span></div>
      </div>`).join("");
    const rows = [
      ...stageNames.map((name, i) => [name, asNumber(a.counts[i]), asNumber(b.counts[i]), i === 3]),
      ...lossNames.map((name, i) => [`${name} ${t("流失", "loss")}`, asNumber(a.loss[i]), asNumber(b.loss[i])]),
      [t("最大流失率所在环节", "Stage with highest loss rate"), largestLoss(a), largestLoss(b)],
      ["GMV", asMoney(a.gmV), asMoney(b.gmV), true],
      ["CPA", asMoney(a.cpa), asMoney(b.cpa), true],
      [t("营销 ROI", "Marketing ROI"), asPercent(a.roi), asPercent(b.roi), true],
    ];
    const delta = b.counts.at(-1) - a.counts.at(-1);
    const orderDelta = `${delta > 0 ? "+" : ""}${asNumber(delta)}`;

    funnelStatus.textContent = `${t("B 期比 A 期的预估付费人数变化", "Expected paid-user change, B vs. A")}: ${orderDelta}`;
    funnelOutput.innerHTML = `
      <p class="biz-insight">
        <strong>${t("B 期比 A 期的预估付费人数变化", "Expected paid-user change, B vs. A")}</strong>
        <span>${orderDelta} ${t("人", "users")}</span>
      </p>
      <figure class="biz-rate-figure">
        <figcaption>${t("各环节通过率（A / B）", "Stage pass rates (A / B)")}</figcaption>
        <div class="biz-stage-grid">${rateFigure}</div>
      </figure>
      ${comparisonTable(t("两期漏斗与回报", "Two-period funnel and returns"), t("A 期", "Period A"), t("B 期", "Period B"), rows)}`;
  }

  for (const button of root.querySelectorAll("[data-lab-view]")) {
    button.addEventListener("click", () => {
      const target = button.dataset.labView;
      for (const tab of root.querySelectorAll("[data-lab-view]")) {
        const active = tab.dataset.labView === target;
        tab.setAttribute("aria-pressed", String(active));
        root.querySelector(`#lab-${tab.dataset.labView}`).hidden = !active;
      }
    });
  }
  for (const [form, update] of [[economy, updateEconomics], [funnel, updateFunnel]]) {
    form.addEventListener("input", update);
    form.addEventListener("reset", () => requestAnimationFrame(update));
    form.addEventListener("submit", (event) => event.preventDefault());
    update();
  }
}
