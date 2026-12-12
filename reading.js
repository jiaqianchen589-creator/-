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
