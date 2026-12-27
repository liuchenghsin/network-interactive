'use strict';
/* 應用篇（單元 13～16）的互動模擬。共用工具在 app.js 與 advanced.js。 */
const chips=x=>h('div',{class:'row'},x.map(t=>h('span',{class:'chip'},t)));
const utf8=s=>[...new TextEncoder().encode(s)];
const hex=a=>a.map(x=>x.toString(16).padStart(2,'0')).join(' ');
/* 非負整數的 varint 編碼 */
const varint=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);if(n)b+=128;o.push(b)}while(n);return o};
/* Student {string name=1; repeated string hobby=2; int32 age=3} → [位元組, 種類, 說明] */
function pbParts(name,hobby,age){
  const o=[],str=(f,label,s)=>{const b=utf8(s);o.push([varint(f*8+2),'標籤',`欄位 ${f}（${label}），類型 2：${f} × 8 + 2 = ${f*8+2}`],[varint(b.length),'長度',`後面 ${b.length} 個位元組是內容`],[b,'內容',`「${s}」`])};
  if(name)str(1,'姓名',name);hobby.forEach(x=>str(2,'興趣',x));
  if(age)o.push([[24],'標籤','欄位 3（年齡），類型 0：3 × 8 + 0 = 24'],[varint(age),'數值',String(age)]);return o}
const field=(id,label,v,a,f)=>[h('label',{for:id},label),h('input',{id,value:v,oninput:f,...a})];
const val=(r,id)=>r.querySelector('#'+id).value;
const words=s=>s.split('、').map(x=>x.trim()).filter(Boolean);
const ageOf=s=>/^\d{1,3}$/.test(s.trim())?+s:null;

