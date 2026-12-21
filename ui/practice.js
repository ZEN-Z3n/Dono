function renderPractice(){
  let html=heading(true);
  if(unsafe()){$("practice").innerHTML=html;return}
  const p=report.people[person],v=ai?.["AB"[person]],m=v?report.rows[v.line-1]:p.focus;
  const previous=historyBy[person];
  $("practice").innerHTML=html+switches(false,person)+`<div class="workspace">
    <div class="card panel lilac stack"><h2>${esc(p.name)} ki practice</h2>${quote(m)}
    <p>${esc(v?.improve||Dono.insight(m).why)}</p><details><summary>Ek example dekho</summary><p>${esc(v?.rewrite||Dono.insight(m).rewrite)}</p></details>
    <button class="outline" data-personal="${person}">Personal feedback</button></div>
    <div class="card panel"><div class="row spread"><h2>Reply coach</h2><button class="plain" id="resetPractice">Clear practice</button></div>
    <div class="thread" id="thread">${bubble("Dono",exercisePrompt(),false)}
    ${previous.map(t=>bubble(t.role==="me"?p.name:t.source,t.text,t.role==="me")).join("")}</div>
    <label for="entry">Tumhara reply ya sawaal</label>
    <textarea id="entry" autocomplete="off" spellcheck="false" maxlength="1200" placeholder="Mujhe bura laga jab…"></textarea>
    <div class="actions"><button class="primary grow" id="quick">Check draft</button><button class="outline grow${configured()?"":" limited"}" id="aiCoach">${ico("spark")} Ask AI coach</button></div>
    <p class="tinyline">Check draft sirf words dekhta hai. Sawaal ya context ke liye AI coach chuno. Yeh practice partner ko send nahi hogi. Iss device par dono dekh sakte hain.</p></div></div>`;
  $("entry").value=drafts[person];
  $("entry").oninput=()=>drafts[person]=$("entry").value;
  $("quick").onclick=()=>submitDraft(false);$("aiCoach").onclick=()=>submitDraft(true);
  $("resetPractice").onclick=()=>confirmAction("Practice clear karein?",p.name+" ke drafts aur replies hat jaayenge.","Clear",()=>{historyBy[person]=[];drafts[person]="";renderPractice()});
  $("thread").scrollTop=$("thread").scrollHeight;
}
function submitDraft(cloud){
  if(cloud&&!configured()){explainFeature("coach");return}
  const who=person,entry=$("entry").value.trim(),past=historyBy[who];
  if(!entry){toast("Pehle apna draft ya sawaal likho.");$("entry").focus();return}
  const reply=text=>{
    past.push({role:"me",source:cloud?"question":"draft",text:entry},{role:"coach",source:cloud?"Dono · AI":"Dono · Basic",text});
    drafts[who]="";renderPractice();$("entry").focus({preventScroll:true});
  };
  if(!cloud){
    const evidence=ai?.["AB"[who]]?.line;
    reply(coachWords(entry,evidence?report.rows[evidence-1]:report.people[who].focus));return
  }
  const lines=toAPI({lines:report.rows}),speaker="AB"[who],history=past.slice(-6).map(({role,text})=>({role,text}));
  const payload={lines,speaker,entry,history};
  consent("coach",report.people.map(p=>p.name),"Chat, selected speaker, is view ki pichhli 3 practice exchanges tak aur naya draft AI coach ko jaayega.",sentLines(lines)+"\n\nSpeaker "+speaker+"\n"+history.map(t=>t.role+": "+t.text).join("\n")+"\nDraft: "+entry,()=>payload,r=>reply(r.reply));
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  const {action,train,personal,person:choice}=b.dataset;
  if(action==="edit"){pane(false);go("input")}
  if(action==="clear")clearAll();
  if(action==="deep")analyze(true);
  if(choice!==undefined){
    if(current==="insights"){view=+choice;if(view!==-1)person=view;renderInsights()}
    else{person=+choice;renderPractice()}
  }
  if(train!==undefined){person=+train;go("practice")}
  if(personal!==undefined){view=+personal;go("insights")}
});
let recorder=null,stream=null,clock=null,micSeq=0,loadingMic=false;
function stopTracks(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null}
function stopMic(){
  if(recorder?.state==="recording")recorder.stop();
  stopTracks();clearInterval(clock);
  $("record").innerHTML=ico("mic")+" Record";$("timer").textContent="Max 12 MB";
}
function resetAudio(){
  micSeq++;stopMic();recorder=null;loadingMic=false;$("record").disabled=false;
  if(audio?.url)URL.revokeObjectURL(audio.url);
  audio=null;$("player").pause();$("player").removeAttribute("src");$("player").load();
  $("audioBox").hidden=true;$("levels").textContent="";$("transcript").value="";$("audioFile").value="";
}
function measurements(signal,rate){
  const step=Math.max(1,Math.round(rate*.05)),power=[];
  for(let i=0;i<signal.length;i+=step){
    let sum=0,n=Math.min(step,signal.length-i);
    for(let s=0;s<n;s++)sum+=signal[i+s]**2;
    power.push(Math.sqrt(sum/n));
  }
  const secs=signal.length/rate;
  if(!power.length)return "Awaaz clear nahi mili.";
  const sorted=power.slice().sort((a,b)=>a-b);
  const high=sorted[Math.floor(.95*sorted.length)],threshold=Math.max(0.004,high*.13);
  let silence=0,pauses=0,started=false;
  const active=[];
  for(const rms of power){
    if(rms<threshold){silence++;continue}
    if(started&&silence>=10)pauses++;
    started=true;silence=0;active.push(rms);
  }
  if(!active.length)return `${secs.toFixed(1)}s · Recording bahut quiet hai. Playback check karo.`;
  active.sort((a,b)=>a-b);
  const change=Math.round(20*Math.log10(active[Math.floor(active.length*.9)]/active[Math.floor(active.length*.1)]));
  return `${secs.toFixed(1)}s · ${pauses} quiet gaps (≥0.5s) · ${change} dB volume variation (P10–P90)`;
}
async function audioPreview(file,ext){
  if(!file.size||file.size>12*1024*1024){error("Audio 12 MB tak hona chahiye aur file empty nahi honi chahiye.");return}
  if(!["mp3","m4a","mp4","webm","ogg","wav","flac","mpeg","mpga"].includes(ext)){error("MP3, WAV, OGG, M4A, FLAC ya WebM audio chuno.");return}
  resetAudio();error();
  const clip=audio={file,ext,url:URL.createObjectURL(file),info:"Audio ke volume ki reading nahi mili."};
  $("player").src=clip.url;$("audioBox").hidden=false;$("levels").textContent="Checking audio…";
  const el=$("player");
  el.onloadedmetadata=async()=>{
    if(audio!==clip)return;
    if(el.duration>300&&Number.isFinite(el.duration)){
      resetAudio();error("5 minute tak ka voice note chuno.");return;
    }
    let ctx;
    try{
      if(!Number.isFinite(el.duration)&&file.size>3000000)throw new Error();
      ctx=new AudioContext({sampleRate:16000});
      const buf=await ctx.decodeAudioData(await file.arrayBuffer());
      clip.info=measurements(buf.getChannelData(0),buf.sampleRate);
    }catch{}finally{if(ctx)ctx.close();if(audio===clip)$("levels").textContent=clip.info+" · Volume se mood confirm nahi hota."}
  };
  el.onerror=()=>{if(audio===clip)$("levels").textContent="Browser playback unavailable. File ko check karo."};
}
$("removeAudio").onclick=()=>{resetAudio();error()};
$("uploadAudio").onclick=()=>{if(recorder||loadingMic){toast("Pehle recording stop karo.");return}$("audioFile").click()};
$("audioFile").onchange=e=>{
  let file=e.target.files[0];e.target.value="";if(!file)return;
  let ext=file.name.split(".").pop().toLowerCase();
  if(ext==="opus")ext="ogg";
  audioPreview(file,ext);
};
$("record").onclick=async()=>{
  if(recorder){stopMic();return}
  if(loadingMic)return;
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){explainFeature("mic");return}
  error();const seq=++micSeq;loadingMic=true;$("record").disabled=true;
  try{
    const mic=await navigator.mediaDevices.getUserMedia({audio:true});
    if(seq!==micSeq||current!=="input"||$("voicePane").hidden){mic.getTracks().forEach(t=>t.stop());return}
    stream=mic;const pieces=[],rec=recorder=new MediaRecorder(mic);
    rec.ondataavailable=e=>{if(e.data.size)pieces.push(e.data)};
    rec.onstop=()=>{
      if(seq!==micSeq)return;
      recorder=null;stopMic();
      const mime=rec.mimeType||pieces[0]?.type||"audio/webm";
      audioPreview(new Blob(pieces,{type:mime}),mime.includes("mp4")?"mp4":mime.includes("ogg")?"ogg":"webm");
    };
    rec.onerror=()=>{stopMic();error("Mic error. File upload karo.")};
    rec.start();let sec=0;$("timer").textContent="Recording · 0s";$("record").innerHTML=ico("stop")+" Stop";
    clock=setInterval(()=>{$("timer").textContent=`Recording · ${++sec}s`;if(sec>=180)stopMic()},1000);
  }catch{stopMic();recorder=null;error("Mic access nahi mila. File upload kar sakte ho.")}
  finally{loadingMic=false;$("record").disabled=false}
};
function base64File(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(",")[1]);reader.onerror=()=>reject(new Error("File padh nahi paaye."));reader.readAsDataURL(file)
  });
}
function voiceName(){
  const name=$("speaker").value.trim(),names=Dono.parse($("chat").value).names;
  if(!name||name.includes(":")||name.includes("\n")){error("Speaker ka naam likho, jaise Mira.");return}
  if(names.length>=2&&!names.some(n=>n.toLowerCase()===name.toLowerCase())){error("Chat mein jo do naam hain unmein se ek chuno.");return}
  return name;
}
$("transcribe").onclick=()=>{
  if(!configured()){explainFeature("transcribe");return}
  const name=voiceName();if(!audio||!name||recorder||loadingMic)return;
  const clip=audio,other=Dono.parse($("chat").value).names.find(n=>n.toLowerCase()!==name.toLowerCase());
  consent("transcribe",[name,other||"Doosre partner"],`Sirf ${name} ka selected audio (${(clip.file.size/1024).toFixed(0)} KB) transcript banane ke liye jaayega. Pehle note sun lo. Chat text nahi bhejenge.`,"",async()=>({ext:clip.ext,audio:await base64File(clip.file)}),out=>{
    if(clip===audio){$("transcript").value=out.text;toast("Transcript ko check karke chat mein jodo.")}
  });
};
$("addNote").onclick=()=>{
  if(recorder||loadingMic)return error("Pehle recording stop karo.");
  const name=voiceName();if(!name)return;
  const text=$("transcript").value.trim().replace(/\s*\r?\n\s*/g," ");
  if(!text)return error("Pehle transcript likho ya AI transcript use karo.");
  const chat=[$("chat").value.trim(),name+": "+text].filter(Boolean).join("\n");
  if(chat.length>30000)return error("Chat aur transcript mila kar maximum 30,000 characters rakh sakte ho.");
  if(audio)voiceNotes.push({name,info:audio.info});
  $("chat").value=chat;resetAudio();$("speaker").value="";invalidate();pane(false);$("chat").scrollTop=$("chat").scrollHeight;toast("Transcript chat mein jud gaya.");
};
window.addEventListener("pagehide",()=>{
  if($("modal").open)dismiss();resetAudio();$("chat").value=$("speaker").value="";voiceNotes=[];invalidate();go("input");pane(false);
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&recorder)stopMic()});
