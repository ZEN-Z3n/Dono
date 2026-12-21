'use strict';
const $=id=>document.getElementById(id);
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
cup:"M6 3h12v6a6 6 0 0 1-12 0V3ZM6 5H2v2a5 5 0 0 0 5 5m11-7h4v2a5 5 0 0 1-5 5m-5 3v5M7 21h10",
live:"M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 4a10 10 0 0 0 0 16M19 4a10 10 0 0 1 0 16M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
image:"M3 4h18v16H3zM3 16l6-6 6 6 3-3 3 3M15 8h1",
message:"M21 11a8 8 0 0 1-8 8H8l-5 3 1.5-6A8.5 8.5 0 0 1 11 3h2a8 8 0 0 1 8 8ZM8 9h8M8 13h5",
chart:"M4 20v-6m5 6V5m6 15V10m5 10V3",
target:"M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5m0 5 9-9m-5 1v4h4",
shield:"M12 2 3.5 5v6c0 5 4.5 9 8.5 11 4-2 8.5-6 8.5-11V5L12 2Zm-4 9 3 3 5-5",
mic:"M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1m-7 8v4m-3 0h6",
trash:"M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
upload:"M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5",spark:"m10 3 2.3 7L19 12l-6.7 2.1L10 21l-2.2-6.9L1 12l6.8-2Zm9-1v6m-3-3h6",
lock:"M5 10h14v11H5Zm3 0V7a4 4 0 0 1 8 0v3m-4 5v2",left:"m14 6-6 6 6 6",right:"m10 6 6 6-6 6",
copy:"M8 8h13v13H8ZM3 16V3h13",x:"M6 6l12 12M6 18 18 6",plus:"M5 12h14m-7-7v14",
settings:"M3 6h4m4 0h10M3 18h10m4 0h4M7 3h4v6H7Zm6 12h4v6h-4Z",stop:"M5 5h14v14H5Z"
};
const ico=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
document.querySelectorAll("[data-icon]").forEach(n=>n.outerHTML=ico(n.dataset.icon));
let current="input",sample=0,view=-1,person=0,report=null,ai=null,server=null;
let historyBy=[[],[]],drafts=["",""],audio=null,request=null,toastTimer,voiceNotes=[];
const configured=()=>server?.configured===true;
const bubble=(name,body,right)=>`<div class="bubble ${right?"right":""}"><b>${esc(name)}</b><p>${esc(body)}</p></div>`;
function toast(msg){
  clearTimeout(toastTimer);$("toast").textContent=msg;$("toast").hidden=false;
  toastTimer=setTimeout(()=>$("toast").hidden=true,4200);
}
function error(msg=""){
  $("inputError").textContent=msg;$("inputError").hidden=!msg;
}
function show(title,html){
  $("modalTitle").textContent=title;$("modalBody").innerHTML=html;
  if(!$("modal").open)$("modal").showModal();
}
function dismiss(){
  if(request)request.abort();
  request=null;$("modal").close();$("modalBody").replaceChildren();
}
$("close").onclick=dismiss;
$("modal").oncancel=e=>{e.preventDefault();dismiss()};
function confirmAction(title,detail,label,callback){
  show(title,`<p>${esc(detail)}</p><div class="row"><button id="cancel" class="outline grow">Cancel</button><button id="yes" class="primary grow">${esc(label)}</button></div>`);
  $("cancel").onclick=dismiss;$("yes").onclick=()=>{dismiss();callback()};
}
$("privacy").onclick=()=>show("Privacy aur permission",`<p>Ek device par dono ke views khule hain. Dono log practice replies bhi dekh sakte hain. Alag login ya identity verification nahi hai.</p>
<p>Basic check browser mein rules se hota hai. Dono chat history disk par save nahi karta. Clear se is tab ki chat, audio aur practice hat jaati hai.</p>
<p>Live sharing ke liye dono ki marzi se sirf chat ka tab ya window select karo. Windows text reader selected hissa local server par padhta hai. Share karte waqt chat switch mat karo. Live frames cloud par nahi jaate. Copied replies system clipboard mein reh sakte hain.</p>
<p>AI ki har request par dono khud consent dein. AI screenshot reading mein chune hue image ke saare pixels jaayenge. Chat analysis mein speaker labels A aur B hain. Personal details khud hatao. Awaaz pehchaani ja sakti hai.</p>
<p>Private leaderboard isi tab mein hai. Pairing optional hai. Pairing par server random alias, pass ke hashes aur check-ins rakhta hai. Dono confirmations par weekly alias, rank aur points board par dikhte hain. Private passes alag rakhna. Chat Clear karne se pair delete nahi hota. Worldwide mein Remove pair se ranking hatao.</p>
<p>Send hone ke baad request wapas nahi le sakte. OpenAI ki data retention policy apply hoti hai. Clear provider ka data delete nahi karta.</p>
<a target="_blank" rel="noopener noreferrer" href="https://developers.openai.com/api/docs/guides/your-data">OpenAI API data controls</a>`);
function consent(action,names,summary,preview,run,done){
  if(!configured()){explainFeature(action);return}
  show("Dono ki permission",`<p>${esc(summary)}</p>${preview?`<details><summary>Exactly kya bhejenge?</summary><pre>${esc(preview)}</pre></details>`:""}
  <p class="micro">OpenAI API par data jaayega. Charges aur data retention apply ho sakte hain. Permission sirf iss request ke liye hai. Dono apna box khud tick karein. Identity verify nahi hoti.</p>
  ${names.map((n,i)=>`<label><input id="ok${i}" type="checkbox" autocomplete="off"><span>${esc(n)} ki taraf se meri permission hai.</span></label>`).join("")}
  <button class="primary" disabled id="send">Send to OpenAI</button><p class="error" role="alert" id="sendError" hidden></p>`);
  const a=$("ok0"),b=$("ok1"),send=$("send");
  a.checked=b.checked=false;send.disabled=true;
  a.onchange=b.onchange=()=>{send.disabled=!a.checked||!b.checked};
  send.onclick=async()=>{
    if(!a.checked||!b.checked||request)return;
    const ctrl=new AbortController();request=ctrl;
    const token={A:a.checked,B:b.checked,for:action};
    a.disabled=b.disabled=send.disabled=true;send.textContent="Processing…";
    try{
      const data=await run();
      if(request!==ctrl)return;
      const response=await fetch("/"+action,{method:"POST",cache:"no-store",redirect:"error",headers:{"Content-Type":"application/json","X-Dono":"1"},signal:ctrl.signal,body:JSON.stringify({...data,language:language(),consent:token})});
      const out=await response.json();
      if(!response.ok)throw new Error(out.error||"Service unavailable.");
      if(request!==ctrl)return;
      request=null;dismiss();done(out);
    }catch(e){
      if(request!==ctrl)return;
      request=null;a.checked=b.checked=false;a.disabled=b.disabled=false;
      send.textContent="Send to OpenAI";$("sendError").textContent=e instanceof TypeError||e instanceof SyntaxError?"Service unavailable. Local server aur connection check karo. Basic mode abhi bhi chalega.":e.message||"Request fail hui.";$("sendError").hidden=false;
    }
  };
}
function displaySample(){
  const s=Dono.samples[sample],{names,lines}=Dono.parse(s.chat);
  $("exampleName").textContent=s.title;
  $("dots").innerHTML=Dono.samples.map((_,i)=>`<span class="${i===sample?"active":""}"></span>`).join("");
  $("example").innerHTML=lines.slice(0,3).map(l=>bubble(names[l.who],l.text,l.who)).join("");
}
$("prev").onclick=()=>{sample=(sample+2)%3;displaySample()};
$("next").onclick=()=>{sample=(sample+1)%3;displaySample()};
displaySample();
function pane(voice){
  const image=voice==="image";
  $("pastePane").hidden=$("buttons").hidden=!!voice;$("voicePane").hidden=voice!==true;$("imagePane").hidden=!image;
  $("textTab").classList.toggle("selected",!voice);$("voiceTab").classList.toggle("selected",voice===true);$("imageTab").classList.toggle("selected",image);error();
  if(voice!==true&&recorder?.state==="recording")stopMic();
  if(image&&shot)mountShot();
}
$("textTab").onclick=()=>pane(false);$("voiceTab").onclick=()=>pane(true);
function invalidate(){
  report=ai=null;view=-1;person=0;historyBy=[[],[]];drafts=["",""];
  $("practice").replaceChildren();$("insights").replaceChildren();
  $("boardBody").replaceChildren();
  const raw=$("chat").value,data=Dono.parse(raw);
  $("count").textContent=raw.length.toLocaleString("en-US")+" / 30,000";
  $("format").textContent=raw.trim()?`${data.names.length} speakers · ${data.lines.length} messages`:"Chat ya screenshot paste karo · Ctrl + V";
  $("speakers").innerHTML=data.names.slice(0,2).map(n=>`<option value="${esc(n)}"></option>`).join("");
  error();
}
$("chat").oninput=()=>{voiceNotes=[];invalidate()};
function replaceChat(text){
  const apply=()=>{resetAudio();$("speaker").value="";$("chat").value=text;voiceNotes=[];invalidate();pane(false);$("chat").focus()};
  if($("chat").value.trim()||audio||$("transcript").value||recorder)confirmAction("Chat replace karein?","Abhi ki chat, audio, report aur practice is tab se hat jaayegi.","Replace",apply);
  else apply();
}
$("use").onclick=()=>replaceChat(Dono.samples[sample].chat);
$("import").onclick=()=>$("txtFile").click();
$("txtFile").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  if(f.size>150000)return error("Chhota UTF-8 .txt file chuno. Maximum 30,000 characters.");
  try{const txt=await f.text();if(!txt.trim()||txt.includes("\x00"))return error("File khali hai ya UTF-8 text nahi hai.");replaceChat(txt)}catch{error("File padh nahi paaye. Chat paste karo.")}
};
function clearAll(){
  confirmAction("Iss session ko clear karein?","Chat, voice, screenshot, live drafts, insights aur practice hat jaayenge.","Clear all",()=>{
    clearLive();forgetPicture();resetAudio();$("speaker").value=$("chat").value="";voiceNotes=[];invalidate();pane(false);go("input");toast("Session clear ho gaya.");
  });
}
$("clear").onclick=clearAll;
function go(dest){
  if(!["input","live","board"].includes(dest)&&!report){guideToChat(dest);return}
  if(current==="board"&&dest!=="board")$("boardBody").replaceChildren();
  if(current==="live"&&dest!=="live")stopShare();
  if(recorder?.state==="recording")stopMic();
  current=dest;
  for(const n of ["input","live","insights","practice","board"])$(n).hidden=dest!==n;
  if(dest==="board")openBoard("pair");
  if(dest==="live")refreshReplies();
  if(dest==="input"&&!$("imagePane").hidden&&shot)mountShot();
  document.querySelectorAll("[data-view]").forEach(b=>{b.classList.toggle("selected",dest===b.dataset.view);b.setAttribute("aria-current",dest===b.dataset.view?"page":"false")});
  if(dest==="insights")renderInsights();
  if(dest==="practice")renderPractice();
  window.scrollTo(0,0);
}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>go(b.dataset.view));
function toAPI(data){return data.lines.map(l=>({speaker:"AB"[l.who],text:l.text}))}
function sentLines(lines){return lines.map((l,i)=>`${i+1}. ${l.speaker}: ${l.text}`).join("\n")}
function analyze(online){
  if(online&&!configured()){explainFeature("analyze");return}
  const raw=$("chat").value, data=Dono.parse(raw);
  if(data.errors.length){go("input");pane(false);error(data.errors.join(" "));$("chat").focus();return}
  error();
  const local=Dono.report(data);
  const finish=out=>{
    if(raw!==$("chat").value)return;
    report=local;ai=out;view=-1;go("insights");
  };
  if(!online){finish(null);return}
  const lines=toAPI(data);
  consent("analyze",data.names,`${lines.length} messages ka text bhejna hai. Speaker labels A aur B honge. Isme audio ya practice drafts nahi jaayenge.`,sentLines(lines),()=>({lines}),finish);
}
$("analyze").onclick=()=>analyze(false);$("deep").onclick=()=>analyze(true);
const tag=(label,style="topic")=>`<span class="tag ${style}">${esc(label)}</span>`;
const tags=m=>tag("Tone · "+m.tone)+m.tags.map(t=>tag(t.label,t.type)).join("");
const quote=m=>`<div class="quote"><span class="micro">#${m.id} · ${esc(report.people[m.who].name)}</span><p>“${esc(m.text)}”</p></div>`;
const unsafe=()=>report.danger||ai?.urgent;
const caution=()=>unsafe()?`<div class="caution"><strong>Safety pehle.</strong> Dhamki ya zabardasti ka signal mila hai. Unsafe lage toh conversation rok sakte ho. Kisi trusted person se private mein help lo. Jisko dhamki mili hai, uski zimmedari saamne wale ko shaant karna nahi hai. Joint practice pause ki gayi hai.</div>`:"";
function switches(both,selected){
  return `<div class="switcher">${[...(both?[-1]:[]),0,1].map(i=>`<button data-person="${i}" class="${selected===i?"selected":""}" aria-pressed="${selected===i}">${i===-1?"Dono":esc(report.people[i].name)}</button>`).join("")}</div>`;
}
function heading(practice){
  return `<div class="title"><div><h1>${practice?"Reply <em>practice.</em>":"Chat <em>insights.</em>"}</h1>
  <p>${ai?"AI feedback + basic word check":"Basic word check · AI use nahi hua"} · ${report.rows.length} messages</p></div><div class="row">
  <button class="outline" data-action="edit">Edit chat</button>${!ai&&!practice?`<button class="primary${configured()?"":" limited"}" data-action="deep">${ico("spark")} AI analysis</button>`:""}<button data-action="clear" aria-label="Clear session" class="plain">${ico("trash")} Clear</button></div></div>${caution()}`;
}
function summaryCard(p){
  const analysis=ai?.["AB"[p.who]],line=analysis?report.rows[analysis.line-1]:p.focus;
  return `<article class="panel card portrait"><div class="row spread"><h2>${esc(p.name)}</h2><span class="micro">${p.rows.length} messages · ${"AB"[p.who]}</span></div>
  <div class="stats">${[[p.risky.length,"Concern","risk"],[p.abuse.length,"Gaali / insult","risk"],[p.positive.length,"Green flags","good"]].map(([num,text,c])=>`<div><strong class="${c}">${num}</strong><span>${text}</span></div>`).join("")}</div>
  ${quote(line)}<div>${tags(line)}</div>
  <p class="tinyline">${esc(analysis?analysis.tone+" · "+analysis.impact:Dono.insight(line).why)}</p>
  <div class="actions"><button class="link" data-person="${p.who}">Personal feedback</button>${unsafe()?"":`<button class="link" data-train="${p.who}">${ico("target")} Practice</button>`}</div></article>`;
}
function common(){
  let [p,q]=report.people;
  let found=report.shared;
  return `<div class="grid2"><article class="card panel lilac stack"><h2>Soch kahan milti hai?</h2>
  <div>${found.length?found.map(t=>tag(t,"good")).join(""):""}<p>${ai?esc(ai.agreement):found.length?"Dono ne in topics ka zikr kiya. Ek hi baat ka zikr karna agreement ka proof nahi hai.":"Is basic check mein common topic clear nahi hai. Isse disagreement bhi prove nahi hota."}</p></div>
  ${found.map(t=>`<details><summary>${esc(t)} · dono ki lines</summary>${[p,q].map(x=>quote(x.rows.find(m=>m.topics.includes(t)))).join("")}</details>`).join("")}
  </article><article class="card panel peach stack"><h2>Fark aur agla step</h2>
  ${ai?`<p>${esc(ai.difference)}</p>`:[p,q].map(x=>`<p><b>${esc(x.name)}</b> · ${esc(x.topics.filter(t=>!found.includes(t)).join(", ")||"Alag topic clear nahi mila")}</p>`).join("")}
  <p>${unsafe()?"Joint discussion zaroori nahi hai.":ai?esc(ai.nextStep):"Ek doosre se poochho — “Iss baat mein tumhare liye sabse important kya hai?” Phir jo samjha, apne words mein repeat karo."}</p></article></div>`;
}
function personal(p){
  const aiP=ai?.["AB"[p.who]],m=aiP?report.rows[aiP.line-1]:p.focus;
  const hint=Dono.insight(m),good=p.positive.find(r=>!r.risk);
  const other=report.people[1-p.who],aiQ=ai?.["AB"[other.who]];
  return `<div class="grid2"><div class="card panel stack"><h2>${esc(p.name)} · Apni baat dekho</h2>${quote(m)}
  <div>${tags(m)}<p>${esc(aiP?aiP.tone+" · "+aiP.impact:hint.why)}</p></div>
  <div><h3>Kya achha hua?</h3><p>${esc(aiP?.strength||(good?"#"+good.id+" · "+Dono.insight(good).why:"Clear positive signal nahi mila. Ho sakta hai context kam ho."))}</p></div>
  ${unsafe()?"":`<div><h3>Agli baar</h3><p>${esc(aiP?.improve||(m.risk?"Issue ko specific rakho. Person par comment karne se bacho.":"Ek specific request ke liye jagah rakho."))}</p></div><div class="quote">“${esc(aiP?.rewrite||hint.rewrite)}”</div>
  <button class="primary" data-train="${p.who}">${ico("target")} Practice a reply</button>`}</div>
  <div class="card panel lilac stack"><h2>${esc(other.name)} ka nazariya</h2>
  ${quote(aiQ?report.rows[aiQ.line-1]:other.focus)}
  <div><h3>Ek possible meaning</h3><p>${esc(aiQ?.possible||other.possible[0])}</p></div>
  ${unsafe()?"":`<div><h3>Poochh kar confirm karo</h3><p>“${esc(aiQ?.ask||other.possible[1])}”</p></div>`}
  <p class="micro">Yeh ek andaaza hai. Unki intention sirf woh khud bata sakte hain.</p></div></div>`;
}
function renderInsights(){
  const rows=report.rows.filter(m=>view===-1||m.who===view);
  $("insights").innerHTML=heading(false)+switches(true,view)+`<div class="stack">
  ${view===-1?`<div class="grid2">${report.people.map(summaryCard).join("")}</div><p class="micro">Counts messages ke hain, fault ke percentages nahi. Ek message mein multiple signals ho sakte hain. Gaali bhi concern mein count hoti hai. Jokes, quoted words aur sarcasm galat flag ho sakte hain.</p>${common()}`:personal(report.people[view])}
  ${voiceNotes.length?`<div class="panel card stack"><h2>Voice notes</h2>${voiceNotes.map(n=>`<p><b>${esc(n.name)}</b> · ${esc(n.info)}</p>`).join("")}<p class="micro">Mic aur background noise se volume badal sakta hai. Tone feedback transcript ke words se hai.</p></div>`:""}
  <div class="card panel"><h2>Line by line</h2><p class="micro">Basic check · Details ke liye line kholo. Word matches ko context mein padho.</p><div class="logs">${rows.map(m=>`<details><summary><span class="micro">#${m.id}</span> ${esc(report.people[m.who].name)} · ${esc(m.text)}<br>${tags(m)}</summary>${m.tags.map(t=>`<p><b>${esc(t.label)}</b> · ${esc(t.why)}</p>`).join("")||"<p>Tone clear nahi hai.</p>"}${m.risk&&!unsafe()?`<p>Ek aur tareeka · “${esc(Dono.insight(m).rewrite)}”</p>`:""}</details>`).join("")}</div></div></div>`;
}
