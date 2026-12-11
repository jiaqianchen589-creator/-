const en=document.documentElement.lang==='en';
const t=(zh,english)=>en?english:zh;
const one=s=>document.querySelector(s);
const list=s=>Array.from(document.querySelectorAll(s));
function buttons(selector,update,initial=0){
 const items=list(selector);
 const set=index=>{items.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));update(index)};
 items.forEach((button,i)=>button.addEventListener('click',()=>set(i)));if(items.length)set(initial);
}
buttons('[data-chart]',index=>{
 const values=index?[110,145,90]:[50,30,20],max=Math.max(...values);
 const output=one('.chart-output');output.replaceChildren();
 values.forEach((v,i)=>{const row=document.createElement('div'),bar=document.createElement('i'),value=document.createElement('b');bar.style.setProperty('--val',(v/max*100)+'%');value.textContent=index?'¥'+v:v+'%';row.append('ABC'[i],bar,value);output.append(row)});
 const insight=document.createElement('p');insight.textContent=index?t('B 渠道人均价值最高，可进一步核查获客成本。','Channel B has the highest value per customer. Check its acquisition costs next.'):t('A 渠道贡献一半订单，先核查它的承接能力。','Channel A accounts for half the orders. Check its capacity first.');output.append(insight);
});
const reviews=[
 [t('“已经有类似产品，预算要留给下个月。”','“We already own something similar and need our budget for next month.”'),t('预算安排','Budget timing'),t('核实是否还有购买需求，再约定跟进时间。','Confirm that the need still exists, then agree a follow-up date.')],
 [t('“周三晚上赶不上，有周末场吗？”','“I cannot make Wednesday evening. Is there a weekend session?”'),t('时间冲突','Scheduling conflict'),t('确认可参加的时段，再给出可选安排。','Check availability and offer a suitable session.')],
 [t('“它能处理我每周用的那种报表吗？”','“Can it handle the reports I use every week?”'),t('场景适配','Use-case fit'),t('先问清报表字段，再用对应案例验证。','Ask about the report fields, then test a relevant example.')]
];
buttons('[data-quote]',i=>{const [quote,category,action]=reviews[i],out=one('.quote-output');out.replaceChildren();
 for(const [tag,text] of [['blockquote',quote],['strong',t('初筛 · ','Initial classification · ')+category],['p',t('人工核实与行动 · ','Human review and action · ')+action]]){const child=document.createElement(tag);child.textContent=text;out.append(child)}});
buttons('[data-gmv]',i=>{one('#gmv-output').textContent=t('第 '+(i+1)+' 场成交 '+[1.8,2.9,5.2][i]+' 万元，累计 '+[1.8,4.7,9.9][i]+' 万元。','Session '+(i+1)+' GMV: CNY '+[18,29,52][i]+'k. Cumulative: CNY '+[18,47,99][i]+'k.')});
for(const shell of list('.rail-shell')){
 const rail=shell.querySelector('.rail'),controls=shell.querySelector('.rail-controls'),buttons=[...controls.querySelectorAll('button')];
 const update=()=>{controls.hidden=rail.scrollWidth<=rail.clientWidth+4;buttons[0].disabled=rail.scrollLeft<2;buttons[1].disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2};
 buttons.forEach(btn=>btn.onclick=()=>rail.scrollBy({left:Number(btn.dataset.slide)*(rail.children[1].offsetLeft-rail.children[0].offsetLeft),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));rail.addEventListener('scroll',update,{passive:true});new ResizeObserver(update).observe(rail);update();
}
const filters=one('#project-filters'),input=filters.querySelector('input'),more=one('#all-work'),entries=list('.project-entry');
let tag='all',expanded=false;
function filter(){
 const q=input.value.trim().toLocaleLowerCase();const matches=entries.filter(e=>(tag==='all'||e.dataset.tags.split(' ').includes(tag))&&e.textContent.toLocaleLowerCase().includes(q));
 const limit=expanded||tag!=='all'||q?matches.length:6;entries.forEach(e=>{e.hidden=!matches.slice(0,limit).includes(e)});
 one('#project-count').textContent=t('共 '+matches.length+' 项',matches.length+' projects');more.hidden=matches.length<=limit;
 list('[data-filter]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===tag)));window.ScrollTrigger?.refresh();
}
list('[data-filter]').forEach(btn=>btn.onclick=()=>{tag=btn.dataset.filter;expanded=false;filter()});input.oninput=filter;more.onclick=()=>{expanded=true;filter()};filters.hidden=false;filter();
function reveal(){
 const target=document.getElementById(location.hash.slice(1));if(!target)return;
 if(target.classList.contains('project-entry')&&target.hidden){tag='all';input.value='';expanded=true;filter();target.scrollIntoView()}
 if(target.matches('details'))target.open=true;
 if(target.id==='netease'&&!document.body.classList.contains('motion-ready'))one('.chapter-copy').scrollIntoView();
}
addEventListener('hashchange',reveal);addEventListener('load',reveal);
one('.language-link').addEventListener('click',e=>{e.currentTarget.hash=location.hash});
const clip=one('[data-copy]');clip.hidden=false;clip.onclick=async()=>{
 const out=one('#copy-result');try{await navigator.clipboard.writeText(clip.dataset.copy);out.textContent=t('邮箱已复制','Email copied')}
 catch{const range=document.createRange();range.selectNodeContents(one('.contact a[href^="mailto:"]:not(.contact-methods a)'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);out.textContent=t('邮箱已选中，可复制','Email selected for copying')}
};
const nav=list('.mast nav a,.mast .contact-pill');const observer=new IntersectionObserver(observations=>{
 for(const v of observations)if(v.isIntersecting){nav.forEach(a=>a.hash==='#'+v.target.id?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))}
},{rootMargin:'-15% 0px -52% 0px'});list('section[id],.journey').forEach(el=>observer.observe(el));

