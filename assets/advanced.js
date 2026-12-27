'use strict';
/* 進階篇（單元 7～12）的互動模擬。共用工具在 app.js。 */
const btn=(t,f,c='')=>h('button',{type:'button',class:c,onclick:f},t);

/* 判斷題：cases [{q, rows?, opts, a, why}] */
function judge(r,cases){
  let i=0,s=0;const q=h('h3',{}),t=h('div',{}),o=h('div',{class:'row'}),m=message(),nx=btn('下一題',()=>{i=(i+1)%cases.length;if(!i)s=0;show()},'pri');
  const show=()=>{const c=cases[i];q.innerHTML=`第 ${i+1} / ${cases.length} 題：${c.q}`;t.replaceChildren(...(c.rows?[table(c.rows[0],c.rows[1])]:[]));nx.disabled=true;nx.textContent=i===cases.length-1?'再玩一次':'下一題';
    const bs=c.opts.map((x,k)=>btn(x,()=>{bs.forEach(b=>b.disabled=true);bs[c.a].classList.add('right');if(k===c.a)s++;else bs[k].classList.add('wrong');nx.disabled=false;m.say(c.why+(i===cases.length-1?`　<b>完成！答對 ${s} / ${cases.length} 題。</b>`:''),k===c.a?'good':'bad')}));o.replaceChildren(...bs);m.say('選出最合理的答案。')};
  r.append(q,t,o,m,nx);show()}

/* 逐步播放：modes [{n 名稱, intro, init:{節點:副標}, steps:[{p:[[同時飛行...],...], m, s:{節點:副標}, k:'good|bad'}]}] */
function stepper(r,n,modes){
  let k=0,i=0;const m=message(),b=btn('',()=>run(r,async()=>{
    if(i===modes[k].steps.length)return reset();
    const s=modes[k].steps[i];for(const g of s.p||[])await Promise.all(g.map(f=>n.fly(...f)));
    for(const x in s.s||{})n.sub(x,s.s[x]);m.say(`<b>${i+1}.</b> ${s.m}`,s.k||'');i++}).then(label),'pri');
  const label=()=>b.textContent=i===modes[k].steps.length?'重新播放':`第 ${i+1} 步`;
  const reset=()=>{i=0;const o=modes[k].init||{};for(const x in o)n.sub(x,o[x]);m.say(modes[k].intro);label()};
  if(modes.length>1)r.append(toggles(modes.map(x=>x.n),x=>{k=x;reset()}));
  r.append(n.svg,h('div',{class:'row'},b),m);reset()}
const G='#4ade80',R='#f87171',Y='#f59e0b',B='#60a5fa';
const slots=(items,cap)=>h('div',{class:'slots'},Array.from({length:cap},(_,i)=>h('span',{class:items[i]?'on '+(items[i].c||''):''},items[i]?items[i].t:'空')));

