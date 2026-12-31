const regions=[...new Set(towns.map(t=>t.c))].map(c=>towns.filter(t=>t.c===c))
const islands=towns.filter(t=>['金門縣','連江縣','澎湖縣'].includes(t.c)||['琉球鄉','綠島鄉','蘭嶼鄉'].includes(t.n))
const held=(a,state=s)=>a.filter(t=>state.owner[t.i]===0).length
function progress(state){
 return [regions.filter(a=>held(a,state)===a.length).length,held(islands,state)]
}
const fullname=i=>towns[i].c+towns[i].n
const viaSea=(a,b)=>routes.some(r=>r.includes(a)&&r.includes(b))
function neutralEstimate(p){
 let army=10,time=0
 ;[...p.d].sort((a,b)=>a-b).forEach((d,i)=>{
 if(!i)return
 let price=5*2**d,wait=Math.max(0,Math.ceil((price-army)/i))
 time+=wait;army+=wait*i-price
 })
 return time
}
// Use only public terrain and revealed opponents, even when comparing alternative routes.
function paths(state){
 const dist=towns.map(t=>state.owner[t.i]===0?0:Infinity),prev=[],done=[]
 const price=towns.map(({i})=>5*2**state.players[0].d[i]+(state.owner[i]>0&&state.players[state.owner[i]].seen?5:0))
 for(let n=0;n<towns.length;n++){
 let k=-1
 for(let j=0;j<dist.length;j++)if(!done[j]&&(k<0||dist[j]<dist[k]))k=j
 done[k]=true
 for(let j of towns[k].e)if(dist[j]>dist[k]+price[j]){
 dist[j]=dist[k]+price[j];prev[j]=k
 }
 }
 return {dist,price,prev}
}
function itinerary(state,j,tree=paths(state)){
 let route=[j],p=state.players[0],army=p.army,seconds=0
 while(tree.prev[route[0]]!=null)route.unshift(tree.prev[route[0]])
 const steps=route.slice(1).map((k,index)=>{
 const price=tree.price[k],size=p.size+index
 const shield=state.players[state.owner[k]]?.seen?state.lock[k]-state.time-seconds:0
 const wait=Math.max(0,shield,Math.ceil((price-army)/size))
 seconds+=wait;army+=size*wait-price
 return {k,price,wait}
 })
 return {route,steps,seconds,total:tree.dist[j]}
}
let guide=null
function chestName(t){return t.bonus?'援軍 ＋'+t.bonus+' 兵':relics[t.stamp]}
function regionList(a){
 const p=s.players[0]
 return a.map(t=>`<button onclick="preview(${t.i})">${t.n}<small>${s.owner[t.i]===0?'✓ 已收復':p.visited.includes(t.i)?'已失守':'第 '+p.d[t.i]+' 層'}</small></button>`).join('')
}
function journal(tab=0){
 const p=s.players[0],[n,m]=progress(s),tree=paths(s)
 const nearby=regions.filter(a=>held(a)<a.length&&a.some(t=>s.owner[t.i]!==0&&frontier(t)))
 nearby.sort((a,b)=>a.length-held(a)-(b.length-held(b))||a.reduce((x,t)=>x+tree.dist[t.i],0)-b.reduce((x,t)=>x+tree.dist[t.i],0))
 const closest=list=>list?.filter(t=>s.owner[t.i]!==0).sort((a,b)=>tree.dist[a.i]-tree.dist[b.i])[0]
 const target=closest(tab===1?islands:nearby[0])
 const stamp=p.treasures.filter(t=>t.stamp!=null)
 let content=''
 if(tab<2){
 if(target)content=`<button class="suggest" onclick="preview(${target.i})">${tab?'最近離島':'推薦收復'}　${fullname(target.i)} →</button>`
 content+=tab?`<div class="tiles">${regionList(islands)}</div><h3>雙向航線</h3>${routes.map(([a,b])=>`<p>${towns[a].n} ↔ ${towns[b].n}</p>`).join('')}`:regions.map(a=>`<details><summary>${a[0].c} <b>${held(a)===a.length?'✓ ':''}${held(a)} / ${a.length}</b></summary><div class="tiles">${regionList(a)}</div></details>`).join('')
 }else{
 content=`<h3>探索印章　${stamp.length} / 8</h3><div class="tiles">${relics.map((name,i)=>`<span class="${stamp.some(t=>t.stamp===i)?'collected':''}">${stamp.some(t=>t.stamp===i)?'✓ ':'◇ '}${name}</span>`).join('')}</div><p>每區首次攻下時有 25% 機會開箱。失地重奪不重抽。</p>`
 content+=p.treasures.length?[...p.treasures].reverse().map(t=>`<p>${fullname(t.j)}　<b>${chestName(t)}</b></p>`).join(''):'尚未找到寶箱，繼續向外探索！'
 }
 show(`<em>本局探索　${p.visited.length} 區曾到訪</em><h2>已收復 ${p.size} / 368 區</h2><progress value="${p.size}" max="368"></progress><div class="row tabs">${['縣市 '+n+'/22','離島 '+m+'/19','寶箱 '+p.treasures.length].map((v,i)=>`<button class="${i===tab?'on':''}" onclick="journal(${i})">${v}</button>`).join('')}</div>${content}`)
}
function preview(i){
 if(s.owner[i]===0){sel=i;modal.close();locate();return}
 const plan=itinerary(s,i)
 show(`<em>最低已知兵力成本</em><h2>${fullname(i)}</h2><b>${plan.total} 兵 · 約 ${clock(plan.seconds)}</b><p>從 ${fullname(plan.route[0])} 出發</p>${plan.steps.map(({k,price},n)=>`<p>${viaSea(plan.route[n],k)?'⚓ 航線':'→'} ${fullname(k)}　${price} 兵</p>`).join('')}<small>預估以當前情報、逐區增產計算，未計入未知敵人、寶箱與其他支出。</small><button class="primary" onclick="track(${i})">追蹤路線</button>`)
}
function track(i){
 s.goal=i;modal.close();render('路線已標記，點出兵逐步推進');sel=guide.route[0];focusTown(sel);storeGame()
}
function advance(){
 if(!guide)return
 sel=guide.route[0];order(guide.steps[0].k,true)
}
function updateGuide(){
 const p=s.players[0],[n,m]=progress(s)
 $('journal').textContent='圖鑑 '+n+'/22'
 $('isles').textContent='離島 '+m+'/19'
 $('loot').textContent='寶箱 '+p.treasures.length
 $('danger').hidden=![...towns[p.home].e].some(j=>s.owner[j]>0)
 if(s.goal!=null&&s.owner[s.goal]===0)s.goal=null
 guide=s.goal!=null?itinerary(s,s.goal):null
 $('path').hidden=!guide
 if(guide){
 const step=guide.steps[0]
 $('routeTitle').textContent=towns[s.goal].n+' · '+guide.total+' 兵'
 $('next').textContent=towns[step.k].n+' '+(step.wait?clock(step.wait):'出兵')
 $('next').disabled=!!step.wait
 }
}
function complete(){
 s.finished=true;storeGame()
 show(`<em>TAIWAN　/　368</em><h2>全台統一</h2><b>368 區　22 縣市　19 離島</b><p>主城　${fullname(s.players[0].home)}<br>滅敵　${clock(s.end)}<br>總時間　${clock(s.time)}<br>寶箱　${s.players[0].treasures.length} 個</p><button class="primary" onclick="modal.close();fit()">回顧全圖，繼續發展</button><button onclick="restart()">重新開始</button>`,false)
}
