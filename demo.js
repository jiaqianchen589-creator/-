const params = new URLSearchParams(window.location.search);
const english = params.get("lang") === "en";
const t = (zh, en) => english ? en : zh;
const requestedDemo = params.get("demo") || "orders";
const demos = new Map([
  ["orders", { title: t("订单清洗与经营分析", "Order cleaning and operating analysis"), project: "netease" }],
  ["attendance", { title: t("出勤校验与预估", "Attendance validation and forecast"), project: "netease" }],
  ["attribution", { title: t("客户异议初筛", "Customer objection triage"), project: "netease" }],
  ["economy", { title: t("达人合作费用测算", "Creator deal economics"), project: "commerce", business: true }],
  ["funnel", { title: t("转化漏斗对比", "Conversion funnel comparison"), project: "netease", business: true }],
]);
const demo = demos.get(requestedDemo);
const get = (id) => document.getElementById(id);
const title = demo?.title ?? t("演示未找到", "Demo not found");
const home = english ? "en.html" : "./";
const back = `${home}#${demo?.project ?? "netease"}`;
const returnLabel = t("返回案例", "Back to the case");
const footerLabel = t("陈佳茜 · 项目演示", "Chen Jiaxi · Project demo");

document.documentElement.lang = english ? "en" : "zh-CN";
document.title = `${title} | ${t("陈佳茜", "Chen Jiaxi")}`;
get("demo-skip").textContent = t("跳到正文", "Skip to content");
get("demo-home").href = home;
get("demo-home").setAttribute("aria-label", t("陈佳茜 首页", "Chen Jiaxi home"));
get("demo-nav").setAttribute("aria-label", t("演示导航", "Demo navigation"));
get("demo-footer").textContent = footerLabel;
get("demo-title").textContent = title;
get("demo-intro").textContent = t(
  "输入和结果均为模拟数据，计算在当前浏览器中完成。",
  "Inputs and results are illustrative. Calculations run in your browser."
);
get("demo-fallback-copy").textContent = t("如果演示未加载，仍可阅读原案例。", "If the demo cannot load, the original case is still available.");

for (const id of ["demo-return", "demo-fallback-link", "demo-footer-link"]) {
  const link = get(id);
  link.href = back;
  link.textContent = returnLabel;
}

const language = get("demo-language");
const translated = new URLSearchParams({ demo: demo ? requestedDemo : "orders" });
if (!english) translated.set("lang", "en");
language.href = `demo.html?${translated}`;
language.hreflang = english ? "zh-CN" : "en";
language.textContent = english ? "中文" : "EN";
language.setAttribute("aria-label", t("English demo", "中文演示"));

if (!demo) {
  get("demo-intro").hidden = true;
  get("demo-fallback-copy").textContent = t("此链接指定的演示不存在。", "That demo link does not identify an available tool.");
} else {
  const root = get("demo-root");
  try {
    if (demo.business) {
      const { mountBusiness } = await import("./business.js");
      mountBusiness(root, { lang: english ? "en" : "zh" });
      root.querySelector(`[data-lab-view="${requestedDemo}"]`).click();
      root.querySelector(".biz-header").remove();
      root.querySelector(".biz-chip-group").remove();
      root.querySelector(".biz-view").setAttribute("aria-labelledby", "demo-title");
    } else {
      const { mountLab } = await import("./lab.js");
      mountLab(root, english ? "en" : "zh", requestedDemo);
      const view = root.querySelector(".product-lab");
      view.setAttribute("aria-labelledby", "demo-title");
      view.querySelector(":scope > h1").remove();
      view.querySelector(":scope > p").remove();
      view.querySelector(".lab-menu").remove();
      view.querySelector(".lab-demo-heading h2").remove();
    }
    get("demo-fallback").hidden = true;
  } catch {
    root.replaceChildren();
    get("demo-fallback-copy").textContent = t("暂时无法打开演示，可回到项目阅读方法与案例。", "The demo could not load. Return to the case for the method and evidence.");
  }
}
