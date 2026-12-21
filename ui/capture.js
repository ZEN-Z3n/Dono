let shot=null,shotVersion=0,source=null,rect=[0,0,1,1],selectionMade=false,anchor=null,paintTimer,sourceSize="",savedCrop=null;
const canvas=$("cropCanvas"),edgeIds=["leftEdge","topEdge","rightEdge","bottomEdge"];
const sizeOf=src=>[src.videoWidth||src.naturalWidth||src.width,src.videoHeight||src.naturalHeight||src.height];
function releaseCrop(){
  if(shot&&source===shot)savedCrop=rect.slice();
  clearInterval(paintTimer);source=null;anchor=null;selectionMade=false;
  canvas.width=canvas.height=1;
  if($("cropHome").append)$("cropHome").append($("cropEditor"));
}
function mountCrop(target,src){
  releaseCrop();source=src;$("cropCanvas").hidden=false;
  sourceSize=sizeOf(src).join("x");
  $(target).append($("cropEditor"));rect=[0,0,1,1];paintCrop();
  if(src===$("stream"))paintTimer=setInterval(()=>{if(!document.hidden&&sharing)paintCrop()},500);
}
function mountShot(){
  if(!shot||source===shot)return;
  mountCrop("shotMount",shot);refreshAvailability();
  if(savedCrop){rect=savedCrop.slice();paintCrop()}
}
function paintCrop(){
  if(!source)return;
  const [w,h]=sizeOf(source);if(!w||!h)return;
  if(w+"x"+h!==sourceSize&&source===$("stream")){
    sourceSize=w+"x"+h;selectionMade=false;rect=[0,0,1,1];liveCropChanged();
  }
  const scale=Math.min(1,1140/w,1200/h);
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  const ctx=canvas.getContext("2d"),cw=canvas.width,ch=canvas.height;
  ctx.drawImage(source,0,0,cw,ch);
  const [l,t,r,b]=rect.map((p,i)=>p*(i%2?ch:cw));
  ctx.fillStyle="#201437a0";
  ctx.fillRect(0,0,cw,t);ctx.fillRect(0,b,cw,ch-b);ctx.fillRect(0,t,l,b-t);ctx.fillRect(r,t,cw-r,b-t);
  ctx.strokeStyle="#9270ff";ctx.lineWidth=4;ctx.strokeRect(l,t,r-l,b-t);
  edgeIds.forEach((id,i)=>$(id).value=Math.round(rect[i]*100));
  $("region").textContent=Math.round(w*(rect[2]-rect[0]))+" × "+Math.round(h*(rect[3]-rect[1]))+" px";
}
function regionChanged(valid=true){
  selectionMade=valid;
  if(source===$("stream"))liveCropChanged();
  else{shotVersion++;$("readShot").disabled=false;$("imageStatus").textContent="Crop change hua. Text dobara read karo."}
  paintCrop();
}
function point(e){
  const box=canvas.getBoundingClientRect();
  return [(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height].map(x=>Math.max(0,Math.min(1,x)));
}
canvas.onpointerdown=e=>{
  if(!source)return;
  if(sharing)pauseReading();
  canvas.setPointerCapture(e.pointerId);anchor=point(e);
};
canvas.onpointermove=e=>{
  if(!anchor)return;
  const [x,y]=point(e),[a,b]=anchor;
  rect=[Math.min(x,a),Math.min(y,b),Math.max(x,a),Math.max(y,b)];paintCrop();
};
canvas.onpointerup=canvas.onpointercancel=()=>{
  if(!anchor)return;
  anchor=null;
  const valid=rect[2]-rect[0]>=.04&&rect[3]-rect[1]>=.04;
  if(!valid)rect=[0,0,1,1];
  regionChanged(valid);
};
edgeIds.forEach((id,i)=>$(id).oninput=()=>{
  const value=Number($(id).value)/100;
  rect[i]=i<2?Math.min(value,rect[i+2]-.04):Math.max(value,rect[i-2]+.04);
  regionChanged(true);
});
$("resetCrop").onclick=()=>{rect=[0,0,1,1];regionChanged(false)};
function cropData(){
  if(!source||anchor)throw new Error("Pehle crop complete karo.");
  const [w,h]=sizeOf(source);
  if(!w||!h||sourceSize!==w+"x"+h)throw new Error("Preview size badla hai. Crop dobara select karo.");
  const [l,t,r,b]=rect,sw=(r-l)*w,sh=(b-t)*h;
  if(sw<34||sh<15)throw new Error("Thoda bada area chuno.");
  const scale=Math.min(2000/sw,2000/sh,Math.sqrt(2300000/(sw*sh)),1.4);
  const c=document.createElement("canvas");c.width=Math.round(sw*scale);c.height=Math.round(sh*scale);
  const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);
  ctx.drawImage(source,w*l,h*t,sw,sh,0,0,c.width,c.height);
  const data=c.toDataURL("image/png").split(",")[1];c.width=c.height=1;
  if(!data||data.length>8000000)throw new Error("Image ka thoda chhota crop chuno.");
  return data;
}
function interpretWindows(lines){
  const result=[];
  for(const row of [...lines].sort((a,b)=>a.top-b.top)){
    const text=row.text.replace(/\s*\b\d{1,2}[:.]\d\d(?:\s*[ap]\.?m\.?)?\s*[✓✔]*$/i,"").trim();
    if(!text||/^(?:today|yesterday|online|typing…?|message|type a message|delivered|seen|read|edited|[✓✔\s]+)$/i.test(text))continue;
    const center=(row.left+row.right)/2;
    const side=center<.475?"left":center>.525?"right":"unclear";
    result.push({side,text});
  }
  return result;
}
async function localRead(png){
  if(!localAvailable())throw new Error("Windows par Start-Dono.cmd chalao, ya text manually likho.");
  const r=await fetch("/local-read",{method:"POST",headers:{"Content-Type":"application/json","X-Dono":"1"},cache:"no-store",body:JSON.stringify({png,localOnly:true})});
  const data=await r.json();
  if(!r.ok)throw new Error(data.error||"Windows reader fail hua.");
  return {rows:interpretWindows(data.lines),lang:data.lang};
}
function forgetPicture(){
  shotVersion++;if(shot&&source===shot)releaseCrop();shot?.close?.();shot=null;savedCrop=null;
  $("picture").value=$("reviewShot").value="";$("imageStatus").textContent="";
  $("shotSource").hidden=true;$("drop").hidden=false;$("readShot").disabled=false;
}
function imageError(msg){$("imageStatus").textContent=msg}
function reviewRows(rows,mode){
  const text=rows.map(r=>({left:"Partner",right:"Me",unclear:"Check"}[r.side]+": "+r.text.replace(/\s*[\r\n]+\s*/g," "))).join("\n");
  $("reviewShot").value=text;
  imageError(text?mode+" · Left = Partner, right = Me. Check wali line ka speaker khud likho. Time aur captions hata do.":"Message nahi mila. Crop ya text khud check karo.");
}
async function importPicture(file){
  if($("modal").open)return;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>12582912){toast("PNG, JPG ya WebP image chuno, 12 MB tak.");return}
  if(shot&&$("reviewShot").value.trim()){
    confirmAction("Screenshot replace karein?","Purani screenshot aur uska review text hat jaayega.","Replace",()=>{forgetPicture();importPicture(file)});
    return;
  }
  const id=++shotVersion;
  try{
    const bitmap=await createImageBitmap(file);
    if(id!==shotVersion){bitmap.close();return}
    if(bitmap.width*bitmap.height>32000000){bitmap.close();throw new Error()}
    if(current!=="input")go("input");
    forgetPicture();shot=bitmap;
    $("drop").hidden=true;$("shotSource").hidden=false;
    pane("image");
    imageError(localAvailable()?"Crop karke Read on Windows dabao.":"Text khud likho. Automatic reading ke liye ZIP se Start-Dono.cmd kholo.");
  }catch{toast("Screenshot open nahi hua. Chhoti PNG ya JPG try karo.")}
}
$("imageTab").onclick=()=>pane("image");
$("uploadShot").onclick=()=>$("picture").click();
$("picture").onchange=e=>{const f=e.target.files[0];e.target.value="";if(f)importPicture(f)};
$("drop").ondragover=e=>e.preventDefault();
$("drop").ondrop=e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)importPicture(f)};
document.addEventListener("paste",e=>{
  if($("modal").open||current!=="input")return;
  const file=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith("image/"));
  if(file){e.preventDefault();importPicture(file)}
});
$("forgetShot").onclick=forgetPicture;
$("readShot").onclick=async()=>{
  if(!localAvailable()){explainFeature("ocr");return}
  const id=++shotVersion;
  $("readShot").disabled=true;imageError("Reading on this device…");
  try{
    const {rows,lang}=await localRead(cropData());
    if(shotVersion===id)reviewRows(rows,"Windows OCR "+lang);
  }catch(e){if(id===shotVersion)imageError(e.message)}
  finally{if(shotVersion===id)$("readShot").disabled=false}
};
$("reviewShot").oninput=()=>{shotVersion++;$("readShot").disabled=false};
$("cloudShot").onclick=()=>{
  if(!shot||source!==shot)return;
  if(!configured()){explainFeature("extract");return}
  try{
    const png=cropData(),id=++shotVersion;
    $("readShot").disabled=false;
    consent("extract",["Aap","Partner"],"Sirf neeche dikh raha screenshot crop OpenAI ko jaayega. Naam, phone aur photos pehle crop karo.","",()=>({png}),out=>{
      if(id===shotVersion)reviewRows(out.messages,"AI reading");
    });
    const preview=document.createElement("img");preview.src="data:image/png;base64,"+png;
    preview.alt="Exact image to be sent";preview.className="previewShot";$("modalBody").firstElementChild.after(preview);
  }catch(e){imageError(e.message)}
};
$("reverse").onclick=()=>{
  $("reviewShot").value=$("reviewShot").value.replace(/^(Me|Partner):/gm,(_,who)=>who==="Me"?"Partner:":"Me:");
  $("reviewShot").oninput();
};
function reviewText(){
  const raw=$("reviewShot").value.trim();
  if(!raw||/^Check\s*:/im.test(raw)){imageError("Pehle text aur Check wali lines ka speaker confirm karo.");return ""}
  if(raw.length>30000){imageError("30,000 characters tak ka hissa chuno.");return ""}
  return raw;
}
$("includeShot").onclick=()=>{
  const raw=reviewText();if(!raw)return;
  const combined=[$("chat").value.trim(),raw].filter(Boolean).join("\n");
  const data=Dono.parse(combined);
  if(data.names.length>2){imageError("Existing chat ke names use karo. Me aur Partner ko unhi names se replace karo.");return}
  if((data.errors.length&&data.names.length!==1)||combined.length>30000||data.lines.length>200||data.lines.length!==combined.split(/\r?\n/).filter(l=>l.trim()).length){
    imageError(data.errors[0]||"Format check karo. Har line Naam: message honi chahiye.");return;
  }
  $("chat").value=combined;forgetPicture();invalidate();pane(false);toast("Chat mein text jud gaya. Analysis se pehle check karo.");
};
$("shotReply").onclick=()=>{
  const raw=reviewText();if(!raw)return;
  const lines=raw.split("\n").filter(x=>x.trim()),partner=lines.filter(t=>/^Partner\s*:/i.test(t)).at(-1);
  if(!partner){imageError("Partner ki latest line ko Partner: se start karo.");return}
  clearLive();$("incoming").value=partner.replace(/^Partner\s*:\s*/i,"").slice(0,2500);
  go("live");liveNotice("Screenshot se latest Partner line li hai. Text ek baar check kar lo.");
};
refreshAvailability();
