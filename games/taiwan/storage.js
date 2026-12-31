const slot='tw368.v2',backup=slot+'.backup',codes=G.map(g=>g.properties.TOWNCODE).join(',')
let pending=null,rawSave=null,blocked=false
function warning(text){
 $('warning').hidden=!text;$('warning').textContent=text
}
function snapshot(){
 const {players,...state}=s
 return JSON.stringify({version:2,codes,saved:Date.now(),elapsed,sel,state:{...state,players:players.map(({d,...p})=>p)}})
}
function decode(raw){
 const data=JSON.parse(raw)
 const {state:a}=data
 function check(ok){if(!ok)throw Error('戰局格式或資料不符')}
 const num=n=>Number.isSafeInteger(n)&&n>=0
 const index=n=>num(n)&&n<368
 check(data.version===2&&data.codes===codes&&num(data.saved)&&data.elapsed>=0&&Number.isFinite(data.elapsed)&&data.elapsed<1000)
 check(typeof a.id==='string'&&/^[a-z0-9-]{3,80}$/.test(a.id)&&num(a.seed)&&a.seed<2**32&&num(a.time)&&[0,1,2].includes(a.level))
 check(['play','won','free'].includes(a.mode)&&(a.mode==='play'?a.end===null:num(a.end)&&a.end<=a.time))
 check(a.goal===null||index(a.goal))
 check(Array.isArray(a.players)&&a.players.length>=2&&a.players.length<=5)
 check(Array.isArray(a.owner)&&a.owner.length===368&&a.owner.every(x=>x===-1||num(x)&&x<a.players.length))
 check(Array.isArray(a.lock)&&a.lock.length===368&&a.lock.every(n=>num(n)&&n<=a.time+20))
 check(new Set(a.players.map(p=>p.home)).size===a.players.length)
 a.players.forEach((p,id)=>{
 check(num(p.army)&&index(p.home)&&typeof p.seen==='boolean'&&Array.isArray(p.visited)&&Array.isArray(p.treasures))
 check(p.visited.every(index)&&new Set(p.visited).size===p.visited.length&&p.visited.includes(p.home))
 check(p.treasures.every(t=>p.visited.includes(t.j)&&(num(t.bonus)||num(t.stamp)&&t.stamp<8)))
 p.d=distances(p.home);p.size=a.owner.filter(x=>x===id).length
 check(!p.size||a.owner[p.home]===id)
 })
 check(a.players[0].size>0&&a.players[0].seen&&a.players.slice(1).some(p=>p.size)===(a.mode==='play'))
 check(a.finished===undefined||a.finished===true&&a.mode==='free'&&a.players[0].size===368)
 if(!index(data.sel)||a.owner[data.sel]!==0)data.sel=a.players[0].home
 return data
}
function readSave(){
 try{
 rawSave=localStorage.getItem(slot)
 if(rawSave==='closed')return
 if(rawSave)pending=decode(rawSave)
 }catch{
 try{pending=decode(localStorage.getItem(backup));pending.recovered=true;warning('主存檔無法讀取，已找到上一份備份。')}
 catch{warning('無法讀取本機戰局，請檢查儲存權限或匯入備份。')}
 }
 if(!pending)return
 let a=pending.state,[count,isle]=progress(a)
 $('resume').hidden=false
 $('resume').innerHTML=`<b>${fullname(a.players[0].home)} · ${a.end===null?'交戰中':'已滅敵'}</b><br><small>${a.players[0].size} 區　${count}/22 縣市　${isle}/19 離島<br>${new Date(pending.saved).toLocaleString('zh-TW')}</small><button class="primary" onclick="resumeGame()">繼續戰局　→</button>`
 $('newgame').textContent='開始新局'
 $('config').hidden=true
}
function storeGame(fresh=false){
 if(!s||blocked)return false
 try{
 if(localStorage.getItem(slot)!==rawSave){
 blocked=true;warning('其他分頁已更新戰局。已停止寫入，請匯出或重新整理。')
 if(!modal.open)pauseGame()
 return false
 }
 const closed=s.mode==='lost'||s.mode==='closed'
 const next=closed?'closed':snapshot()
 if(closed)localStorage.removeItem(backup)
 else localStorage.setItem(backup,fresh||!rawSave||rawSave==='closed'?next:rawSave)
 localStorage.setItem(slot,next);rawSave=next
 warning('');return true
 }catch{warning('本機儲存失敗，請從暫停選單匯出存檔。');return false}
}
function exportGame(){
 const url=URL.createObjectURL(new Blob([snapshot()],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='台灣版圖-'+s.id+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
async function importGame(input){
 const file=input.files[0];input.value=''
 if(!file)return
 try{
 if(file.size>500000)throw Error()
 const data=decode(await file.text())
 show(`<h2>匯入戰局</h2><p>${fullname(data.state.players[0].home)} · ${data.state.players[0].size} 區</p>確認後取代本機戰局，保留排行榜。<button class="primary" id="accept">確認匯入</button>`)
 $('accept').onclick=()=>{pending=data;resumeGame(true)}
 }catch{show('<h2>無法匯入</h2>存檔損壞或版本不符。現有戰局已保留。')}
}
function resumeGame(imported=false){
 s=pending.state;sel=pending.sel;elapsed=pending.elapsed
 count=s.players.length-1;level=s.level
 enter('已讀取本局進度',imported||pending.recovered)
 if(s.mode!=='won')pauseGame()
}
