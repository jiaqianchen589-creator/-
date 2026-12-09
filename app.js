import {profile, experiences, projects, skills, roles, resumes, metrics} from './career-data.js';
import {matchRequirements, normal, rankProjects} from './matching.js';
import {mountGraph} from './graph.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const langFrom = () => new URL(location.href).searchParams.get('lang') === 'en' ? 'en' : 'zh';
let lang = langFrom();
let selectedRole = null;
let activeNode = 0;
let activePanel;
let openRoles = false;
const projectMap = new Map(projects.map(project => [project.id,project]));
const roleMap = new Map(roles.map(role => [role.id,role]));
const skillMap = new Map(skills.map(skill => [skill.id,skill]));
const experienceMap = new Map(experiences.map(exp => [exp.id,exp]));
const resumeMap = new Map(resumes.map(resume => [resume.id,resume]));
const roleOrder = ['growth','ai-product','gtm'];
const introMetrics = ['tools','research','time','gmv'];
const lazies = new Map();
const intros = {
  'ai-lab':['AI Product Lab','AI 产品实验室','试用归因、经营分析、出勤与运营工作流。','Try attribution, order analysis, forecasting and operational workflows.'],
  'business-lab':['Business Lab','商业决策实验室','调整经营参数，比较利润、ROI 和转化瓶颈。','Change commercial assumptions and compare contribution, ROI and funnel bottlenecks.'],
  'markets':['Markets Researched','全球市场研究','按地区探索项目，查看相关研究证据。','Explore regional studies and their supporting evidence.'],
};
const routes = [
  ['home','首页','Home'],['roles','岗位','Roles'],['experience','经历','Experience'],
  ['ai-lab','AI 实验室','AI Lab'],['business-lab','商业模拟','Business Lab'],
  ['markets','市场','Markets'],['graph','能力图谱','Graph'],['projects','项目','Projects'],
  ['recruiter','招聘工作区','Recruiter'],['contact','联系','Contact'],
];
const aliases = {
  top:'home', proof:'experience', 'case-chapter':'experience', case:'experience', workflow:'ai-lab',
  'work-chapter':'ai-lab', work:'ai-lab','attendance-demo':'ai-lab','attribution-process':'ai-lab',
  'content-chapter':'projects', videos:'projects', litchi:'projects', gallery:'projects',
  'research-chapter':'markets', research:'markets','english-speaking':'projects','personal-creation':'projects',
  'contact-chapter':'contact',
};
const aliasProjects = {case:'netease', litchi:'litchi', 'english-speaking':'speaking', 'personal-creation':'social-content', 'gallery-content':'wechat', 'gallery-storyboard':'aigc'};
const panel = $('#inspector');
const palette = $('#palette');
const panelBody = $('#panel-body');
const t = (zh,en) => lang === 'en' ? en : zh;
const label = value => typeof value === 'object' && value && !Array.isArray(value) ? (value[lang] ?? value.zh ?? value.en ?? '') : (value ?? '');
const translated = (item, key) => label(item?.[key] ?? item?.[key+(lang === 'en'?'EN':'CN')]);
const pickRole = () => roleMap.get(selectedRole);
const localizedTitles = items => items.map(item => translated(item,'title') || translated(item,'name') || item.id);
const firstMetric = item => (item.metrics || []).map(key => typeof key==='string' ? metrics[key] : key).find(Boolean);
const metricKeys = () => [...new Set([...introMetrics.filter(key => metrics[key]),...Object.keys(metrics)])];
const metricText = (metric) => label(metric?.value);
const li = value => {
  const data = label(value);
  return (Array.isArray(data) ? data : data ? [data] : []).map(x => `<li>${html(label(x))}</li>`).join('');
};
const typeNames = {
  'business':['实际交付','Business delivery'], 'research':['研究','Research'], 'design':['方案','Proposal'],
  'demo':['演示','Demo'], 'actual':['实际交付','Business delivery'], 'media':['作品','Media'],
  'actual-business':['实际交付','Business delivery'], 'research-report':['研究','Research'],
  'solution-design':['方案','Proposal'], 'interactive-demo':['演示','Demo'],
  desensitized:['实际交付 · 脱敏证据','Business delivery · redacted evidence'],
  reconstructed:['流程复现','Reconstructed workflow'], summary:['经历摘要','Experience summary'],
  study:['市场研究','Market research'], coursework:['课程研究或方案','Course research or proposal'],
  published:['公开作品','Published work'],
};
const evidenceLabel = item => t(...(typeNames[item?.evidenceType] || ['项目证据','Project evidence']));
const roleSafe = id => roleMap.has(id) ? id : null;
const evidenceLinks = item => [...(item.links || item.evidenceLinks || []),...(item.mediaAssets || [])]
  .map(link => typeof link === 'string' ? {href:link} : link)
  .filter((link,index,array) => (link.href || link.src) && array.findIndex(other => (other.href || other.src) === (link.href || link.src)) === index);
