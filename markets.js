import { markets as researchRegions } from './career-data.js';

const INDUSTRIES = [
  ["all", "全部", "All"],
  ["commerce", "跨境电商", "Cross-border commerce"],
  ["consumer", "消费与快消", "Consumer goods"],
  ["hardware", "智能硬件", "Smart hardware"],
  ["digital", "数字平台与 AI", "Digital platforms & AI"],
  ["industrial", "工业与供应链", "Industrial & supply chain"],
];

const MARKETS = [
  {
    id: "sea",
    name: ["东南亚六个市场", "Six Southeast Asian markets"],
    marker: ["东南亚", "SE Asia"],
    industries: ["commerce"],
    point: [581, 147],
    label: [602, 143],
    source: ["跨境电商专题研究", "Cross-border commerce research"],
    topic: ["TikTok Shop 东南亚市场横向比较", "TikTok Shop across Southeast Asia"],
    takeaway: [
      "用同一组问题横向看市场：平台与类目、达人供给、物流与履约，以及售后成本。",
      "I used a shared set of questions across markets: platform and category context, creator supply, fulfillment, and after-sales costs.",
    ],
    questions: [
      ["本地达人与商品类目能否匹配？", "Do local creators and product categories fit?"],
      ["扣除佣金、优惠、履约与退款后，合作是否仍有贡献利润？", "Does the deal still contribute after commission, discount, fulfillment, and refunds?"],
    ],
    countries: ["indonesia","malaysia","philippines","singapore","thailand","vietnam"],
    projects: [["tiktok", "看跨境电商研究", "Open cross-border commerce research"]],
  },
  {
    id: "switzerland",
    name: ["瑞士", "Switzerland"],
    marker: ["瑞士", "Switzerland"],
    industries: ["hardware"],
    point: [377, 86],
    label: [388, 62],
    source: ["策略管理课程案例", "Strategic management coursework"],
    topic: ["SmartEco 智能家居市场进入", "SmartEco home hub market entry"],
    takeaway: [
      "为结合太阳能管理、模块化设计和健康监测的概念产品，分析瑞士的用户需求、竞争环境和战略合作路径。",
      "I studied user needs, competition, and potential alliances in Switzerland for a concept that combines solar management, modular design, and health monitoring.",
    ],
    questions: [
      ["紧凑的城市住宅和老龄用户是否需要同一套功能？", "Do compact urban homes and older users need the same features?"],
      ["安装与售后服务如何进入市场进入判断？", "How should installation and service shape the entry decision?"],
    ],
    projects: [["smarteco", "看 SmartEco 案例", "Open the SmartEco case"]],
  },
  {
    id: "singapore",
    name: ["新加坡", "Singapore"],
    marker: ["新加坡", "Singapore"],
    industries: ["consumer"],
    point: [568, 176],
    label: [586, 207],
    source: ["市场营销课程提案", "Marketing coursework proposal"],
    topic: ["青岛啤酒低糖新品上市提案", "Tsingtao low-sugar product launch proposal"],
    takeaway: [
      "以班兰叶低糖啤酒为概念，研究高端与低糖诉求，形成细分、定位、定价、渠道与推广假设。",
      "Using a pandan-leaf, low-sugar beer concept, I developed hypotheses on segmentation, positioning, pricing, channels, and promotion.",
    ],
    questions: [
      ["追求优质与低糖的社交饮酒者是否愿意尝试？", "Will social drinkers who value quality and lower sugar try it?"],
      ["先用哪种市调验证口味、价格和到店渠道？", "Which research should test taste, price, and retail channels first?"],
    ],
    projects: [["tsingtao", "看青啤市场进入提案", "Open the Tsingtao launch proposal"]],
  },
  {
    id: "united-states",
    name: ["美国", "United States"],
    marker: ["美国", "United States"],
    industries: ["consumer", "digital"],
    point: [166, 105],
    label: [179, 84],
    source: ["公司财务课程案例 · 市场观察", "Corporate finance coursework · Market observation"],
    topic: ["Monster Beverage 公司分析", "Monster Beverage company analysis"],
    takeaway: [
      "拆解 Monster Beverage 的盈利、投资与融资活动，比较经营现金流、并购和留存收益。AI 是并列的市场观察议题。",
      "I examined Monster Beverage’s profitability, investments, and financing, including operating cash flow, acquisitions, and retained earnings. AI is a separate market observation topic.",
    ],
    questions: [
      ["经营现金流与收入增长能否相互印证？", "Does operating cash flow support the revenue growth story?"],
      ["并购与留存收益如何改变资金结构？", "How do acquisitions and retained earnings shape the funding structure?"],
    ],
    projects: [
      ["monster", "看 Monster 财务原稿", "Open the Monster finance case"],
      ["meritco", "看 AI 行业研究", "Open the AI industry research"],
    ],
  },
  {
    id: "china",
    name: ["中国", "China"],
    marker: ["中国", "China"],
    industries: ["digital", "commerce"],
    point: [565, 104],
    label: [581, 84],
    source: ["国内平台与增长案例", "Domestic platform and growth case"],
    topic: ["平台运营与付费漏斗诊断", "Platform operations and paid conversion"],
    takeaway: [
      "以网易课程经营案例拆解入组、加微、到课和付费，单独核对体验后的付费环节。",
      "In the NetEase education case, I decomposed onboarding, contact, attendance, and payment, then checked the step after trial participation.",
    ],
    questions: [
      ["相同口径下，哪个环节的通过率变化最大？", "On a consistent basis, which stage had the largest pass-rate change?"],
      ["哪些字段与复核规则能复用到下一期？", "Which fields and review rules can carry forward to the next period?"],
    ],
    projects: [["netease", "看网易经营诊断", "Open the NetEase growth case"]],
  },
  {
    id: "dangote",
    name: ["非洲（尼日利亚）→ 中国", "Africa (Nigeria) → China"],
    marker: ["Dangote 路径", "Dangote route"],
    industries: ["industrial"],
    point: [377, 164],
    label: [388, 197],
    source: ["国际管理课程案例", "International management coursework"],
    topic: ["Dangote 水泥进入中国的情景分析", "Dangote Cement China-entry scenario"],
    takeaway: [
      "以 Dangote 水泥为对象，推演非洲企业进入中国市场的条件与约束，梳理对本地合作和供应链的要求。",
      "I used Dangote Cement to analyze the conditions and constraints an African producer would face when considering China, including local partnerships and supply-chain requirements.",
    ],
    questions: [
      ["重货产品的运输成本如何影响进入方式？", "How would the cost of shipping a heavy product shape the entry mode?"],
      ["需要验证哪些本地合作方、渠道与产业条件？", "Which local partners, channels, and industry conditions need validation?"],
    ],
    projects: [["dangote", "看 Dangote 市场进入案例", "Open the Dangote market-entry case"]],
  },
];

