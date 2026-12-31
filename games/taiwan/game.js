const G=atlas.objects.towns.geometries, arcs=atlas.arcs.map(()=>[])
const towns=G.map((g,i)=>{
 g.arcs.flat(Infinity).forEach(a=>arcs[a<0?~a:a].push(i))
 return {i,c:g.properties.COUNTYNAME,n:g.properties.TOWNNAME,e:new Set()}
})
for(let a of arcs)for(let i of a)for(let j of a)if(i!==j)towns[i].e.add(j)
const routes='臺東市-綠島鄉 臺東市-蘭嶼鄉 東港鎮-琉球鄉 梧棲區-馬公市 安平區-馬公市 馬公市-望安鄉 望安鄉-七美鄉 馬公市-金城鎮 金城鎮-烈嶼鄉 金城鎮-烏坵鄉 烏坵鄉-南竿鄉 八里區-南竿鄉 南竿鄉-北竿鄉 南竿鄉-莒光鄉 南竿鄉-東引鄉'.split(' ').map(r=>r.split('-').map(n=>towns.find(t=>t.n===n).i))
for(let [i,j] of routes){towns[i].e.add(j);towns[j].e.add(i)}
function distances(i){
 let d=[],q=[i];d[i]=0
 for(let j of q)for(let k of towns[j].e)if(d[k]==null){d[k]=d[j]+1;q.push(k)}
 return d
}
const pick=a=>a[Math.floor(Math.random()*a.length)]
function game(count,level,start=pick(towns).i){
 const d=distances(start),pool=towns.filter(t=>d[t.i]>=3&&d[t.i]<=4)
 const s={seed:Math.floor(Math.random()*4294967296),goal:null,id:Date.now().toString(36)+"-"+Math.random().toString(36).slice(2),time:0,end:null,mode:'play',owner:towns.map(()=>-1),lock:towns.map(()=>0),players:[],level}
 for(let id=0;id<=count;id++){
 let home=start
 if(id){
 let free=pool.filter(t=>s.owner[t.i]<0)
 home=pick([3,2,1].map(r=>free.filter(t=>s.players.every(p=>p.d[t.i]>=r))).find(a=>a.length)).i
 }
 s.owner[home]=id;s.lock[home]=20;s.players.push({visited:[home],treasures:[],home,d:distances(home),army:10,size:1,seen:!id})
 }
 reveal(s);return s
}
function reveal(s){
 s.owner.forEach((v,i)=>{if(v===0)for(let j of towns[i].e)if(s.owner[j]>0)s.players[s.owner[j]].seen=true})
}
function cost(s,id,j){return 10*2**Math.max(0,s.players[id].d[j]-1)+(s.owner[j]>=0&&s.owner[j]!==id?5:0)}
function attack(s,id,i,j){
 let p=s.players[id],v=s.owner[j],price=cost(s,id,j)
 if(!['play','free'].includes(s.mode)||s.owner[i]!==id||!towns[i].e.has(j)||v===id||p.army<price||s.lock[j]>s.time)return false
 p.army-=price;p.size++;s.owner[j]=id;s.lock[j]=s.time+15
 if(v>=0){
 let loser=s.players[v]
 loser.size--
 if(loser.home===j){
 s.owner.forEach((o,k)=>{if(o===v){s.owner[k]=-1;s.lock[k]=0}})
 loser.size=0
 }
 }
 discover(s,id,j)
 reveal(s)
 if(!s.players[0].size)s.mode='lost'
 else if(s.end===null&&s.players.slice(1).every(x=>!x.size)){s.end=s.time;s.mode='won'}
 return true
}
function tick(s){
 if(!['play','free'].includes(s.mode))return
 s.time++
 s.players.forEach(p=>p.army+=p.size)
 let pace=[12,7,4][s.level]
 if(s.time%pace)return
 for(let id=1;id<s.players.length&&s.mode==='play';id++){
 let p=s.players[id],best=Infinity,move
 if(!p.size)continue
 s.owner.forEach((v,i)=>{if(v===id)for(let j of towns[i].e){
 let price=cost(s,id,j)
 if(s.owner[j]===id||s.lock[j]>s.time||price>p.army)continue
 let score=price+Math.random()*[90,35,12][s.level]-(s.owner[j]>=0?[20,80,500][s.level]:0)
 if(score<best){best=score;move=[i,j]}
 }})
 if(move)attack(s,id,...move)
 }
}
const relics=['山岳印章','海浪印章','燈塔印章','稻穗印章','古城印章','森林印章','飛魚印章','梅花印章']
function discover(s,id,j){
 const p=s.players[id]
 if(p.visited.includes(j))return
 p.visited.push(j)
 // Stable per district and faction across reloads, independent of attack order.
 let x=s.seed ^ Math.imul(j+1,0x9e3779b1) ^ Math.imul(id+1,0x85ebca6b)
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 x=(x^(x>>>16))>>>0
 if(x%4)return
 const stamps=p.treasures.filter(t=>t.stamp!=null).map(t=>t.stamp)
 const missing=relics.map((_,i)=>i).filter(i=>!stamps.includes(i))
 if(x%8===0&&missing.length){
 p.treasures.push({j,stamp:missing[(x>>>4)%missing.length]})
 }else{
 const bonus=5*2**(p.d[j]-1)
 p.army+=bonus;p.treasures.push({j,bonus})
 }
}