const safeUrl = value => /^(?:https?:\/\/|assets\/[\w\u0080-\uFFFF() /.%+-]+$|#[a-z][a-z\d-]*$)/i.test(String(value ?? '')) ? String(value) : '';
const resumeForRole = role => resumeMap.get(role?.resume || role?.resumeId || role?.resumeIds?.[0]);
const heading = (eyebrow,title,description='') => `<header class="section-head"><span class="eyebrow">${html(eyebrow)}</span><h2>${html(title)}</h2>${description ? `<p>${html(description)}</p>` : ''}</header>`;
const button = (attr,id,text,classes='link-button') => `<button type="button" class="${classes}" ${attr}="${html(id)}">${html(text)}</button>`;
const names = userLang => userLang === 'en' ? 'Chen Jiaxi' : '陈佳茜';
const primaryProject = role => rankProjects(projects,role)[0];

function animateNumbers() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('#hero-metrics strong').forEach(node => {
    const target = node.textContent;
    const m = /^(\D*)(\d+(?:\.\d+)?)([^\d]*)$/.exec(target);
    if (!m) return;
    const start = performance.now(), value = Number(m[2]), digits = m[2].split('.')[1]?.length || 0;
    const frame = now => {
      const ratio = Math.min((now-start)/360,1);
      node.textContent = ratio === 1 ? target : m[1] + (value*(1-(1-ratio)**3)).toFixed(digits) + m[3];
      if (ratio < 1 && node.isConnected) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

const nodes = [
  {name:'AI',zh:'AI 与工作流',en:'AI and workflows',id:'netease-tools',x:50,y:12,role:['ai-product','hardware']},
  {name:'Product',zh:'产品交付',en:'Product delivery',id:'attribution',x:83,y:38,role:['ai-product','hardware','retail']},
  {name:'Business',zh:'经营分析',en:'Business analytics',id:'netease',x:74,y:84,role:['analytics','growth','industrial']},
  {name:'Growth',zh:'交易与内容增长',en:'Marketplace growth',id:'litchi',x:24,y:84,role:['growth','social','brand','retail']},
  {name:'Global',zh:'全球市场',en:'Global markets',id:'tiktok',x:17,y:37,role:['intelligence','gtm','bd','hardware','industrial']},
];
function renderHero() {
  const role = pickRole();
  const text = translated(role,'summary') || t('在经营数据中识别问题，用可操作的工具、市场研究和真实交易检验解决方案。','I diagnose commercial problems with data and validate solutions through tools, market research and live commercial projects.');
  const education = profile.education[0];
  $('#hero-education').textContent = [label(education.school),label(education.degree),label(education.detail)].filter(Boolean).join(' · ');
  $('#hero-proposition').textContent = t('将商业洞察转化为产品、工具与增长。','Turning Business Insights into Products and Growth.');
  $('#hero-secondary').textContent = t('Turning Business Insights into Products and Growth.','Global Business × AI × Product × Growth');
  $('#hero-availability').textContent = label(profile.availability).toString() || t('可立即到岗 · 每周 5 天 · 可实习 6 个月及以上','Available immediately · 5 days per week · 6+ months');
  $('#hero-actions').innerHTML = `<a class="primary" href="#projects">${t('探索作品','Explore My Work')}</a><a href="#roles">${t('匹配岗位','Match Your Role')}</a><a href="#recruiter">${t('查看简历','View Resume')}</a><a href="#contact">${t('联系我','Contact Me')}</a>`;
  $('#hero-focus').innerHTML = `<strong>${html(role ? translated(role,'title') : 'Global Business × AI × Product × Growth')}</strong><br>${html(text)}
    <span class="english-signal">${html(label(profile.education[1]?.detail).split(' · ')[0])} · ${html(label(metrics.ielts?.label))} ${html(metricText(metrics.ielts))}</span>`;
  const requested = role
    ? [...(role.metrics || []),...rankProjects(projects,role).slice(0,5).flatMap(project => project.metrics || [])]
    : metricKeys();
  const keys = [...new Set([...requested,...metricKeys()])].filter(key => metrics[key]).slice(0,4);
  $('#hero-metrics').innerHTML = keys.map(key => {
    const item = metrics[key];
    const display = label(item.compact || item.value);
    return `<div class="metric" title="${html(label(item.context))}"><strong aria-label="${html(metricText(item))}" class="${display.length>12?'long':''}">${html(display)}</strong><span>${html(label(item.label))}</span></div>`;
  }).join('');
  const roleNode = nodes.findIndex(node => node.role.includes(role?.id));
  if (roleNode >= 0) activeNode = roleNode;
  $('#career-system').innerHTML = `<div class="system-wheel"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${nodes.map((node,index)=>`<path data-system-path="${index}" d="M50 49 Q${(node.x+50)/2+6} ${(node.y+49)/2-7} ${node.x} ${node.y}"></path>`).join('')}</svg>
    <div class="system-core" aria-hidden="true">CJ</div>
    ${nodes.map((node,index) => `<button type="button" class="system-node ${node.role.includes(role?.id)?'role-linked':''}" style="--x:${node.x}%;--y:${node.y}%" data-system-node="${index}" aria-pressed="false">${node.name}</button>`).join('')}</div>
    <div class="system-detail" id="system-detail" aria-live="polite"></div>`;
  showNode(activeNode);
  $('#career-system').onmouseover = event => {
    const btn = event.target.closest('[data-system-node]');
    if(btn) showNode(Number(btn.dataset.systemNode));
  };
  animateNumbers();
}
function showNode(index) {
  const node = nodes[index];
  if (!node) return;
  activeNode = index;
  $$('[data-system-node]').forEach(el => el.setAttribute('aria-pressed', String(Number(el.dataset.systemNode) === index)));
  $$('[data-system-path]').forEach(el => el.classList.toggle('on',Number(el.dataset.systemPath) === index));
  const project = projectMap.get(node.id);
  const metric = firstMetric(project || {});
  $('#system-detail').innerHTML = `<span class="eyebrow">${node.name}</span><h3>${t(node.zh,node.en)}</h3>
    <p>${html(metric ? `${metricText(metric)} · ${label(metric.label)}` : translated(project,'summary'))}</p>
    ${project ? button('data-project',project.id,translated(project,'title')) : ''}`;
  if (project?.experience && experienceMap.has(project.experience)) $('#system-detail').insertAdjacentHTML('beforeend',button('data-experience',project.experience,t('查看相关经历','View related experience')));
}

function preserveLayout(render, selector) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prior = new Map($$(selector).map(el => [el.dataset.layout,el.getBoundingClientRect()]));
  render();
  if (reduced) return;
  $$(selector).forEach(el => {
    const old = prior.get(el.dataset.layout);
    if (!old) return;
    const now = el.getBoundingClientRect();
    const dx = old.left - now.left, dy = old.top - now.top;
    if (Math.abs(dx)+Math.abs(dy) < 1 || Math.abs(dy) > innerHeight * 1.25) return;
    el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}],{duration:300,easing:'ease-out'});
  });
}
const roleButton = role => `<button type="button" class="role-option" data-role="${html(role.id)}" aria-pressed="${role.id===selectedRole}"><strong>${html(translated(role,'title'))}</strong><small>${html(translated(role,'subtitle') || label(role.title))}</small></button>`;
function renderRoles() {
  const role = pickRole();
  const top = roleOrder.map(id=>roleMap.get(id)).filter(Boolean);
  const rest = roles.filter(r=>!roleOrder.includes(r.id));
  const ranked = rankProjects(projects,role);
  const recommendation = resumeForRole(role);
  const roleSkills = (role?.skills || []).map(id => skillMap.get(id)).filter(Boolean);
  $('#roles').innerHTML = heading('Role Explorer',t('你正在招聘什么岗位？','What are you hiring for?'),t('一次选择，首页指标、经历、技能、作品与简历随之重排。','One selection updates the homepage, evidence, skills and resume recommendations.')) +
    `<div class="role-grid" role="group" aria-label="${t('主投岗位','Priority roles')}">${top.map(roleButton).join('')}</div>
      <details class="role-tools" id="all-roles" ${openRoles || (role && rest.includes(role)) ? 'open':''}><summary>${t('所有岗位','All Roles')} · ${roles.length}</summary>
      <div class="role-grid">${rest.map(roleButton).join('')}</div></details>
      <div class="role-panel"><strong>${html(role ? translated(role,'title') : t('全部经历','All Experience'))}</strong>
        <p>${html(role ? translated(role,'summary') : t('沿经营分析、AI 工具、增长与全球市场探索所有证据。','Explore the full set of projects across analytics, AI tooling, growth and markets.'))}</p>
        ${roleSkills.length ? `<div class="chips">${localizedTitles(roleSkills).map(skill=>`<span class="chip">${html(skill)}</span>`).join('')}</div>` : ''}
        <div class="more-links">${ranked.slice(0,3).map(p=>button('data-project',p.id,translated(p,'title'))).join('')}</div>
        <div class="actions"><button type="button" class="quiet" data-role="">${t('恢复全部经历','Reset to All Experience')}</button>${recommendation ? button('data-resume',recommendation.id,t('推荐简历','Recommended resume'),'primary') : '<a href="#recruiter">'+t('查看简历索引','View resume index')+'</a>'}<button type="button" id="copy-view" class="quiet">${t('复制当前视图链接','Copy view link')}</button></div>
      </div>`;
  $('#all-roles').ontoggle = event => { openRoles=event.target.open; };
  $('#copy-view').onclick = event => copyText(location.href,event.currentTarget);
}