Object.assign(window.SIM_EXT,{
 race(r){
  let udp=0,q=0;const A=['A1','A2','A3'],B=['B1','B2','B3'],m=message(),d=h('div',{}),flat=x=>x.join('');
  const intro=()=>{d.replaceChildren();m.say('玩家 A 的訊息是 A1 A2 A3，玩家 B 的訊息是 B1 B2 B3。按「同時傳送」。')};
  const go=()=>{let msgs;
   if(udp||q)msgs=Math.random()<.5?[A,B]:[B,A];
   else{let s;do{const a=[...A],b=[...B];s=[];while(a.length||b.length)s.push((b.length===0||(a.length&&Math.random()<.5)?a:b).shift())}while([flat(A.concat(B)),flat(B.concat(A))].includes(flat(s)));msgs=[s.slice(0,3),s.slice(3)]}
   d.replaceChildren(h('b',{},'共用的連線上，資料的順序'),h('div',{class:'layers'},h('div',{class:'layer',style:'border-color:var(--tr)'},slots(msgs.flat().map(t=>({t,c:t[0]==='B'?'alt':''})),6))),h('b',{},'接收端還原出的訊息'),chips(msgs.map(x=>x.join(' '))));
   m.say(q?`所有執行緒先把<b>完整訊息</b>放進佇列，再由<b>一個執行緒</b>依序送出，訊息不會交錯。`:udp?'UDP 一次送出一個完整的資料包，內容不會互相穿插。但哪一個先送、先到，並不固定。':'每一次寫入都有核心的鎖保護，但一則訊息可能<b>分成好幾次</b>才寫完，中間就被對方插隊，兩則訊息都無法解析。',q||udp?'good':'bad')};
  r.append(toggles(['TCP','UDP'],i=>{udp=i;intro()}),toggles(['兩個執行緒直接寫','先放進佇列，由一個執行緒寫'],i=>{q=i;intro()}),h('div',{class:'row'},btn('同時傳送',go,'pri')),d,m);intro()},

 epoll(r){
  const on=new Set(),N=h('select',{id:'ep',onchange:()=>draw()},[8,1000,10000].map(x=>h('option',{value:x},x.toLocaleString()))),t=h('div',{}),m=message();
  const bs=Array.from({length:8},(_,i)=>{const b=btn('玩家 '+(i+1),()=>{on.has(i)?on.delete(i):on.add(i);draw()});return b});
  const draw=()=>{const n=+N.value,k=on.size,f=x=>x.toLocaleString();bs.forEach((b,i)=>b.setAttribute('aria-pressed',String(on.has(i))));
   t.replaceChildren(table(['作法','系統呼叫','要檢查的連線'],[['逐一讀取',f(n),f(n)],['select／poll',`1 + ${k} = ${k+1}`,f(n)],['epoll',`1 + ${k} = ${k+1}`,f(k)]]));
   m.say(`${f(n)} 條連線中，只有 <b>${k}</b> 條有資料。`+(n>1024?'select 通常只能處理編號 1024 以內的連線，在這裡已不適用；poll 沒有這個上限，但仍要全部檢查一遍。':k?'epoll 只需處理有資料的連線。把總連線數調大，差距會更明顯。':'點選幾位玩家，讓他們送出資料。'),k&&n>8?'good':'')};
  r.append(h('p',{},'點選送出資料的玩家（深色＝有資料）：'),h('div',{class:'row'},bs),h('div',{class:'row'},h('label',{for:'ep'},'總連線數'),N),t,m,h('p',{html:'<small>次數以處理一輪、每條連線讀一次來計算。</small>'}));draw()},

 epollflow(r){
  const n=net(700,130,{a:[75,65,'網路卡',null,'#374151',104],s:[258,65,'socket','等待中','#1e3a8a',104],q:[442,65,'就緒佇列','0 個','#b45309',104],p:[625,65,'程式','等待中','#15803d',104]},[['a','s'],['s','q'],['q','p']],'資料由網路卡到 socket，再經就緒佇列通知程式'),I={s:'等待中',q:'0 個',p:'等待中'};
  stepper(r,n,[{n:'可以讀了',intro:'程式已用 epoll_ctl 登記要關注的 socket，正在 epoll_wait 等待。',init:I,steps:[{p:[[[['a','s'],'資料']]],s:{s:'有資料'},m:'封包抵達，核心把資料放進這個 socket 的<b>接收緩衝區</b>。'},{p:[[[['s','q'],'登記',Y]]],s:{q:'1 個'},m:'核心執行事先註冊的<b>回呼函式</b>，把這個 socket 放進<b>就緒佇列</b>。不必巡視其他連線。'},{p:[[[['q','p'],'可讀',G]]],s:{p:'讀取資料'},k:'good',m:'epoll_wait 回傳 <b>EPOLLIN</b>，程式直接讀取這個 socket。'}]},
  {n:'可以寫了',intro:'傳送緩衝區原本是滿的，程式在等待空間。',init:{s:'緩衝區滿',q:'0 個',p:'等待中'},steps:[{p:[[[['a','s'],'ACK',G]]],s:{s:'有空間'},m:'對方確認收到，傳送緩衝區空出位置。'},{p:[[[['s','q'],'登記',Y]]],s:{q:'1 個'},m:'同樣透過回呼函式，放進就緒佇列。'},{p:[[[['q','p'],'可寫',G]]],s:{p:'繼續傳送'},k:'good',m:'epoll_wait 回傳 <b>EPOLLOUT</b>，程式可以繼續寫入。'}]}])},

 uds(r){
  const n=net(700,130,{a:[90,65,'程式 A'],k:[350,65,'核心','TCP/IP','#374151'],b:[610,65,'程式 B',null,'#15803d']},[['a','k'],['k','b']],'同一台電腦上的兩個程式經核心交換資料');
  stepper(r,n,[{n:'127.0.0.1（TCP）',intro:'兩個程式在同一台電腦，用回送位址連線。',init:{k:'TCP/IP'},steps:[{p:[[[['a','k'],'SYN']],[[['k','b'],'SYN']]],m:'即使在同一台電腦，仍然要完成<b>三次握手</b>。'},{p:[[[['a','k'],'資料']]],m:'資料加上 TCP 與 IP 標頭，走過傳輸層與網路層，再由回送介面繞回來。'},{p:[[[['k','b'],'資料',G]]],k:'good',m:'逐層移除標頭後，交給程式 B。因為經過網路介面，Wireshark <b>可以</b>在回送介面擷取到。'}]},
  {n:'Unix domain socket',intro:'兩個程式改用檔案路徑連線，例如 /tmp/app.sock。',init:{k:'直接交付'},steps:[{p:[[[['a','k'],'路徑']]],m:'程式 A 以<b>檔案路徑</b>找到對方的 socket，不需要 IP 與埠號，也沒有三次握手。'},{p:[[[['a','k','b'],'資料',G]]],k:'good',m:'核心把資料直接放進程式 B 的接收緩衝區，省去封裝、檢查碼與確認。Wireshark <b>擷取不到</b>，因為資料沒有經過網路介面。'}]}])},

 udsuse(r){const O=['Unix domain socket','監聽 127.0.0.1','監聽區域網路 IP'];judge(r,[{q:'同一台主機上，Nginx 與後端程式大量交換資料，希望減少負擔',opts:O,a:0,why:'兩者在同一台主機，Unix domain socket 省去網路協定的處理。'},{q:'用自己電腦的瀏覽器，測試自己開發的網頁',opts:O,a:1,why:'瀏覽器以網址連線，需要 IP 與埠號。只給自己用，監聽 127.0.0.1 最合適。'},{q:'教室裡的其他電腦也要連到你的程式',opts:O,a:2,why:'Unix domain socket 與 127.0.0.1 都只能在本機使用。'},{q:'本機服務只允許特定系統帳號連線',opts:O,a:0,why:'它以檔案形式存在，可以用<b>檔案權限</b>控制誰能連線。'}])},

 hol(r){
  let lost=3;const t=h('div',{}),m=message(),N=6;
  const draw=()=>{let mx=0,wait=0;const rows=Array.from({length:N},(_,i)=>{const k=i+1,at=i*50+40+(k===lost?200:0);mx=Math.max(mx,at);wait=Math.max(wait,mx-(i*50+40));return[String(k),k===lost?`${at}（重傳後）`:String(at),String(mx),k===lost?'略過':String(at)]});
   t.replaceChildren(table(['封包','抵達','TCP 可用','UDP 可用'],rows));
   m.say(lost?`TCP 必須依序交付，第 ${lost} 個封包沒補齊之前，${lost<N?'後面已經抵達的封包也要等':'程式拿不到後續資料'}，最久多等 <b>${wait}</b> 毫秒，畫面就會卡住。這稱為<b>隊頭阻塞</b>。UDP 可以略過過時的位置，直接採用較新的資料。`:'沒有遺失時，兩者的結果相同。',lost?'bad':'good')};
  r.append(h('p',{},'每 50 毫秒送出一次角色位置，途中需要 40 毫秒。選擇遺失哪一個：'),toggles(['沒有遺失',...Array.from({length:N},(_,i)=>'第 '+(i+1)+' 個')],i=>{lost=i;draw()},3),t,m,h('p',{html:'<small>時間單位是毫秒。假設遺失的封包重傳後，晚 200 毫秒抵達。</small>'}));draw()},

 reliable(r){const O=['必須送達','過時就略過'];judge(r,[{q:'角色目前的位置，每秒更新 20 次',opts:O,a:1,why:'新的位置馬上就到，補送舊的沒有意義。'},{q:'玩家購買道具',opts:O,a:0,why:'漏掉或重複都會出錯，必須確認送達，而且只處理一次。'},{q:'隊友的即時語音',opts:O,a:1,why:'遲到的聲音已經沒有用，略過比停下來等更好。'},{q:'比賽結果與獲得的獎勵',opts:O,a:0,why:'只發生一次，之後不會有新資料取代它。'}])},

 rto(r){
  const d=h('input',{type:'range',id:'rt',min:1,max:6,value:3,oninput:()=>draw()}),l=h('label',{for:'rt'}),t=h('div',{}),m=message();
  const draw=()=>{const k=+d.value;l.textContent=`連續遺失 ${k} 次`;let a=0,b=0;const rows=[];for(let i=0;i<k;i++){a+=200*2**i;b+=200*1.5**i;rows.push([`第 ${i+1} 次重傳`,`${a}`,`${Math.round(b)}`])}t.replaceChildren(table(['','TCP（×2）','KCP（×1.5）'],rows));m.say(k===1?'第一次重傳的時間相同。把遺失次數調高，看看差距如何擴大。':`第 ${k} 次重傳時，KCP 比 TCP 早 <b>${Math.round(a-b)}</b> 毫秒。代價是網路壅塞時，會送出更多封包。`,k===1?'':'good')};
  r.append(h('div',{class:'row'},l,d),t,m,h('p',{html:'<small>單位是毫秒，從第一次送出開始計算，假設起始逾時為 200 毫秒，之後每次等待時間乘上 2 或 1.5。×1.5 是 KCP 的快速模式。</small>'}));draw()},

 fec(r){
  const V={A:11,B:6,C:12};V.P=V.A^V.B^V.C;const lost=new Set(),K=['A','B','C','P'],b4=x=>x.toString(2).padStart(4,'0'),t=h('div',{}),m=message();
  const bs=K.map(k=>btn(k==='P'?'冗餘包 P':'封包 '+k,()=>{lost.has(k)?lost.delete(k):lost.add(k);draw()}));
  const draw=()=>{bs.forEach((b,i)=>b.setAttribute('aria-pressed',String(lost.has(K[i]))));t.replaceChildren(table(['封包','內容','狀態'],K.map(k=>[k==='P'?'P = A⊕B⊕C':k,lost.has(k)?'？':b4(V[k]),lost.has(k)?'遺失':'收到'])));
   const x=[...lost];if(!x.length)return m.say('全部收到。點選一個封包讓它遺失，看看能不能還原。');
   if(x.length>1)return m.say(`遺失 ${x.length} 個，超過這組冗餘能還原的數量，仍然需要<b>重傳</b>。網路越差，就要準備越多冗餘。`,'bad');
   if(x[0]==='P')return m.say('只遺失冗餘包，原始資料 A、B、C 都完整，不受影響。','good');
   const o=K.filter(k=>k!==x[0]),v=o.reduce((s,k)=>s^V[k],0);m.say(`${o.join('⊕')} = ${o.map(k=>b4(V[k])).join('⊕')} = <b>${b4(v)}</b>，還原出封包 ${x[0]}，<b>不需要重傳</b>。`,'good')};
  r.append(h('p',{},'點選要遺失的封包（深色＝遺失）：'),h('div',{class:'row'},bs),t,m,h('p',{html:'<small>⊕ 是互斥或（XOR）：兩個位元不同時為 1，相同時為 0。</small>'}));draw()},

 qos(r){
  let mode=0;const CAP=10,K=[['語音通話',2],['網頁',3],['下載檔案',0]],d=h('input',{type:'range',id:'qs',min:0,max:20,value:15,oninput:()=>draw()}),l=h('label',{for:'qs'}),t=h('div',{}),m=message();
  const draw=()=>{K[2][1]=+d.value;l.textContent=`下載流量 ${d.value}`;const all=K.flatMap(([,n],i)=>Array.from({length:n},(_,j)=>({i,at:(j+.5)/n})));all.sort((a,b)=>mode?a.i-b.i||a.at-b.at:a.at-b.at||a.i-b.i);const got=[0,0,0];all.slice(0,CAP).forEach(x=>got[x.i]++);
   t.replaceChildren(table(['類型','送入','通過','遺失率'],K.map(([n,c],i)=>[n,String(c),String(got[i]),c?Math.round((c-got[i])/c*100)+'%':'—'])));const over=all.length>CAP,v=got[0]<2;
   m.say(!over?`總流量 ${all.length}，沒有超過線路能力 ${CAP}，全部通過。這時有沒有 QoS 都一樣。`:mode?'線路塞車時，先送語音與網頁，由<b>下載</b>承受遺失。下載只是慢一點，通話仍然清楚。':v?'先到先處理看似公平，但塞車時<b>語音也會遺失</b>，通話斷斷續續。切換到優先佇列試試。':'線路已經塞車。這次語音剛好沒有遺失，再增加下載流量看看。',!over||mode?'good':'bad')};
  r.append(toggles(['先到先處理','優先佇列（QoS）'],i=>{mode=i;draw()}),h('div',{class:'row'},l,d),t,m,h('p',{html:`<small>簡化模型：線路每一輪可處理 ${CAP} 個封包，超過的部分直接丟棄。</small>`}));draw()},

 mark(r){const O=['語音通話','網頁瀏覽','夜間備份'];judge(r,[{q:'延遲最敏感，應排在最前面的是？',opts:O,a:0,why:'延遲或遺失會立刻被聽出來，所需頻寬卻不大。'},{q:'線路塞車時，最適合先讓步的是？',opts:O,a:2,why:'晚一點完成也沒關係，稱為背景流量。'},{q:'你把自己的所有封包都標成最高優先，結果會如何？',opts:['一定變快','由網路業者的規則決定，可能被忽略'],a:1,why:'IP 標頭的標記只是<b>請求</b>。離開自己管理的網路後，業者常會忽略或重新標記。'},{q:'最高優先的流量一直占滿線路，其他流量會？',opts:['完全不受影響','一直等不到機會'],a:1,why:'這稱為<b>飢餓</b>。實務上會限制高優先流量，或依權重分配頻寬。'}])},

 serial(r){
  const o=h('div',{}),m=message(),esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const draw=()=>{const name=val(r,'s1').trim(),hb=words(val(r,'s2')),age=ageOf(val(r,'s3'));if(age==null){o.replaceChildren();return m.say('年齡請輸入 0～999 的整數。','bad')}
   const x=`<student><name>${esc(name)}</name>${hb.map(y=>`<hobby>${esc(y)}</hobby>`).join('')}<age>${age}</age></student>`,j=JSON.stringify({name,hobby:hb,age}),p=pbParts(name,hb,age).flatMap(y=>y[0]),L=[['XML',x,utf8(x).length],['JSON',j,utf8(j).length],['Protobuf',hex(p)||'（沒有資料）',p.length]],M=Math.max(...L.map(y=>y[2]));
   o.replaceChildren(...L.flatMap(([n,s,c])=>[h('b',{},`${n}：${c} 位元組`),h('div',{class:'meter'},h('i',{style:`width:${c/M*100}%`})),h('pre',{class:'term'},s)]));m.say(`同一份資料，Protobuf 是 JSON 的 <b>${Math.round(p.length/L[1][2]*100)}%</b>。它省下欄位名稱與符號，代價是<b>人看不懂</b>，而且雙方都要有相同的定義檔。`)};
  r.append(h('div',{class:'row'},...field('s1','姓名','小明',{maxlength:20},()=>draw()),...field('s3','年齡','18',{maxlength:3,inputmode:'numeric',style:'width:80px'},()=>draw())),h('div',{class:'row'},...field('s2','興趣（用「、」分開）','唱歌、跳舞、閱讀',{maxlength:40,style:'flex:1;min-width:220px'},()=>draw())),o,m);draw()},

 format(r){const O=['JSON','Protobuf'];judge(r,[{q:'網頁前端向伺服器取得公告，開發時想直接看懂內容',opts:O,a:0,why:'瀏覽器原生支援 JSON，也容易閱讀與除錯。'},{q:'公司內部服務之間，每秒交換大量固定格式的資料',opts:O,a:1,why:'體積小、編解碼快，並以定義檔約束格式。gRPC 預設就使用它。'},{q:'提供給許多不認識的開發者使用的公開 API',opts:O,a:0,why:'使用者不必先取得定義檔與工具就能開始。'},{q:'遊戲每秒傳送數十次的狀態更新，希望節省流量',opts:O,a:1,why:'更新頻繁且格式固定，適合精簡的二進位格式。'}])},

 pb(r){
  const t=h('div',{}),m=message();
  const draw=()=>{const name=val(r,'p1').trim(),hb=words(val(r,'p2')),age=ageOf(val(r,'p3'));if(age==null){t.replaceChildren();return m.say('年齡請輸入 0～999 的整數。','bad')}
   const P=pbParts(name,hb,age),all=P.flatMap(x=>x[0]);t.replaceChildren(h('b',{},'送出的位元組（十六進位）'),h('pre',{class:'term'},hex(all)||'（沒有資料）'),table(['位元組','種類','意思'],P.length?P.map(x=>[hex(x[0]),x[1],x[2]]):[['—','','']]));
   m.say(!name||!hb.length||!age?'空字串、空清單與 0 都是<b>預設值</b>，不會送出。接收端找不到欄位，就自動填入預設值。':'裡面沒有「姓名」「年齡」這些字，只有<b>欄位編號</b>。清單中的每個興趣，都重複使用同一個標籤。試試把年齡改成 0 或 300。',!name||!hb.length||!age?'good':'')};
  r.append(h('pre',{class:'term'},'message Student {\n  string name = 1;\n  repeated string hobby = 2;\n  int32 age = 3;\n}'),h('div',{class:'row'},...field('p1','姓名','Amy',{maxlength:12,style:'width:130px'},()=>draw()),...field('p3','年齡','18',{maxlength:3,inputmode:'numeric',style:'width:80px'},()=>draw())),h('div',{class:'row'},...field('p2','興趣','sing、read',{maxlength:24,style:'flex:1;min-width:180px'},()=>draw())),t,m);draw()},

 varint(r){
  const i=h('input',{id:'vi',value:'300',inputmode:'numeric',maxlength:9,style:'width:140px',oninput:()=>draw()}),t=h('div',{}),m=message();
  const draw=()=>{if(!/^\d{1,9}$/.test(i.value.trim())){t.replaceChildren();return m.say('請輸入 0～999999999 的整數。','bad')}const n=+i.value,b=varint(n);
   t.replaceChildren(table(['順序','開頭位元','7 位元內容','位元組'],b.map((x,k)=>[`第 ${k+1} 個`,x>127?'1（還有）':'0（結束）',(x%128).toString(2).padStart(7,'0'),hex([x])])));
   m.say(`${n} 只用 <b>${b.length}</b> 個位元組。還原：${b.map((x,k)=>`${x%128}${k?` × ${(128**k).toLocaleString()}`:''}`).join(' + ')} = <b>${n}</b>。`,'good')};
  r.append(h('div',{class:'row'},h('label',{for:'vi'},'整數'),i,[1,127,128,300,1000000].map(x=>btn(String(x),()=>{i.value=x;draw()}))),t,m);draw()},

 cdn(r){
  const n=net(700,260,{p:[90,130,'使用者'],d:[350,55,'調度 DNS','挑選節點','#b45309'],c:[350,205,'CDN 節點','沒有快取','#6d28d9'],o:[610,205,'源站','原始檔案','#15803d']},[['p','d'],['p','c'],['c','o']],'使用者、CDN 的 DNS、CDN 節點與源站');
  const D={p:[[[['p','d'],'查詢']],[[['d','p'],'節點 IP',G]]],m:'圖片網域以 <b>CNAME</b> 指向 CDN 的網域，由 CDN 的 DNS 挑選合適的節點。考量的不只距離，也包括節點負載。'},Q={p:[[[['p','c'],'請求']]],m:'瀏覽器向該節點請求圖片。'};
  stepper(r,n,[{n:'第一次請求',intro:'節點上還沒有這張圖片。',init:{c:'沒有快取'},steps:[D,Q,{p:[[[['c','o'],'回源',R]],[[['o','c'],'圖片',G]]],s:{c:'已快取'},m:'節點沒有圖片，必須向源站取得，稱為<b>回源</b>，同時存下一份。'},{p:[[[['c','p'],'MISS',Y]]],m:'圖片送達。回應標頭常標示 <b>MISS</b>，這次比直接連源站多繞了一段。',k:'bad'}]},
  {n:'再次請求',intro:'節點已經存有這張圖片。',init:{c:'已快取'},steps:[D,Q,{p:[[[['c','p'],'HIT',G]]],k:'good',m:'節點直接回覆，標示 <b>HIT</b>。不必到源站，速度快，也減輕源站負擔。'}]},
  {n:'快取過期',intro:'節點存有圖片，但已超過保存期限。',init:{c:'已過期'},steps:[Q,{p:[[[['c','o'],'有改嗎？']],[[['o','c'],'304',G]]],s:{c:'已快取'},m:'節點向源站確認。內容沒有改變時，源站回 <b>304</b>，不必重傳整張圖片。'},{p:[[[['c','p'],'圖片',G]]],k:'good',m:'節點更新期限，把現有的圖片送給使用者。'}]}])},

 hitrate(r){
  let near=0;const C=30,d=h('input',{type:'range',id:'hr',min:0,max:100,step:5,value:80,oninput:()=>draw()}),l=h('label',{for:'hr'}),t=h('div',{}),m=message();
  const draw=()=>{const H=+d.value,O=near?5:200,X=C+O+10,avg=Math.round((H*C+(100-H)*X)/100);l.textContent=`命中率 ${H}%`;t.replaceChildren(table(['路徑','時間（毫秒）'],[['直接連源站',String(O)],['CDN 命中',String(C)],['CDN 未命中（回源）',`${C} + ${O} + 10 = ${X}`],['CDN 平均',String(avg)]]));
   m.say(avg<O?`平均 <b>${avg}</b> 毫秒，比直接連源站快。命中率越高，效果越好。`:near?`源站就在旁邊，只要 ${O} 毫秒。繞到 CDN 反而比較慢，<b>內部網路通常不需要 CDN</b>。`:`平均 <b>${avg}</b> 毫秒，沒有比直接連源站快。檔案很少重複使用時，大多要回源，<b>CDN 反而多繞一段</b>。`,avg<O?'good':'bad')};
  r.append(toggles(['源站在國外','源站在同一個內部網路'],i=>{near=i;draw()}),h('div',{class:'row'},l,d),t,m,h('p',{html:'<small>時間是方便比較的假設值，不是實測結果。</small>'}));draw()},

 cdnfit(r){const O=['適合','不適合'];judge(r,[{q:'全校都會觀看的課程影片',opts:O,a:0,why:'檔案大、重複觀看多，命中率高。'},{q:'登入後才看得到的個人成績頁面',opts:O,a:1,why:'每個人的內容都不同。若誤設快取，別人可能看到你的成績。'},{q:'網站的標誌與樣式檔',opts:O,a:0,why:'內容很少改變，每一頁都會用到。'},{q:'內部網路中，只會下載一次的報表',opts:O,a:1,why:'離源站很近，又不會重複使用。'}])},

 design(r){judge(r,[{q:'數萬名玩家同時連線，伺服器如何管理？',opts:['每位玩家一個執行緒','epoll 等 I/O 多工','每位玩家一台主機'],a:1,why:'少量執行緒就能管理大量連線，只處理有資料的部分。'},{q:'多個執行緒要把訊息寫進同一條 TCP 連線',opts:['直接同時寫','放進佇列，由一個執行緒寫','改用更大的 MTU'],a:1,why:'避免不同訊息的片段交錯。'},{q:'角色位置每秒更新數十次',opts:['UDP，過時就略過','TCP，全部依序補齊','DNS 查詢'],a:0,why:'避免隊頭阻塞造成卡頓。'},{q:'頻繁傳送的戰鬥資料，要選哪種格式？',opts:['XML','Protobuf 等二進位格式','純文字表格'],a:1,why:'體積小、編解碼快。'},{q:'全球玩家下載更新檔，怎樣減輕源站負擔？',opts:['QoS 標記','CDN','Unix domain socket'],a:1,why:'大家下載相同的檔案，命中率高，又能就近取得。'},{q:'家人在下載大檔案，害你的遊戲延遲變高，可在家用路由器設定？',opts:['QoS','CNAME','varint'],a:0,why:'讓遊戲封包優先送出，下載稍微讓步。'}])}
});
