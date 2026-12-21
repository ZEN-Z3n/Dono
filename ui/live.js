let proposals=null,sharing=null,watching=false,readTimer,limitTimer,seenFrame="",liveVersion=0,liveBusy=false;
function localAvailable(){return !!server?.localOCR}
function refreshAvailability(){
  $("ocrHint").textContent=localAvailable()?"Windows OCR · Selected area ka text isi laptop par padha jaayega. Pehle chat ke bubbles crop karo.":"Automatic reading ke liye Windows par Start-Dono.cmd kholo. Bina setup ke latest message paste karo.";
  $("shareOptions").hidden=!localAvailable();
  $("connect").disabled=!!sharing;
  $("readShot").hidden=false;
  $("readShot").classList.toggle("limited",!localAvailable());
  $("connect").classList.toggle("limited",!localAvailable());
}
$("shareA").onchange=$("shareB").onchange=refreshAvailability;
function refreshReplies(aiDrafts=null){
  const input=$("incoming").value.trim();
  const wrap=$("suggestions");
  $("replyMode").textContent=(aiDrafts?"AI":"Basic")+" · "+languageNames[language()];
  $("smartReplies").disabled=false;
  proposals=null;
  if(!input){
    wrap.innerHTML=`<p>Connect a window, try the example, or paste the latest message. Three draft replies will appear here.</p>`;
    return;
  }
  const basic=localSuggestions(input);
  if(basic.urgent||aiDrafts?.urgent){
    wrap.innerHTML=`<p class="caution">${esc(basic.advice||aiDrafts.gentle)}</p>`;
    $("smartReplies").disabled=true;return;
  }
  proposals=aiDrafts||basic;
  const labels=multi(["Pehle suno","Sawaal poochho","Boundary rakho"],["Acknowledge","Clarify","Set a boundary"],["पहले सुनो","सवाल पूछो","अपनी सीमा बताओ"],["আগে শোনো","জিজ্ঞেস করো","সীমা জানাও"],["Age shono","Jiggesh koro","Shima janao"]);
  wrap.innerHTML=["gentle","clarify","boundary"].map((k,i)=>`<button class="proposal" data-reply="${k}"><b>${esc(labels[i])}</b><span>${esc(proposals[k])}</span></button>`).join("");
}
$("language").onchange=()=>{
  $("languageHint").textContent="Coach & replies · "+languageNames[language()];
  if(current==="live")refreshReplies();
  if(current==="practice")renderPractice();
  toast("New coach replies & AI reports · "+languageNames[language()]);
};
$("suggestions").onclick=e=>{
  const b=e.target.closest("[data-reply]");if(!b||!proposals)return;
  pauseReading();$("chosen").value=proposals[b.dataset.reply];$("chosen").oninput();$("chosen").focus();
};
$("incoming").oninput=()=>{pauseReading();refreshReplies()};
$("background").oninput=()=>{pauseReading();refreshReplies()};
$("exampleLive").onclick=()=>{pauseReading();$("incoming").value=multi("Tum badal gaye ho. Ab time hi nahi dete.","You’ve changed. You never have time for me.","तुम बदल गए हो। अब मेरे लिए समय नहीं है।","তুমি বদলে গেছ। আমাকে আর সময় দাও না।","Tumi bodle gechho. Ekhon ar shomoy dao na.");refreshReplies()};
$("chosen").oninput=()=>{
  const text=$("chosen").value.trim(),m=Dono.inspect(text);
  $("draftTone").textContent=!text?"":m.risk?coachWords(text):"Tone hint · "+m.tone;
};
$("copyReply").onclick=async()=>{
  const text=$("chosen").value.trim();if(!text){toast("Pehle draft chuno ya likho.");return}
  try{await navigator.clipboard.writeText(text);toast("Copied. Review karke khud send karo.")}
  catch{$("chosen").focus();$("chosen").select();toast("Text selected. Ctrl + C dabao.")}
};
$("smartReplies").onclick=()=>{
  pauseReading();
  if(!configured()){explainFeature("reply");return}
  const incoming=$("incoming").value.trim(),context=$("background").value.trim();
  if(!incoming){toast("Pehle partner ka latest message likho.");$("incoming").focus();return}
  if(localSuggestions(incoming).urgent)return;
  consent("reply",["Aap","Partner"],"Sirf latest message aur optional context bhejenge. Screen ya screenshot nahi jaayega.",
    "Latest message\n"+incoming+"\n\nContext\n"+context,()=>({incoming,context}),data=>{
      if(incoming===$("incoming").value.trim()&&context===$("background").value.trim())refreshReplies(data);
    });
};
function liveNotice(text){$("liveStatus").textContent=text}
function pauseReading(){
  clearInterval(readTimer);watching=false;liveVersion++;
  if(sharing){
    $("liveBadge").textContent="Sharing · paused";$("pauseLive").disabled=true;
    $("follow").disabled=false;$("oneFrame").disabled=false;
  }
}
function stopShare(message=""){
  pauseReading();clearTimeout(limitTimer);
  const old=sharing;sharing=null;
  if(old)old.getTracks().forEach(t=>{t.onended=null;t.stop()});
  $("stream").srcObject=null;
  if(old)releaseCrop();
  $("connectPanel").hidden=false;$("liveSource").hidden=true;$("liveBadge").textContent="Off";
  $("shareA").checked=$("shareB").checked=false;
  seenFrame="";refreshAvailability();liveNotice(message);
}
function clearLive(){
  stopShare();$("incoming").value=$("background").value=$("chosen").value="";
  $("draftTone").textContent="";refreshReplies();
}
$("clearLive").onclick=clearLive;
$("stopLive").onclick=()=>stopShare("Sharing stopped. Clear live se drafts bhi hata sakte ho.");
$("pauseLive").onclick=()=>{pauseReading();liveNotice("Text reading paused. Window preview abhi bhi shared hai.")};
function liveCropChanged(){
  pauseReading();seenFrame="";
  $("follow").disabled=$("oneFrame").disabled=!selectionMade;
  liveNotice(selectionMade?"Crop check karo. Phir Start live reading dabao.":"Preview mein sirf chat bubbles ke around rectangle draw karo.");
}
$("side").onchange=liveCropChanged;
$("connect").onclick=async()=>{
  if(sharing)return;
  if(!localAvailable()||!navigator.mediaDevices?.getDisplayMedia){explainFeature("share");return}
  if(!$("shareA").checked||!$("shareB").checked){liveNotice("Window share karne ke liye dono apni permission confirm karein.");return}
  const token=++liveVersion;
  $("connect").disabled=true;
  try{
    const stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:3,max:6}},audio:false,monitorTypeSurfaces:"exclude",surfaceSwitching:"exclude",selfBrowserSurface:"exclude"});
    if(current!=="live"||token!==liveVersion||!$("shareA").checked||!$("shareB").checked){stream.getTracks().forEach(t=>t.stop());return}
    const track=stream.getVideoTracks()[0],type=track?.getSettings()?.displaySurface;
    if(!["window","browser"].includes(type)){
      stream.getTracks().forEach(t=>t.stop());stopShare("Sirf ek tab ya app window select karo. Entire screen allowed nahi hai.");return;
    }
    sharing=stream;
    track.onended=()=>stopShare("Screen sharing band ho gayi.");
    const video=$("stream");video.srcObject=stream;
    await video.play();
    if(sharing!==stream)return;
    $("connectPanel").hidden=true;$("liveSource").hidden=false;
    mountCrop("liveMount",video);liveCropChanged();
    limitTimer=setTimeout(()=>stopShare("10 minute ho gaye. Session band hai."),600000);
  }catch{stopShare("Sharing start nahi hui. Window permission aur browser support check karo, ya text paste karo.")}
  finally{refreshAvailability()}
};
function latestIncoming(rows,side){
  const last=rows.at(-1);
  if(!last||last.side!==side)return "";
  const parts=[];
  for(let i=rows.length-1;i>=0&&parts.length<4&&rows[i].side===side;i--)parts.unshift(rows[i].text);
  return parts.join(" ").slice(-2500);
}
async function readLive(once=false){
  if(!sharing||liveBusy||(!watching&&!once)||document.hidden||!selectionMade||$("modal").open)return;
  const v=liveVersion;
  liveBusy=true;
  try{
    const frame=cropData();
    if(!once&&frame===seenFrame)return;
    liveNotice("Windows par chat text padha ja raha hai…");
    const {rows,lang}=await localRead(frame);
    if(v!==liveVersion||!sharing||document.hidden)return;
    seenFrame=frame;
    const incoming=latestIncoming(rows,$("side").value);
    if(!incoming){
      $("incoming").value="";refreshReplies();
      liveNotice(rows.length?"Latest line partner ki taraf clear nahi hai. Side ya crop check karo.":"Text nahi mila. Chat ka zoom ya crop adjust karo.");return;
    }
    $("incoming").value=incoming;refreshReplies();
    liveNotice("Windows OCR · "+lang+" · Text aur speaker check kar lo. "+(watching?"Reading live.":""));
  }catch(e){if(v===liveVersion){pauseReading();liveNotice(e.message)}}
  finally{liveBusy=false}
}
$("follow").onclick=()=>{
  if(!sharing||!selectionMade)return;
  pauseReading();watching=true;seenFrame="";
  $("follow").disabled=$("oneFrame").disabled=true;$("pauseLive").disabled=false;
  $("liveBadge").textContent="Live · local only";readLive();readTimer=setInterval(()=>readLive(),3000);
};
$("oneFrame").onclick=()=>{pauseReading();readLive(true)};
document.addEventListener("visibilitychange",()=>{
  if(document.hidden&&sharing){pauseReading();liveNotice("Reading paused. Dono ko visible rakhkar Start live reading dabao.")}
});
window.addEventListener("pagehide",()=>{clearLive();forgetPicture()});
