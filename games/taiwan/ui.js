const modal=document.querySelector('dialog'),levels=['簡單','普通','困難'],key='tw368.results'
let count=1,level=1,last,elapsed=0
function options(){
 const active=document.activeElement.parentElement?.id

 for(let [id,list,val] of [['count',[1,2,3,4],count],['level',levels,level]]){
 $(id).innerHTML=list.map((x,i)=>'<button class="'+((id==='count'?x:i)===val?'on':'')+'" onclick="'+id+'='+(id==='count'?x:i)+';options()">'+x+'</button>').join('')
  if(active===id)$(id).querySelector('.on').focus()
  for(let btn of $(id).children)btn.setAttribute('aria-pressed',btn.classList.contains('on'))
 }
}
function show(html,close=true){
 modal.innerHTML=html+(close?'<button class="primary" onclick="modal.close()">返回</button>':'')
 modal.showModal();modal.scrollTop=0
 if(close){let x=document.createElement('button');x.className='dismiss';x.textContent='×';x.setAttribute('aria-label','關閉');x.onclick=()=>modal.close();modal.prepend(x)}
}
modal.oncancel=e=>{if(s&&['won','lost'].includes(s.mode))e.preventDefault()}
function rules(){
 show(`<h2>作戰規則</h2><b>守住起點，奪下敵軍主城</b>
 <p>你的起點從全台隨機抽出。對手從第 3～4 層抽取不同起點，優先彼此相隔至少三步。起點就是主城，開局保護 20 秒。任何一方失去主城，所有剩餘領土立即解散為中立，全軍出局。</p>
 <b>每區每秒 ＋1 兵</b><p>各方起手 10 兵，全境共用，可從任一己方區出兵。共用邊界或航線算一步。從各自原始主城算最短步數，主城第 0 層，第 1 層起依序花 10、20、40、80…兵，逐層加倍，沒有上限。攻打敵區另花 5 兵，扣足即佔領，新領地保護 15 秒。</p>
 <b>滑動或點選</b><p>從綠地拖到鄰區，或先點己方再點目標。相鄰清單也能直接攻佔。從非己方區拖動平移，滾輪或 ＋／－ 縮放。金框為選區，★ 為主城。灰暗區藏有敵軍，接壤後永久揭示該敵人的全部領土。點已發現的對手可定位主城。</p>
 <p>電腦遵循相同戰鬥規則，簡單、普通、困難每 12、7、4 秒決策一次，越難越優先攻擊。切換分頁或開啟視窗暫停。全滅敵軍時鎖定遊戲秒數，之後可繼續開拓。</p>
 <b>新區寶箱</b><p>每方首次攻下每區有 25% 機率開箱。開箱後各半機率獲得該區基礎費用一半的援軍或一枚未收集印章，集滿八枚後只給援軍。印章只供本局收藏，主城出生不抽，失守重奪與讀檔都不會重抽。</p>
 <b>探索全台</b><p>滅敵後可繼續收復 22 縣市及 19 個離島行政區，合計持有 368 區達成統一。點圖鑑選目標或點遠方區域預覽最低成本路線。選暫停可查起點參考時間、匯出或重新開始。本機每 5 秒及領土變更時自動保存，離開不增兵，開新局不繼承進度。</p>
 <b>雙向遊戲航線（虛線）</b><p>${routes.map(r=>r.map(i=>towns[i].n).join(' ↔ ')).join('、')}。僅供遊戲使用。</p>
 <small>內政部國土測繪中心 <a href="https://data.gov.tw/dataset/32157" target="_blank">鄉鎮市區界線</a>，依<a href="https://data.gov.tw/license" target="_blank">政府資料開放授權條款第 1 版</a>使用。採用 <a href="https://github.com/dkaoster/taiwan-atlas" target="_blank">taiwan-atlas</a> towns-10t.json（Daniel Kao，<a href="LICENSE-atlas.txt" target="_blank">MIT</a>），轉繪並加上遊戲航線。</small>`)
}
function newGame(){
 if(!pending)return start()
 if($('config').hidden){$('config').hidden=false;$('newgame').textContent='確認新局';$('newgame').scrollIntoView();return}
 show('<h2>要取代原有戰局嗎？</h2><p>這會清除進度與本局收藏，排行榜保留。</p><button onclick="start()">覆蓋並開始</button>')
}
function start(){
 s=game(count,level);sel=s.players[0].home;elapsed=0
 enter('滑向鄰區或點選出兵，探索新區有機會開箱。',true)
}
function enter(message,fresh){
 modal.close();guide=null;last=performance.now()
 $('setup').hidden=true
 for(let id of ['reset','panel','tools'])$(id).hidden=false
 document.querySelector('main').className='active'
 render(message);fit();focusTown(sel)
 if(fresh)storeGame(true)
}
function pauseGame(){
 if(!s||s.mode==='lost'||s.mode==='won')return
 if(blocked){show('<h2>其他分頁已更新戰局</h2>本頁已停止寫入，請保留副本或讀取最新進度。<button class="primary" onclick="exportGame()">匯出本頁副本</button><button onclick="location.reload()">讀取最新進度</button>',false);return}
 const p=s.players[0],ok=storeGame()
 show(`<em>已暫停　/　${ok?'本機已儲存':'尚未儲存'}</em><h2>${fullname(p.home)}</h2><p>${levels[level]} · ${count} 名對手 · ${p.size} / 368 區<br>已遊玩 ${clock(s.time)}　${s.end===null?'尚未滅敵':'滅敵 '+clock(s.end)}<br>最遠第 ${Math.max(...p.d)} 層 · 中立擴張參考 ${clock(neutralEstimate(p))}</p><small>參考值不含戰鬥、操作及寶箱。暫停或離開不增兵。戰局只存於本機此瀏覽器，建議定期匯出。</small>
 <button class="primary" onclick="modal.close()">繼續戰局</button>
 <div class="row tabs"><button onclick="exportGame()">匯出存檔</button><button onclick="location.reload()">回首頁</button><button onclick="restart()">重新開始</button></div>`,false)
}
function restart(){
 show('<h2>重新開始？</h2><p>將放棄本局進度與收藏，保留排行榜。</p><button onclick="finish()">確認放棄並回首頁</button>')
}
function finish(){const prior=s.mode;s.mode='closed';if(storeGame())location.reload();else {s.mode=prior;alert('未能清除戰局，請檢查本機儲存空間。')}}
function clock(t){
 const pad=x=>String(x).padStart(2,'0')
 return (t>=3600?pad(Math.floor(t/3600))+':':'')+pad(Math.floor(t/60)%60)+':'+pad(t%60)
}
let prizeTimer
function flashTreasure(t){
 const box=$('prize')
 box.querySelector('span').textContent='探索寶箱　'+chestName(t)
 box.hidden=false;clearTimeout(prizeTimer)
 prizeTimer=setTimeout(()=>box.hidden=true,2800)
}
function order(j,follow=false){
 const t=towns[j],price=cost(s,0,j),p=s.players[0]
 if(!towns[sel].e.has(j))return preview(j)
 const before=p.treasures.length,region=regions.find(a=>a[0].c===t.c)
 if(attack(s,0,sel,j)){
 sel=j
 const box=p.treasures.length>before?'　▣ 寶箱 · '+chestName(p.treasures.at(-1)):''
 if(box)flashTreasure(p.treasures.at(-1))
 const done=held(region)===region.length?'　✓ '+t.c+'收復':''
 render('已佔領 '+t.c+t.n+'　−'+price+' 兵'+done+box)
 if(follow)focusTown(j)
 storeGame()
 }else render(t.n+(s.lock[j]>s.time?' 保護中':' 還差 '+(price-p.army)+' 兵'))
}
function updateList(id,html){
 const el=$(id)
 if(el.dataset.last===html)return
 const temp=document.createElement('template')
 temp.innerHTML=html
 const next=[...temp.content.children]
 if(next.length!==el.children.length)el.replaceChildren(...next)
 else next.forEach((button,i)=>{
 const current=el.children[i]
 if(current.getAttribute('onclick')!==button.getAttribute('onclick'))current.replaceWith(button)
 else if(current.outerHTML!==button.outerHTML){
 current.className=button.className
 current.style.cssText=button.style.cssText
 current.innerHTML=button.innerHTML
 }
 })
 el.dataset.last=html
}
function render(msg){
 let p=s.players[0]
 if(!p.size){storeGame();show('<h2>全軍覆沒</h2>主城失守 · '+clock(s.time)+'<button class="primary" onclick="location.reload()">重新開始</button>',false);return}
 if(s.owner[sel]!==0){sel=s.owner.indexOf(0);focusTown(sel);msg='選區失守，已重新定位'}
 let t=towns[sel]
 $('stats').innerHTML=[['兵力',p.army],['領土',p.size+' 區'],['每秒增援','+'+p.size],['時間',clock(s.time)]].map(([k,v])=>`<span>${k}<b>${v}</b></span>`).join('')
 const bots=s.players.slice(1).map((q,k)=>`<button style="color:${colors[k+1]}" ${!q.seen||!q.size?'disabled':'onclick="focusTown('+q.home+')"'}>敵${k+1} · ${!q.size?'出局':q.seen?q.size+'區':'未知'}</button>`).join('')
 $('bots').hidden=s.mode==='free'
 updateList('bots',bots)
 updateGuide()
 $('info').innerHTML=`<strong>${t.c} ${t.n}${sel===p.home?' ★':''}</strong><em>${levels[level]} · ${s.end===null?'第 '+p.d[sel]+' 層':'自由發展 '+clock(s.end)}</em>`
 if(msg){$('hint').textContent=msg;$('hint').classList.toggle('found',msg.includes('寶箱 ·'))}
 let html=[...t.e].map(j=>{
 let v=s.owner[j],wait=s.lock[j]-s.time,sea=routes.some(r=>r.includes(sel)&&r.includes(j))
 let price=cost(s,0,j),ready=v!==0&&wait<=0&&p.army>=price
 let tag=v===0?'我方 · 定位':price+' 兵 · '+(wait>0?'保護 '+wait+'s':ready?'可攻':clock(Math.ceil((price-p.army)/p.size)))
 return `<button class="${ready?'ready':''}" style="color:${colors[v]||'white'}" onclick="${v===0?'sel='+j+';locate()':'order('+j+',true)'}">${sea?'航線 ':''}${s.players[v]?.home===j?'★':''}${towns[j].n}${v===0?'':' <small>'+p.d[j]+'層</small>'}<br><small>${tag}</small></button>`
 }).join('')
 updateList('targets',html)
 draw()
 if(s.mode==='won'){storeGame();victory()}
 else if(s.mode==='free'&&p.size===368&&!s.finished)complete()
}
function records(){return JSON.parse(localStorage.getItem(key)||'[]').sort((a,b)=>a.time-b.time)}
function ranks(){
 show('<h2>排行榜</h2><small>僅存於本機此瀏覽器，非跨裝置共享。</small><div id="scores"></div>')
 try{
 let rows=records()
 $('scores').textContent=rows.length?'':'尚無通關紀錄'
 rows.forEach((r,i)=>{let el=document.createElement('p');el.textContent=(i+1)+'. '+r.name+'　'+clock(r.time)+'　'+r.level+' × '+r.count+'　'+r.note;$('scores').append(el)})
 }catch{$('scores').textContent='無法讀取本機儲存空間'}
}
function victory(){
 show('<em>VICTORY</em><h2>敵軍全滅　'+clock(s.end)+'</h2><p>成績已鎖定。排行榜僅存於此瀏覽器，非跨裝置共享。</p><input id="nick" maxlength="12" placeholder="名字（留空為匿名）"><input id="note" maxlength="20" placeholder="留言（最多 20 字）"><button onclick="save(this)">登錄成績</button><button class="primary" onclick="finish()">獲勝結束（清除戰局）</button><button style="width:100%;margin-top:8px" onclick="s.mode=\'free\';modal.close();render(\'繼續自由發展\');storeGame()">繼續發展</button>',false)
}
function save(btn){
 try{
 let rows=records()
 if(rows.some(r=>r.id===s.id)){btn.disabled=true;btn.textContent='已登錄';return}
 rows.push({id:s.id,name:$('nick').value.trim().slice(0,12)||'匿名',note:$('note').value.slice(0,20),level:levels[level],count,time:s.end})
 localStorage.setItem(key,JSON.stringify(rows));btn.disabled=true;btn.textContent='已登錄'
 }catch{btn.textContent='儲存失敗，請檢查瀏覽器設定'}
}
options();fit();readSave()
modal.addEventListener('close',()=>{last=performance.now();if(blocked&&s&&!modal.open)pauseGame()})
function suspend(){
 last=performance.now()
 if(!s||!['play','free','won'].includes(s.mode))return
 drag=null
 if(!modal.open)pauseGame()
 else storeGame()
}
document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)suspend()})
window.addEventListener('pagehide',suspend)
window.addEventListener('storage',e=>{if(s&&e.key===slot&&e.newValue!==rawSave){blocked=true;warning('其他分頁已更新戰局，請重新整理或匯出。');suspend()}})
setInterval(()=>{
 const now=performance.now(),delta=now-last
 last=now
 if(!s||modal.open||document.hidden||blocked||!['play','free'].includes(s.mode))return
 if(delta>2500)return suspend()
 elapsed+=delta
 while(elapsed>=1000){
 elapsed-=1000
 const before=s.owner.join()
 tick(s);render()
 if(s.time%5===0||before!==s.owner.join())storeGame()
 if(modal.open)break
 }
},100)
