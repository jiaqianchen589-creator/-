export function mountGraph(root, {t, label, skills, projects, role, openProject, fromExperience, escape}) {
  const e = escape;
  let selected = role?.skills?.find(id => skills.some(s => s.id === id)) || skills[0]?.id;
  let zoom = 1;
  let offset = {x:0,y:0};
  let dragging;
  let query = '';

  root.innerHTML = `
    <header class="section-head"><span class="eyebrow">Evidence Graph</span>
      <h2>${t('能力如何对应交付','Connect skills to delivery')}</h2>
      <p>${t('选择一项能力，查看关联项目、交付物和原始证据。','Select a skill to trace projects, outcomes and source material.')}</p>
    </header>
    <div class="graph-layout">
      <div class="graph-frame">
        <div class="chips"><button type="button" class="quiet" data-zoom="-1" aria-label="${t('缩小','Zoom out')}">−</button><button type="button" class="quiet" data-zoom="1" aria-label="${t('放大','Zoom in')}">+</button><button type="button" class="quiet" data-graph-reset>${t('重置视图','Reset view')}</button></div>
        <svg class="graph-svg" viewBox="0 0 540 265" role="group" aria-label="${t('能力与证据关系图','Skill and evidence graph')}">
          <rect width="540" height="265" rx="7" class="background"></rect><g data-network></g>
        </svg>
      </div>
      <div class="graph-side"><label>${t('搜索能力或项目','Find a skill or project')}<input type="search" data-graph-search maxlength="140"></label>
      <div class="graph-list" data-skill-list></div><div class="graph-result" aria-live="polite" data-graph-result></div></div>
    </div>`;
  const svg = root.querySelector('svg');
  const network = root.querySelector('[data-network]');
  const list = root.querySelector('[data-skill-list]');
  const result = root.querySelector('[data-graph-result]');

  function syncTransform() {
    network.setAttribute('transform', `translate(${offset.x} ${offset.y}) scale(${zoom})`);
  }
  function skillText(skill) { return String(label(skill.title || skill.name || skill.id)); }
  function projectText(project) { return String(label(project.title)); }
  function truncate(value, length) { return value.length > length ? value.slice(0,length-1) + '…' : value; }
  function render() {
    const matchingSkills = skills.filter((skill) => !query || skillText(skill).toLowerCase().includes(query) || projects.some(p => p.skills?.includes(skill.id) && projectText(p).toLowerCase().includes(query)));
    const matching = matchingSkills.find(skill => skill.id === selected) || matchingSkills[0];
    selected = matching?.id;
    const evidence = projects.filter(p => p.skills?.includes(selected) && (!query || skillText(matching).toLowerCase().includes(query) || projectText(p).toLowerCase().includes(query)));
    list.innerHTML = matchingSkills.map(skill => `<button type="button" class="chip" data-graph-skill="${e(skill.id)}" aria-pressed="${skill.id === selected}">${e(skillText(skill))}${role?.skills?.includes(skill.id) ? ' •' : ''}</button>`).join('');
    if (!matching) {
      result.textContent = t('未找到相关能力或项目。','No matching skill or project.');
      network.replaceChildren();
      return;
    }
    result.innerHTML = `<strong>${e(skillText(matching))}</strong><ul>${evidence.map(p => `<li><button type="button" class="link-button" data-graph-project="${e(p.id)}">${e(projectText(p))}</button>${fromExperience(p) ? ` <small>· ${e(fromExperience(p))}</small>` : ''}</li>`).join('')}</ul>`;
    const visibleSkills = matchingSkills.slice(0,8);
    const nodes = evidence.slice(0,4);
    const sy = (index) => 10 + index * 31;
    const py = (index) => 24 + index * 63;
    const origin = Math.max(0,visibleSkills.findIndex(skill => skill.id === selected));
    network.innerHTML = nodes.map((p,i) => `<path class="edge" data-edge="${e(p.id)}" d="M 194 ${sy(origin)+12} C 256 ${sy(origin)+12}, 264 ${py(i)+16}, 335 ${py(i)+16}"></path>`).join('') +
      visibleSkills.map((skill,i) => `<g role="button" tabindex="0" aria-label="${e(skillText(skill))}" class="node ${skill.id === selected ? 'selected' : ''} ${role?.skills?.includes(skill.id) ? 'related' : ''}" data-graph-skill="${e(skill.id)}"><title>${e(skillText(skill))}</title><rect x="14" y="${sy(i)}" width="180" height="24" rx="5"></rect><text x="23" y="${sy(i)+16}">${e(truncate(skillText(skill),22))}</text></g>`).join('') +
      nodes.map((p,i) => `<g role="button" tabindex="0" aria-label="${e(projectText(p))}" class="node" data-graph-project="${e(p.id)}"><title>${e(projectText(p))}</title><rect x="335" y="${py(i)}" width="190" height="32" rx="6"></rect><text x="343" y="${py(i)+21}">${e(truncate(projectText(p),19))}</text></g>`).join('');
    syncTransform();
  }
  function clickTarget(target) {
    const skill = target.closest('[data-graph-skill]');
    const project = target.closest('[data-graph-project]');
    const zoomer = target.closest('[data-zoom]');
    if (skill) {
      selected = skill.dataset.graphSkill;
      render();
      if (skill.matches(':focus-visible')) root.querySelector(`button[data-graph-skill="${selected}"]`)?.focus();
    }
    if (project) openProject(project.dataset.graphProject);
    if (zoomer) { zoom = Math.max(.6,Math.min(2,zoom + Number(zoomer.dataset.zoom) * .15)); syncTransform(); }
    if (target.closest('[data-graph-reset]')) { zoom = 1; offset = {x:0,y:0}; syncTransform(); }
  }
  root.onclick = (event) => clickTarget(event.target);
  root.onkeydown = (event) => {
    if (event.target.matches('g[role="button"]') && ['Enter',' '].includes(event.key)) {
      event.preventDefault(); clickTarget(event.target);
    }
  };
  root.querySelector('[data-graph-search]').oninput = (event) => { query = event.target.value.toLowerCase().trim(); render(); };
  svg.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.node')) return;
    dragging = {x:event.clientX,y:event.clientY,id:event.pointerId};
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener('pointermove', (event) => {
    if (!dragging || event.pointerId !== dragging.id) return;
    const ratio = 540 / svg.getBoundingClientRect().width;
    offset.x = Math.max(-420,Math.min(420,offset.x+(event.clientX-dragging.x)*ratio));
    offset.y = Math.max(-280,Math.min(280,offset.y+(event.clientY-dragging.y)*ratio));
    dragging.x = event.clientX; dragging.y = event.clientY;
    syncTransform();
  });
  const stop = () => { dragging = undefined; };
  svg.addEventListener('pointerup',stop);
  svg.addEventListener('pointercancel',stop);
  const highlight = (id) => network.querySelectorAll('[data-edge]').forEach(path => {
    path.classList.toggle('emphasized', id && path.dataset.edge === id);
    path.classList.toggle('dim', id && path.dataset.edge !== id);
  });
  svg.addEventListener('pointerover',event => highlight(event.target.closest('[data-graph-project]')?.dataset.graphProject));
  svg.addEventListener('pointerleave',() => highlight());
  render();
}
