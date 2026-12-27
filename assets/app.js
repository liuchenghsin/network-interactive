'use strict';
const h=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){if(k.startsWith('on'))e.addEventListener(k.slice(2),a[k]);else if(k==='html')e.innerHTML=a[k];else if(a[k]===true)e.setAttribute(k,'');else if(a[k]!==false&&a[k]!=null)e.setAttribute(k,a[k])}e.append(...c.flat());return e};
const store={get(){try{return JSON.parse(localStorage.getItem('net-lessons')||'{}')}catch{return{}}},done(id){try{const s=this.get();s[id]=1;localStorage.setItem('net-lessons',JSON.stringify(s))}catch{}}};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const message=()=>{const e=h('div',{class:'msg',role:'status'});e.say=(t,k='')=>{e.className='msg '+k;e.innerHTML=t};return e};
const table=(heads,rows)=>h('div',{class:'scroll'},h('table',{},h('tr',{},heads.map(x=>h('th',{},x))),rows.map(r=>h('tr',{},r.map(c=>h('td',{},c))))));
const toggles=(items,cb,first=0)=>{const bs=items.map((t,i)=>h('button',{type:'button','aria-pressed':String(i===first),onclick(){bs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));cb(i)}},t));return h('div',{class:'row'},bs)};

/* 網路圖：nodes {id:[x,y,名稱,副標,顏色]}，links [[a,b]] */
function net(W,H,nodes,links,label){
  /* 手機：縮小座標系，讓方塊與文字相對放大 */
  if(matchMedia('(max-width: 640px)').matches){const k=W===700&&Object.keys(nodes).length===5&&H===130?.8:.62;W*=k;for(const i in nodes){const v=nodes[i];v[0]*=k;v[5]=!v[5]?108:v[5]<110?82:v[5]>=180?134:v[5]===120?84:122}}
  const N='http://www.w3.org/2000/svg',mk=(t,a,p)=>{const e=document.createElementNS(N,t);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e};
  const svg=document.createElementNS(N,'svg');svg.setAttribute('viewBox',`-8 0 ${W+16} ${H}`);svg.setAttribute('class','sim');svg.setAttribute('role','img');svg.setAttribute('aria-label',label);
  links.forEach(([a,b,dash])=>mk('line',{x1:nodes[a][0],y1:nodes[a][1],x2:nodes[b][0],y2:nodes[b][1],stroke:'#94a3b8','stroke-width':3,...(dash?{'stroke-dasharray':'8 6'}:{})},svg));
  const rects={},subs={};
  for(const id in nodes){const[x,y,n,s0,c='#1e3a8a',w=132]=nodes[id],s=s0||null;
    rects[id]=mk('rect',{x:x-w/2,y:y-34,width:w,height:68,rx:10,fill:c,stroke:c,'stroke-width':5},svg);rects[id].dataset.c=c;
    mk('text',{x,y:s!=null?y-3:y+7,'text-anchor':'middle',fill:'#fff','font-size':20,'font-weight':700},svg).textContent=n;
    if(s!=null){subs[id]=mk('text',{x,y:y+22,'text-anchor':'middle',fill:'#fff','font-size':16},svg);subs[id].textContent=s}}
  return{svg,sub(id,t){subs[id].textContent=t},
    mark(ids,c='#22c55e'){ids.forEach(i=>rects[i].setAttribute('stroke',c))},
    clear(){for(const i in rects)rects[i].setAttribute('stroke',rects[i].dataset.c)},
    async fly(path,text='',c='#f59e0b',stop=1){
      const g=mk('g',{},svg),w=Math.max(30,text.length*13+18);mk('rect',{x:-w/2,y:-15,width:w,height:30,rx:8,fill:c,stroke:'#fff','stroke-width':2},g);mk('text',{y:6,'text-anchor':'middle','font-size':16,'font-weight':700,fill:'#111827'},g).textContent=text;
      for(let i=0;i<path.length-1;i++){const[a,b]=[nodes[path[i]],nodes[path[i+1]]],end=i===path.length-2?stop:1;
        const at=t=>g.setAttribute('transform',`translate(${a[0]+(b[0]-a[0])*t},${a[1]+(b[1]-a[1])*t})`);
        if(calm||document.hidden){at(end);await wait(350)}else await new Promise(r=>{const t0=performance.now(),ms=650;(function f(now){const t=Math.max(0,Math.min((now-t0)/ms,end));at(t);t<end?requestAnimationFrame(f):r()})(t0)})}
      if(stop<1){g.firstChild.setAttribute('fill','#ef4444');g.lastChild.textContent='✕';await wait(600)}g.remove()}}
}
/* 執行動畫時鎖住控制項，避免重複觸發 */
async function run(root,fn){const cs=[...root.querySelectorAll('button,select,input')],was=cs.map(c=>c.disabled);cs.forEach(c=>c.disabled=true);try{await fn()}finally{cs.forEach((c,i)=>c.disabled=was[i])}}

