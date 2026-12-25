'use strict'
const $=(s,root=document)=>root.querySelector(s)
const all=(s,root=document)=>[...root.querySelectorAll(s)]
const html=document.documentElement
const en=()=>html.lang==='en'
const tr=(c,e)=>en()?e:c
const store={
 read(k,d){try{return window.ccLocal?JSON.parse(parent.ccData[k]??'null')??d:JSON.parse(sessionStorage.getItem('cc:'+k))??d}catch{return d}},
 write(k,v){try{if(window.ccLocal){parent.ccData[k]=JSON.stringify(v);return true}sessionStorage.setItem('cc:'+k,JSON.stringify(v));return true}catch{return false}}
}
const directory=JSON.parse($('#directory').textContent)
const query=new URLSearchParams(window.offlineQuery??location.search)
const original=document.title
const labels=all('[data-label],[data-ph],[data-option]').map(el=>{
 const k=el.dataset.label?'aria-label':el.dataset.ph?'placeholder':''
 return [el,k,k?el.getAttribute(k):el.textContent,el.dataset.label||el.dataset.ph||el.dataset.option]
})
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let paused=store.read('paused',reduced.matches)
function motion(){
 html.classList.toggle('paused',paused)
 $('.motion')?.setAttribute('aria-label',paused?tr('播放动画','Resume motion'):tr('暂停动画','Pause motion'))
 window.dispatchEvent(new Event('motionchange'))
}
function language(l){
 html.lang=l==='en'?'en':'zh-CN'
 document.title=tr(original,document.body.dataset.en)
 for(const [el,k,c,e] of labels) k?el.setAttribute(k,tr(c,e)):el.textContent=tr(c,e)
 motion()
 window.dispatchEvent(new Event('cc-language'))
}
language(query.get('lang')||store.read('lang','zh-CN'))
$('.lang').onclick=()=>{const value=en()?'zh-CN':'en';store.write('lang',value);language(value)}
const menu=$('.menu')
function nav(show){menu.setAttribute('aria-expanded',String(show));$('#nav').classList.toggle('open',show)}
menu.onclick=()=>nav(!$('#nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))nav(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')nav(false)})
all('dialog').forEach(d=>{
 $('.close',d).onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
})
const tools=$('.tools')
function onscrollpage(){tools.hidden=scrollY<500}
addEventListener('scroll',onscrollpage,{passive:true});onscrollpage()
$('#top').onclick=()=>scrollTo(0,0)
const filterText=s=>s.toLowerCase().replace(/[\s-]/g,'')
const search=$('#search'),searchInput=$('input',search)
function searchPage(){
 const term=filterText(searchInput.value)
 const list=$('.results')
 list.replaceChildren()
 for(const [id,c,e,key] of directory){
  if(term&&!filterText(c+e+key).includes(term))continue
  const a=document.createElement('a')
  a.href=id+'.html';a.textContent=tr(c,e);list.append(a)
 }
 if(!list.childElementCount){
  const a=document.createElement('a');a.href='inquiry.html'
  a.textContent=tr('未找到匹配的内容，前往 BOM 询价填写料号','No match. Enter your part number in a BOM inquiry.');list.append(a)
 }
}
searchInput.oninput=searchPage
$('[data-open=search]').onclick=()=>{searchInput.value='';searchPage();search.showModal();searchInput.focus()}
const assistant=$('#assistant')
all('.ask').forEach(b=>b.onclick=()=>assistant.showModal())
function reply(i){all('#answer p').forEach((p,j)=>p.hidden=i!==j)}
all('[data-answer]').forEach(b=>b.onclick=()=>reply(+b.dataset.answer))
$('#ask').onsubmit=e=>{
 e.preventDefault();const input=$('#ask input')
 const i=[/范围|哪里|境内|地区|where|area/i,/没有|不全|不知|without|unknown/i,/库存|价格|交期|联系|电话|报价|供货|stock|contact|quote|price|lead time/i,/国产|替代|替换|alternativ|replacement/i,/清单|导入|上传|文件|BOM|Excel|csv|upload/i].findIndex(r=>r.test(input.value))
 reply(i<0?5:i);input.value=''
}
if($('.hero')){
 all('.bridge-tag').forEach(button=>button.onclick=()=>{
  document.getElementById(button.getAttribute('aria-controls')).showModal()
 })
 const stories=all('.story'),dots=all('[data-slide]'),hero=$('.hero')
 let index=0,start
 function slide(i){
  index=(i+3)%3;hero.dataset.current=index;$('.bridge-path').inert=index!==0
  stories.forEach((el,j)=>{el.hidden=j!==index;dots[j].setAttribute('aria-current',String(index===j))})
  $('.slider b').textContent='0'+(index+1)
 }
 $('.prev').onclick=()=>slide(index-1);$('.next').onclick=()=>slide(index+1)
 dots.forEach((b,i)=>b.onclick=()=>slide(i))
 hero.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();slide(index+(e.key==='ArrowRight'?1:-1));if(e.target.dataset.slide!=null)dots[index].focus()}}
 hero.ontouchstart=e=>start=e.touches[0]
 hero.ontouchend=e=>{if(!start)return;const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.7)slide(index+(x<0?1:-1));start=null}
 $('.motion').onclick=()=>{paused=!paused;store.write('paused',paused);motion()}
 const progress=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   e.target.classList.add('in-view')
   progress.unobserve(e.target)
  }
 },{rootMargin:'40px'})
 all('.cards,.process,.articles,.fieldpanel').forEach(el=>progress.observe(el))
 document.addEventListener('visibilitychange',()=>html.classList.toggle('unfocused',document.hidden))
}
all('[data-field]').forEach(btn=>btn.onclick=()=>{
 const id=btn.dataset.field
 all('[data-field]').forEach(b=>b.setAttribute('aria-pressed',String(btn===b)))
 all('[data-panel]').forEach(p=>{p.hidden=p.dataset.panel!==id;p.classList.toggle('show',!p.hidden)})
})
all('[data-spot]').forEach(btn=>btn.onclick=()=>{
 const p=btn.closest('.fieldpanel'),k=btn.dataset.spot
 all('[data-spot]',p).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.spot===k)))
 all('[data-feature]',p).forEach(f=>f.hidden=f.dataset.feature!==k)
})
all('.checks input').forEach(el=>el.onchange=()=>$('#done').textContent=all('.checks input:checked').length+' / 4')
if($('.print'))$('.print').onclick=()=>window.print()
const loadItems=()=>store.read('items',[]).filter(row=>row[0]||row.slice(2).some(Boolean)||Number(row[1])!==1)
const items=loadItems()
const saveItems=()=>store.write('items',items)
const columns=()=>tr(['型号','数量','品牌','封装','备注'],['Model','Quantity','Brand','Package','Notes'])
const downloads={
 bom:()=>[columns()],
 compare:()=>[tr(['原型号','候选型号','封装','引脚差异','工作条件','接口','样品验证','备注'],['Original','Candidate','Package','Pins','Conditions','Interface','Validation','Notes'])],
 receive:()=>[tr(['订单号','料号','应收数量','实收数量','批次','包装标识','随货文件','异常记录'],['Order','Model','Expected','Received','Lot','Label','Documents','Issues'])]
}
function download(name,content,type='text/plain'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\uFEFF',content],{type:type+';charset=utf-8'}))
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function csv(data,name){
 const escape=v=>{let str=String(v);if(/^\s*[=+@-]/.test(str))str="'"+str;return '"'+str.replaceAll('"','""')+'"'}
 download('Chunchen-'+name+'.csv',data.map(r=>r.map(escape).join(',')).join('\r\n')+'\r\n','text/csv')
}
all('[data-download]').forEach(b=>b.onclick=()=>csv(downloads[b.dataset.download](),b.dataset.download))
if($('.basket')){
 const basket=$('.basket')
 function display(){
  basket.hidden=!items.length
  $('b',basket).textContent=tr('已加入 '+items.length+' 项','List · '+items.length)
  all('[data-add]').forEach(b=>{const selected=items.some(r=>r[0]===b.dataset.add);b.disabled=selected
   if(selected){b.textContent=tr('已加入','Added')}
   else if(b.disabled===false&&!b.querySelector('svg'))b.textContent=tr('加入询价','Add to inquiry')})
 }
 function add(model){
  if(!model||items.some(r=>r[0]===model))return
  if(items.length>=500){alert(tr('清单最多 500 行','Maximum 500 rows'));return}
  items.push([model,1,'','',''])
  if(!saveItems()){items.pop();alert(tr('当前浏览器无法保存清单，请到询价页手动填写。','Browser storage unavailable. Enter parts on the inquiry page.'))}
  display()
 }
 all('[data-add]').forEach(b=>b.onclick=()=>add(b.dataset.add))
 if($('#filter')){
  const input=$('#filter');input.maxLength=120
  let group='all'
  function filter(){
   const q=filterText(input.value)
   all('[data-group]').forEach(r=>r.hidden=(group!=='all'&&r.dataset.group!==group)||!filterText(r.dataset.key).includes(q))
   $('#noresult').hidden=!!$('.catalog article:not([hidden])')
   $('[data-custom]').disabled=!q||items.some(r=>r[0]===input.value.trim())
  }
  all('[data-cat]').forEach(b=>b.onclick=()=>{group=b.dataset.cat;all('[data-cat]').forEach(k=>k.setAttribute('aria-pressed',String(k===b)));filter()})
  input.oninput=filter
  $('[data-custom]').onclick=()=>{add(input.value.trim());filter()}
 }
 addEventListener('cc-language',display);addEventListener('pageshow',()=>{items.splice(0,items.length,...loadItems());display()});display()
}
if($('#lead')){
 const lead=$('#lead'),f=lead.elements,draft=$('#draft'),message=$('#draft textarea'),note=$('#draft .notice')
 if(/^[0-5]$/.test(query.get('topic')))f.topic.value=query.get('topic')
 if($('#interest')&&/^[0-3]$/.test(query.get('chain'))&&!f.message.value){
  const topic=all('#interest>div')[Number(query.get('chain'))]
  const prompt=()=>tr('希望咨询'+$('[lang="zh-CN"]',topic).textContent+'相关业务。','I would like to discuss '+$('[lang="en"]',topic).textContent.toLowerCase()+'.')
  let initial=prompt()
  f.message.value=initial
  addEventListener('cc-language',()=>{if(f.message.value===initial){initial=prompt();f.message.value=initial}})
 }
 lead.onsubmit=e=>{
  e.preventDefault()
  const error=$('.error',lead);error.textContent=''
  const name=f.person.value.trim(),contact=f.reply.value.trim(),detail=f.message.value.trim()
  if(!name||(!$('#drop')&&!detail)){error.textContent=tr('请填写称呼和需求描述。','Enter a name and requirements.');return}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)&&!(/^[+\d()\s.-]+$/.test(contact)&&/^\d{6,18}$/.test(contact.replace(/\D/g,'')))){error.textContent=tr('请填写有效电话或邮箱。','Enter a valid phone or email.');return}
  const list=$('#drop')?window.readBOM():[]
  if(!list||($('#drop')&&!list.length)){error.textContent=tr('请检查询价清单中的型号和数量。','Check models and quantities in the list.');if($('#drop'))$('.items input')?.focus();return}
  const topic=f.topic.selectedOptions[0].textContent
  const parts=[tr('春辰电子，您好！','Hello Chunchen Electronics,'),topic,detail,
    f.city.value&&tr('收货城市　','Delivery city  ')+f.city.value,f.date.value&&tr('期望到货时间　','Target date  ')+f.date.value,
    list.length&&[columns(),...list].map(r=>r.join(' | ')).join('\r\n'),name,contact]
  const body=parts.filter(Boolean).join('\r\n\r\n')
  const subject=tr('商务咨询 · ','Inquiry · ')+topic+' — '+name
  const base='mailto:bd@chunchen-tech.com?subject='+encodeURIComponent(subject)
  const url=base+'&body='+encodeURIComponent(body),long=url.length>1900
  message.value=body
  $('#mailto').href=long?base:url
  note.textContent=long?tr('邮件内容较长，打开邮箱前请复制全文或下载文本，并手动粘贴或添加附件。','Copy the text or download it before opening your mail app. Paste or attach it manually.'):tr('尚未发送，请在您的邮箱确认发送。','Not sent. Confirm sending in your mail app.')
  draft.showModal()
 }
 $('#save').onclick=()=>download('Chunchen-inquiry.txt',message.value)
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(message.value);note.textContent=tr('内容已复制，请粘贴到邮件中发送。','Copied. Paste the inquiry into your email.')}
  catch{message.focus();message.select();note.textContent=tr('已选中全文，请手动复制。','Text selected. Copy it manually.')}
 }
}