function belongs(project, experience) {
  return project.experience === experience.id || project.experienceId === experience.id || (experience.projects || experience.relatedProjects || []).includes(project.id);
}
function experienceName(project) {
  const match = experiences.find(exp => belongs(project,exp));
  return translated(match,'organization') || translated(match,'title') || '';
}
function renderExperiences() {
  const ranked = rankProjects(projects,pickRole());
  const netease = experiences.find(exp => exp.id === 'netease' || /网易|netease/i.test(label(exp.organization)));
  const others = experiences.filter(exp=>exp!==netease).sort((a,b)=>{
    const getIndex = exp => { const idx=ranked.findIndex(project=>belongs(project,exp)); return idx<0?999:idx; };
    return getIndex(a)-getIndex(b);
  });
  const order = [netease,...others].filter(Boolean);
  preserveLayout(() => {
    $('#experience').innerHTML = heading('Experience',t('核心经历与交付','Experience and delivery'),t('从真实工作出发，展开贡献、交付物与证据。','Start with business outcomes, then open the work and evidence.')) +
      `<div class="column-grid">${order.map(exp=>{
        const feature = exp===netease;
        const metric = firstMetric(exp);
        return `<article class="entry ${feature?'experience-feature':''}" data-layout="${html(exp.id)}"><span class="eyebrow">${html(translated(exp,'organization') || translated(exp,'title'))}</span>
          <h3>${html(translated(exp,'role') || translated(exp,'title'))}</h3><small>${html(label(exp.period))}</small><p>${html(translated(exp,'summary'))}</p>
          ${metric?`<div class="mono">${html(metricText(metric))} <span>${html(label(metric.label))}</span></div>`:''}
          ${button('data-experience',exp.id,t('查看贡献与证据','View contributions and evidence'))}</article>`;
      }).join('')}</div>`;
  },'#experience [data-layout]');
}