function renderQuiz(root,qs,onAll){
  let left=qs.length,score=0;
  qs.forEach(([q,opts,ans,why],n)=>{
    const m=h('div',{class:'msg',role:'status',hidden:true});
    const bs=opts.map((o,i)=>h('button',{type:'button',onclick(){bs.forEach(b=>b.disabled=true);bs[ans].classList.add('right');bs[ans].append(' ✓');const ok=i===ans;if(!ok){bs[i].classList.add('wrong');bs[i].append(' ✕')}else score++;m.hidden=false;m.className='msg '+(ok?'good':'bad');m.innerHTML=(ok?'<b>答對了！</b> ':'<b>答錯了。</b> ')+why;if(--left===0&&onAll)onAll(score,qs.length)}},o));
    root.append(h('div',{class:'q'},h('b',{},`${n+1}. ${q}`),h('div',{class:'opts'},bs),m));
  });
}

const SIM={
 wifi(r){
  const n=net(700,300,{p:[90,150,'手機','Wi-Fi'],r:[290,150,'路由器','閘道','#374151'],i:[490,150,'網際網路','','#6d28d9'],d:[610,50,'DNS','查 IP','#b45309'],w:[610,250,'網站','','#15803d']},[['p','r',1],['r','i'],['i','d'],['i','w']],'手機經路由器連上網際網路');
  const m=message(),S=[['一切正常','good','手機先向 DNS 查到 IP，再連到網站，網頁順利打開。'],['沒連上 Wi-Fi','bad','封包連路由器都到不了。'],['路由器沒有外線','bad','<b>Wi-Fi 有訊號，但不能上網。</b>Wi-Fi 只代表手機連到路由器，不代表路由器連到網際網路。'],['DNS 故障','bad','<b>外線正常，仍打不開網頁。</b>查不到網站的 IP，瀏覽器就不知道要連到哪裡。']];let k=0;
  const go=()=>run(r,async()=>{m.say('傳送中……');if(k===1)await n.fly(['p','r'],'查詢','#f59e0b',.4);else if(k===2)await n.fly(['p','r','i'],'查詢','#f59e0b',.45);else if(k===3)await n.fly(['p','r','i','d'],'查詢','#f59e0b',.6);else{await n.fly(['p','r','i','d'],'查詢');await n.fly(['d','i','r','p'],'IP','#4ade80');await n.fly(['p','r','i','w'],'請求');await n.fly(['w','i','r','p'],'網頁','#4ade80')}m.say(S[k][2],S[k][1])});
  r.append(toggles(S.map(s=>s[0]),i=>{k=i;m.say('已切換情境，請按「打開網頁」。')}),n.svg,h('div',{class:'row'},h('button',{class:'pri',type:'button',onclick:go},'打開網頁')),m);m.say('選一種情境，再按「打開網頁」。')},

 classify(r){
  const Q=[['伺服器收到資料後，要交給網頁服務還是遠端登入服務？',2],['資料要送往哪一台遠端主機？',0],['在這一段網路線上，訊框要交給哪張網卡？',1],['HTTPS 常用的 443 是什麼？',2],['「00:11:22:33:44:55」是什麼？',1],['「192.168.1.10」是什麼？',0]],T=['IP 位址','MAC 位址','Port 埠號'],W=['IP 位址指出<b>最終目的主機</b>。','MAC 位址指出<b>這一段鏈路</b>的接收者。','埠號指出要交給主機上的<b>哪個服務</b>。'];
  let i=0,s=0;const q=h('h3',{}),m=message(),nx=h('button',{class:'pri',type:'button',onclick(){i=(i+1)%Q.length;if(!i)s=0;show()}},'下一題');
  const bs=T.map((t,k)=>h('button',{type:'button',onclick(){const a=Q[i][1];bs.forEach(b=>b.disabled=true);bs[a].classList.add('right');if(k===a)s++;else bs[k].classList.add('wrong');m.say(W[a]+(i===Q.length-1?`　完成！答對 ${s} / ${Q.length} 題。`:''),k===a?'good':'bad');nx.textContent=i===Q.length-1?'再玩一次':'下一題';nx.disabled=false}},t));
  const show=()=>{q.textContent=`第 ${i+1} / ${Q.length} 題：${Q[i][0]}`;bs.forEach(b=>{b.disabled=false;b.className=''});nx.disabled=true;m.say('選出負責回答這個問題的資訊。')};
  r.append(q,h('div',{class:'row'},bs),m,nx);show()},

 layers(r){
  const L=[['應用層','--app','OSI 5～7 層'],['傳輸層','--tr','OSI 第 4 層'],['網路層','--net','OSI 第 3 層'],['網路介面層','--ifc','OSI 1～2 層']];
  const I=[['HTTP',0],['TCP',1],['IP',2],['Ethernet',3],['DNS',0],['UDP',1],['ICMP',2],['ARP',3],['Wi-Fi',3]];let sel=null,left;const pool=h('div',{class:'row'}),m=message(),slots=L.map(()=>h('div',{class:'row',style:'margin:0'}));
  const reset=()=>{sel=null;left=I.length;slots.forEach(s=>s.replaceChildren());pool.replaceChildren(...I.map(([n,a])=>{const b=h('button',{type:'button','aria-pressed':'false',onclick(){[...pool.children].forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');sel={b,n,a};m.say(`已選「${n}」，現在點選它所屬的層。`)}},n);return b}));m.say('先點一個協定，再點它所屬的層。')};
  r.append(pool,m,h('div',{class:'layers'},L.map(([n,c,o],i)=>h('div',{class:'layer',style:`border-color:var(${c})`},h('button',{class:'drop',type:'button',style:`background:var(${c});border-color:var(${c})`,onclick(){if(!sel)return m.say('請先點選上方的協定。');if(sel.a===i){slots[i].append(h('span',{class:'chip'},sel.n));sel.b.remove();left--;m.say(left?`正確！「${sel.n}」屬於${n}。`:'全部分類完成！','good')}else{m.say(`「${sel.n}」不在${n}，再想想它處理的是應用、端對端傳輸、路由，還是同一段鏈路。`,'bad');sel.b.setAttribute('aria-pressed','false')}sel=null}},n),h('small',{},o),slots[i]))),h('div',{class:'row'},h('button',{type:'button',onclick:reset},'重新開始')));reset()},

 encap(r){
  const S=[['應用層','訊息','產生應用資料'],['傳輸層','區段','加上 TCP 標頭（含埠號、序號）'],['網路層','封包','加上 IP 標頭（含來源與目的 IP）'],['網路介面層','訊框','加上 MAC 標頭與尾部 FCS，準備送上線路']],hd=[['MAC 標頭','--ifc'],['IP 標頭','--net'],['TCP 標頭','--tr']];let k=0;
  const inp=h('input',{maxlength:20,value:'你好，網路！',id:'encap-text',oninput:()=>draw()}),p=h('div',{class:'pdu'}),m=message(),t=h('h3',{}),up=h('button',{type:'button',onclick(){k--;draw(1)}},'↑ 接收端：移除一層'),dn=h('button',{type:'button',class:'pri',onclick(){k++;draw()}},'↓ 傳送端：加上一層');
  const draw=back=>{p.replaceChildren(...hd.slice(3-k).map(([n,c])=>h('span',{style:`background:var(${c})`},n)),h('span',{class:'d',style:'background:var(--app)'},inp.value||'（空白）'),...(k===3?[h('span',{style:'background:#4b5563'},'FCS')]:[]));t.textContent=`${S[k][0]}：資料單位是「${S[k][1]}」`;m.say(back?`已移除外層，交給${S[k][0]}處理。`:S[k][2]);up.disabled=k===0;dn.disabled=k===3};
  r.append(h('div',{class:'row'},h('label',{for:'encap-text'},'要傳送的文字'),inp),t,p,m,h('div',{class:'row'},dn,up));draw()},

 tcpudp(r){
  let proto=0;const lost=new Set([2]),m=message(),n=net(700,130,{a:[90,65,'傳送端'],b:[610,65,'接收端',null,'#15803d']},[['a','b']],'傳送端與接收端'),log=h('div',{}),chips=h('div',{class:'row'});
  [1,2,3,4,5].forEach(i=>{const b=h('button',{type:'button','aria-pressed':String(lost.has(i)),onclick(){lost.has(i)?lost.delete(i):lost.add(i);b.setAttribute('aria-pressed',String(lost.has(i)))}},`資料 ${i}`);chips.append(b)});
  const go=()=>run(r,async()=>{log.replaceChildren();const got=[];const lines=[];const add=x=>{lines.push(x);log.replaceChildren(h('ol',{},lines.map(l=>h('li',{},l))))};m.say('傳送中……');
   if(!proto){await n.fly(['a','b'],'SYN');await n.fly(['b','a'],'SYN+ACK','#4ade80');await n.fly(['a','b'],'ACK');add('三次握手完成，連線已建立')}
   for(let i=1;i<=5;i++){if(lost.has(i)){await n.fly(['a','b'],String(i),'#f59e0b',.5);if(proto)add(`資料 ${i} 遺失，UDP 不會重傳`);else{add(`資料 ${i} 遺失，沒有收到確認 → 重傳`);await n.fly(['a','b'],String(i));got.push(i)}}else{await n.fly(['a','b'],String(i));got.push(i)}}
   const res=`接收端交給應用程式的資料：<b>${got.join('、')||'沒有'}</b>。`;m.say(res+(proto?(got.length<5?'UDP 本身不補資料，由應用程式決定如何處理。':'這次剛好沒有遺失，但 UDP 本身不保證送達。'):'TCP 讓資料完整且依序交付。'),got.length===5?'good':'bad')});
  r.append(toggles(['TCP','UDP'],i=>{proto=i;log.replaceChildren();m.say(i?'UDP 不先握手，直接送出資料。':'TCP 會先完成三次握手。')}),h('p',{html:'點選要在途中<b>遺失</b>的資料（深色＝會遺失）：'}),chips,n.svg,h('div',{class:'row'},h('button',{type:'button',class:'pri',onclick:go},'開始傳送')),m,log,h('p',{html:'<small>這是簡化模型：真正的 TCP 以位元組序號運作，可連續送出多個區段，不必逐一等待。</small>'}));m.say('用相同的遺失情況，比較 TCP 與 UDP 的結果。')},

 cidr(r){
  const ip=h('input',{value:'192.168.1.100',id:'c-ip',class:'mono',inputmode:'decimal',oninput:()=>draw()}),pf=h('input',{type:'range',min:8,max:30,value:24,id:'c-pf',oninput:()=>draw()}),lab=h('label',{for:'c-pf'}),out=h('div',{}),m=message();
  const draw=()=>{const n=toInt(ip.value),p=+pf.value;lab.textContent=`前綴長度 /${p}`;if(n==null){out.replaceChildren();return m.say('請輸入正確的 IPv4 位址，例如 192.168.1.100（每組 0～255）。','bad')}
   const mask=maskOf(p),nw=(n&mask)>>>0,bc=(nw|~mask)>>>0,bits=n.toString(2).padStart(32,'0');
   out.replaceChildren(h('div',{class:'bits','aria-hidden':'true'},[...bits].map((b,i)=>h('i',{class:i<p?'n':''},b))),h('p',{html:`<b style="color:var(--net)">綠色：網路 ${p} 位元</b>　<b style="color:var(--ifc)">橘色：主機 ${32-p} 位元</b>`}),table(['項目','結果'],[['子網路遮罩',toIp(mask)],['網路位址',toIp(nw)],['廣播位址',toIp(bc)],['可用主機範圍',`${toIp(nw+1)} – ${toIp(bc-1)}`],['可用主機數',`2^${32-p} − 2 = ${(2**(32-p)-2).toLocaleString()}`]]));
   const pv=priv(n);m.say(pv?`${ip.value} 屬於私有位址 <b>${pv}</b>，不能直接在網際網路上路由。`:`${ip.value} 不在 RFC 1918 的私有位址範圍內。`)};
  const ex=v=>h('button',{type:'button',onclick(){[ip.value,pf.value]=v.split('/');draw()}},v);
  r.append(h('div',{class:'row'},h('label',{for:'c-ip'},'IPv4 位址'),ip,lab,pf),h('div',{class:'row'},'範例：',ex('192.168.1.100/24'),ex('172.20.61.69/20'),ex('172.32.1.1/16')),out,m);draw()},

 gateway(r){
  let A,B,p,ok=0,all=0;const q=h('h3',{}),m=message(),sc=h('p',{});
  const make=()=>{p=pick([24,24,20,26]);const k=maskOf(p),size=2**(32-p);const base=(toInt(`192.168.${pick([1,20,48,100])}.0`)&k)>>>0;const host=()=>1+Math.floor(Math.random()*(size-2));do{A=base+host();B=(Math.random()<.5?base:base+size)+host()}while(B===A||[A,B].some(v=>(v&255)===0||(v&255)===255));q.innerHTML=`電腦：<span class="mono">${toIp(A)}/${p}</span><br>目的：<span class="mono">${toIp(B)}</span>`;bs.forEach(b=>{b.disabled=false;b.className=''});m.say('電腦應該直接送給目的設備，還是先送給預設閘道？')};
  const bs=['直接送到目的設備','先送給預設閘道'].map((t,i)=>h('button',{type:'button',onclick(){const k=maskOf(p),na=(A&k)>>>0,nb=(B&k)>>>0,a=na===nb?0:1;bs.forEach(b=>b.disabled=true);bs[a].classList.add('right');if(i!==a)bs[i].classList.add('wrong');all++;if(i===a)ok++;sc.textContent=`答對 ${ok} / ${all} 題`;m.say(`遮罩 ${toIp(k)}：電腦在 <b>${toIp(na)}/${p}</b>，用同一遮罩計算目的得到 <b>${toIp(nb)}/${p}</b>。${a?'兩者不同，交給預設閘道。':'兩者相同，可直接傳送。'}`,i===a?'good':'bad')}},t));
  r.append(q,h('div',{class:'row'},bs),m,h('div',{class:'row'},h('button',{type:'button',class:'pri',onclick:make},'換一題'),sc));make()},

 dhcp(r){
  const K=['IP 位址','子網路遮罩','預設閘道','DNS 伺服器'],D=['無法用正常的 IP 與其他設備通訊。','無法正確判斷目的是否在同一子網路。','能連同網段的印表機，但到不了外部網路。','用 IP 可以連線，但無法用網址查出網站的 IP。'],on=[1,1,1,1],m=message();
  const bs=K.map((t,i)=>h('button',{type:'button','aria-pressed':'true',onclick(){on[i]^=1;bs[i].setAttribute('aria-pressed',String(!!on[i]));draw()}},t));const draw=()=>{const miss=on.flatMap((v,i)=>v?[]:[i]);miss.length?m.say(miss.map(i=>`<b>缺少${K[i]}：</b>${D[i]}`).join('<br>'),'bad'):m.say('四項設定齊全，手機可以正常上網。','good')};
  r.append(h('p',{},'點按鈕拿掉或加回某項設定（深色＝已設定）：'),h('div',{class:'row'},bs),m);draw()},

 lan(r){
  let dev=0,src='A',dst='B';const P=['A','B','C','D'];let mac={};
  const n=net(700,350,{A:[90,60,'電腦 A','埠 1'],B:[610,60,'電腦 B','埠 2'],C:[90,290,'電腦 C','埠 3'],D:[610,290,'電腦 D','埠 4'],s:[350,175,'交換機',null,'#374151',160]},P.map(p=>[p,'s']),'四台電腦連到中央設備'),m=message(),t=h('div',{}),name=n.svg.querySelectorAll('text');const lbl=name[name.length-1];
  const sel=(id,v,opts,cb)=>h('select',{id,onchange(e){cb(e.target.value)}},opts.map(([x,y])=>h('option',{value:x,selected:x===v},y)));
  const draw=()=>{t.replaceChildren(dev===0?table(['MAC 位址表：設備','所在的埠'],Object.keys(mac).length?Object.entries(mac).map(([k,v])=>[k+' 的 MAC','埠 '+v]):[['（尚未學到任何設備）','']]):h('p',{},'集線器沒有 MAC 位址表。'))};
  const go=()=>run(r,async()=>{n.clear();if(src===dst)return m.say('來源與目的請選不同的電腦。','bad');m.say('傳送中……');await n.fly([src,'s'],'→'+(dst==='all'?'全部':dst));if(dev===0){mac[src]=P.indexOf(src)+1;draw()}
   const oth=P.filter(p=>p!==src),known=dev===0&&dst!=='all'&&mac[dst],to=known?[dst]:oth;await Promise.all(to.map(p=>n.fly(['s',p],'訊框')));const acc=dst==='all'?oth:[dst];n.mark(acc);n.mark(to.filter(p=>!acc.includes(p)),'#ef4444');
   m.say((dev?'集線器只複製電氣訊號，送到其他<b>所有埠</b>。':`交換機先記下<b>來源 ${src}</b> 在埠 ${mac[src]}。`+(dst==='all'?'這是廣播，送往來源以外的所有埠。':known?`表中已有 ${dst}，<b>只送往埠 ${mac[dst]}</b>。`:`表中沒有 ${dst}，所以<b>泛洪</b>到來源以外的所有埠。試試讓 ${dst} 回傳一次。`))+' 綠框：接收；紅框：收到但丟棄。',known?'good':'')});
  r.append(toggles(['交換機 Switch','集線器 Hub'],i=>{dev=i;lbl.textContent=i?'集線器':'交換機';mac={};n.clear();draw();m.say('已切換設備。')}),h('div',{class:'row'},h('label',{for:'l-s'},'來源'),sel('l-s','A',P.map(p=>[p,p]),v=>src=v),h('label',{for:'l-d'},'目的'),sel('l-d','B',[...P.map(p=>[p,p]),['all','廣播（全部）']],v=>dst=v),h('button',{type:'button',class:'pri',onclick:go},'傳送'),h('button',{type:'button',onclick(){mac={};n.clear();draw();m.say('MAC 位址表已清空。')}},'清空位址表')),n.svg,m,t);draw();m.say('先由 A 傳給 B，再由 B 傳給 A，觀察 MAC 位址表的變化。')},

 arp(r){
  let to=0,c={};const n=net(700,350,{a:[95,175,'電腦','192.168.1.10'],s:[320,175,'交換機',null,'#374151',120],p:[570,55,'印表機','192.168.1.20','#15803d',150],g:[570,175,'預設閘道','192.168.1.1','#6d28d9',150],t:[570,295,'筆電','192.168.1.30','#475569',150]},[['a','s'],['s','p'],['s','g'],['s','t']],'電腦、印表機、閘道與筆電連到同一台交換機'),m=message(),t=h('div',{});
  const T=[['p','192.168.1.20','印表機','00:AA:BB:CC:DD:20'],['g','192.168.1.1','預設閘道','00:AA:BB:CC:DD:01']];
  const draw=()=>t.replaceChildren(table(['ARP 快取：IP','MAC'],Object.keys(c).length?Object.entries(c):[['（空的）','']]));
  const go=()=>run(r,async()=>{const[id,ip,nm,mc]=T[to];n.clear();if(!c[ip]){m.say(`快取沒有紀錄。廣播詢問：「誰是 ${ip}？」`);await n.fly(['a','s'],'誰是？');await Promise.all(['p','g','t'].map(x=>n.fly(['s',x],'誰是？')));m.say(`只有${nm}以單播回覆自己的 MAC。`);await n.fly([id,'s','a'],'我是','#4ade80');c[ip]=mc;draw()}else m.say('快取已有紀錄，不必再次詢問。');
   await n.fly(['a','s',id],'資料','#60a5fa');n.mark([id]);m.say(to?'網站在外部網路，所以 ARP 查的是<b>預設閘道</b>的 MAC，不是網站的 MAC。訊框的目的 MAC 是閘道，封包的目的 IP 仍是網站。':'印表機在同一網段，所以直接查<b>印表機</b>的 MAC。再按一次，看看快取的效果。','good')});
  r.append(toggles(['列印到同網段印表機','連到外部網站'],i=>{to=i;n.clear();m.say('猜猜看：這次 ARP 會查誰的 MAC？')}),n.svg,h('div',{class:'row'},h('button',{type:'button',class:'pri',onclick:go},'傳送資料'),h('button',{type:'button',onclick(){c={};draw();n.clear();m.say('ARP 快取已清空。')}},'清空快取')),m,t);draw();m.say('猜猜看：ARP 會查誰的 MAC？再按「傳送資料」。')},

 route(r){
  const R=[['192.168.1.0/24','家中有線網路','h'],['192.168.2.0/24','訪客 Wi-Fi','g'],['0.0.0.0/0','網際網路（預設路由）','i']],n=net(700,300,{r:[350,65,'路由器',null,'#6d28d9'],h:[110,235,'有線網路','192.168.1.0/24','#1e3a8a',180],g:[350,235,'訪客 Wi-Fi','192.168.2.0/24','#15803d',180],i:[590,235,'網際網路','其他目的','#374151',180]},[['r','h'],['r','g'],['r','i']],'路由器連接三個網路'),m=message(),q=h('h3',{});let ip,last;
  const make=()=>{do ip=pick(['192.168.1.25','192.168.2.77','203.0.113.10','192.168.3.5','198.51.100.8','192.168.1.200']);while(ip===last);last=ip;q.innerHTML=`目的 IP：<span class="mono">${ip}</span>，應該送往哪裡？`;bs.forEach(b=>{b.disabled=false;b.className=''});n.clear();m.say('依路由表選出出口。')};
  const bs=R.map((x,i)=>h('button',{type:'button',onclick(){const a=ip.startsWith('192.168.1.')?0:ip.startsWith('192.168.2.')?1:2;bs.forEach(b=>b.disabled=true);bs[a].classList.add('right');if(i!==a)bs[i].classList.add('wrong');m.say(a===2?'沒有符合前兩條路由，所以採用<b>預設路由</b>。':`符合 <b>${R[a][0]}</b>。它也符合 0.0.0.0/0，但路由器會選<b>前綴最長</b>的一條。`,i===a?'good':'bad');run(r,()=>n.fly(['r',R[a][2]],'封包')).then(()=>n.mark([R[a][2]]))}},x[1]));
  r.append(table(['目的網路','送往'],R.map(x=>[x[0],x[1]])),q,h('div',{class:'row'},bs),n.svg,m,h('button',{type:'button',class:'pri',onclick:make},'換一個封包'));make()},

 nat(r){
  let mode=0,map=[],port=10001;const D=[['p1','192.168.1.10',3000],['p2','192.168.1.20',3000],['p3','192.168.1.30',5000]],PUB='203.0.113.';
  const n=net(700,340,{p1:[100,50,'電腦','.10 : 3000'],p2:[100,170,'手機','.20 : 3000'],p3:[100,290,'電視','.30 : 5000'],r:[355,170,'路由器','NAPT','#6d28d9'],w:[600,170,'網站',':443','#15803d']},[['p1','r'],['p2','r'],['p3','r'],['r','w']],'三台設備經路由器連到網站'),m=message(),t=h('div',{}),rep=h('div',{class:'row'});
  const ext=x=>mode?PUB+x.pub:`${PUB}1:${x.pub}`;
  const draw=()=>{t.replaceChildren(table(['內部','外部（網站看到的）'],map.length?map.map(x=>[mode?x.d[1]:`${x.d[1]}:${x.d[2]}`,ext(x)]):[['（尚無對映）','']]));rep.replaceChildren('模擬網站回覆：',...map.map(x=>h('button',{type:'button',onclick:()=>run(r,async()=>{await n.fly(['w','r'],'回覆','#4ade80');await n.fly(['r',x.d[0]],'回覆','#4ade80');m.say(`路由器查表：${ext(x)} → <b>${x.d[1]}${mode?'':':'+x.d[2]}</b>，順利送回。`,'good')})},ext(x))),h('button',{type:'button',onclick:()=>run(r,async()=>{await n.fly(['w','r'],'?','#f59e0b',.8);m.say('外部主動連入，但表中找不到對映，路由器不知道該交給誰，通常會丟棄。','bad')})},'沒有對映的連入'))};
  const send=d=>run(r,async()=>{let x=map.find(x=>x.d===d);await n.fly([d[0],'r'],'請求');if(!x){if(mode&&map.length>=2){await n.fly(['r','w'],'請求','#f59e0b',.15);return m.say('Basic NAT 是一對一。這裡只有 2 個公有 IP，都用完了，第三台無法上網。切換到 NAPT 試試。','bad')}x={d,pub:mode?map.length+1:port++};map.push(x)}await n.fly(['r','w'],'請求');m.say(mode?`來源 IP 改成 <b>${ext(x)}</b>，埠號不變。`:`來源改成 <b>${ext(x)}</b>。多台設備共用同一個公有 IP，以外部埠號區分。`,'good')}).then(draw);
  r.append(toggles(['NAPT（多對一）','Basic NAT（2 個公有 IP）'],i=>{mode=i;map=[];port=10001;n.sub('r',i?'Basic NAT':'NAPT');draw();m.say('對照表已重設，依序讓三台設備連到網站。')}),h('div',{class:'row'},'由誰連線：',D.map((d,i)=>h('button',{class:'pri',type:'button',onclick:()=>send(d)},['電腦','手機','電視'][i]))),n.svg,m,t,rep);draw();m.say('依序讓三台設備連到網站，觀察對照表。電腦和手機的內部埠號相同，會不會衝突？')},

 relay(r){
  let k=0;const n=net(700,320,{s:[110,260,'內網服務','','#15803d'],a:[110,130,'NAT','','#374151'],m:[350,55,'中繼伺服器','公有 IP','#6d28d9',150],b:[590,130,'NAT','','#374151'],u:[590,260,'外部用戶','','#b45309']},[['s','a'],['a','m'],['m','b'],['b','u']],'內網服務與外部用戶都連到中繼伺服器'),m=message();
  const S=[[()=>n.fly(['s','a','m'],'連出'),'<b>① 內網服務主動連出。</b>NAT 因此建立對映。'],[()=>n.fly(['u','b','m'],'請求'),'<b>② 外部用戶連到中繼伺服器。</b>它有公有 IP，所以連得到。'],[()=>n.fly(['m','a','s'],'請求'),'<b>③ 中繼伺服器沿用已建立的連線，把請求送進內網。</b>'],[()=>n.fly(['s','a','m','b','u'],'回應','#4ade80'),'<b>④ 回應經中繼伺服器送回用戶。</b>能否成功仍取決於對映狀態、路由與防火牆。']];
  const b=h('button',{type:'button',class:'pri',onclick:()=>run(r,async()=>{await S[k][0]();m.say(S[k][1],'good');k=(k+1)%4}).then(()=>b.textContent=k?`第 ${k+1} 步`:'重新播放')},'第 1 步');r.append(n.svg,h('div',{class:'row'},b),m);m.say('外部無法直接連入內網時，可以借助兩端都連得到的伺服器。')},

 ping(r){
  let k=0;const seen=new Set(),n=net(700,130,{a:[90,65,'你的電腦'],r:[350,65,'路由器',null,'#374151'],b:[610,65,'伺服器',null,'#15803d']},[['a','r'],['r','b']],'電腦經路由器 ping 伺服器'),m=message(),o=h('pre',{class:'mono box',style:'margin:10px 0;background:#0f172a;color:#d1fae5;overflow-x:auto'},'$ ping 203.0.113.10');
  const go=()=>run(r,async()=>{if(k===0){await n.fly(['a','r','b'],'請求');await n.fly(['b','r','a'],'回覆','#4ade80');o.textContent='$ ping 203.0.113.10\n來自 203.0.113.10 的回覆：time=12ms';return m.say('收到回覆，代表目標目前有回應 ICMP。','good')}
   await n.fly(['a','r','b'],'請求','#f59e0b',k===3?.35:.75);o.textContent='$ ping 203.0.113.10\n要求等候逾時。';seen.add(k);m.say(seen.size>1?'<b>發現了嗎？</b>不同原因會出現相同的「逾時」。所以沒有回覆，<b>不能斷定伺服器已關機</b>。':'這次是逾時。換另一種狀況再 ping 一次，比較輸出。','bad')});
  r.append(h('p',{},'選擇伺服器的真實狀況：'),toggles(['正常','已關機','防火牆擋下 ICMP','途中路徑故障'],i=>k=i),n.svg,h('div',{class:'row'},h('button',{type:'button',class:'pri',onclick:go},'執行 ping')),o,m);m.say('每種狀況都 ping 一次，比較看到的輸出。')},

 trace(r){
  const P=['a','r1','r2','r3','b'],n=net(700,130,{a:[65,65,'電腦','起點','#1e3a8a',104],r1:[207,65,'R1','','#374151',104],r2:[350,65,'R2','','#374151',104],r3:[492,65,'R3','','#374151',104],b:[635,65,'目標','','#15803d',104]},P.slice(1).map((x,i)=>[P[i],x]),'電腦到目標之間有三台路由器'),m=message(),t=h('div',{});let ttl=1,rows=[];
  const b=h('button',{type:'button',class:'pri',onclick:()=>run(r,async()=>{if(ttl===1){rows=[];n.clear()}const path=P.slice(0,ttl+1);await n.fly(path,'TTL '+ttl);await n.fly([...path].reverse(),'回報','#4ade80');n.mark([P[ttl]]);rows.push([String(ttl),ttl===4?'目標主機':'路由器 R'+ttl]);t.replaceChildren(table(['TTL','回報者'],rows));m.say(ttl===4?'TTL 足夠，探測封包抵達目標。整條路徑找到了！':`TTL 在 R${ttl} 減為 0，R${ttl} 丟棄封包並回報「逾時」，因此知道第 ${ttl} 站是它。`,'good');ttl=ttl%4+1}).then(()=>b.textContent=ttl===1?'重新追蹤':'送出 TTL = '+ttl)},'送出 TTL = 1');
  r.append(n.svg,h('div',{class:'row'},b),m,t);m.say('每經過一台路由器，TTL 就減 1。從 TTL = 1 開始試。')},

 shark(r){
  const C=[[[['0.000','用戶端 → 伺服器','SYN'],['0.012','伺服器 → 用戶端','SYN, ACK'],['0.012','用戶端 → 伺服器','ACK'],['0.013','用戶端 → 伺服器','HTTP GET'],['0.030','伺服器 → 用戶端','HTTP 200 OK']],0,'握手完成，請求也很快得到回應。'],[[['0.000','用戶端 → 伺服器','SYN'],['1.000','用戶端 → 伺服器','SYN（重傳）'],['3.000','用戶端 → 伺服器','SYN（重傳）'],['7.000','用戶端 → 伺服器','SYN（重傳）']],1,'只看到 SYN 一再重傳，沒有 SYN+ACK。封包可能遺失或被防火牆丟棄。'],[[['0.000','用戶端 → 伺服器','SYN'],['0.012','伺服器 → 用戶端','RST, ACK']],2,'SYN 立刻得到 RST，表示連線被拒絕，常見原因是該埠沒有服務。'],[[['0.000','用戶端 → 伺服器','SYN'],['0.012','伺服器 → 用戶端','SYN, ACK'],['0.012','用戶端 → 伺服器','ACK'],['0.013','用戶端 → 伺服器','HTTP GET'],['0.025','伺服器 → 用戶端','ACK'],['8.420','伺服器 → 用戶端','HTTP 200 OK']],3,'伺服器很快確認收到請求（ACK），但隔了 8 秒多才回應內容，較像應用程式處理太慢。']],T=['連線正常','握手得不到回應','連線被拒絕','應用程式回應慢'];
  let i=0;const t=h('div',{}),q=h('h3',{}),m=message(),bs=T.map((x,k)=>h('button',{type:'button',onclick(){const a=C[i][1];bs.forEach(b=>b.disabled=true);bs[a].classList.add('right');if(k!==a)bs[k].classList.add('wrong');m.say(C[i][2],k===a?'good':'bad')}},x));
  const show=()=>{q.textContent=`案例 ${i+1} / ${C.length}`;t.replaceChildren(table(['時間（秒）','方向','內容'],C[i][0]));bs.forEach(b=>{b.disabled=false;b.className=''});m.say('觀察封包順序與時間差，選出最合理的判斷。')};
  r.append(q,t,h('div',{class:'row'},bs),m,h('button',{type:'button',class:'pri',onclick(){i=(i+1)%C.length;show()}},'下一個案例'));show()},

 https(r){
  const S=[['判斷子網路','DNS 伺服器在外部網路，所以要經過預設閘道。'],['ARP 查閘道 MAC','知道閘道的 MAC，才能送出第一個訊框。'],['DNS 查網站 IP','得到網站的 IP 位址。'],['TCP 三次握手','與網站的 443 埠建立連線，途中由路由器做 NAPT。'],['TLS 協商加密','驗證網站憑證並建立加密金鑰。'],['HTTP 請求與回應','加密傳送請求，收到網頁內容。']];let k;const pool=h('div',{class:'row'}),list=h('ol',{}),m=message();
  const reset=()=>{k=0;list.replaceChildren();const o=[3,0,5,2,4,1];pool.replaceChildren(...o.map(i=>{const b=h('button',{type:'button',onclick(){if(i!==k)return m.say(`還不能做「${S[i][0]}」。想想看：這一步需要的資訊都有了嗎？`,'bad');list.append(h('li',{html:`<b>${S[i][0]}</b>：${S[i][1]}`}));b.remove();k++;m.say(k===6?'完成！你已經把前面各課的內容串成完整流程。':'正確，接著呢？','good')}},S[i][0]);return b}));m.say('依先後順序點選。假設 DNS 伺服器在外部，而且所有快取都是空的。')};
  r.append(pool,m,list,h('button',{type:'button',onclick:reset},'重新排列'));reset()}
};
function toInt(s){const p=s.trim().split('.');if(p.length!==4||p.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return null;return p.reduce((a,x)=>a*256+ +x,0)}
function toIp(n){return[24,16,8,0].map(s=>(n>>>s)&255).join('.')}
function maskOf(p){return p?(0xffffffff<<(32-p))>>>0:0}
function priv(n){for(const[b,p]of[['10.0.0.0',8],['172.16.0.0',12],['192.168.0.0',16]])if(((n&maskOf(p))>>>0)===toInt(b))return`${b}/${p}`;return''}

if(window.SIM_EXT)Object.assign(SIM,window.SIM_EXT);
document.querySelectorAll('[data-sim]').forEach(e=>SIM[e.dataset.sim](e));
const qz=document.getElementById('quiz');
if(qz){const id=document.body.dataset.lesson,res=document.getElementById('result');renderQuiz(qz,JSON.parse(document.getElementById('quiz-data').textContent),(s,n)=>{store.done(id);res.hidden=false;res.textContent=`完成！答對 ${s} / ${n} 題。`+(s<n?'可以回到上方活動再操作一次，或重新整理頁面重做。':'可以前往下一課了。')})}
const home=document.getElementById('path');
if(home){const s=store.get(),ls=[...home.querySelectorAll('[data-id]')];let c=0;ls.forEach(a=>{if(s[a.dataset.id]){c++;a.querySelector('.done').textContent='✓ 已完成'}});document.getElementById('bar').value=c;document.getElementById('bar').max=ls.length;document.getElementById('count').textContent=`已完成 ${c} / ${ls.length} 課`;const nx=ls.find(a=>!s[a.dataset.id]);const st=document.getElementById('start');if(nx){st.href=nx.getAttribute('href');st.textContent=c?'繼續學習':'從第 1 課開始'}else st.textContent='重新複習第 1 課'}