const LAND_SHAPES = [
  "M13 65 48 43 108 43 130 53 159 42 189 43 218 66 213 78 188 89 186 106 170 112 162 134 181 155 173 166 147 152 132 137 105 112 89 103 80 81 52 78 45 67Z",
  "M172 162 208 161 242 172 263 193 241 223 236 253 207 278 190 291 176 280 173 252 161 225 152 202 160 177Z",
  "M213 31 245 15 277 21 281 38 264 64 247 68 233 55 215 49Z",
  "M332 87 350 63 364 65 369 49 390 47 397 58 426 48 453 55 475 39 502 44 515 54 559 47 592 55 615 45 658 57 692 73 685 85 656 92 641 104 612 105 604 123 579 133 582 151 601 164 583 178 573 168 547 159 528 140 521 167 507 178 489 164 482 151 464 145 453 132 432 122 429 109 401 115 383 105 364 112 350 105Z",
  "M355 120 391 116 416 123 439 154 444 174 433 194 419 205 408 236 390 250 369 229 371 204 353 186 336 166 337 145Z",
  "M592 197 609 188 629 197 669 204 692 228 685 244 665 251 645 238 615 245 586 229Z",
  "M569 180 590 182 600 191 582 196 566 189Z",
  "M443 213 450 211 448 229 439 238 432 230Z",
  "M687 251 695 246 704 259 697 270 687 265Z",
];

