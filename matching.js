export const normal = (text) => String(text ?? '').toLocaleLowerCase().trim();
const escapeRx = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function includesKeyword(text, word) {
  const key = normal(word);
  if (!key) return false;
  return /^[a-z0-9 +&.-]+$/.test(key)
    ? new RegExp(`(?:^|[^a-z0-9])${escapeRx(key)}(?:$|[^a-z0-9])`, 'i').test(text)
    : text.includes(key);
}

const topics = [
  { zh:'AI 产品与工作流', en:'AI product and workflows', words:['ai','ai agent','agent','workflow','automation','saas','智能体','自动化','工作流','大模型','产品化'], projects:['netease-tools','meritco','aigc','attribution'], roles:['ai-product','hardware'] },
  { zh:'经营分析与数据治理', en:'Business analytics and data quality', words:['sql','spss','analytics','funnel','data','roi','分析','漏斗','转化率','数据治理','指标','数据'], projects:['netease','financial-research','research-methods'], roles:['analytics','growth'] },
  { zh:'达人、平台与电商', en:'Creators, ecommerce and marketplaces', words:['tiktok','tiktok shop','creator','marketplace','ecommerce','e-commerce','growth','cps','达人','电商','直播','增长','商家'], projects:['litchi','tiktok','wenjiang','netease'], roles:['growth','retail','social'] },
  { zh:'海外市场与 GTM', en:'International markets and GTM', words:['gtm','market entry','market intelligence','global','overseas','international','sea','海外','国际商务','跨境','情报','市场进入','东南亚'], projects:['tiktok','smarteco','tsingtao','shenzhilan'], roles:['gtm','intelligence','bd','hardware'] },
  { zh:'语言与跨文化沟通', en:'English and cross-cultural communication', words:['english','language','bilingual','ielts','cross-cultural','英文','英语','双语','跨文化','雅思'], projects:['speaking','shenzhilan','monster','tsingtao'], roles:['gtm','bd','intelligence'] },
  { zh:'营销、内容与品牌', en:'Marketing, content and brand', words:['marketing','content','pr','brand','social media','consumer','campaign','公关','营销','品牌','内容','消费者','社媒'], projects:['aigc','social-content','wechat','tsingtao','aston'], roles:['social','brand','growth'] },
  { zh:'产业、供应链与商品', en:'Industrial operations and merchandising', words:['supply chain','industrial','hardware','merchandising','retail','manufacturing','供应链','商品','零售','硬件','制造','工业'], projects:['wenjiang','toyota','smarteco','litchi'], roles:['industrial','retail','hardware'] },
  { zh:'商业协作与伙伴拓展', en:'Partnerships and business development', words:['bd','partnership','sales','partner','negotiation','distribution','合作','渠道','商务','谈判','拓展','分销'], projects:['litchi','wenjiang','tsingtao','attribution'], roles:['bd','growth','gtm'] },
];

export function matchRequirements(input, projectIds, roleIds) {
  const text = normal(input).slice(0, 7000);
  return topics
    .map((topic) => ({
      ...topic,
      matches: topic.words.filter((word) => includesKeyword(text, word)),
      projects: topic.projects.filter((id) => projectIds.has(id)),
      roles: topic.roles.filter((id) => roleIds.has(id)),
    }))
    .filter((topic) => topic.matches.length && topic.projects.length)
    .sort((a,b) => b.matches.length - a.matches.length);
}

export function scoreProject(project, role) {
  const index = role?.projects?.indexOf(project.id) ?? -1;
  const fromRole = (project.roleTags || []).includes(role?.id) ? 9 : 0;
  const skillOverlap = (project.skills || []).filter((id) => role?.skills?.includes(id)).length;
  const evidence = (project.links || project.evidenceLinks || []).length > 0 ? 2 : 0;
  const measured = Math.min(3, (project.metrics || []).length) * 2;
  return (index >= 0 ? 42 - index * 4 : 0) + fromRole + skillOverlap * 2 + evidence + measured;
}

export function rankProjects(projects, role) {
  if (!role) return [...projects];
  return [...projects].sort((a,b) => scoreProject(b,role)-scoreProject(a,role));
}