const filters={search:'',industry:'',skill:'',role:''};
function projectHaystack(project) {
  return normal([project.id,translated(project,'title'),translated(project,'summary'),experienceName(project),
    ...localizedTitles((project.skills || []).map(id=>skillMap.get(id)).filter(Boolean)), ...(project.industries || []).map(label)].join(' '));
}
const industryName = industry => typeof industry === 'string' ? industry : label(industry);
function renderProjectCards() {
  const role = roleMap.get(filters.role || selectedRole);
  const ranked = rankProjects(projects,role).filter(project =>
    (!filters.search || projectHaystack(project).includes(normal(filters.search))) &&
    (!filters.industry || (project.industries || []).map(industryName).includes(filters.industry)) &&
    (!filters.skill || project.skills?.includes(filters.skill)) &&
    (!filters.role || role?.projects?.includes(project.id) || project.roleTags?.includes(role?.id) || project.skills?.some(id=>role?.skills?.includes(id))));
  $('#project-count').textContent = `${ranked.length} ${t('项项目','projects')}`;
  preserveLayout(() => {
    $('#project-grid').innerHTML = ranked.length ? ranked.map(project => {
      const metric = firstMetric(project);
      return `<article class="entry" data-layout="${html(project.id)}"><span class="eyebrow">${html(evidenceLabel(project))}</span>
        <h3>${html(translated(project,'title'))}</h3><p>${html(translated(project,'summary'))}</p>
        ${metric ? `<div class="mono">${html(metricText(metric))}</div>` : ''}
        ${button('data-project',project.id,t('查看项目详情','Open project details'))}</article>`;
    }).join('') : `<p class="empty">${t('未找到符合筛选的项目。','No projects match your filters.')}</p>`;
  },'#project-grid [data-layout]');
}
function renderLibrary() {
  const industries = [...new Set(projects.flatMap(p=>p.industries || []).map(industryName).filter(Boolean))].sort();
  const options = (items,value) => items.map(([id,text])=>`<option value="${html(id)}" ${id===value?'selected':''}>${html(text)}</option>`).join('');
  $('#projects').innerHTML = heading('Project Library',t('项目与原始作品','Project and evidence library'),t('这些记录区分实际交付、研究、方案和可操作的演示。','Browse actual delivery, research, proposals and interactive demonstrations.')) +
    `<div class="project-filters">
      <label>${t('关键词','Keywords')}<input type="search" data-filter="search" maxlength="160" value="${html(filters.search)}" placeholder="${t('例如 AIGC、荔枝','e.g. AIGC, TikTok')}"></label>
      <label>${t('岗位筛选','Role filter')}<select data-filter="role">${options([['',t('按当前岗位排序','Sort by selected role')],...roles.map(r=>[r.id,translated(r,'title')])],filters.role)}</select></label>
      <label>${t('行业','Industry')}<select data-filter="industry">${options([['',t('所有行业','All industries')],...industries.map(i=>[i,i])],filters.industry)}</select></label>
      <label>${t('技能','Skill')}<select data-filter="skill">${options([['',t('所有技能','All skills')],...skills.map(s=>[s.id,translated(s,'title') || translated(s,'name')])],filters.skill)}</select></label>
    </div><div id="project-count" class="project-count" aria-live="polite"></div><div id="project-grid" class="project-grid"></div>`;
  $$('[data-filter]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',event=>{
    filters[el.dataset.filter]=event.target.value; renderProjectCards();
  }));
  renderProjectCards();
}

function openPanel(kind, content) {
  activePanel = kind;
  if (palette.open) palette.close();
  panelBody.innerHTML = content;
  if (!panel.open) panel.showModal();
  panel.scrollTop=0;
  panelBody.querySelector('#panel-title')?.focus({preventScroll:true});
}
const panelTitle = str => `<h2 id="panel-title" tabindex="-1">${html(str)}</h2>`;
function linkHtml(link, projectId) {
  const url = safeUrl(link.href || link.src);
  if (!url) return '';
  if(url.startsWith('#') && aliasProjects[url.slice(1)] === projectId) return '';
  const text = html(label(link.label || link.title) || url.split('/').pop());
  if (/\.(?:jpg|jpeg|png|webp|mp4)$/i.test(url)) {
    const isVideo = url.endsWith('.mp4');
    return `<details class="progressive"><summary>${text}</summary><div class="media-box" data-media="${html(url)}" data-media-label="${text}" data-poster="${html(safeUrl(link.poster))}" data-media-kind="${isVideo?'video':'img'}"></div></details>`;
  }
  const access = /feishu\.cn/.test(url) ? t('分享页匿名访问返回 404','Anonymous link returned 404')
    : link.access === 'conditional' ? t('可能需要访问权限','Access may be restricted') : '';
  const attrs = url.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : url.startsWith('#') ? 'data-panel-jump' : '';
  return `<div><a href="${html(url)}" ${attrs}>${text}</a>${access ? ` <small>· ${html(access)}</small>` : ''}</div>`;
}
function detailBody(item) {
  const fields = [
    ['businessProblem',t('业务问题','Problem')],['actions',t('我的行动','Actions')],
    ['deliverables',t('实际交付','Deliverables')],['outcomes',t('结果与范围','Outcome and scope')],
  ];
  return `<dl class="detail-body">${fields.map(([key,title])=>{
    const rows = li(item[key] ?? (key==='businessProblem'?item.problem:undefined));
    return rows ? `<div><dt>${title}</dt><dd><ul>${rows}</ul></dd></div>`:'';
  }).join('')}</dl>`;
}
function projectActions(project) {
  const ids = (project.relatedProjects || []).map(id=>projectMap.get(id)).filter(Boolean);
  const exp = experiences.find(item=>belongs(project,item));
  const rec = resumeForRole(pickRole()) || resumeMap.get(project.relatedResumeIds?.[0] || project.relatedResumes?.[0]);
  return `<div class="actions">${exp ? button('data-experience',exp.id,t('相关经历','Related experience'),'quiet') : ''}
    ${ids.slice(0,3).map(p=>button('data-project',p.id,translated(p,'title'),'quiet')).join('')}
    ${rec ? button('data-resume',rec.id,t('查看相关简历','View related resume'),'quiet') : ''}</div>`;
}
function openProject(id) {
  const project = projectMap.get(id);
  if (!project) return;
  const projectMetrics=(project.metrics||[]).map(key=>metrics[key]).filter(Boolean);
  const links=evidenceLinks(project).map(link=>linkHtml(link,project.id)).filter(Boolean).join('');
  openPanel('project',`<span class="eyebrow">${html(evidenceLabel(project))}</span>${panelTitle(translated(project,'title'))}
    <p>${html(translated(project,'summary'))}</p>
    ${projectMetrics.length?`<div class="chips">${projectMetrics.map(m=>`<span class="chip">${html(metricText(m))} · ${html(label(m.label))}</span>`).join('')}</div>`:''}
    <details class="progressive" open><summary>${t('方法与交付','Approach and delivery')}</summary>${detailBody(project)}</details>
    <details class="progressive" open><summary>${t('查看作品证据','Source evidence')}</summary><div class="evidence-links">${links || `<p class="hint">${t('此版本未提供公开原稿。','No public source file is available in this version.')}</p>`}</div></details>
    ${projectActions(project)}`);
}
function openExperience(id) {
  const exp = experienceMap.get(id);
  if (!exp) return;
  const related = rankProjects(projects,pickRole()).filter(project=>belongs(project,exp));
  openPanel('experience',panelTitle(translated(exp,'title'))+`<p>${html(label(exp.period))} · ${html(translated(exp,'role'))}</p><p>${html(translated(exp,'summary'))}</p>`+detailBody(exp)+`<div class="evidence-links">${evidenceLinks(exp).map(linkHtml).join('')}${related.map(p=>button('data-project',p.id,translated(p,'title'))).join('')}</div>`);
}
document.addEventListener('toggle',event=>{
  if (event.target.tagName!=='DETAILS' || !event.target.open) return;
  const holder=event.target.querySelector(':scope > [data-media]');
  if (!holder || holder.firstChild) return;
  const asset=document.createElement(holder.dataset.mediaKind);
  asset.src=holder.dataset.media;
  if (asset instanceof HTMLVideoElement) {
    asset.controls=true; asset.playsInline=true; asset.preload='none';
    if(holder.dataset.poster) asset.poster=holder.dataset.poster;
    asset.setAttribute('aria-label',holder.dataset.mediaLabel);
  }
  else { asset.alt=holder.dataset.mediaLabel; asset.loading='lazy'; }
  asset.addEventListener('error',()=>{ const hint=document.createElement('p'); hint.textContent=t('媒体加载失败，请检查网络。','Media could not load. Check your connection.'); holder.replaceChildren(hint); });
  holder.appendChild(asset);
},true);

