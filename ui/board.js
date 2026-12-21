"use strict";
let boardTab="pair",boardData=null,boardBusy=false,boardError="",invitation="",displayPass=false;
let pairPass="";
try{pairPass=sessionStorage.getItem("dono-pair-v1")||""}catch{}
function rememberPass(value){
  pairPass=value;displayPass=false;
  try{
    if(value)sessionStorage.setItem("dono-pair-v1",value);
    else sessionStorage.removeItem("dono-pair-v1");
  }catch{}
}
const milestones=[
  ["listen","Sunna","Jo samjha, woh apne words mein repeat karo."],
  ["feel","Feeling batana","Kisi ek incident par apni feeling batao."],
  ["ask","Milkar plan banana","Ek chhota next step poochho."],
  ["sorry","Maafi ya zimmedari","Jab tumse galti hui ho tabhi maafi maango."],
  ["practice","Reply practice","Practice mein apna draft check karo."]
];
function privateProgress(p,history){
  const drafts=history.filter(t=>t.role==="me"&&t.source!=="question").map(t=>({...Dono.inspect(t.text),text:t.text}));
  const hits=milestones.map(([id,label,hint])=>{
    const has=m=>!m.risk&&m.tags.some(t=>t.id===id);
    const fromChat=p.rows.find(has);
    const fromPractice=drafts.find(d=>id==="practice"?!d.risk&&d.text.trim().split(/\s+/).length>=3:has(d));
    const line=fromChat||fromPractice;
    return {id,label,hint,hit:!!line,text:line?.text,place:fromChat?"Chat #"+fromChat.id:"Practice draft"};
  });
  return {...p,hits,score:hits.filter(h=>h.hit).length};
}
function personalBoard(){
  const el=$("boardBody");
  if(!report){
    el.innerHTML=`<div class="card panel stack boardEmpty"><span>${ico("cup")}</span><h2>Private progress dekho</h2><p>Chat analyse karne ke baad dono ki positive habits aur practice yahan dikhengi. Chat aur names is tab mein rahenge.</p><div class="row"><button class="primary" data-board="chat">Add chat</button>${!$("chat").value.trim()&&!audio&&!shot&&!recorder&&!$("transcript").value?'<button class="outline" data-board="example">Try example</button>':""}</div></div>`;return;
  }
  if(unsafe()){
    el.innerHTML=`<div class="stack">${caution()}<div class="card panel stack"><h2>Ranking paused</h2><p>Is conversation ke liye points aur joint practice pause hain.</p><button class="outline" data-board="insights">View insights</button></div></div>`;return;
  }
  const players=report.people.map(p=>privateProgress(p,historyBy[p.who])).sort((a,b)=>b.score-a.score);
  const tied=players[0].score===players[1].score;
  const done=players[0].hits.filter((h,i)=>h.hit&&players[1].hits[i].hit).length;
  const goal=[0,1,2,4].find(i=>players.some(p=>!p.hits[i].hit));
  el.innerHTML=`<div class="stack">
    <div class="card panel lilac goalRow"><div><h2>${done} of 5 shared milestones</h2>
    <p>${goal===undefined?"Dono ne listening, feelings, planning aur practice mein progress dikhayi.":esc("Agli practice · "+milestones[goal][2])}</p></div><button class="outline" data-board="insights">See chat lines</button></div>
    <div class="grid2">${players.map((p,i)=>`<article class="card panel boardPerson"><div class="row spread">
      <div><div class="micro">${tied?"Joint #1":"#"+(i+1)} · This session</div><h2>${esc(p.name)}</h2></div><div class="scoreBadge">${p.score}<small>/5</small></div></div>
      <div class="segments" aria-hidden="true">${p.hits.map((_,n)=>`<span class="${n<p.score?"filled":""}"></span>`).join("")}</div>
      ${p.hits.map(h=>`<details><summary><span>${esc(h.label)}</span> <small class="${h.hit?"hit":"pending"}">${h.hit?"+1":"—"}</small></summary>
        ${h.hit?`<p class="micro">${h.place}</p><p class="quote">“${esc(h.text)}”</p>`:`<p>${esc(h.hint)}</p>`}</details>`).join("")}
      <button class="outline" data-board="train${p.who}">Practice as ${esc(p.name)}</button></article>`).join("")}</div>
    <p class="micro">Ek habit par maximum 1 point milta hai. Basic word check chat aur Check draft mein matching lines dekhta hai. Practice ka point 3 ya zyada words ke bina flag wale draft par milta hai. Dash ka matlab evidence nahi mila. Har baat mein apology zaroori nahi. Yeh score character, toxicity ya compatibility decide nahi karta. Edit ya Clear se session reset hota hai.</p>
  </div>`;
}
function setTab(selected){
  boardTab=selected;
  for(const [id,t] of [["pairTab","pair"],["worldTab","world"]]){
    $(id).classList.toggle("selected",t===selected);
    $(id).setAttribute?.("aria-pressed",String(t===selected));
  }
}
function openBoard(selected){
  setTab(selected);displayPass=false;
  if(selected==="pair"){personalBoard();return}
  if(server?.board){renderWorld();boardRequest(pairPass?"state":"list");return}
  renderWorld();
}
$("pairTab").onclick=()=>openBoard("pair");
$("worldTab").onclick=()=>openBoard("world");
async function boardRequest(action,params={}){
  if(boardBusy||!server?.board)return;
  boardBusy=true;boardError="";
  const data={action};
  if(action==="join")data.invite=params.invite;
  if(!["list","create","join"].includes(action))data.key=params.key||pairPass;
  if(action==="confirm"||action==="cancel")data.day=boardData?.day;
  const waiting=$("boardMessage");
  if(waiting)waiting.textContent="Updating…";
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),16000);
  try{
    const r=await fetch("/board",{method:"POST",headers:{"Content-Type":"application/json","X-Dono":"1"},body:JSON.stringify(data),signal:ctrl.signal,cache:"no-store",redirect:"error"});
    const out=await r.json();
    if(!r.ok){
      if(r.status===403&&data.key===pairPass){rememberPass("");boardData=null;invitation=""}
      throw new Error(out.error||"Board request fail hui.");
    }
    if(action==="leave"){
      rememberPass("");invitation="";boardData=null;
      toast("Pair aur saare check-ins remove ho gaye.");
    }else{
      if(out.key){rememberPass(out.key);delete out.key}
      if(params.key)rememberPass(params.key);
      if(out.invite){invitation=out.invite;delete out.invite}
      if(out.pair?.joined)invitation="";
      boardData=out;
    }
  }catch(e){boardError=e.name==="AbortError"?"Request timeout. Pehle Refresh se status check karo.":e.message}
  finally{
    clearTimeout(timer);boardBusy=false;
    if(current==="board"&&boardTab==="world")renderWorld();
  }
  if(action==="leave"&&!pairPass&&current==="board"&&boardTab==="world")await boardRequest("list");
}
function publicList(){
  const data=boardData;
  if(!data)return `<div class="card panel"><p>${boardError?"Board unavailable.":"Loading this week…"}</p></div>`;
  const mine=data.entries.find(t=>t.mine);
  return `<article class="card panel stack"><div class="row spread"><h2>${server.board==="shared"?"Worldwide":"Local test"} · ${data.total} ${data.total===1?"couple":"couples"}</h2><button class="link" data-board="refresh">Refresh</button></div>
  <p class="micro">Week of ${esc(data.start)} · Monday 00:00 UTC se. Top 50 aur tumhari entry. Same points par same rank.</p>
  ${mine?`<div class="quote">Your pair · #${Number(mine.rank)} · ${Number(mine.points)} / 7 days</div>`:""}
  ${data.entries.length?`<table class="boardTable"><thead><tr><th>Rank</th><th>Couple</th><th>Days</th></tr></thead><tbody>
  ${data.entries.map(t=>`<tr class="${t.mine?"myTeam":""}"><td>#${Number(t.rank)}</td><td>${esc(t.alias)}${t.mine?" · You":""}</td><td>${Number(t.points)} / 7</td></tr>`).join("")}</tbody></table>`:
  '<div class="emptyRanks"><h3>Abhi koi entry nahi</h3><p class="micro">Dono partners ek hi din practice confirm karenge tab pehla point dikhega.</p></div>'}
  </article>`;
}
function pairingUI(){
  const pair=boardData?.pair;
  if(!pair&&pairPass)return `<article class="card panel stack"><h2>Pair status</h2><button class="outline" data-board="refresh">Refresh</button></article>`;
  if(!pair)return `<article class="card panel stack">
    <h2>Pair without login</h2>
    <p>Ek partner code banaye aur doosra apne tab ya device par isi board ko kholkar join kare.</p>
    <button class="primary" data-board="create">Create invite</button>
    <label for="inviteEntry">Partner ka one-time code</label>
    <div class="row"><input type="text" id="inviteEntry" maxlength="19" autocomplete="off" spellcheck="false" placeholder="16 characters"><button class="outline" data-board="join">Join</button></div>
    <details><summary>Already paired? Resume</summary><p class="micro">Sirf apna private pass use karo.</p>
      <input type="password" id="resumePass" maxlength="43" autocomplete="off" aria-label="Your private pass"><button class="outline" data-board="resume">Resume pair</button></details></article>`;
  const mine=boardData.entries.find(e=>e.mine);
  return `<article class="card panel stack">
    <div><div class="micro">You are partner ${esc(pair.you)}</div><h2>${esc(pair.alias)}</h2></div>
    ${!pair.joined?`<div class="inviteCard">
      ${invitation?`<span class="micro">One-time invite · 15 min</span><strong>${esc(invitation)}</strong><button class="link" data-board="copy">Copy invite</button>`:""}
      <button class="link" data-board="renew">New invite</button></div>
      <p>Partner ko sirf invite do. Join karne ke baad Refresh dabao.</p>
      <div class="row"><button class="outline" data-board="refresh">Refresh</button><a href="/" target="_blank" rel="noopener noreferrer">Open partner tab</a></div>`:
      `<div><h3>Practice check-in · ${esc(boardData.day)} UTC</h3><p>Dono ne aaj saath mein sunne, feeling batane ya calmly reply karne ki practice ki?</p></div>
       <div class="row spread"><span class="tag ${pair.confirmed?"good":"topic"}">You · ${pair.confirmed?"Confirmed":"Pending"}</span><span class="tag ${pair.partner?"good":"topic"}">Partner · ${pair.partner?"Confirmed":"Pending"}</span></div>
       <p>${pair.counted?"Aaj ka point mil gaya.":pair.confirmed?"Partner ki confirmation ka wait hai.":"Confirmation optional hai."} ${mine?Number(mine.points):0} / 7 days</p>
       ${pair.confirmed?'<button class="outline" data-board="cancel">Withdraw today</button>':
        unsafeForBoard()?'<p class="caution">Safety signal mila. Joint check-in paused hai.</p>':'<button class="primary" data-board="confirm">Review check-in</button>'}`}
    <details id="showPassBox" ${displayPass?"open":""}><summary>Keep your private pass</summary><p class="micro">Refresh par pass isi tab mein rehta hai. Tab band karne se pehle future access aur removal ke liye apna pass password manager mein rakho. Ise partner ko bhi mat do.</p>
    <button class="link" data-board="showPass">${displayPass?"Hide pass":"Reveal private pass"}</button>${displayPass?`<code class="passcode">${esc(pairPass)}</code>`:""}</details>
    <button class="plain removePair" data-board="remove">Remove pair &amp; all check-ins</button>
    </article>`;
}
function unsafeForBoard(){return !!report&&unsafe()}
function renderWorld(){
  const el=$("boardBody");
  const local=server?.board==="local";
  const notice=!server?.board?"Yeh standalone demo hai. ZIP extract karke Start-Dono.cmd se local pairing try karo. Worldwide access ke liye shared server chahiye.":
   local?"Local test · Sirf is server ke test pairs yahan dikhte hain. Worldwide ranking ke liye sabko ek hi hosted server chahiye.":"Shared board · Is server ke sab participating couples yahan rank hote hain.";
  el.innerHTML=`<div class="stack"><article class="card panel lilac stack">
    ${server?.board!=="shared"?'<div class="workNotice"><strong>Under development</strong><span>Worldwide ranking abhi public nahi hai. '+(local?'Yahan local test kar sakte ho.':'Private leaderboard isi browser mein ready hai.')+'</span></div>':""}
    <div class="row spread"><h2>Weekly couple challenge</h2><span class="tag good">Opt-in</span></div>
    <p>${notice}</p>
    <p>Ek UTC din mein 1 point, jab dono apne alag passes se practice confirm karein. Sirf alias, rank aur weekly days board par dikhenge. Personal score, naam aur chats yahan nahi bheje jaate.</p></article>
    <div id="boardMessage" role="status" class="${boardError?"error":"micro"}">${esc(boardError)}</div>
    ${server?.board?`<div class="grid2 boardWorld">${pairingUI()}${publicList()}</div>`:
    '<div class="card panel stack"><h2>Private leaderboard available</h2><p>Basic feedback aur private progress yahin try kar sakte ho.</p><button class="outline" data-board="private">Open private board</button></div>'}
    <p class="micro">Check-ins self-reported hain. Pass alag hain, real identity verify nahi hoti. Pair banane par random alias aur private pass ke hashes server par rahenge. Weekly check-ins Monday ko reset hote hain. Dono mein se koi bhi pair aur points hata sakta hai.</p></div>`;
}
$("boardBody").onclick=async e=>{
  const button=e.target.closest("[data-board]");if(!button)return;
  const a=button.dataset.board;
  if(a==="chat"){pane(false);go("input");return}
  if(a==="example"){go("input");replaceChat(Dono.samples[0].chat);analyze(false);go("board");return}
  if(a==="insights"){go("insights");return}
  if(a==="private"){openBoard("pair");return}
  if(a==="train0"||a==="train1"){person=Number(a.at(-1));go("practice");return}
  if(boardBusy){toast("Board update ho raha hai.");return}
  if(a==="showPass"){displayPass=!displayPass;renderWorld();$("showPassBox")?.setAttribute("open","");return}
  if(a==="copy"){
    try{await navigator.clipboard.writeText(invitation);toast("Invite copied. Sirf partner ke saath share karo.")}
    catch{toast("Invite code select karke copy karo.")}return;
  }
  if(a==="join"){const invite=$("inviteEntry").value.replace(/[\s-]/g,"");if(!/^[a-f0-9]{16}$/i.test(invite)){toast("16-character invite chahiye.");return}boardRequest("join",{invite});return}
  if(a==="resume"){const key=$("resumePass").value.trim();if(!/^[A-Za-z0-9_-]{43}$/.test(key)){toast("43-character private pass check karo.");return}boardRequest("state",{key});return}
  if(a==="refresh"){displayPass=false;boardRequest(pairPass?"state":"list");return}
  if(a==="create"||a==="renew"||a==="cancel"){displayPass=false;boardRequest(a);return}
  if(a==="remove"){confirmAction("Pair remove karein?","Dono ke passes aur is pair ke saare check-ins delete honge. Is action ko undo nahi kar sakte.","Remove pair",()=>boardRequest("leave"));return}
  if(a==="confirm"&&boardData?.pair?.joined&&!unsafeForBoard()){
    const next=(boardData.entries.find(t=>t.mine)?.points||0)+1;
    confirmAction("Aaj ki practice confirm karein?",`Dono ke confirm karne par ${boardData.pair.alias} ke ${next} / 7 days aur rank ${server.board==="shared"?"shared board":"local test board"} par dikhenge. Tumhari confirmation partner ko dikhegi.${next===1?" Yeh pehli entry hogi.":""}`,"Confirm today",()=>boardRequest("confirm"));
  }
};
