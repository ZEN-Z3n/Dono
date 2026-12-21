"use strict";
// A static file must never probe the host for services. Only our two servers
// set a runtime marker when returning the page.
const runtime=document.documentElement?.dataset?.dono||"offline";
const inDesktop=runtime==="local"&&location.protocol==="http:"&&location.hostname==="127.0.0.1";
const inSharedApp=runtime==="shared"&&location.protocol==="https:";
const onPages=runtime==="pages"&&location.protocol==="https:";
function guideToChat(dest){
  if(sharing)pauseReading();
  const saved=$("chat").value.trim();
  const ready=saved&&!Dono.parse(saved).errors.length;
  const canUseSample=!saved&&!audio&&!shot&&!recorder&&!loadingMic&&!$("transcript").value.trim();
  const label=ready?"Analyse chat":canUseSample?"Try example":"Review chat";
  show(dest==="insights"?"Chat insights":"Reply practice",
    `<p>Yahan dono ke messages chahiye. ${ready?"Chat ready hai. Basic check isi browser mein chalega.":canUseSample?"Ek example se try karo ya apni chat paste karo.":"Chat mein dono ke naam aur messages check karo."}</p>
    <div class="actions"><button id="startGuide" class="primary grow">${label}</button>${canUseSample?'<button id="enterOwn" class="outline grow">Paste chat</button>':""}</div>`);
  const edit=()=>{dismiss();go("input");pane(false);$("chat").focus()};
  if(canUseSample)$("enterOwn").onclick=edit;
  $("startGuide").onclick=()=>{
    edit();
    if(canUseSample)replaceChat(Dono.samples[sample].chat);
    if(ready||canUseSample){analyze(false);if(report&&dest==="practice")go("practice")}
  };
}
const availability={
  analyze:["AI analysis","Basic check se dono ke tone hints, examples aur personal feedback dekh sakte ho.","Use basic check",()=>{
    pane(false);if($("chat").value.trim())analyze(false);else $("chat").focus();
  }],
  coach:["AI coach","Apna draft likho. Check draft se isi device par wording ka feedback milega.","Check my draft",()=>{
    if($("entry").value.trim())submitDraft(false);else $("entry").focus();
  }],
  reply:["AI replies","Latest message likho. Basic mode mein teen editable replies milenge.","Try basic replies",()=>{
    refreshReplies();$("incoming").focus();
  }],
  transcribe:["AI transcription","Voice note sun kar transcript manually likh sakte ho. Original audio upload nahi hoga.","Write transcript",()=>$("transcript").focus()],
  extract:["AI screenshot reading","Message text manually likho. Har line ko Me: ya Partner: se shuru karo.","Enter text",()=>$("reviewShot").focus()],
  ocr:["Windows text reader","Screenshot ke saath editable transcript box abhi bhi use kar sakte ho.","Enter text",()=>$("reviewShot").focus()],
  share:["Live screen reading","WhatsApp, Instagram ya Messenger se latest message copy karke yahan paste karo. Automatic account sync available nahi hai.","Paste a message",()=>$("incoming").focus()],
  mic:["Microphone","Is browser mein mic recording available nahi hai. Saved voice note add karne ke liye Upload audio use karo.","Choose audio",()=>$("uploadAudio").click()]
};
function repoHome(){
  if(!onPages)return "";
  const owner=location.hostname.match(/^([A-Za-z0-9-]+)\.github\.io$/i)?.[1];
  const repo=location.pathname.split("/").filter(Boolean)[0];
  if(!owner||!repo||!(/^[\w.-]+$/).test(repo)||repo==="index.html")return "";
  return "https://github.com/"+owner+"/"+repo;
}
function projectLink(){
  const home=repoHome();
  return home?`<p><a href="${esc(home)}" rel="noopener noreferrer" target="_blank">Open the GitHub project</a> · Code → Download ZIP</p>`:"";
}
function explainFeature(kind){
  const [name,hint,action,run]=availability[kind];
  const windows=kind==="ocr"||kind==="share",mic=kind==="mic";
  const title=mic?"Device support required":!inDesktop?"Under development":windows?"Windows support required":"Setup required";
  const detail=windows?
    "Automatic reading ke liye Windows par project ZIP extract karke Start-Dono.cmd kholo. Windows OCR chahiye. Live mode ke liye desktop Chrome ya Edge use karo.":
    mic?"Mic access ke liye supported browser aur permission chahiye.":
    "Online AI optional hai. Project download karke Windows mein Start-Dono-AI.cmd ya terminal mein python3 server.py --ask-key chalao. Apni API key sirf terminal mein daalo. Charges lag sakte hain.";
  const where=!inDesktop&&!mic?"Browser-only version mein yeh feature abhi available nahi hai. ":"";
  show(title,`<div class="featureDialog"><h3>${esc(name)}</h3><p>${esc(where+hint)}</p><p class="micro">${esc(detail)}</p>${projectLink()}<button class="primary" id="fallback">${esc(action)}</button></div>`);
  $("fallback").onclick=()=>{dismiss();run()};
}
function featureGuide(){
  const title=inDesktop?"Local app":inSharedApp?"Shared board":onPages?"Browser demo":"Offline app";
  show("Feature guide",`<div class="featureDialog">
  <span class="tag good">${title}</span>
  <h3>Ready now</h3>
  <p>Chat → Use this example → Analyse chat. Insights mein dono ka view dekho. Practice se draft check karo. Live reply mein ek message paste karke reply options chuno.</p>
  <h3>Voice &amp; screenshots</h3>
  <p>Audio sun kar ya screenshot dekh kar text manually add kar sakte ho. ${localAvailable()?"Read on Windows aur live window reading ke liye local OCR available hai.":"Automatic local reading ke liye Windows par Start-Dono.cmd chalao."}</p>
  <h3>${configured()?"AI key configured":"Optional AI"}</h3>
  <p>${configured()?"Approval ke baad API access check hoga. Models · "+esc(server.model)+" / "+esc(server.transcribe):"Windows par Start-Dono-AI.cmd ya Mac/Linux par python3 server.py --ask-key use karo. Apni key terminal mein enter karo."} Har online request se pehle dono ki permission chahiye. API charges lag sakte hain.</p>
  <h3>${inSharedApp?"Shared leaderboard":"Under development"}</h3>
  <p>${inSharedApp?"Worldwide mein sirf isi server ke pairs dikhte hain.":"Public worldwide ranking abhi live nahi hai. Private board available hai."} Social accounts ka direct sync available nahi hai.</p>${projectLink()}</div>`);
}
$("setup").onclick=featureGuide;
$("saveOffline").hidden=!onPages;
function refreshMode(){
  $("status").textContent=configured()?"AI key configured":inDesktop?"Local mode · Features":onPages?"Browser demo · Features":"Feature guide";
  for(const id of ["deep","cloudShot","transcribe","smartReplies"]){
    $(id).classList.toggle("limited",!configured());
    $(id).title=configured()?"Requires permission from both people":inDesktop?"Setup required · See local options":"Under development in browser mode · See available options";
  }
  refreshAvailability();
  const home=repoHome();
  $("openRepo").hidden=!home;
  if(home)$("openRepo").href=home;
}
refreshMode();
if(inDesktop||inSharedApp){
  fetch("/status",{cache:"no-store",redirect:"error"}).then(r=>{
    if(!r.ok)throw new Error("Status unavailable");
    return r.json();
  }).then(s=>{
    if(s.board!==(inDesktop?"local":"shared"))throw new Error("Unknown mode");
    server=inDesktop?s:{board:"shared",configured:false,localOCR:false};
    refreshMode();
    if(current==="board"&&boardTab==="world")openBoard("world");
  }).catch(()=>{$("status").textContent="Service offline · Features"});
}