const resumeCode = resume => String(resume.id).toUpperCase();
function resumeMarkup(resume) {
  const role = roleMap.get(resume.role);
  const related = rankProjects(projects,role).slice(0,6);
  return `<section><h3>${html(translated(resume,'title'))}</h3><p>${html(translated(resume,'summary'))}</p></section>
    <section><h3>${t('教育背景','Education')}</h3><ul>${profile.education.map(edu=>`<li>${[edu.school,edu.degree,edu.period,edu.detail].map(x=>html(label(x))).join(' · ')}</li>`).join('')}
      <li>${html(label(metrics.ielts.label))} ${html(metricText(metrics.ielts))}</li></ul></section>
    <section><h3>${t('相关经历','Experience')}</h3><ul>${experiences.slice(0,3).map(exp=>`<li><strong>${html(translated(exp,'organization'))}</strong> · ${html(label(exp.period))}<br>${html(translated(exp,'summary'))}</li>`).join('')}</ul></section>
    <section><h3>${t('推荐项目','Selected work')}</h3><ul>${related.map(project=>{
      const metric=firstMetric(project);
      return `<li><strong>${html(translated(project,'title'))}</strong> — ${html(translated(project,'summary'))}${metric?` · ${html(metricText(metric))}`:''}</li>`;
    }).join('')}</ul></section>`;
}
function downloadResume(resume) {
  const name = names(lang), data = `<!doctype html><html lang="${lang==='en'?'en':'zh-CN'}"><meta charset="utf-8"><title>${html(name)} · ${resumeCode(resume)}</title>
    <style>body{font:16px/1.65 system-ui,sans-serif;color:#101827;max-width:760px;margin:36px auto;padding:0 18px}h3{border-bottom:1px solid #ccd6e5;padding-bottom:4px}li{margin:5px 0}@media print{body{margin:0;padding:0}}</style>
    <h1>${html(name)}</h1><p>${html(label(profile.availability))}</p><p>${html(profile.contact.email)} · ${html(profile.contact.phone)}</p>
    ${resumeMarkup(resume)}<p>${t('基于公开职业数据生成的岗位版简历。','Role-specific resume generated from the public career catalog.')}</p></html>`;
  const url=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download=`Chen-Jiaxi-${resumeCode(resume)}-${lang}.html`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function openResume(id) {
  const resume = resumeMap.get(id);
  if (!resume) return;
  openPanel('resume', panelTitle(`${resumeCode(resume)} · ${t('岗位版公开简历','Role-specific public resume')}`)+
    `<p class="hint">${t('可下载的 HTML 来自本站公开职业数据，原 DOCX 文件单独保管。','Downloadable HTML is generated from public career data. Original DOCX files are kept separately.')}</p>`+
    button('data-download-resume',id,t('下载公开版 HTML','Download public HTML'),'primary')+resumeMarkup(resume));
}
function renderResumeRows(rows) {
  return rows.map(resume=>`<div class="resume-link"><div><strong>${resumeCode(resume)} · ${html(translated(resume,'title'))}</strong>
    <small>${html(translated(resume,'summary'))}</small></div>${button('data-resume',resume.id,t('查看','View'),'quiet')}</div>`).join('');
}
function showMatches(input, target) {
  if (!input.trim()) { target.innerHTML=`<p class="empty">${t('先输入一段职位描述。','Enter a job description first.')}</p>`; return; }
  const hits=matchRequirements(input,projectMap,roleMap);
  if (!hits.length) { target.innerHTML=`<p class="empty">${t('未找到能对应公开经历的要求。试试加入岗位职责、行业或必备技能。','No public evidence matched. Add responsibilities, industry terms or required skills.')}</p>`; return; }
  target.innerHTML=hits.map(hit=>{
    const best=hit.projects.map(id=>projectMap.get(id)).slice(0,2);
    const resume=resumeForRole(roleMap.get(hit.roles[0]));
    return `<article class="match-card"><h3>${html(label(hit))}</h3><dl>
      <dt>${t('JD 要求','JD requirement')}</dt><dd>${html(hit.matches.join(' · '))}</dd>
      <dt>${t('相关经历与证据','Relevant experience and evidence')}</dt><dd><ul>${best.map(p=>`<li>${html(experienceName(p))} ${button('data-project',p.id,translated(p,'title'))} ${firstMetric(p)?`<strong>${html(metricText(firstMetric(p)))}</strong>`:''}</li>`).join('')}</ul></dd>
      ${resume?`<dt>${t('推荐简历','Recommended resume')}</dt><dd>${button('data-resume',resume.id,resumeCode(resume)+' · '+translated(resume,'title'))}</dd>`:''}</dl></article>`;
  }).join('');
}
let jdText = '';
let jdSubmitted = false;
function renderRecruiter() {
  const chosen = resumeForRole(pickRole());
  const featured = [...new Set([chosen,...roleOrder.map(id=>resumeForRole(roleMap.get(id)))].filter(Boolean))];
  $('#recruiter').innerHTML=heading('Recruiter Workspace',t('岗位需求如何对应经历','Match requirements to evidence'),t('粘贴职位描述，按职责、行业、数据、AI、语言和合作拆出可回查的证据。','Paste a job description to connect responsibilities, industry, data, AI, language and partnerships to source evidence.'))+
    `<div class="recruiter-grid">
      <div class="workspace-block"><h3>JD Matcher</h3><form class="jd-form"><label>${t('招聘 JD','Job description')}<textarea required rows="5" maxlength="7000" placeholder="${t('例如：负责达人合作、TikTok Shop 商家增长和转化分析','e.g. Creator partnerships, TikTok Shop seller growth and conversion analysis')}">${html(jdText)}</textarea></label>
        <small>${t('规则匹配 · 输入仅在本页内存中处理。','Rule matching · Input stays in this page’s memory.')}</small>
        <div class="actions"><button type="submit" class="primary">${t('匹配经历','Match evidence')}</button><button type="reset" class="quiet">${t('清除','Clear')}</button></div></form><div id="jd-result" aria-live="polite"></div></div>
      <div class="workspace-block"><h3>${t('推荐简历','Resume recommendations')}</h3><div class="resume-list">${renderResumeRows(featured)}</div><details class="progressive"><summary>${t('查看全部 11 份岗位简历','Browse all 11 resume profiles')}</summary><div class="resume-list">${renderResumeRows(resumes)}</div></details></div>
    </div>`;
  const form=$('.jd-form');
  form.oninput=e=>{jdText=e.target.value;};
  form.onsubmit=e=>{e.preventDefault();jdSubmitted=true;showMatches(jdText,$('#jd-result'));};
  form.onreset=()=>{jdText='';jdSubmitted=false;$('#jd-result').replaceChildren();queueMicrotask(()=>{form.querySelector('textarea').value='';});};
  if(jdSubmitted) showMatches(jdText,$('#jd-result'));
}

const questions = [
  ['她做过哪些 AI 产品？','What AI products has Jiaxi built?','AI 产品工作流','AI products and workflows'],
  ['她有哪些全球商业经验？','What experience does she have in global business?','海外市场','Global markets'],
  ['哪些项目能证明增长能力？','Which projects demonstrate her growth capabilities?','增长 转化','Growth conversion'],
  ['她做过哪些 TikTok Shop 研究？','What is her experience with TikTok Shop?','TikTok Shop','TikTok Shop'],
  ['她能在英文工作环境中沟通吗？','Can she work in an English-speaking environment?','英文 雅思','English IELTS'],
  ['哪份简历适合这个岗位？','Which resume is most relevant to my role?','简历','resume'],
];
function askFor(query, target) {
  const q=normal(query);
  const selected=pickRole();
  if (!q) { target.textContent=t('请输入一个职业相关问题。','Enter a career-related question.');return; }
  if (/简历|resume|résumé/.test(q)) {
    const resume=resumeForRole(selected);
    target.innerHTML=`<p>${resume?t('目前岗位视图推荐以下简历。','The selected role recommends this resume.'):t('可先从三份主投岗位简历开始，也可以选择岗位来缩小范围。','Start with the three priority resumes or select a role to narrow the list.')}</p>${renderResumeRows(resume?[resume]:roleOrder.map(id=>resumeForRole(roleMap.get(id))).filter(Boolean))}`;
    return;
  }
  const hits=matchRequirements(q,projectMap,roleMap);
  const direct=projects.filter(project=>projectHaystack(project).includes(q));
  const ids=[...new Set([...direct.map(p=>p.id),...hits.flatMap(hit=>hit.projects)])].slice(0,4);
  if (!ids.length) {target.innerHTML=`<p class="empty">${t('未找到相关公开记录。试试项目名、市场、行业或技能。','No relevant public record was found. Try a project, market, industry or skill.')}</p>`;return;}
  const first=projectMap.get(ids[0]);
  const resume=resumeForRole(selected || roleMap.get(hits[0]?.roles[0])) || resumeMap.get(first.relatedResumes?.[0]);
  target.innerHTML=`<h3>${t('相关结论','Direct answer')}</h3><p>${html(translated(first,'summary'))}</p>${ids.map(id=>{
    const project=projectMap.get(id), metric=firstMetric(project);
    return `<article class="match-card"><small>${html(experienceName(project))} · ${html(evidenceLabel(project))}</small><h4>${html(translated(project,'title'))}</h4><p>${html(translated(project,'summary'))}</p>${metric?`<strong>${html(metricText(metric))} · ${html(label(metric.label))}</strong><br>`:''}${button('data-project',id,t('查看作品与证据','Open work and source evidence'))}</article>`;
  }).join('')}${resume?button('data-resume',resume.id,t('推荐简历 ','Recommended resume ')+resumeCode(resume),'quiet'):''}`;
}
function openAsk() {
  openPanel('ask',panelTitle('Ask Jiaxi')+`<p class="hint">Career Knowledge Search · ${t('本地检索公开证据','Local search across public evidence')}</p><div class="chips">${questions.map((q,i)=>button('data-question',i,t(q[0],q[1]),'chip')).join('')}</div>
    <form class="ask-form"><label>${t('职业相关问题','Career question')}<input type="search" required maxlength="500" name="query"></label><button class="primary" type="submit">${t('检索','Search evidence')}</button></form><div class="ask-result" aria-live="polite"></div>`);
  $('.ask-form').onsubmit=event=>{event.preventDefault();askFor(event.currentTarget.elements.query.value,$('.ask-result'));};
}

function renderContact() {
  const {phone,tel,email,backupEmail}=profile.contact;
  $('#contact').innerHTML=heading('Contact',t('联系陈佳茜','Contact Chen Jiaxi'),label(profile.availability))+
    `<div class="contact"><a class="primary" href="tel:${html(tel)}">${html(phone)}</a>${button('data-copy',phone,t('复制手机','Copy phone'),'quiet')}
      <a href="mailto:${html(email)}">${html(email)}</a>${button('data-copy',email,t('复制邮箱','Copy email'),'quiet')}
      <a href="mailto:${html(backupEmail)}">${html(backupEmail)}</a></div>`;
}
async function copyText(value,trigger) {
  let copied=false;
  try { if (navigator.clipboard?.writeText) {await navigator.clipboard.writeText(value);copied=true;} }
  catch { /* Use the same-tab fallback for local preview contexts. */ }
  if (!copied) {
    const input=document.createElement('textarea');input.value=value;input.style.position='fixed';input.style.opacity='0';
    document.body.append(input);input.select();copied=document.execCommand('copy');input.remove();
  }
  const previous=trigger.textContent;
  trigger.textContent=copied?t('已复制','Copied'):t('复制失败','Could not copy');
  setTimeout(()=>{if(trigger.isConnected)trigger.textContent=previous;},1600);
}

function renderPalette() {
  $('#palette-title').textContent=t('快速搜索','Quick search');
  $('#palette-query').placeholder=t('搜索项目、岗位、经历','Search projects, roles or experience');
  const query=normal($('#palette-query').value);
  const hits=[
    ...routes.map(([id,zh,en])=>({title:t(zh,en),type:'route',id,search:t(zh,en)})),
    ...projects.map(p=>({title:translated(p,'title'),type:'project',id:p.id,search:projectHaystack(p)})),
    ...roles.map(r=>({title:translated(r,'title'),type:'role',id:r.id,search:label(r.title)+' '+label(r.subtitle)})),
    ...experiences.map(exp=>({title:translated(exp,'title'),type:'experience',id:exp.id,search:translated(exp,'title')+' '+translated(exp,'summary')})),
  ].filter(hit=>!query||normal(hit.search).includes(query)).slice(0,12);
  $('#palette-results').innerHTML=hits.length?hits.map(hit=>hit.type==='route'
    ? `<a class="quiet search-hit" data-palette-jump href="#${hit.id}">${html(hit.title)}</a>`
    :button('data-'+hit.type,hit.id,hit.title,'quiet search-hit')).join(''):`<p class="empty">${t('没有匹配项。','No matching results.')}</p>`;
}
function openPalette() {
  if(panel.open) panel.close();
  $('#palette-query').value='';
  renderPalette();palette.showModal();$('#palette-query').focus();
}
$('#palette-query').oninput=renderPalette;
$('#palette-query').onkeydown=event=>{
  if(event.key==='ArrowDown') {event.preventDefault();$('#palette-results .search-hit')?.focus();}
  if(event.key==='Enter') {event.preventDefault();$('#palette-results .search-hit')?.click();}
};
$('#palette-results').onkeydown=event=>{
  const hits=$$('.search-hit',$('#palette-results')),index=hits.indexOf(event.target);
  if(event.key==='ArrowDown' && index>=0) {event.preventDefault();hits[(index+1)%hits.length]?.focus();}
  if(event.key==='ArrowUp' && index>=0) {event.preventDefault();(hits[index-1]||$('#palette-query')).focus();}
};
$('#search-toggle').onclick=openPalette;
$('#ask-toggle').onclick=openAsk;
document.addEventListener('keydown',event=>{
  if((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='k') {event.preventDefault();if(palette.open)palette.close();else openPalette();}
});
document.addEventListener('click',event=>{
  const el=event.target.closest('button, a');
  if(!el) return;
  const data=el.dataset;
  if('closeDialog' in data) el.closest('dialog')?.close();
  if('paletteJump' in data) palette.close();
  if('panelJump' in data) {
    panel.close();
    if(el.hash===location.hash)followHash();
  }
  if('role' in data && el.tagName==='BUTTON') {
    const fromPalette=palette.open;
    if(fromPalette) palette.close();
    setRole(data.role||null);
    if(fromPalette) location.hash='roles';
    else $('[data-role][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  if(data.project) openProject(data.project);
  if(data.experience) openExperience(data.experience);
  if(data.resume) openResume(data.resume);
  if(data.downloadResume) downloadResume(resumeMap.get(data.downloadResume));
  if(data.copy) copyText(data.copy,el);
  if(data.systemNode!==undefined) showNode(Number(data.systemNode));
  if(data.question!==undefined && activePanel==='ask') {
    const q=questions[Number(data.question)];
    $('.ask-form input').value=t(q[0],q[1]);
    askFor(t(q[2],q[3]),$('.ask-result'));
  }
});
for(const element of [panel,palette]) element.addEventListener('click',event=>{if(event.target===element){const rect=element.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)element.close();}});
panel.addEventListener('close',()=>{panelBody.replaceChildren();activePanel=undefined;});

const lazyLoaders = {
  'ai-lab': async (root) => { const module=await import('./lab.js'); module.mountLab(root,lang,lazies.get('ai-lab')?.demo || 'attribution'); },
  'business-lab': async (root) => { const module=await import('./business.js'); module.mountBusiness(root,{lang,t,openProject}); },
  'markets': async (root) => { const module=await import('./markets.js'); module.mountMarkets(root,{lang,t,openProject}); },
};
function fillLazy(id,force=false) {
  const section=document.getElementById(id),entry=lazies.get(id);
  if(!section || (!force && (entry.status==='loading'||entry.status==='ready')))return;
  entry.status='loading';
  section.setAttribute('aria-busy','true');
  const startLang=lang;
  lazyLoaders[id](section).then(()=>{
    entry.status='ready';section.removeAttribute('aria-busy');if(startLang!==lang)fillLazy(id,true);
  }).catch(()=>{
    entry.status='failed';section.removeAttribute('aria-busy');
    section.innerHTML=heading(intros[id][0],t(intros[id][1],intros[id][0]))+
      `<p class="empty" role="status">${t('模块加载失败。','The module could not load.')}</p>${button('data-retry',id,t('重试','Retry'),'quiet')}`;
  });
}
const lazyObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){fillLazy(entry.target.id);lazyObserver.unobserve(entry.target);}
}),{rootMargin:'220px'}):null;
function renderLazies(){
  for(const [id,intro] of Object.entries(intros)){
    if(!lazies.has(id))lazies.set(id,{status:'idle'});
    const section=document.getElementById(id);
    if(lazies.get(id).status==='ready'){fillLazy(id,true);continue;}
    section.innerHTML=heading(intro[0],t(intro[1],intro[0]),t(intro[2],intro[3]))+
      button('data-retry',id,t('打开模块','Open module'),'quiet');
    if(lazyObserver)lazyObserver.observe(section);else fillLazy(id);
  }
}
document.addEventListener('click',event=>{const trigger=event.target.closest('[data-retry]');if(trigger)fillLazy(trigger.dataset.retry,true);});
function renderGraph() {
  const core=['workflow','product','diagnosis','growth','gtm','content','intelligence','ops'];
  const related=new Set(pickRole()?.skills||[]);
  const graphSkills=[...skills].sort((a,b)=>{
    const ranked=id=>(related.has(id)?-30:0)+(core.includes(id)?core.indexOf(id):22);
    return ranked(a.id)-ranked(b.id);
  });
  mountGraph($('#graph'),{t,label,skills:graphSkills,projects:rankProjects(projects,pickRole()),role:pickRole(),openProject,fromExperience:experienceName,escape:html});
}
function renderRoleState() {
  renderHero();renderRoles();renderExperiences();renderProjectCards();renderGraph();renderRecruiter();
}
function setRole(id, update=true) {
  selectedRole=roleSafe(id);
  activeNode=0;
  const url=new URL(location.href);
  if(selectedRole)url.searchParams.set('role',selectedRole);else url.searchParams.delete('role');
  if(update)history.replaceState(null,'',url);
  filters.role='';
  const select=$('[data-filter="role"]');
  if(select)select.value='';
  renderRoleState();
}
function renderLanguage() {
  document.documentElement.lang=t('zh-CN','en');
  $('#lang-toggle').textContent=t('EN','中文');
  $('#theme-toggle').setAttribute('aria-label',t('切换主题','Toggle theme'));
  $('#search-toggle').setAttribute('aria-label',t('快速搜索','Quick search'));
  $$('[data-close-dialog]').forEach(b=>b.setAttribute('aria-label',t('关闭','Close')));
  $('#footer-mode').textContent=t('公开作品 · 互动演示','Public evidence · Interactive demos');
  $('#nav').innerHTML=routes.map(([id,zh,en])=>`<a href="#${id}">${html(t(zh,en))}</a>`).join('');
  filters.industry='';
  renderLibrary();renderRoleState();renderContact();renderLazies();readingPosition();
}
$('#lang-toggle').onclick=()=>{
  lang=t('en','zh');const url=new URL(location.href);
  if(lang==='en')url.searchParams.set('lang','en');else url.searchParams.delete('lang');
  history.replaceState(null,'',url);renderLanguage();
};
let dark=false;
try { dark=localStorage.getItem('career-theme')==='dark'; } catch { /* Optional preference only. */ }
function applyTheme() {
  document.documentElement.dataset.theme=dark?'dark':'light';
  $('#theme-toggle').setAttribute('aria-pressed',String(dark));
}
$('#theme-toggle').onclick=()=>{dark=!dark;applyTheme();try{localStorage.setItem('career-theme',dark?'dark':'light');}catch{/* No persistence available. */}};