window.SIM_EXT={
 demux(r){
  const T=[['連線','用戶端 IP','用戶端埠號'],[['A','203.0.113.5','50001'],['B','203.0.113.5','50002'],['C','198.51.100.7','50001']]],O=['連線 A','連線 B','連線 C','監聽中的 socket（新連線）'];
  const c=(ip,a,why)=>({q:`收到來自 <span class="mono">${ip}</span> 的封包，要交給誰？（目的都是 192.0.2.10:443）`,rows:T,opts:O,a,why});
  judge(r,[c('203.0.113.5:50002',1,'用戶端 IP 與 A 相同，但埠號是 50002，所以是連線 B。'),c('198.51.100.7:50001',2,'埠號與 A 相同，但用戶端 IP 不同，所以是連線 C。'),c('203.0.113.5:50001（ACK）',0,'四項資訊都與連線 A 相符。'),c('198.51.100.7:50009（SYN）',3,'沒有任何連線符合，又是 SYN，由監聽中的 socket 處理新連線。')])},

 queue(r){
  let syn,acc,id,ck,on=false;const C=3,m=message(),d=h('div',{class:'layers'});
  const draw=()=>d.replaceChildren(h('div',{class:'layer',style:'border-color:var(--ifc)'},h('b',{},`半連線佇列 ${syn.length}/${C}`),slots(syn,C)),h('div',{class:'layer',style:'border-color:var(--net)'},h('b',{},`全連線佇列 ${acc.length}/${C}`),slots(acc,C)));
  const act=f=>()=>{f();draw()};
  const reset=act(()=>{syn=[];acc=[];ck=[];id=1;m.say('先讓一位用戶端送出 SYN，再完成握手，最後由程式 accept()。')});
  const tg=btn('SYN cookies：關',()=>{on=!on;tg.setAttribute('aria-pressed',String(on));tg.textContent='SYN cookies：'+(on?'開':'關');m.say(on?'半連線佇列滿了以後，伺服器會把驗證資訊算進 SYN+ACK 的序號，不必占用佇列。':'已關閉 SYN cookies。')});tg.setAttribute('aria-pressed','false');
  r.append(h('div',{class:'row'},btn('用戶端送 SYN',act(()=>{const x={t:'用戶端 '+id};if(syn.length<C){syn.push(x);id++;m.say(`${x.t} 進入<b>半連線佇列</b>（SYN_RCVD），伺服器回覆 SYN+ACK。`)}else if(on){ck.push(x);id++;m.say(`佇列已滿，但 SYN cookies 開啟：${x.t} 仍收到 SYN+ACK，不占佇列。請按「用戶端回 ACK」。`,'good')}else m.say('半連線佇列已滿，新的 SYN 被丟棄，<b>正常用戶也連不進來</b>。','bad')}),'pri'),
   btn('用戶端回 ACK',act(()=>{const i=syn.findIndex(x=>!x.c),x=i>=0?syn[i]:ck[0];if(!x)return m.say(syn.length?'佇列裡都是偽造的連線，它們永遠不會回 ACK。':'目前沒有等待完成握手的用戶端。','bad');if(acc.length>=C)return m.say('<b>全連線佇列已滿</b>，預設會丟棄這個 ACK。應用程式要快點 accept()。','bad');i>=0?syn.splice(i,1):ck.shift();acc.push(x);m.say(`三次握手完成！${x.t} 移到<b>全連線佇列</b>（ESTABLISHED）。注意：程式還沒有呼叫 accept()。`,'good')}),'pri'),
   btn('程式 accept()',act(()=>{const x=acc.shift();m.say(x?`accept() 取走 ${x.t} 的連線。它只負責「取出」，不參與握手。`:'全連線佇列是空的，阻塞模式的 accept() 會一直等待。',x?'good':'')}),'pri')),
   h('div',{class:'row'},btn('模擬大量偽造 SYN',act(()=>{while(syn.length<C)syn.push({t:'偽造',c:'fake'});m.say('偽造的來源不會回 ACK，半連線佇列被占滿，這就是 <b>SYN Flood</b>。再讓正常用戶端送 SYN 試試。','bad')})),tg,btn('重設',reset)),d,m);reset()},

 wave(r){
  const n=net(700,130,{c:[110,65,'用戶端','ESTABLISHED','#1e3a8a',190],s:[590,65,'伺服器','ESTABLISHED','#15803d',190]},[['c','s']],'用戶端與伺服器關閉連線'),I={c:'ESTABLISHED',s:'ESTABLISHED'};
  const a={p:[[[['c','s'],'FIN']]],s:{c:'FIN_WAIT_1',s:'CLOSE_WAIT'},m:'用戶端呼叫 close()，送出 <b>FIN</b>：「我不再傳資料了。」'},b={p:[[[['s','c'],'ACK',G]]],s:{c:'FIN_WAIT_2'},m:'伺服器核心自動回 <b>ACK</b>。此時伺服器仍可能有資料尚未處理完。'};
  stepper(r,n,[{n:'正常關閉',intro:'兩端都在 ESTABLISHED，由用戶端主動關閉。',init:I,steps:[a,b,{p:[[[['s','c'],'FIN',G]]],s:{s:'LAST_ACK',c:'TIME_WAIT'},m:'伺服器程式也呼叫 close()，送出自己的 <b>FIN</b>。'},{p:[[[['c','s'],'ACK']]],s:{s:'CLOSED'},m:'用戶端回最後一個 <b>ACK</b>，伺服器關閉完成。'},{s:{c:'CLOSED'},k:'good',m:'用戶端在 TIME_WAIT 等待 <b>2MSL</b>，確保最後的 ACK 若遺失還能重送，也避免舊封包干擾新連線。'}]},
  {n:'伺服器忘了 close()',intro:'伺服器程式有錯，收到 FIN 後沒有呼叫 close()。',init:I,steps:[a,b,{s:{},k:'bad',m:'伺服器一直停在 <b>CLOSE_WAIT</b>。看到大量 CLOSE_WAIT，要檢查<b>這一台</b>的程式為何沒有關閉連線。'},{s:{c:'CLOSED'},k:'bad',m:'用戶端在 FIN_WAIT_2 等不到 FIN。若是以 close() 關閉，Linux 預設約 60 秒後放棄；伺服器的資源仍沒有釋放。'}]}])},

 connfail(r){
  const n=net(700,130,{a:[90,65,'你的電腦'],r:[350,65,'路由器',null,'#374151'],b:[610,65,'目的主機',null,'#15803d']},[['a','r'],['r','b']],'電腦經路由器連到目的主機');
  stepper(r,n,[{n:'同網段，IP 不存在',intro:'連到 192.168.1.77，但沒有設備使用這個 IP。',steps:[{p:[[[['a','r'],'ARP？',Y,.6]]],m:'目的在同網段，要先用 ARP 查 MAC，但沒有人回答。',k:'bad'},{p:[[[['a','r'],'ARP？',Y,.6]]],m:'沒有 MAC 就無法組成訊框，所以<b>只看得到 ARP 詢問，看不到 SYN</b>。',k:'bad'}]},
  {n:'外部網路，IP 不存在',intro:'連到一個沒有主機使用的外部 IP。',steps:[{p:[[[['a','r'],'SYN']]],m:'ARP 查的是閘道，查得到，所以 SYN 可以送出去。'},{p:[[[['a','r','b'],'SYN',Y,.5]]],m:'封包在途中找不到目的地，沒有回覆。TCP 一再<b>重傳 SYN</b>，間隔逐漸拉長，最後逾時。',k:'bad'}]},
  {n:'埠號沒有服務',intro:'主機存在，但該埠號沒有程式在監聽。',steps:[{p:[[[['a','r','b'],'SYN']]],m:'SYN 順利抵達目的主機。'},{p:[[[['b','r','a'],'RST',R]]],m:'核心找不到對應的 socket，回覆 <b>RST</b>。程式馬上看到「連線被拒」（Connection refused）。',k:'bad'}]},
  {n:'防火牆丟棄',intro:'主機存在，但防火牆默默丟棄這個埠號的封包。',steps:[{p:[[[['a','r','b'],'SYN',Y,.75]]],m:'SYN 在主機的 TCP 處理之前就被丟棄。'},{p:[[[['a','r','b'],'SYN',Y,.75]]],m:'沒有 RST，也沒有 SYN+ACK，只看到 <b>SYN 重傳</b>。現象與「外部 IP 不存在」相同。有些防火牆則會設定成主動拒絕。',k:'bad'}]}])},

 guess(r){
  const O=['同網段沒有這個 IP','埠號沒有服務','封包被丟棄或目的不存在','對方已關閉連線'];const H=['時間（秒）','封包'];
  judge(r,[{q:'從封包推測原因',rows:[H,[['0.000','ARP：誰是 192.168.1.77？'],['1.000','ARP：誰是 192.168.1.77？'],['2.000','ARP：誰是 192.168.1.77？']]],opts:O,a:0,why:'只有 ARP、沒有 SYN，代表連目的 MAC 都查不到。'},{q:'從封包推測原因',rows:[H,[['0.000','→ SYN'],['0.008','← RST, ACK']]],opts:O,a:1,why:'主機很快回 RST，表示主機有回應，但該埠號沒有服務。'},{q:'從封包推測原因',rows:[H,[['0.000','→ SYN'],['1.000','→ SYN（重傳）'],['3.000','→ SYN（重傳）']]],opts:O,a:2,why:'完全沒有回應。可能是防火牆丟棄、路徑故障，或目的不存在，要再查證。'},{q:'連線已建立一段時間',rows:[H,[['9.000','← FIN, ACK'],['9.001','→ ACK'],['9.500','→ 資料'],['9.508','← RST']]],opts:O,a:3,why:'對方已用 close() 關閉收發，我們仍送資料，所以收到 RST。程式會看到「Connection reset by peer」或「Broken pipe」。'}])},

 buffer(r){
  const S=6,V=4;let s,v,id;const m=message(),d=h('div',{class:'layers'});
  const draw=()=>d.replaceChildren(h('div',{class:'layer',style:'border-color:var(--tr)'},h('b',{},`傳送緩衝區 ${s.length}/${S}`),slots(s,S)),h('div',{class:'layer',style:'border-color:var(--net)'},h('b',{},`對方接收緩衝區 ${v.length}/${V}`),slots(v,V)),h('p',{html:`對方通告的接收視窗：<b>${V-v.length}</b>`}));
  const act=f=>()=>{f();draw()},reset=act(()=>{s=[];v=[];id=1;m.say('先按 send()，觀察資料是否立刻到達對方。')});
  r.append(h('div',{class:'row'},btn('程式 send() 2 塊',act(()=>{if(s.length+2>S)return m.say('傳送緩衝區空間不足。<b>阻塞</b>模式會停下來等；<b>非阻塞</b>模式會立刻回傳 EAGAIN（稍後再試）。','bad');s.push({t:id++},{t:id++});m.say('send() 成功，但資料只是<b>複製到本機的傳送緩衝區</b>，還沒有到達對方。')}),'pri'),btn('TCP 送出',act(()=>{const w=V-v.length;if(!s.length)return m.say('傳送緩衝區是空的，沒有資料要送。');if(!w)return m.say('接收視窗是 <b>0</b>，傳送端必須暫停，只會定期試探視窗是否恢復。','bad');const x=s.splice(0,w);v.push(...x);m.say(`視窗是 ${w}，最多送 ${w} 塊；本次送出 ${x.length} 塊，並收到確認。`,'good')}),'pri'),btn('對方程式 recv() 2 塊',act(()=>{const x=v.splice(0,2);m.say(x.length?`對方程式取走 ${x.length} 塊，接收視窗變大了。`:'接收緩衝區是空的。阻塞模式會等到有資料為止。',x.length?'good':'')}),'pri'),btn('重設',reset)),d,m);reset()},

 sticky(r){
  let f=0;const i=h('input',{id:'st',value:'早安、吃飽了嗎、下課見',maxlength:40,style:'flex:1;min-width:240px'}),out=h('div',{}),m=message(),N=['沒有邊界','用 | 分隔','開頭標示長度'];
  const msgs=()=>i.value.split('、').filter(Boolean),bad='沒有邊界';
  const go=()=>{const a=msgs();if(!a.length){out.replaceChildren();return m.say('請至少輸入一則訊息。','bad')}
   const enc=[a.join(''),a.map(x=>x+'|').join(''),a.map(x=>[...x].length+':'+x).join('')][f],ch=[...enc],seg=[];let p=0;while(p<ch.length){const l=2+Math.floor(Math.random()*4);seg.push(ch.slice(p,p+l).join(''));p+=l}
   let res=[];if(f===0)res=seg;else if(f===1)res=enc.split('|').slice(0,-1);else{let q=0;while(q<ch.length){let j=q;while(ch[j]!==':')j++;const L=+ch.slice(q,j).join('');res.push(ch.slice(j+1,j+1+L).join(''));q=j+1+L}}
   const chips=x=>h('div',{class:'row'},x.map(t=>h('span',{class:'chip'},t)));out.replaceChildren(h('b',{},'每次讀到的資料（切點每次都可能不同）'),chips(seg),h('b',{},'程式還原出的訊息'),chips(res));
   const ok=res.length===a.length&&res.every((x,k)=>x===a[k]);m.say(ok?`正確還原 ${a.length} 則訊息。`+(f===1?'試試在某則訊息裡輸入 <b>|</b>，會發生什麼事？':'即使訊息裡有特殊符號也不受影響。'):f===0?'程式把每次讀到的內容當成一則訊息，結果有的黏在一起、有的被切斷。':'訊息內容剛好含有分隔符號，被誤切了。實務上要跳脫特殊字元，或改用長度標示。',ok?'good':'bad')};
  r.append(h('div',{class:'row'},h('label',{for:'st'},'訊息（用「、」分開）'),i),toggles(N,x=>{f=x;go()}),h('div',{class:'row'},btn('再傳送一次',go,'pri')),out,m);go()},

 segment(r){
  let u=0;const d=h('input',{type:'range',id:'sg',min:500,max:8000,step:100,value:4000,oninput:()=>draw()}),l=h('label',{for:'sg'}),mt=h('select',{id:'mt',onchange:()=>draw()},[1500,1400,576].map(x=>h('option',{value:x},String(x)))),bar=h('div',{class:'pdu'}),t=h('div',{}),m=message();
  const draw=()=>{const D=+d.value,M=+mt.value,unit=u?Math.floor((M-20)/8)*8:M-40,tot=u?D+8:D,n=Math.ceil(tot/unit),last=tot-unit*(n-1);l.textContent=`資料 ${D} 位元組`;
   bar.replaceChildren(...Array.from({length:n},(_,i)=>h('span',{style:`flex:${i===n-1?last:unit};background:var(${u?'--net':'--tr'})`},n>8?String(i+1):String(i===n-1?last:unit))));
   t.replaceChildren(table(['項目','結果'],u?[['誰來切','IP 層分片（UDP 不分段）'],['每片最多',`${unit} 位元組（MTU ${M} − IP 標頭 20，取 8 的倍數）`],['片數',`${n}（含 UDP 標頭 8 位元組）`]]:[['誰來切','TCP 分段'],['MSS',`${M} − IP 標頭 20 − TCP 標頭 20 = ${unit} 位元組`],['段數',String(n)]]));
   m.say(n===1?'資料放得進一個封包，不需要切割。':u?`其中 1 片遺失，整個資料包就無法重組。若應用程式要重傳，得重送全部 <b>${D}</b> 位元組。`:`其中 1 段遺失，只需重傳那一段，最多 <b>${unit}</b> 位元組。`,n===1?'':u?'bad':'good')};
  r.append(toggles(['TCP','UDP'],x=>{u=x;draw()}),h('div',{class:'row'},l,d,h('label',{for:'mt'},'MTU'),mt),bar,t,m);draw()},

 pmtu(r){
  const n=net(700,130,{a:[75,65,'電腦','1500','#1e3a8a',104],x:[258,65,'R1','1500','#374151',104],y:[442,65,'R2','1400','#b45309',104],b:[625,65,'主機','1500','#15803d',104]},[['a','x'],['x','y'],['y','b']],'電腦經兩台路由器到主機，R2 出口的 MTU 較小');
  const s={p:[[[['a','x','y'],'1500',Y]]],m:'電腦送出 1500 位元組的封包，標記 <b>DF=1</b>（不可分片）。R2 的下一段 MTU 只有 1400，封包過不去。',k:'bad'};
  stepper(r,n,[{n:'路徑 MTU 發現',intro:'方塊下方的數字是 MTU。R2 往主機的那一段比較小。',steps:[s,{p:[[[['y','x','a'],'ICMP',R]]],m:'R2 丟棄封包，以 ICMP 回報「需要分片，MTU 是 1400」。'},{p:[[[['a','x','y','b'],'1400',G]]],m:'電腦調整大小後重送，順利抵達，途中不需要分片。',k:'good'}]},{n:'允許分片（DF=0）',intro:'IPv4 封包未設定 DF，路由器可以分片。',steps:[{p:[[[['a','x','y'],'1500']]],m:'封包到達 R2。'},{p:[[[['y','b'],'片 1',B]],[[['y','b'],'片 2',B]]],m:'R2 切成兩片，由<b>目的主機</b>重組。任何一片遺失，整個封包就作廢。IPv6 不允許路由器分片。'}]},{n:'ICMP 被擋掉',intro:'途中的防火牆把 ICMP 全部丟棄。',steps:[s,{p:[[[['y','x','a'],'ICMP',R,.5]]],m:'回報被擋掉，電腦不知道要縮小封包，大封包一再消失。這稱為<b>路徑 MTU 黑洞</b>：小封包會通，大封包卡住。',k:'bad'}]}])},

 dhcpflow(r){
  const n=net(700,260,{c:[120,130,'新電腦','沒有 IP','#1e3a8a',180],a:[570,60,'DHCP A','.50 可用','#15803d',150],b:[570,200,'DHCP B','.80 可用','#6d28d9',150]},[['c','a'],['c','b']],'新電腦與兩台 DHCP 伺服器');
  const D={p:[[[['c','a'],'Discover'],[['c','b'],'Discover']]],m:'<b>Discover</b>：電腦還不知道伺服器在哪裡，所以<b>廣播</b>詢問。'},O={p:[[[['a','c'],'Offer',G]],[[['b','c'],'Offer',G]]],m:'<b>Offer</b>：兩台都提出可用的 IP，並附上遮罩、閘道與 DNS。'},Q={p:[[[['c','a'],'Request'],[['c','b'],'Request']]],m:'<b>Request</b>：電腦選擇 A 的 .50，並以廣播告知，B 就知道自己沒被選上。'},I={c:'沒有 IP'};
  stepper(r,n,[{n:'第一次連線',intro:'電腦剛接上網路，還沒有 IP。',init:I,steps:[D,O,Q,{p:[[[['a','c'],'ACK',G]]],s:{c:'192.168.1.50'},k:'good',m:'<b>ACK</b>：A 確認租用，電腦取得設定。許多系統還會發送 ARP，檢查是否有人使用相同的 IP。'}]},{n:'短時間內重新連線',intro:'電腦記得上次租用的 .50，且租約尚未到期。',init:I,steps:[{...Q,m:'電腦直接以 <b>Request</b> 要求沿用 .50，省略 Discover 與 Offer。'},{p:[[[['a','c'],'ACK',G]]],s:{c:'192.168.1.50'},k:'good',m:'A 同意，兩步就完成。'}]},{n:'位址不能用了',intro:'電腦想沿用舊位址，但它已不適用於這個網路。',init:I,steps:[{...Q,m:'電腦以 <b>Request</b> 要求沿用舊位址。'},{p:[[[['a','c'],'NAK',R]]],k:'bad',m:'伺服器回 <b>NAK</b> 拒絕，電腦必須從 Discover 重新開始。'}]}])},

 dnstree(r){
  const n=net(700,360,{p:[85,180,'電腦','快取：0','#1e3a8a',130],r:[320,180,'遞迴 DNS','快取：0','#374151',130],a:[590,55,'根伺服器',null,'#6d28d9',150],t:[590,180,'頂級域',null,'#b45309',150],u:[590,305,'權威 DNS',null,'#15803d',150]},[['p','r'],['r','a'],['r','t'],['r','u']],'電腦、遞迴 DNS、根、頂級域與權威伺服器'),m=message();
  let L,Z,H;const cnt=()=>{n.sub('p','快取：'+L.size);n.sub('r','快取：'+(Z.size+H.size))};
  const q=name=>run(r,async()=>{const p=name.split('.'),tld=p.at(-1),dom=p.slice(-2).join('.');let c=0;if(L.has(name))return m.say(`<b>${name}</b> 在電腦的快取裡，不必送出任何查詢。`,'good');m.say('查詢中……');await n.fly(['p','r'],'查詢');const go=async(x,t)=>{c++;await n.fly(['r',x],'問？');await n.fly([x,'r'],t,G)};
   if(!H.has(name)){if(!Z.has(dom)){if(!Z.has(tld)){await go('a','.'+tld);Z.add(tld)}await go('t',p.at(-2));Z.add(dom)}await go('u','IP');H.add(name)}
   await n.fly(['r','p'],'IP',G);L.add(name);cnt();m.say(`電腦只問了 1 次（<b>遞迴查詢</b>）；遞迴 DNS 對外問了 <b>${c}</b> 次（<b>迭代查詢</b>）。`+(c===3?'第一次查詢，從根開始逐層詢問。再查同網域的其他名稱試試。':c===2?'已知道 .'+tld+' 由誰負責，不必再問根。':c===1?'已知道 '+dom+' 由誰負責，直接問權威 DNS。':'遞迴 DNS 有快取，直接回答。'),'good')});
  const reset=()=>{L=new Set;Z=new Set;H=new Set;cnt();m.say('所有快取都是空的。依序查詢，看看次數如何減少。')};
  r.append(h('div',{class:'row'},['www.example.com','mail.example.com','www.example2.com','www.example.net'].map(x=>btn(x,()=>q(x),'pri'))),n.svg,m,h('div',{class:'row'},btn('只清除電腦的快取',()=>{L.clear();cnt();m.say('電腦的快取已清空，遞迴 DNS 仍有紀錄。再查一次看看。')}),btn('清除全部快取',reset)));reset()},

 url(r){
  const i=h('input',{id:'ur',class:'mono',style:'flex:1;min-width:220px',value:'https://www.example.com:8443/lessons/http.html?page=2#top',oninput:()=>draw(),spellcheck:'false'}),t=h('div',{}),m=message();
  const draw=()=>{let u;try{u=new URL(i.value.trim());if(!/^https?:$/.test(u.protocol))throw 0}catch{t.replaceChildren();return m.say('請輸入以 http:// 或 https:// 開頭的完整網址。','bad')}
   const df=u.protocol==='https:'?'443':'80';t.replaceChildren(table(['部分','內容','用途'],[['協定',u.protocol.slice(0,-1),'決定是否加密與預設埠號'],['主機',u.hostname,'交給 DNS 查 IP'],['埠號',u.port||`${df}（預設，可省略）`,'找到主機上的服務'],['路徑',u.pathname,'要取得的資源'],['查詢參數',u.search||'（沒有）','附加條件'],['片段',u.hash||'（沒有）','瀏覽器自己使用，不會送給伺服器']]));m.say(`瀏覽器送出的請求第一行：<span class="mono"></span>`);m.querySelector('span').textContent=`GET ${u.pathname}${u.search} HTTP/1.1`};
  r.append(h('div',{class:'row'},h('label',{for:'ur'},'網址'),i),t,m);draw()},

 status(r){judge(r,[{q:'網頁順利顯示',opts:['200','302','404'],a:0,why:'200 OK：請求成功。'},{q:'影片只載入目前要看的一段',opts:['200','206','500'],a:1,why:'206 Partial Content：只回傳部分內容，影片拖曳與續傳都會用到。'},{q:'舊網址自動跳到新網址',opts:['206','302','403'],a:1,why:'3xx 是重新導向，瀏覽器會依 Location 標頭前往新網址。'},{q:'網址打錯，找不到頁面',opts:['404','502','301'],a:0,why:'404 Not Found：伺服器有回應，但沒有這個資源。'},{q:'網址正確，但這個網址只接受 POST，你卻用了 GET',opts:['404','405','504'],a:1,why:'標準的回應是 405 Method Not Allowed；有些框架會回 404。'},{q:'程式執行時發生未處理的錯誤',opts:['400','404','500'],a:2,why:'500 Internal Server Error：伺服器端的程式出錯。'}])},

 gateway5(r){
  const n=net(700,130,{c:[90,65,'瀏覽器'],g:[350,65,'閘道',null,'#6d28d9'],s:[610,65,'應用程式',null,'#15803d']},[['c','g'],['g','s']],'瀏覽器經閘道連到應用程式');const q={p:[[[['c','g','s'],'請求']]],m:'瀏覽器把請求交給閘道（例如 Nginx），閘道再轉給應用程式。這是<b>兩條</b>不同的連線。'};
  stepper(r,n,[{n:'正常',intro:'應用程式正常運作。',steps:[q,{p:[[[['s','g','c'],'200',G]]],k:'good',m:'應用程式回覆，閘道轉交給瀏覽器。'}]},{n:'應用程式當掉',intro:'應用程式的行程已結束，埠號沒有人監聽。',steps:[q,{p:[[[['s','g'],'RST',R]]],m:'主機的核心回 <b>RST</b>，閘道得不到有效的回應。',k:'bad'},{p:[[[['g','c'],'502',R]]],m:'<b>502 Bad Gateway</b> 由<b>閘道</b>產生，所以應用程式的紀錄裡可能找不到，要查閘道的紀錄。',k:'bad'}]},{n:'處理太久',intro:'應用程式還在跑，但超過閘道願意等待的時間。',steps:[q,{p:[[[['g','c'],'504',R]]],m:'閘道等到逾時，回 <b>504 Gateway Timeout</b>。先找出為何變慢，再考慮調整逾時設定。',k:'bad'}]},{n:'用戶端先放棄',intro:'用戶端設定的等待時間比閘道短。',steps:[q,{p:[[[['c','g'],'FIN',R]]],m:'用戶端先中斷連線。Nginx 會在紀錄中寫下 <b>499</b>；這是 Nginx 自訂的代碼，用戶端看不到。',k:'bad'}]}])},

 push(r){
  const d=h('input',{type:'range',id:'pu',min:1,max:60,value:41,oninput:()=>draw()}),l=h('label',{for:'pu'}),o=h('div',{}),m=message();
  const line=(name,ticks,t,end)=>h('div',{},h('b',{},name),h('div',{class:'time'},ticks.map(x=>h('i',{style:`left:${x/64*100}%`})),h('em',{style:`left:${t/64*100}%`}),h('u',{style:`left:${end/64*100}%`})));
  const draw=()=>{const t=+d.value;l.textContent=`第 ${t} 秒有新訊息`;const ps=[];for(let x=2;x<t;x+=2)ps.push(x);const e=Math.ceil(t/2)*2;ps.push(e);const lp=[];for(let x=0;x<t;x+=30)lp.push(x);
   o.replaceChildren(line('短輪詢（每 2 秒問一次）',ps,t,e),line('長輪詢（最多等 30 秒）',lp,t,t),line('WebSocket（保持連線）',[0],t,t),h('p',{html:'<small>藍線：用戶端送出請求　橘線：新訊息產生　綠線：用戶端收到</small>'}),table(['方式','請求次數','延遲'],[['短輪詢',String(ps.length),`${e-t} 秒`],['長輪詢',String(lp.length),'幾乎沒有'],['WebSocket','1（升級握手）','幾乎沒有']]));m.say(`短輪詢問了 ${ps.length} 次，其中 ${ps.length-1} 次白問。長輪詢減少次數；WebSocket 建立後，雙方都能主動傳送。`)};
  r.append(h('div',{class:'row'},l,d),o,m);draw()},

 choose(r){const O=['HTTP','RPC','WebSocket'];judge(r,[{q:'一般人用瀏覽器查詢學校公告',opts:O,a:0,why:'瀏覽器原生支援 HTTP，一問一答就足夠。'},{q:'網頁版多人對戰遊戲，怪物會主動攻擊玩家',opts:O,a:2,why:'伺服器需要頻繁主動推送，適合全雙工的 WebSocket。'},{q:'公司內部的訂單服務，大量呼叫庫存服務',opts:O,a:1,why:'內部服務常用 RPC：呼叫起來像本地函式，並可使用精簡的二進位格式。gRPC 底層就是 HTTP/2。'},{q:'線上聊天室即時顯示新訊息',opts:O,a:2,why:'雙方都可能隨時送出訊息，適合 WebSocket。'}])},

 rsa(r){
  const N=33,E=3,D=7,pw=(b,e)=>{let x=1;for(;e--;)x=x*b%N;return x},M=Array.from({length:31},(_,i)=>i+2).filter(x=>pw(x,E)!==x&&pw(pw(x,E),E)!==x);let c=null;const s=h('select',{id:'rs',onchange(){c=null;draw()}},M.map(x=>h('option',{value:x},String(x)))),m=message(),t=h('div',{});s.value='4';
  const draw=()=>{t.replaceChildren(table(['名稱','內容','誰知道'],[['公開金鑰','(3, 33)','所有人'],['私密金鑰','(7, 33)','只有收件人'],['密文',c==null?'（尚未加密）':String(c),'途中的人也看得到']]));if(c==null)m.say('選一個數字當作祕密，先用公開金鑰加密。')};
  const need=f=>()=>c==null?m.say('請先加密。','bad'):f();
  r.append(h('div',{class:'row'},h('label',{for:'rs'},'祕密數字'),s,btn('用公開金鑰加密',()=>{c=pw(+s.value,E);draw();m.say(`${s.value}<sup>3</sup> 除以 33 的餘數是 <b>${c}</b>，這就是密文。`)},'pri')),t,h('div',{class:'row'},btn('再用公開金鑰解密',need(()=>m.say(`${c}<sup>3</sup> 除以 33 餘 <b>${pw(c,E)}</b>，不是 ${s.value}。公開金鑰解不開自己加密的內容。`,'bad'))),btn('用私密金鑰解密',need(()=>m.say(`${c}<sup>7</sup> 除以 33 餘 <b>${pw(c,D)}</b>，還原成功！`,'good')))),m,h('p',{html:'<small>這是教學用的小數字，很容易被破解。實際的 RSA 使用 2048 位元以上的數，並搭配安全的填充方式。</small>'}));draw()},

 tls(r){
  const n=net(700,130,{c:[90,65,'瀏覽器'],x:[350,65,'途中節點',null,'#374151'],s:[610,65,'網站',null,'#15803d']},[['c','x'],['x','s']],'瀏覽器經途中節點連到網站');const H=(m)=>({p:[[[['c','x','s'],'Hello']]],m});
  stepper(r,n,[{n:'TLS 1.3（現行版本）',intro:'TCP 已連線，開始建立加密通道（簡化流程）。',steps:[H('<b>ClientHello</b>：瀏覽器送出支援的加密方式、隨機數，以及<b>臨時公開金鑰</b>。'),{p:[[[['s','x','c'],'憑證',G]]],m:'網站回覆自己的臨時公開金鑰、<b>憑證</b>與簽章。雙方各自算出相同的會話金鑰，金鑰本身不會在線路上傳送。'},{m:'瀏覽器用內建的 CA 公開金鑰驗證憑證，確認網域、有效期限與簽章，再送出 <b>Finished</b>。',p:[[[['c','x','s'],'Finished']]]},{p:[[[['c','x','s'],'🔒',B]],[[['s','x','c'],'🔒',B]]],k:'good',m:'改用速度較快的<b>對稱加密</b>傳送 HTTP。途中節點只看得到密文。'}]},{n:'TLS 1.2（RSA 交換）',intro:'較舊的作法，有助於理解兩種加密如何搭配。',steps:[H('瀏覽器送出<b>隨機數 1</b>與支援的加密方式。'),{p:[[[['s','x','c'],'憑證',G]]],m:'網站回覆<b>隨機數 2</b>與憑證，憑證內含網站的公開金鑰。'},{p:[[[['c','x','s'],'🔒',B]]],m:'瀏覽器產生 <b>pre-master secret</b>，用網站的公開金鑰加密後送出，只有網站的私密金鑰能解開。'},{p:[[[['c','x','s'],'Finished']],[[['s','x','c'],'Finished',G]]],k:'good',m:'雙方用這三個值算出相同的會話金鑰，互相驗證後改用對稱加密。TLS 1.3 已移除這種 RSA 金鑰交換。'}]},{n:'有人換掉公開金鑰',intro:'途中節點想冒充網站。',steps:[{p:[[[['c','x'],'Hello']]],m:'途中節點攔下連線。',k:'bad'},{p:[[[['x','c'],'假憑證',R]]],m:'它送出自己的公開金鑰，但拿不到受信任 CA 為該網域簽發的憑證。',k:'bad'},{m:'瀏覽器驗證失敗，顯示<b>憑證警告</b>並停止連線。遇到這種警告，不要按「繼續前往」。',k:'good'}]}])},

 sniff(r){
  let ssh=0;const a=h('pre',{class:'term'}),b=h('pre',{class:'term'}),m=message(),L=[];const hex=k=>Array.from({length:k},()=>Math.floor(Math.random()*256).toString(16).padStart(2,'0')).join(' ');
  const A=[['登入','login: student\npassword: demo1234','帳號與示範密碼'],['執行 ls','$ ls\ngrades.txt  notes.txt','指令與檔名'],['查看成績','$ cat grades.txt\n網路概論 95','檔案內容']];
  const draw=()=>{a.textContent=L.map(x=>x[0]).join('\n')||'（尚未操作）';b.textContent=L.map(x=>x[1]).join('\n')||'（尚未擷取到資料）'},reset=()=>{L.length=0;draw();m.say(ssh?'SSH 會先建立加密通道，再進行登入。':'Telnet 不加密。依序操作，看看途中的人看得到什麼。')};
  r.append(toggles(['Telnet','SSH'],i=>{ssh=i;reset()}),h('div',{class:'row'},A.map(x=>btn(x[0],()=>{L.push([x[1],ssh?hex(16):x[1]]);draw();m.say(ssh?'途中的人只看到密文，但仍知道通訊雙方的 IP、時間與大致資料量。':`${x[2]}<b>全都看得一清二楚</b>。`,ssh?'good':'bad')},'pri'))),h('b',{},'你的畫面'),a,h('b',{},'途中的人擷取到的內容'),b,m,h('p',{html:'<small>帳號與密碼都是虛構的示範資料。</small>'}));reset()},

 listen(r){
  let l=0,c=0;const X=['127.0.0.1','192.168.1.10','0.0.0.0'],F=[['本機連 127.0.0.1',0,0],['本機連 192.168.1.10',0,1],['另一台電腦連 192.168.1.10',1,1],['另一台電腦連 127.0.0.1',1,0]],m=message();
  const draw=()=>{const[,rem,t]=F[c];if(rem&&!t)return m.say('<b>連不到。</b>127.0.0.1 永遠代表「自己」，另一台電腦會連到它自己，而不是這台伺服器。','bad');const ok=l===2||l===t;m.say(ok?`<b>連得到。</b>${l===2?'監聽 0.0.0.0 代表接受本機所有 IPv4 位址的連線。':'連線位址與監聽位址相同。'}${rem?'（假設防火牆允許）':''}`:`<b>連不到。</b>程式只監聽 ${X[l]}，不接受送往 ${['127.0.0.1','192.168.1.10'][t]} 的連線。`,ok?'good':'bad')};
  r.append(h('b',{},'伺服器程式監聽在（本機 IP 是 192.168.1.10）'),toggles(X,i=>{l=i;draw()}),h('b',{},'從哪裡連線'),toggles(F.map(x=>x[0]),i=>{c=i;draw()}),m);draw()},

 ecmp(r){
  const n=net(700,300,{s:[75,150,'電腦',null,'#1e3a8a',104],r:[245,150,'路由器',null,'#374151',104],a:[430,55,'路徑 A','正常','#6d28d9',104],b:[430,245,'路徑 B','故障','#b45309',104],d:[625,150,'主機',null,'#15803d',104]},[['s','r'],['r','a'],['r','b'],['a','d'],['b','d']],'電腦到主機有兩條成本相同的路徑'),m=message(),t=h('div',{});let bad=1,L=[];
  const draw=()=>t.replaceChildren(table(['測試','路徑','結果'],L.length?L.slice(-6):[['（尚未測試）','','']]));
  const go=(name,k)=>run(r,async()=>{const p=k?'b':'a',f=bad&&k;await n.fly(['s','r',p],'→',Y);if(f)await n.fly([p,'d'],'→',Y,.4);else await n.fly([p,'d'],'→',G);L.push([name,k?'B':'A',f?'失敗':'成功']);draw();m.say(f?'這條連線的雜湊值固定對應到路徑 B，<b>重試也會失敗</b>。換一個來源埠號試試。':'成功抵達。'+(k?'':name==='ping'?'ping 沒有埠號，雜湊值固定，所以<b>每次都走路徑 A</b>。':'這個來源埠號對應到路徑 A。'),f?'bad':'good')});
  const f=btn('路徑 B：故障',()=>{bad^=1;f.textContent='路徑 B：'+(bad?'故障':'正常');n.sub('b',bad?'故障':'正常');m.say('已切換路徑 B 的狀態。')});
  r.append(h('div',{class:'row'},btn('ping',()=>go('ping',0),'pri'),[6666,6667,6668].map(p=>btn('TCP 來源埠 '+p,()=>go('TCP '+p,p%2),'pri')),f),n.svg,m,t,h('p',{html:'<small>本活動以「埠號是奇數或偶數」代替實際的雜湊計算。</small>'}));draw();m.say('先 ping 幾次，再用不同的來源埠號建立 TCP 連線。')},

 mtr(r){const H=['站','節點','遺失率'],O=['第 2 站嚴重故障','從第 3 站附近開始遺失','路徑沒有明顯遺失'];judge(r,[{q:'這份 mtr 報告代表什麼？',rows:[H,[['1','家用路由器','0%'],['2','???','100%'],['3','電信業者','0%'],['4','目的主機','0%']]],opts:O,a:2,why:'最後一站是 0%，封包都有到達。第 2 站只是不回應或限制 ICMP。'},{q:'這份 mtr 報告代表什麼？',rows:[H,[['1','家用路由器','0%'],['2','電信業者 A','0%'],['3','電信業者 B','20%'],['4','電信業者 C','21%'],['5','目的主機','20%']]],opts:O,a:1,why:'從第 3 站起一路遺失約 20%，直到最後一站，問題可能從第 3 站附近開始。去程與回程可能不同，最好兩端都測。'},{q:'這份 mtr 報告代表什麼？',rows:[H,[['1','家用路由器','0%'],['2','電信業者 A','60%'],['3','電信業者 B','0%'],['4','目的主機','0%']]],opts:O,a:2,why:'只有中間一站偏高，後面又恢復 0%，通常是該節點限制回覆的速率。<b>先看最後一行。</b>'}])},

 appack(r){
  const n=net(700,130,{a:[90,65,'你的手機'],s:[350,65,'聊天伺服器',null,'#6d28d9'],b:[610,65,'朋友手機',null,'#15803d']},[['a','s'],['s','b']],'訊息經聊天伺服器送到朋友手機');const f={p:[[[['a','s'],'訊息 7']],[[['s','b'],'訊息 7']],[[['b','s'],'ACK',G]]],m:'訊息經伺服器送到朋友手機，手機的 <b>TCP</b> 收下並回覆 ACK。'},x={m:'聊天 App 還沒讀取資料就閃退了。TCP 的工作已完成，但<b>朋友沒有看到訊息</b>。',k:'bad'};
  stepper(r,n,[{n:'只靠 TCP',intro:'訊息 7 要送給朋友。',steps:[f,x,{m:'伺服器看到 ACK 就以為已送達，不會再送一次，訊息就此遺失。',k:'bad'}]},{n:'應用程式自己確認',intro:'每則訊息都有編號，由 App 確認是否處理完成。',steps:[f,x,{p:[[[['b','s'],'只到 6']]],m:'App 重新啟動後，告訴伺服器：「我只收到第 6 則。」'},{p:[[[['s','b'],'訊息 7',G]],[[['b','s'],'已讀 7',G]]],m:'伺服器補送第 7 則，App 確認處理完成。這是<b>應用層</b>的可靠性。',k:'good'}]}])},

 diagnose(r){judge(r,[{q:'能用 IP 連到網站，用網址卻不行。先查什麼？',opts:['DNS','TLS 憑證','網路線'],a:0,why:'IP 能通，表示路徑大致正常，問題在名稱查詢。'},{q:'網站顯示 502，應用程式的紀錄卻空空如也。先查什麼？',opts:['瀏覽器快取','閘道的紀錄與應用程式是否重啟','用戶端的 DHCP'],a:1,why:'502 由閘道產生，常見原因是應用程式當掉或太早斷線。'},{q:'伺服器累積大量 CLOSE_WAIT。最可能的原因？',opts:['對方沒有回 ACK','本機程式沒有呼叫 close()','DNS 逾時'],a:1,why:'CLOSE_WAIT 表示已收到對方的 FIN，等待本機程式關閉。'},{q:'本機可以開啟開發中的網站，同教室的電腦卻連不到。先查什麼？',opts:['程式是否只監聽 127.0.0.1','根 DNS 是否故障','MSS 大小'],a:0,why:'只監聽 127.0.0.1 時，其他電腦無法連線。接著再檢查防火牆。'},{q:'ping 一直正常，TCP 卻時好時壞，與來源埠號有關。可能是？',opts:['DHCP 租約到期','多路徑中的其中一條故障','私密金鑰外洩'],a:1,why:'ECMP 依連線資訊選路，不同埠號可能走不同路徑。'},{q:'小網頁正常，傳大檔案就卡住。可能是？',opts:['路徑 MTU 問題','帳號打錯','404'],a:0,why:'小封包能通、大封包消失，可懷疑路徑 MTU 與 ICMP 被擋。'}])}
};
