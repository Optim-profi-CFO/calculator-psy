const $ = id => document.getElementById(id);
const defaults = {rent:12000,tax:4000,superHours:2,superRate:3000,peer:0,study:24000,ads:0,subs:1000,net:800,other:0,fee:0,bank:2,travel:0,count:15,weeks:46,duration:50,prep:15,admin:3,income:120000,hour:1500,mode:'month',experience:1,quality:1,format:'online',currency:'₽',officePremium:5,pairPremium:40,fiveDiscount:5,urgentPremium:25,socialDiscount:40};
let data={...defaults},step=0;
const key='practice-calculation-v1';
try{const saved=localStorage.getItem(key);if(saved){const previous=JSON.parse(saved);for(const k of Object.keys(defaults)){if(Object.hasOwn(previous,k))data[k]=previous[k]}if(typeof data.format==='number')data.format=data.format===1?'online':'office';$('save').checked=true}}catch{}
function persist(){try{if($('save').checked)localStorage.setItem(key,JSON.stringify(data));else localStorage.removeItem(key)}catch{$('save').checked=false}}
$('save').onchange=persist;
const fmt=n=>Math.round(n).toLocaleString('ru-RU'), money=n=>fmt(n)+' '+data.currency;
function field(k,title,min=0,max=100000000){return '<label>'+title+'<input required type="number" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+(['count','weeks','duration'].includes(k)?1:'any')+'"></label>'}
function select(k,title,options){return '<label>'+title+'<select data-k="'+k+'">'+options.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label>'}
const grid=(...fields)=>'<div class="fields">'+fields.join('')+'</div>';
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
const format=()=>select('format','Формат',[['online','Онлайн'],['office','В кабинете']]);
function calculate(){
 const d=data, sessions=d.count*d.weeks/12,paid=sessions*d.duration/60,total=paid+sessions*d.prep/60+d.admin*d.weeks/12;
 const learning=d.superHours*d.superRate+d.study/12+d.peer,fixed=learning+d.rent+d.tax+d.ads+d.subs+d.net+d.other;
 const cost=fixed/paid,rate=d.mode==='month'?(fixed+d.income)/total:fixed/total+d.hour;
 const keep=(1-d.fee/100)*(1-d.bank/100),travel=d.format==='office'?d.travel:0;
 const formatFactor=d.format==='office'?1+d.officePremium/100:1;
 const floor=(fixed/sessions+travel)/keep,base=Math.max(floor,(rate*total/sessions*d.experience*d.quality*formatFactor+travel)/keep);
 const contribution=base*keep-travel;
 return {sessions,paid,total,learning,fixed,cost,rate,base,floor,low:Math.max(floor,base*.9),high:base*1.1,minimum:fixed===0?0:Math.ceil(fixed/contribution-1e-10),remain:contribution-fixed/sessions,travel,keep}
}
function tariffOptions(d){
 return [
  ['Парная встреча',1,1+d.pairPremium/100,'надбавка '+d.pairPremium+'%'],
  ['Пакет из 5',5,1-d.fiveDiscount/100,'скидка '+d.fiveDiscount+'%'],
  ['Пакет из 10',10,0.9,'скидка 10%'],
  ['Срочная встреча',1,1+d.urgentPremium/100,'надбавка '+d.urgentPremium+'%'],
  ['Социальные места',1,1-d.socialDiscount/100,'скидка '+d.socialDiscount+'%']
 ];
}
function breakdown(r,d){
 const n=value=>value.toLocaleString('ru-RU',{maximumSignificantDigits:7});
 const m=value=>n(value)+' '+d.currency;
 const line=(label,formula)=>'<p><b>'+label+'</b><br>'+formula+'</p>';
 const group=(title,...lines)=>'<section><h3>'+title+'</h3>'+lines.join('')+'</section>';
 const prep=r.sessions*d.prep/60,admin=d.admin*d.weeks/12;
 const target=d.mode==='month'?'('+n(r.fixed)+' + '+n(d.income)+') ÷ '+n(r.total):n(r.fixed)+' ÷ '+n(r.total)+' + '+n(d.hour);
 const feeFactor=d.format==='office'?1+d.officePremium/100:1;
 const contribution=r.base*r.keep-r.travel;
 const tariffs=tariffOptions(d);
 return '<p>Числа в расшифровке округлены для чтения. Калькулятор использует полную точность до вывода результата.</p>'+
 group('Расходы за месяц',
 line('Супервизия, обучение и интервизии',n(d.superHours)+' ч × '+n(d.superRate)+' + '+n(d.study)+' ÷ 12 + '+n(d.peer)+' ≈ '+m(r.learning)),
 line('Постоянные расходы','Супервизия, обучение и интервизии + аренда + налоги и бухгалтерия + продвижение + подписки + связь + прочее<br>'+[r.learning,d.rent,d.tax,d.ads,d.subs,d.net,d.other].map(n).join(' + ')+' ≈ '+m(r.fixed)))+
 group('Загрузка за месяц',
 line('Среднее число встреч',n(d.count)+' в неделю × '+n(d.weeks)+' недель ÷ 12 ≈ '+n(r.sessions)),
 line('Оплачиваемые часы',n(r.sessions)+' встреч × '+n(d.duration)+' мин ÷ 60 ≈ '+n(r.paid)+' ч'),
 line('Подготовка и администрирование',n(r.sessions)+' встреч × '+n(d.prep)+' мин ÷ 60 ≈ '+n(prep)+' ч подготовки. '+n(d.admin)+' ч × '+n(d.weeks)+' недель ÷ 12 ≈ '+n(admin)+' ч администрирования.'),
 line('Всё рабочее время',[r.paid,prep,admin].map(n).join(' + ')+' ≈ '+n(r.total)+' ч'),
 line('Доля неоплачиваемой работы','('+n(prep)+' + '+n(admin)+') ÷ '+n(r.total)+' × 100 ≈ '+n((1-r.paid/r.total)*100)+'%'))+
 group('Ставка и цена встречи',
 line('Себестоимость оплачиваемого часа',n(r.fixed)+' ÷ '+n(r.paid)+' ≈ '+m(r.cost)),
 line('Целевая ставка за рабочий час',target+' ≈ '+m(r.rate)),
 line('Доля выручки после комиссий','(1 − '+n(d.fee)+' / 100) × (1 − '+n(d.bank)+' / 100) ≈ '+n(r.keep)),
 line('Минимальная цена встречи','('+n(r.fixed)+' ÷ '+n(r.sessions)+' + '+n(r.travel)+' за дорогу) ÷ '+n(r.keep)+' ≈ '+m(r.floor)),
 line('Индивидуальная встреча','Ставка × все часы ÷ число встреч × коэффициенты опыта, квалификации и формата. Прибавляем дорогу, делим на долю после комиссий и берём максимум с минимальной ценой.<br>макс('+n(r.floor)+'; ('+[r.rate,r.total].map(n).join(' × ')+' ÷ '+n(r.sessions)+' × '+[d.experience,d.quality,feeFactor].map(n).join(' × ')+' + '+n(r.travel)+') ÷ '+n(r.keep)+') ≈ '+money(r.base)),
 line('Границы диапазона','Нижняя — макс('+n(r.floor)+'; '+n(r.base)+' × 0,9) ≈ '+money(r.low)+'. Верхняя — '+n(r.base)+' × 1,1 ≈ '+money(r.high)+'.'),
 line('Встреч для покрытия расходов',r.fixed===0?'Постоянные расходы равны нулю, поэтому минимум — 0 встреч.':n(r.fixed)+' ÷ ('+n(r.base)+' × '+n(r.keep)+' − '+n(r.travel)+') ≈ '+n(r.fixed/contribution)+'. Округляем вверх до '+r.minimum+'.'))+
 group('Состав цены одной встречи',
 line('Организация практики и дорога','('+n(r.fixed)+' − '+n(r.learning)+' − '+n(d.tax)+') ÷ '+n(r.sessions)+' + '+n(r.travel)+' ≈ '+money((r.fixed-r.learning-d.tax)/r.sessions+r.travel)),
 line('Налоги и бухгалтерия',n(d.tax)+' ÷ '+n(r.sessions)+' ≈ '+money(d.tax/r.sessions)),
 line('Супервизия и обучение',n(r.learning)+' ÷ '+n(r.sessions)+' ≈ '+money(r.learning/r.sessions)),
 line('Комиссии',n(r.base)+' × (1 − '+n(r.keep)+') ≈ '+money(r.base*(1-r.keep))),
 line('Остаётся вам',n(r.base)+' × '+n(r.keep)+' − '+n(r.travel)+' − '+n(r.fixed)+' ÷ '+n(r.sessions)+' ≈ '+money(r.remain)),
 line('Доля каждой статьи','Сумма статьи ÷ цена встречи × 100%. При нулевой цене выводится 0%.'))+
 group('Тарифы',...tariffs.map(([name,count,factor])=>line(name,n(count)+' × макс('+n(r.floor)+'; '+n(r.base)+' × '+n(factor)+') ≈ '+money(count*Math.max(r.floor,r.base*factor)))));
}
function refresh(){
 const invalid=$('panel').querySelector('input:invalid');
 if(invalid){$('result').textContent='Проверьте выделенное поле, чтобы увидеть расчёт.';if($('details')){$('details').textContent='';$('formulas').textContent=''}return}
 const r=calculate();
 $('result').innerHTML='<small>РАСЧЁТ СЕССИИ</small><div class="amount">'+money(r.base)+'</div><p>за '+data.duration+' минут</p>'+row('Диапазон',fmt(r.low)+' – '+money(r.high))+row('Расходы в месяц',money(r.fixed))+row('Себестоимость оплачиваемого часа',money(r.cost))+row('Целевая ставка за рабочий час',money(r.rate))+'<small>Средняя сумма за час всей работы, которая покрывает расходы практики и обеспечивает желаемый доход. Учитываются встречи, подготовка и администрирование.</small>'+row('Для покрытия расходов',r.minimum+' сессий/мес');
 if($('hours'))$('hours').textContent='В месяц получается '+fmt(r.paid)+' оплачиваемых часов и '+fmt(r.total)+' часов работы всего. Доля неоплачиваемого времени — '+fmt(100*(1-r.paid/r.total))+'%.';
 if($('details')){
 const tariffs=tariffOptions(data).map(([name,count,factor,label])=>row(name+' · '+label,money(count*Math.max(r.floor,r.base*factor)))).join('');
 $('formulas').innerHTML=breakdown(r,data);
 const part=(label,n)=>row(label,money(n)+' · '+(r.base?fmt(n/r.base*100):0)+'%');
 $('details').innerHTML='<section><h2>Из чего складывается цена</h2>'+part('Организация практики и дорога',(r.fixed-r.learning-data.tax)/r.sessions+r.travel)+part('Налоги и бухгалтерия',data.tax/r.sessions)+part('Супервизия и обучение',r.learning/r.sessions)+part('Комиссии',r.base*(1-r.keep))+part('Остаётся вам',r.remain)+'</section><section><h2>Тарифы</h2>'+row('Индивидуальная встреча',money(r.base))+tariffs+(r.total>1.5*r.paid?'<p>Больше трети рабочего времени занимает неоплачиваемая работа.</p>':'')+(r.base<=r.floor?'<p class="warn">Цена на уровне себестоимости. Снижение цены приведёт к убытку.</p>':'')+'</section>';
 }
}
function valid(){const input=$('panel').querySelector('input:invalid');if(input)input.reportValidity();return !input}
function go(i){if(valid()){step=i;render()}}
function render(){
 const titles=['Расходы','Время','Доход','Результат'];
 $('steps').innerHTML=titles.map((s,i)=>'<button data-step="'+i+'" class="'+(i===step?'active':'')+'">'+s+'</button>').join('');
 let content;
 if(step===0)content='<h2>Расходы практики</h2>'+grid(select('currency','Валюта расчёта',['₽','₸','€','$','Br'].map(v=>[v,v])),field('rent','Аренда в месяц'),field('tax','Налоги и бухгалтерия в месяц'),field('superHours','Супервизия, часов в месяц'),field('superRate','Ставка супервизора за час'))+'<details><summary>Другие расходы и комиссии</summary>'+grid(...[['peer','Интервизии в месяц'],['study','Обучение за год'],['ads','Продвижение в месяц'],['subs','Подписки в месяц'],['net','Связь в месяц'],['other','Прочее в месяц'],['fee','Комиссия платформы, %',0,99.99],['bank','Эквайринг, %',0,99.99],['travel','Дорога за очную сессию']].map(a=>field(...a)))+'</details>';
 else if(step===1)content='<h2>Рабочее время</h2>'+grid(field('count','Сессий в неделю',1,168),field('weeks','Рабочих недель в году',1,52),field('duration','Длительность встречи, мин',1,1440),field('prep','Подготовка и заметки, мин на встречу'),field('admin','Администрирование, часов в неделю'))+'<p><b>Администрирование</b> — запись и перенос встреч, расчёты с клиентами и ведение расписания. Укажите суммарные часы за неделю.</p><p><b>Неоплачиваемая работа</b> — время практики, за которое клиент не платит отдельно. Сюда входят подготовка и заметки по каждой встрече, а также администрирование. Например, если после каждой из 10 встреч вы тратите 15 минут на заметки, введите 15 в поле «Подготовка и заметки». Калькулятор сам учтёт все 2,5 часа за неделю. В поле «Администрирование» укажите только время на остальные организационные задачи.</p><p id="hours"></p>';
 else if(step===2)content='<h2>Доход и формат</h2>'+grid(select('mode','Цель расчёта',[['month','Доход за месяц'],['hour','Доход за рабочий час']]),data.mode==='month'?field('income','Желаемый доход за месяц'):field('hour','Желаемый доход за час'),select('experience','Опыт',[[.8,'До года · ×0,8'],[1,'1–3 года · ×1'],[1.2,'3–7 лет · ×1,2'],[1.4,'От 7 лет · ×1,4']]),select('quality','Дополнительная квалификация',[[1,'Без надбавки'],[1.1,'+10%'],[1.2,'+20%']]),format(),...(data.format==='office'?[field('officePremium','Надбавка за встречу в кабинете, %')]:[]));
 else content='<section class="tariff-inputs"><h2>Надбавки и скидки</h2>'+grid(field('pairPremium','Парная встреча · надбавка, %'),field('fiveDiscount','Пакет из 5 · скидка, %',0,100),field('urgentPremium','Срочная встреча · надбавка, %'),field('socialDiscount','Социальные места · скидка, %',0,100))+'</section><div id="details"></div>';
 $('panel').innerHTML=content+'<div class="actions">'+(step===3?'<button id="print" class="primary">Печать / PDF</button><button data-step="0">Изменить расчёт</button>':'<button class="primary" data-step="'+(step+1)+'">'+(step===2?'Рассчитать':'Далее · '+titles[step+1])+'</button>')+'</div>';
 if(step===3)$('panel').insertAdjacentHTML('beforeend','<details class="breakdown"><summary>Расшифровка расчетов</summary><div id="formulas"></div></details>');
 document.querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k;el.value=data[k];el.oninput=()=>{if(el.validity.valid){data[k]=typeof defaults[k]==='number'?Number(el.value):el.value;persist()}if(['mode','format'].includes(k))render();else refresh()}});
 document.querySelectorAll('[data-step]').forEach(el=>el.onclick=()=>go(Number(el.dataset.step)));
 if($('print'))$('print').onclick=()=>{if(valid())window.print()};
 refresh();
}
render();
