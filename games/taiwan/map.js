const $=id=>document.getElementById(id),cv=document.querySelector('canvas'),ctx=cv.getContext('2d')
const lines=atlas.arcs.map(a=>{let x=0,y=0;return a.map(([dx,dy])=>[(x+=dx)*.98,-(y+=dy)])})
function shape(g){
 let path=new Path2D(),area=0,center
 for(let poly of g.type==='Polygon'?[g.arcs]:g.arcs)for(let ring of poly){
 let pts=ring.flatMap(k=>k<0?lines[~k].slice().reverse():lines[k])
 path.moveTo(...pts[0]);for(let p of pts)path.lineTo(...p);path.closePath()
 let xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys),size=(hi-lo)*(Math.max(...xs)-Math.min(...xs))
 if(size<=area)continue
 area=size
 let best=0
 for(let r=1;r<20;r++){
 let y=lo+(hi-lo)*r/20,hits=[]
 for(let k=1;k<pts.length;k++){
 let [a,b]=pts[k-1],[c,d]=pts[k]
 if((b>y)!=(d>y))hits.push(a+(y-b)*(c-a)/(d-b))
 }
 hits.sort((a,b)=>a-b)
 for(let k=1;k<hits.length;k+=2){
 let score=(hits[k]-hits[k-1])*Math.sin(Math.PI*r/20)
 if(score>best){best=score;center=[(hits[k]+hits[k-1])/2,y]}
 }
 }
 }
 return {path,area,center}
}
towns.forEach((t,i)=>Object.assign(t,shape(G[i])))
const counties=atlas.objects.counties.geometries.map(g=>({...shape(g),n:g.properties.COUNTYNAME}))
const colors=['#54dfb6','#ff796f','#cca0ff','#ffbd55','#67adff']
let s,sel,z,X,Y,w,h,base,drag
function fit(){
 w=cv.clientWidth;h=cv.clientHeight;cv.width=w*devicePixelRatio;cv.height=h*devicePixelRatio
 base=Math.min(w/145000,h/182000);z=base;X=65000;Y=-83000;draw()
}
function focusTown(i){
 ;[X,Y]=towns[i].center;z=Math.min(.25,Math.max(base*4,Math.min(w,h)/Math.max(4000,Math.sqrt(towns[i].area)*4)));draw()
}
function locate(){sel=s.owner[sel]===0?sel:s.owner.indexOf(0);if(sel>=0){focusTown(sel);render()}}
function zoom(f,x=w/2,y=h/2){
 let n=Math.min(.6,Math.max(base,z*f))
 X+=(x-w/2)*(1/z-1/n);Y+=(y-h/2)*(1/z-1/n);z=n;draw()
}
function visible(i){let id=s.owner[i];return s.players[id]?.seen?id:-1}
function frontier(t){return [...t.e].some(j=>s.owner[j]===0)}
function draw(){
 const c=ctx,D=devicePixelRatio
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,w,h);c.save()
 c.translate(w/2,h/2);c.scale(z,z);c.translate(-X,-Y)
 c.lineJoin='round'
 for(let t of towns){
 let id=s?visible(t.i):-1
 c.fillStyle=!s?['#277871','#266462','#317e75','#296d69'][+G[t.i].properties.COUNTYCODE%4]:colors[id]||(frontier(t)?'#657f8b':'#304450')
 c.fill(t.path,'evenodd');c.strokeStyle='#102936';c.lineWidth=(z>base*2?1:.45)/z;c.stroke(t.path)
 }
 c.strokeStyle=s?'#94acb7':'#89dbbd';c.lineWidth=1.25/z
 for(let t of counties)c.stroke(t.path)
 if(s){
 c.strokeStyle='#ffdb90';c.lineWidth=1.3/z;c.setLineDash([5/z,6/z])
 for(let [a,b] of routes){c.beginPath();c.moveTo(...towns[a].center);c.lineTo(...towns[b].center);c.stroke()}
 if(guide){
 c.setLineDash([7/z,4/z]);c.strokeStyle='#ffdd74';c.lineWidth=4/z;c.beginPath()
 guide.route.forEach((i,k)=>k?c.lineTo(...towns[i].center):c.moveTo(...towns[i].center));c.stroke()
 }
 c.setLineDash([]);c.lineWidth=3/z;c.stroke(towns[sel].path)
 }
 c.restore()
 let labels=[],detail=s&&z>base*1.6
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3.5;c.strokeStyle='#081d29'
 function label(t,name,color,size){
 let x=(t.center[0]-X)*z+w/2,y=(t.center[1]-Y)*z+h/2
 if(x<0||x>w||y<0||y>h)return
 c.font='bold '+size+'px system-ui'
 let l=c.measureText(name).width/2+4
 x=Math.max(l,Math.min(w-l,x))
 if(labels.some(([a,b,r])=>Math.abs(a-x)<l+r&&Math.abs(b-y)<21))return
 labels.push([x,y,l]);c.fillStyle=color;c.strokeText(name,x,y);c.fillText(name,x,y)
 }
 if(s){
 if(guide)label(towns[guide.steps[0].k],'➜ '+towns[guide.steps[0].k].n,'#ffe095',16)
 for(let t of towns)if(visible(t.i)>=0){
 let x=(t.center[0]-X)*z+w/2,y=(t.center[1]-Y)*z+h/2
 c.fillStyle=colors[visible(t.i)];c.beginPath();c.arc(x,y,4,0,7);c.fill()
 }
 label(towns[sel],(sel===s.players[0].home?'★':'')+towns[sel].n,'#ffdc94',16)
 }
 if(detail){
 for(let t of [...towns].sort((a,b)=>Number(frontier(b))-Number(frontier(a)))){
 let adj=towns[sel].e.has(t.i)&&s.owner[t.i]!==0
 label(t,(s.players[visible(t.i)]?.home===t.i?'★':'')+t.n+(adj?' '+cost(s,0,t.i):''),adj?'#ffdf9e':'white',14)
 }
 }else if(!s||z===base){
 // Place county names outside the coast in latitude order.
 let rows=counties.map(t=>({t,x:(t.center[0]-X)*z+w/2,y:(t.center[1]-Y)*z+h/2})).sort((a,b)=>a.y-b.y)
 let east=['基隆市','台北市','新北市','宜蘭縣','花蓮縣','台東縣','屏東縣']
 let size=Math.min(14,Math.max(10,h/31))
 c.font='bold '+size+'px system-ui'
 for(let right of [true,false]){
 let group=rows.filter(r=>east.includes(r.t.n.replace('臺','台'))===right)
 let gap=Math.min(28,(h-30)/group.length),prev=8-gap
 group.forEach(({x,y,t},i)=>{
 let cy=Math.min(h-12-gap*(group.length-i-1),Math.max(prev+gap,y)),cx=right?Math.min(w-26,w/2+65500*z+32):Math.max(26,w/2-65500*z-32)
 prev=cy
 if(!right&& !['金門縣','澎湖縣','連江縣'].includes(t.n))cx=Math.max(29,w/2-34000*z-24)
 if(t.n==='澎湖縣')cx=Math.max(28,x-58)
 c.beginPath();c.moveTo(x,y);c.lineTo(cx+(right?-1:1)*size*1.65,cy)
 c.lineWidth=1;c.strokeStyle='#a3d8cb89';c.stroke()
 c.beginPath();c.arc(x,y,2,0,7);c.fillStyle='#ffdb90';c.fill()
 c.strokeStyle='#081d29';c.lineWidth=3;c.strokeText(t.n,cx,cy);c.fillStyle='#effff7';c.fillText(t.n,cx,cy)
 })
 }
 }else for(let t of counties)label(t,t.n,'#effff7',13)
}
function point(e){let r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function hit(x,y){
 ctx.resetTransform()
 return towns.findIndex(t=>ctx.isPointInPath(t.path,X+(x-w/2)/z,Y+(y-h/2)/z,'evenodd'))
}
cv.onwheel=e=>{if(s){e.preventDefault();zoom(e.deltaY>0?.8:1.25,...point(e))}}
cv.onpointerdown=e=>{
 if(!s||drag)return
 cv.setPointerCapture(e.pointerId)
 let [x,y]=point(e),i=hit(x,y)
 drag={x,y,i,X,Y,id:e.pointerId,own:s.owner[i]===0}
}
cv.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 let [x,y]=point(e),dx=x-drag.x,dy=y-drag.y
 if(Math.hypot(dx,dy)>6)drag.moved=true
 if(!drag.moved)return
 if(!drag.own){X=drag.X-dx/z;Y=drag.Y-dy/z;draw()}
 else{draw();ctx.beginPath();ctx.moveTo(drag.x,drag.y);ctx.lineTo(x,y);ctx.strokeStyle='#ffd285';ctx.stroke()}
}
cv.onpointercancel=()=>{drag=null;draw()}
cv.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return
 let d=drag,j=hit(...point(e));drag=null
 if(j<0||d.moved&&!d.own)return draw()
 if(d.own)sel=d.i
 if(s.owner[j]===0){sel=j;render()}
 else order(j)
}
window.onresize=()=>{fit();if(s&&s.players[0].size)locate()}
// The mobile panel can change height when a route, warning or result is shown.
new ResizeObserver(()=>{
 if(!s||!s.players[0].size||cv.clientHeight===h&&cv.clientWidth===w)return
 const view=[X,Y,z],overview=z===base
 fit()
 if(!overview){[X,Y,z]=view;draw()}
}).observe(cv)