let progressQueued=false;
function readingPosition() {
  progressQueued=false;
  const height=document.documentElement.scrollHeight-innerHeight;
  const progress=height>0?Math.max(0,Math.min(1,scrollY/height)):0;
  $('.reading').style.setProperty('--reading',progress.toFixed(4));
  const threshold=$('.toolbar').getBoundingClientRect().bottom+Math.max(100,innerHeight*.15);
  let current='home';
  for(const [id] of routes) if(document.getElementById(id).getBoundingClientRect().top<threshold)current=id;
  if(progress>.997) current='contact';
  const nav=$('#nav');
  const previous=nav.querySelector('[aria-current]');
  const next=nav.querySelector(`a[href="#${current}"]`);
  if(next && next!==previous) {
    previous?.removeAttribute('aria-current');
    next.setAttribute('aria-current','location');
    const rect=next.getBoundingClientRect(),bounds=nav.getBoundingClientRect();
    if(rect.right>bounds.right)nav.scrollLeft+=rect.right-bounds.right;
    if(rect.left<bounds.left)nav.scrollLeft-=bounds.left-rect.left;
  }
}
window.addEventListener('scroll',()=>{if(!progressQueued){progressQueued=true;requestAnimationFrame(readingPosition);}},{passive:true});
window.addEventListener('resize',readingPosition);
function followHash() {
  const raw=location.hash.slice(1),actual=aliases[raw] || raw;
  if(raw==='attendance-demo'||raw==='attribution-process') {
    const entry=lazies.get('ai-lab');
    if(entry){entry.demo=raw==='attendance-demo'?'attendance':'attribution';fillLazy('ai-lab',true);}
  } else if(lazies.has(actual)) fillLazy(actual);
  if(aliases[raw]) document.getElementById(actual)?.scrollIntoView();
  if(aliasProjects[raw]) openProject(aliasProjects[raw]);
}
window.addEventListener('hashchange',followHash);
window.addEventListener('popstate',()=>{
  lang=langFrom();selectedRole=roleSafe(new URL(location.href).searchParams.get('role'));renderLanguage();
});
selectedRole=roleSafe(new URL(location.href).searchParams.get('role'));
applyTheme();renderLanguage();followHash();
if('IntersectionObserver' in window) {
  const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('revealed');reveal.unobserve(entry.target);}}),{threshold:.06});
  $$('.zone').forEach(zone=>reveal.observe(zone));
}