export function mountMarkets(root, ctx) {
  const en = ctx.lang === "en";
  const t = (zh, english) => en ? english : zh;
  const englishOrChinese = (pair) => pair[en ? 1 : 0];
  let industry = "all";
  let selected = MARKETS[0].id;
  let countrySelection = "";

  root.innerHTML = `
    <section class="market-view" aria-labelledby="markets-heading">
      <header class="biz-header">
        <h2 id="markets-heading" tabindex="-1">${t("研究覆盖的市场", "Markets Researched")}</h2>
        <p>${t("把课程案例、商业研究与业务复盘放到地图上。选择行业或地区，看我用什么问题判断市场。",
          "Explore the markets covered by my coursework, commercial research, and business cases. Pick an industry or market to see the questions I asked.")}</p>
      </header>
      <div class="biz-chip-group" role="group" aria-label="${t("按行业筛选", "Filter by industry")}">
        ${INDUSTRIES.map(([id, zh, english], index) => `
          <button class="biz-chip" type="button" data-market-industry="${id}" aria-pressed="${index === 0}">
            ${t(zh, english)}
          </button>`).join("")}
      </div>
      <div class="market-grid">
        <div class="market-map-panel">
          <svg class="market-map" viewBox="0 0 720 300" role="group" aria-labelledby="market-map-title">
            <title id="market-map-title">${t("研究覆盖地区示意图，可选择标记", "Schematic of researched markets with selectable markers")}</title>
            <path d="M0 105H720 M0 180H720 M0 255H720 M180 0V300 M360 0V300 M540 0V300" class="market-grid-line" aria-hidden="true"/>
            <g class="market-land" aria-hidden="true">${LAND_SHAPES.map((shape) => `<path d="${shape}"/>`).join("")}</g>
            <path d="M377 164 Q469 94 565 104" class="market-route" data-market-route aria-hidden="true"/>
            ${MARKETS.map((market) => {
              const [x, y] = market.point;
              const [labelX, labelY] = market.label;
              return `<g class="market-pin" role="button" tabindex="0" data-market-pin="${market.id}"
                aria-label="${englishOrChinese(market.name)}" aria-pressed="false">
                <title>${englishOrChinese(market.name)} · ${englishOrChinese(market.topic)}</title>
                <line x1="${x}" y1="${y}" x2="${labelX - 4}" y2="${labelY - 2}"/>
                <circle class="market-hit-area" cx="${x}" cy="${y}" r="17"/>
                <circle class="market-dot" cx="${x}" cy="${y}" r="6"/>
                <text x="${labelX}" y="${labelY}">${englishOrChinese(market.marker)}</text>
              </g>`;
            }).join("")}
          </svg>
          <p class="market-caption">${t("标记为课程或项目所覆盖的研究市场，位置仅作示意。",
            "Markers identify markets in the research and cases. Locations are schematic.")}</p>
          <div class="biz-chip-group market-region-list" role="group" aria-label="${t("选择市场", "Select a market")}">
            ${MARKETS.map((market) => `<button class="biz-chip" type="button" data-market-choice="${market.id}"
              aria-pressed="false">${englishOrChinese(market.name)}</button>`).join("")}
          </div>
        </div>
        <section class="market-detail" aria-live="polite" aria-label="${t("市场研究详情", "Market research detail")}"></section>
      </div>
    </section>`;

  const filters = [...root.querySelectorAll("[data-market-industry]")];
  const pins = [...root.querySelectorAll("[data-market-pin]")];
  const choices = [...root.querySelectorAll("[data-market-choice]")];
  const detail = root.querySelector(".market-detail");
  const route = root.querySelector("[data-market-route]");

  function renderSelection() {
    const visible = MARKETS.filter((market) => industry === "all" || market.industries.includes(industry));
    if (!visible.some((market) => market.id === selected)) selected = visible[0].id;
    const current = visible.find((market) => market.id === selected);
    const visibleIds = new Set(visible.map((market) => market.id));

    for (const button of filters) {
      button.setAttribute("aria-pressed", String(button.dataset.marketIndustry === industry));
    }
    for (const pin of pins) {
      const isVisible = visibleIds.has(pin.dataset.marketPin);
      pin.classList.toggle("market-hidden-pin", !isVisible);
      pin.tabIndex = isVisible ? 0 : -1;
      pin.setAttribute("aria-hidden", String(!isVisible));
      pin.setAttribute("aria-pressed", String(pin.dataset.marketPin === selected));
    }
    for (const choice of choices) {
      choice.hidden = !visibleIds.has(choice.dataset.marketChoice);
      choice.setAttribute("aria-pressed", String(choice.dataset.marketChoice === selected));
    }
    route.classList.toggle("market-hidden-pin", !visibleIds.has("dangote"));
    route.classList.toggle("market-route-active", selected === "dangote");
    detail.innerHTML = `
      <p class="market-source">${englishOrChinese(current.source)}</p>
      <h3>${englishOrChinese(current.name)}</h3>
      <p class="market-topic">${englishOrChinese(current.topic)}</p>
      <p>${englishOrChinese(current.takeaway)}</p>
      ${current.countries ? `<ul class="market-country-list" aria-label="${t("六个东南亚市场", "Six Southeast Asian markets")}">
        ${current.countries.map((country) => `<li><button type="button" class="biz-chip" data-market-country="${country}" aria-pressed="${country === countrySelection}">${researchRegions[country].label[ctx.lang]}</button></li>`).join("")}
      </ul>${countrySelection ? `<div class="market-country-detail">
        <h4>${researchRegions[countrySelection].label[ctx.lang]}</h4>
        <p>${t("该国在六国横向对标范围内。项目原稿包含平台与类目、达人供给、履约和售后的比较。","This country is included in the six-market benchmark covering platforms, categories, creator supply, fulfillment and after-sales costs.")}</p>
        <button type="button" class="biz-secondary" data-market-project="tiktok">${t("查看六国研究","Open six-market research")}</button>
      </div>` : ""}` : ""}
      <h4>${t("研究问题", "Research questions")}</h4>
      <ul class="market-questions">
        ${current.questions.map((question) => `<li>${englishOrChinese(question)}</li>`).join("")}
      </ul>
      <div class="market-actions">
        ${current.projects.map(([id, zh, english]) => `
          <button type="button" class="biz-secondary" data-market-project="${id}">${t(zh, english)}</button>
        `).join("")}
      </div>`;
  }

  for (const button of filters) {
    button.addEventListener("click", () => {
      industry = button.dataset.marketIndustry;
      countrySelection = "";
      renderSelection();
    });
  }
  for (const choice of choices) {
    choice.addEventListener("click", () => {
      selected = choice.dataset.marketChoice;
      countrySelection = "";
      renderSelection();
    });
  }
  for (const pin of pins) {
    const selectPin = () => {
      selected = pin.dataset.marketPin;
      countrySelection = "";
      renderSelection();
    };
    pin.addEventListener("click", selectPin);
    pin.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectPin();
      }
    });
  }
  detail.addEventListener("click", (event) => {
    const link = event.target.closest("[data-market-project]");
    if (link) ctx.openProject(link.dataset.marketProject);
    const country = event.target.closest("[data-market-country]");
    if (country) {
      countrySelection = country.dataset.marketCountry;
      renderSelection();
      detail.querySelector(`[data-market-country="${countrySelection}"]`)?.focus();
    }
  });
  renderSelection();
}
