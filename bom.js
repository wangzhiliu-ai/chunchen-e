'use strict'
// Local, bounded worksheet reader. No files or data are posted to a server.
;(()=>{
const max=500, feedback=$('#feedback')
const err=(c,e)=>{throw new Error(tr(c,e))}
const fail=()=>err('无法读取文件，请使用未加密的 .xlsx 或模板 CSV。','Use an unencrypted .xlsx workbook or a CSV following the template.')
function parseCSV(text){
 const sep=(text.split(/\r?\n/,1)[0].match(/[;,\t]/)||[','])[0]
 let rows=[],row=[],quoted=false,field=''
 for(let i=0;i<text.length;i++){
  const ch=text[i]
  if(ch==='"'){
   if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted
  }else if(!quoted&&(ch===sep||ch==='\n'||ch==='\r')){
   row.push(field);field=''
   if(row.length>200)fail()
   if(ch!==sep){
    if(ch==='\r'&&text[i+1]==='\n')i++
    if(row.some(s=>s.trim()))rows.push(row)
    row=[]
    if(rows.length>max+1)err('文件超过 500 行，请分批导入。','Split the file into groups of up to 500 rows.')
   }
  }else field+=ch
 }
 if(quoted)fail()
 row.push(field);if(row.some(s=>s.trim()))rows.push(row)
 return rows
}
async function workbook(data){
 const view=new DataView(data),bytes=new Uint8Array(data),decoder=new TextDecoder()
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true)
 let tail=bytes.length-22
 while(tail>=0&&tail>bytes.length-65600&&u32(tail)!==0x06054b50)tail--
 if(tail<0||u32(tail)!==0x06054b50)fail()
 let pos=u32(tail+16)
 const files=new Map()
 for(let i=0;i<u16(tail+10);i++){
  if(u32(pos)!==0x02014b50||i>=1024)fail()
  const len=u16(pos+28),name=decoder.decode(bytes.subarray(pos+46,pos+46+len))
  files.set(name,[u16(pos+10),u32(pos+20),u32(pos+24),u32(pos+42)])
  pos+=46+len+u16(pos+30)+u16(pos+32)
 }
 const get=(node,key)=>Array.from(node.getElementsByTagNameNS('*',key))
 let remaining=12*1024*1024
 async function xml(name){
  if(!files.has(name))fail()
  const [method,size,raw,offset]=files.get(name)
  if(raw>remaining||u32(offset)!==0x04034b50||![0,8].includes(method))fail()
  const start=offset+30+u16(offset+26)+u16(offset+28)
  let part=bytes.subarray(start,start+size)
  if(method===8){
   if(!window.DecompressionStream)err('此浏览器请使用 CSV 文件。','Please import a CSV file in this browser.')
   const reader=new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
   const result=new Uint8Array(raw);let count=0
   while(true){
    const {done,value}=await reader.read();if(done)break
    if(value.length+count>raw){await reader.cancel();fail()}
    result.set(value,count);count+=value.length
   }
   if(count!==raw)fail();part=result
  }
  if(part.length!==raw)fail();remaining-=raw
  const text=decoder.decode(part)
  if(/<!DOCTYPE|<!ENTITY/i.test(text))fail()
  const dom=new DOMParser().parseFromString(text,'application/xml')
  if(dom.querySelector('parsererror'))fail()
  return dom
 }
 const book=await xml('xl/workbook.xml'),id=get(book,'sheet')[0]?.getAttribute('r:id')
 const rel=get(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(el=>el.getAttribute('Id')===id)
 const file=rel?.getAttribute('Target')||'worksheets/sheet1.xml'
 const val=n=>get(n,'t').map(s=>s.textContent).join('')
 const strs=files.has('xl/sharedStrings.xml')?get(await xml('xl/sharedStrings.xml'),'si').map(val):[]
 const sheet=await xml(file[0]==='/'?file.slice(1):'xl/'+file)
 const rows=[]
 for(const node of get(sheet,'row')){
  const row=[]
  for(const cell of get(node,'c')){
   const ref=cell.getAttribute('r')||''
   const letters=ref.match(/^[A-Z]+/)?.[0]
   const col=letters?[...letters].reduce((v,k)=>v*26+k.charCodeAt(0)-64,0)-1:row.length
   if(col<0||col>199)continue
   const v=get(cell,'v')[0]?.textContent||'',type=cell.getAttribute('t')
   if(get(cell,'f').length&&!v)err('请将公式转换为数值后导入。','Replace formulas with values before import.')
   row[col]=type==='s'?strs[Number(v)]||'':type==='inlineStr'?val(cell):v
  }
  if(row.some(x=>x.trim()))rows.push(row)
  if(rows.length>max+1)err('文件超过 500 行，请分批导入。','Split the sheet into groups of up to 500 rows.')
 }
 return rows
}
function normalize(rows){
 const aliases=[['型号','器件型号','芯片型号','物料型号','料号','订货号','规格型号','model','part','partnumber','mpn','pn','partno'],['数量','数量pcs','需求数量','采购数量','用量','qty','quantity','amount'],['品牌','制造商','厂商','厂家','厂家品牌','brand','manufacturer','mfr'],['封装','封装形式','package','footprint'],['备注','说明','要求','remark','remarks','notes','note','comment']]
 const header=Array.from(rows[0]||[],v=>String(v||'').toLowerCase().replace(/[\s.（）()_\/-]/g,''))
 const indexes=aliases.map(set=>header.findIndex(k=>set.includes(k)))
 if(indexes[0]<0||indexes[1]<0)err('第一行需要包含“型号”和“数量”两列，请参考模板。','The header must include Model and Quantity. See the template.')
 if(rows.length<2)err('文件只有表头，请填写至少一行物料。','Add at least one part below the header.')
 if(rows.length>max+1)err('单次最多导入 500 行。','Import up to 500 rows.')
 return rows.slice(1).map((row,i)=>{
  const r=indexes.map(idx=>String(row[idx]??'').trim())
  if(!r[0]||!validQty(r[1])||r.some(v=>v.length>200))err('第 '+(i+2)+' 行请检查型号、正整数数量和字段长度（最多 200 字）。','Check model, positive whole quantity and cell length (200 max) in row '+(i+2)+'.')
  r[1]=Number(r[1]);return r
 })
}
const validQty=v=>/^\d+$/.test(String(v))&&Number(v)>0&&Number.isSafeInteger(Number(v))
const activeRows=()=>items.filter(row=>row[0]||row.slice(2).some(Boolean)||Number(row[1])!==1)
function combine(rows){
 const map=new Map()
 let total=0
 for(const r of rows){
  if(!r[0]||!validQty(r[1]))err('请先补全型号和正整数数量。','Enter part numbers and positive whole quantities.')
  const key=JSON.stringify([r[0],...r.slice(2)])
  if(!map.has(key))map.set(key,[...r.slice(0,1),0,...r.slice(2)])
  map.get(key)[1]+=Number(r[1]);total+=Number(r[1])
  if(!Number.isSafeInteger(total))fail()
 }
 if(map.size>max)err('清单最多 500 行，请分批处理。','Split the list into groups of up to 500 rows.')
 return [...map.values()]
}
function notice(msg,ok=false){feedback.textContent=msg;feedback.classList.toggle('ok',ok)}
function summarize(){
 const rows=activeRows(),qty=rows.reduce((sum,r)=>sum+(validQty(r[1])?Number(r[1]):0),0)
 $('#total').textContent=tr(rows.length+' 行 · '+qty+' 件',rows.length+' rows · '+qty+' pcs')
 $('#new').disabled=items.length>=max
 $('#export').disabled=$('#clear').disabled=!rows.length
 saveItems()
}
function refresh(){
 const list=$('.items');list.replaceChildren()
 if(!items.length)items.push(['',1,'','',''])
 const names=columns()
 items.forEach((row,i)=>{
  const line=document.createElement('div');line.className='item'
  row.forEach((value,j)=>{
   const label=document.createElement('label'),title=document.createElement('span'),input=document.createElement('input')
   title.textContent=names[j];input.value=value;input.maxLength=200
   input.setAttribute('aria-label',(i+1)+' '+names[j])
   if(j===1)input.inputMode='numeric'
   input.oninput=()=>{row[j]=input.value.trim();notice('');summarize()}
   label.append(title,input);line.append(label)
  })
  const del=document.createElement('button');del.textContent='×';del.setAttribute('aria-label',tr('删除第 '+(i+1)+' 行','Remove row '+(i+1)))
  del.onclick=()=>{items.splice(i,1);refresh();notice('')};line.append(del);list.append(line)
 })
 summarize()
}
let busy=false
async function importSheet(file){
 if(!file||busy)return
 busy=true
 try{
  notice(tr('正在本机解析…','Reading locally…'),true)
  if(file.size>5242880||!/\.(csv|xlsx)$/i.test(file.name))err('请选择 5 MB 以内的 .xlsx 或 CSV。','Select an .xlsx or CSV file of at most 5 MB.')
  const bytes=await file.arrayBuffer()
  let rows
  if(/\.csv$/i.test(file.name)){
   let txt
   try{txt=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{txt=new TextDecoder('gb18030').decode(bytes)}
   rows=parseCSV(txt)
  }else rows=await workbook(bytes)
  const fresh=normalize(rows),merged=combine([...activeRows(),...fresh])
  items.splice(0,items.length,...merged);refresh()
  notice(tr('已读取 '+fresh.length+' 行，合并后清单共 '+merged.length+' 行。','Read '+fresh.length+' rows. Combined list contains '+merged.length+' rows.'),true)
 }catch(e){notice(e.name==='Error'?e.message:tr('文件无法读取，请检查格式或另存为 CSV。','Check the file format or save as CSV.'))}
 finally{busy=false;$('#sheet').value=''}
}
$('#sheet').onchange=e=>importSheet(e.target.files[0])
const drop=$('#drop')
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
drop.ondragleave=()=>drop.classList.remove('over')
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');importSheet(e.dataTransfer.files[0])}
$('#new').onclick=()=>{items.push(['',1,'','','']);refresh();$('.item:last-child input').focus()}
$('#clear').onclick=()=>$('#confirm').showModal()
$('#no').onclick=()=>$('#confirm').close()
$('#yes').onclick=()=>{items.length=0;notice('');refresh();$('#confirm').close()}
window.readBOM=()=>{
 try{if(busy)err('请等待解析完成。','Wait for import to finish.');return combine(activeRows())}
 catch(e){notice(e.message);return null}
}
$('#export').onclick=()=>{const list=window.readBOM();if(list?.length)csv([columns(),...list],'BOM')}
addEventListener('cc-language',()=>{notice('');refresh()})
addEventListener('pageshow',e=>{if(e.persisted){items.splice(0,items.length,...store.read('items',[]));refresh()}})
refresh()
})()
