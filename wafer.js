// Object-space grid, orthographic projection and depth-sorted package layers.
;(()=>{
const canvas=$('.render canvas')
const ctx=canvas?.getContext('2d')
if(!ctx)return
const TAU=Math.PI*2
const texture=document.createElement('canvas')
texture.width=texture.height=1080
const g=texture.getContext('2d')
const grad=(pen,x,y,w,h,colors)=>{
 const gradient=pen.createLinearGradient(x,y,w,h)
 colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c))
 return gradient
}
const circle=(c,r,x=0,y=0)=>{c.beginPath();c.arc(x,y,r,0,TAU)}
g.translate(540,540);circle(g,535);g.clip()
g.fillStyle=grad(g,-475,-220,460,110,['#8bdbff','#237cff','#fff4c8','#67d3ff','#1c72e3','#b7e2ff','#4277dd','#83f5ff']);g.fillRect(-540,-540,1080,1080)
for(let i=-9;i<=9;i++)for(let j=-10;j<=10;j++){
 const x=i*64-32,y=j*56-28
 g.fillStyle=grad(g,x,y,x+56,y+42,['#07307bb3','#278fff88','#0a3989aa','#2f88d8b0','#061a71cc'])
 g.fillRect(x+1,y+1,62,54);g.strokeStyle='#d9f8ff7d';g.lineWidth=.9;g.strokeRect(x+4,y+4,56,48)
 g.fillStyle='#04194359';g.fillRect(x+6,y+7,31,30);g.fillRect(x+40,y+7,12,30)
 for(let k=0;k<8;k++){
  g.fillStyle=k%3?'#dbf9ff6b':'#8eeaff';g.fillRect(x+7+k*6,y+41,3,7)
  g.fillRect(x+9,y+9+3*k,24,1)
 }
}
g.strokeStyle='#d6fdff';g.lineWidth=9;circle(g,531);g.stroke()
const die=document.createElement('canvas');die.width=die.height=600
const d=die.getContext('2d')
d.fillStyle=grad(d,0,0,600,600,['#2ca7fa','#072b7e','#0665cf','#0a337d','#42b8ff']);d.fillRect(0,0,600,600)
for(let k=0;k<4;k++){
 d.translate(600,0);d.rotate(Math.PI/2)
 for(let n=0;n<34;n++){
  const x=12+n*17
  d.fillStyle='#ffde88';d.fillRect(x,9,10,9)
  d.strokeStyle='#98d9ff';d.lineWidth=1.25;d.beginPath();d.moveTo(x+5,19);d.lineTo(x+5,28);d.lineTo(x+5+(n%4)*3,36);d.lineTo(x+5+(n%4)*3,50);d.stroke()
 }
 for(let n=0;n<6;n++){
  const x=54+n*65;d.strokeStyle='#75d7ff';d.lineWidth=2;d.strokeRect(x,52,60,133)
  d.fillStyle='#9de6ff78';for(let i=0;i<15;i++)d.fillRect(x+7,58+i*8,45,3)
 }
 d.fillStyle='#122d77';d.fillRect(450,51,98,134)
 for(let n=0;n<12;n++){d.fillStyle='#89f9ffcc';d.fillRect(456,56+n*10,82,2)}
}
for(let i=0;i<9;i++){d.strokeStyle=i%3?'#7ec1ff':'white';d.strokeRect(198+i*5,198+i*5,204-i*10,204-i*10)}
d.fillStyle='#d3f8ff';d.font='bold 34px Arial';d.textAlign='center';d.fillText('CC',300,312)
let angle=.53,target=angle,mode=0,tween=0,last=0,frame=0,visible=false,drag=null,auto=!paused,elapsed=0
const stop=$('.spin'),modes=all('[data-mode]')
function disc(y,r,color,line=0,scale=.54){
 ctx.save();ctx.translate(0,y);ctx.scale(1,scale);circle(ctx,r)
 if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
 ctx.restore()
}
function project(y,tilt=.54){ctx.translate(0,y);ctx.scale(1,tilt);ctx.rotate(angle)}
function wafer(lift){
 const y=38+lift*55,r=296
 disc(y+14,r,grad(ctx,-r,0,r,0,['#a1d5ff','#1952a4','#d3fcff','#2f7be0','#c5faff','#477fcd']))
 for(let n=0;n<5;n++)disc(y+2+2.3*n,r,n%2?'#3881c4':'#c7f4ff',2)
 ctx.save();project(y);ctx.drawImage(texture,-r,-r,2*r,2*r)
 circle(ctx,r-3);ctx.clip();ctx.rotate(-angle)
 const z=112*Math.sin(angle*2)
 ctx.fillStyle=grad(ctx,-280+z,-125,300+z,135,['#001d5722','#bbf8ff4a','#fff8da85','#ffffff06','#34ebff23','#ffffff7a','#0000']);ctx.fillRect(-300,-300,600,600);ctx.restore()
 ctx.save();project(y);ctx.shadowColor='#ffd257';ctx.shadowBlur=14
 ctx.strokeStyle='#fff7cd';ctx.lineWidth=2.8;ctx.strokeRect(-17.5,-15,35,30);ctx.restore()
}
function layer(y,size,thickness,colors,map=null,pins=false){
 const r=size/2
 ctx.save();project(y)
 const face=grad(ctx,-r,-r,r,r,colors)
 ctx.restore()
 for(let i=thickness;i>0;i--){
  ctx.save();project(y+i);ctx.fillStyle=i===thickness||i===3?'#c7f0ff':grad(ctx,-r,-r,r,r,['#061d54','#328ded','#06296d','#73cfff','#14469e'])
  ctx.fillRect(-r,-r,size,size);ctx.restore()
 }
 ctx.save();project(y);ctx.fillStyle=face;ctx.fillRect(-r,-r,size,size)
 if(map)ctx.drawImage(map,-r,-r,size,size)
 ctx.strokeStyle='#deffff';ctx.lineWidth=2.2;ctx.strokeRect(-r,-r,size,size)
 if(pins){
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);for(let j=0;j<24;j++){
    const x=-r+15+j*(size-26)/24
    ctx.fillStyle='#ffe5ab';ctx.fillRect(x,-r+9,6,14)
    ctx.strokeStyle='#64d8ff';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x+3,-r+23);ctx.lineTo((x+3)*.72,-r+48);ctx.lineTo((x+3)*.72,-r+61);ctx.stroke()
  }}
 }
 ctx.restore()
}
function draw(){
 const width=canvas.clientWidth||600,ratio=Math.min(devicePixelRatio||1,2)
 const w=Math.min(1720,Math.round(width*ratio))
 if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*.75)}
 const s=w/800
 ctx.setTransform(s,0,0,s,0,0);ctx.clearRect(0,0,800,600);ctx.translate(400,285)
 const phase=Math.min(1,tween),explode=Math.max(0,tween-1)
 disc(96,340,'#8ccfff3c',1.5);disc(96,359,'#a4dfff2c',1)
 ctx.save();project(96);ctx.strokeStyle='#65c9ff';ctx.lineWidth=4
 for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(0,0,338,i*TAU/4,i*TAU/4+.33);ctx.stroke()}
 ctx.restore()
 if(phase<1){ctx.globalAlpha=1-phase*.94;wafer(phase);ctx.globalAlpha=1}
 if(explode>0){
  ctx.globalAlpha=explode
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){
   const x=(i-5.5)*18,z=(j-5.5)*18
   const px=x*Math.cos(angle)-z*Math.sin(angle),py=(x*Math.sin(angle)+z*Math.cos(angle))*.54
   circle(ctx,5.7,px,66+explode*97+py);ctx.fillStyle=grad(ctx,px-4,66+explode*97+py-4,px+4,70+explode*97+py,['white','#b4d4ee','#42669e']);ctx.fill()
  }
  layer(36+explode*62,275,12,['#57caff','#0c51af','#092580'],null,true)
  ctx.globalAlpha=1
 }
 if(phase>.001){
  ctx.save();const zoom=.1+phase*.9;ctx.scale(zoom,zoom)
  layer(27-explode*18,295-111*explode,21,['#17358c','#63b3ff'],die)
  ctx.restore()
 }
 if(explode>0){
  ctx.globalAlpha=.91*explode
  layer(22-explode*137,246,13,['#789dcc','#f0fdff','#6ba2db','#bdeaff','#4381c6'])
  ctx.save();project(22-explode*137);ctx.fillStyle='#163872';ctx.font='600 20px Arial';ctx.textAlign='center';ctx.fillText('CHUNCHEN',0,6);ctx.restore();ctx.globalAlpha=1
 }
}
function tick(now){
 frame=0
 const dt=Math.min(50,now-last);last=now
 if(!visible)return
 if(auto&&!drag&&!paused){
  target+=dt*.00013;elapsed+=dt
  if(elapsed>5400){select((mode+1)%3,false);elapsed=0}
 }
 angle+=(target-angle)*.2
 tween+= (mode-tween)*.09
 if(Math.abs(tween-mode)<.004||paused||reduced.matches)tween=mode
 draw()
 if(auto&&!paused||Math.abs(angle-target)>.0008||tween!==mode)request()
}
function request(){if(!frame&&visible)frame=requestAnimationFrame(tick)}
function update(){
 $('.render').classList.toggle('stopped',!auto||paused)
 stop.setAttribute('aria-label',(!auto||paused)?tr('播放结构演示','Play demonstration'):tr('暂停结构演示','Pause demonstration'))
 request()
}
function select(i,user){
 mode=i;if(user)auto=false
 modes.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
 all('.mode-text p').forEach((p,k)=>p.hidden=i!==k)
 update()
}
modes.forEach((b,i)=>b.onclick=()=>select(i,true))
stop.onclick=()=>{if(paused){$('.motion').click();auto=true}else auto=!auto;elapsed=0;update()}
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);auto=false;update()}
canvas.onpointermove=e=>{if(drag!==null){target+=(e.clientX-drag)*.012;drag=e.clientX;request()}}
canvas.onlostpointercapture=()=>drag=null
canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();auto=false;target+=e.key==='ArrowLeft'?-.45:.45;update()}}
addEventListener('resize',request)
addEventListener('motionchange',update)
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;request()}).observe(canvas)
update();draw()
})()
