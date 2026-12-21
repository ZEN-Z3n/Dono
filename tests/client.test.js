"use strict";
const test = require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const core=require("../ui/core.js");
test("WhatsApp timestamps, same name, Unicode, quoted colon",()=>{
 const r=core.parse("[12/21/26, 10:30:22 AM] A: Kya hua?\n21/12/2026, 10:32 pm - B: Aaj: kab?\na: सुनो");
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.names,["A","B"]);assert.equal(r.lines[1].text,"Aaj: kab?");
 assert.equal(r.lines[2].who,0);
});
test("Ambiguous speakers and text are blocked",()=>{
 for(const input of ["","A: hello","A: ok\nB: ok\nC: ok","A: ok\nB: ok\nNo name","A: hi\nB: hey\n"+"A: foo\n".repeat(200)]){
  assert.ok(core.parse(input).errors.length);
 }
});
test("Swapping labels does not change analysis",()=>{
 for(const s of core.samples){
  const r=core.parse(s.chat);assert.equal(r.errors.length,0);
  const a=core.report(r);const b=core.report({...r,names:r.names.slice().reverse()});
  assert.deepEqual(a.rows,b.rows);
 }
});
test("The sample identifies blame and dismissal with distinct rewrites",()=>{
 const r=core.report(core.parse(core.samples[0].chat));
 assert.equal(r.people[0].focus.tone,"Accusing");
 assert.equal(r.people[1].focus.tone,"Dismissive");
 assert.ok(r.people[1].positive.length>0);
 assert.match(core.insight(r.people[0].focus).rewrite,/reply/);
 assert.match(core.insight(r.people[1].focus).rewrite,/dhyaan/);
 assert.ok(r.shared.includes("Replies"));
});
test("Insults in both directions, Unicode and neutral statements",()=>{
 const r=core.report(core.parse("A: You idiot!\nB: tu chutiya hai\nA: ठीक है\nB: तुम पागल हो"));
 assert.deepEqual(r.people.map(p=>p.abuse.length),[1,2]);
 assert.equal(core.inspect("ok").tone,"Unclear");
 assert.equal(core.inspect("I am not sorry").good,false);
 assert.equal(core.inspect("Thanks for nothing").good,false);
 assert.equal(core.inspect("Aaj office mein tha").risk,false);
 assert.equal(core.inspect("I love you").tone,"Warm");
 assert.equal(core.inspect("Tum badal geye").risk,true);
 assert.equal(core.inspect("Tum haan bolo").risk,false);
});
test("A real threat pauses practice",()=>{
 assert.equal(core.report(core.parse("A: I will kill you\nB: Stop")).danger,true);
});
test("Practice detects phrases rather than fixed answers",()=>{
 assert.match(core.coach("bak bak band karo"),/Break/);
 assert.match(core.coach("Mujhe bura laga. Kya hum baat karein?"),/jawaab/);
});

// Minimal in-memory element doubles exercise the bundled script without a browser or network.
function fixture(mode="offline"){
 const page=fs.readFileSync(require.resolve(mode==="pages"?"../docs/index.html":"../Dono.html"),"utf8");
 const store={},calls=[];
 function el(id){return store[id]??=( {
   id,dataset:{},value:"",textContent:"",innerHTML:"",open:false,hidden:false,checked:false,disabled:false,
   classList:{toggle(){}},replaceChildren(){this.innerHTML=""},focus(){},close(){this.open=false},
   showModal(){this.open=true},removeAttribute(){},pause(){},load(){}
 });}
 const loc=mode==="pages"?{protocol:"https:",hostname:"example.github.io",pathname:"/dono/"}:
   mode==="local"?{protocol:"http:",hostname:"127.0.0.1"}:{protocol:"file:"};
 const sandbox=vm.createContext({document:{documentElement:{dataset:{dono:mode}},getElementById:el,querySelectorAll:()=>[],addEventListener(){}},
  window:{addEventListener(){},scrollTo(){}},location:loc,setTimeout(){},clearTimeout(){},clearInterval(){},
  AbortController,fetch:async(path,options)=>{calls.push([path,options.body?JSON.parse(options.body):null]);return {ok:true,json:async()=>path==="/status"?{board:"local",configured:false,localOCR:false}:{reply:"Helpful words"}}}});
 const run=src=>vm.runInContext(src,sandbox);
 for(const m of page.matchAll(/<script>([\s\S]*?)<\/script>/g))run(m[1]);
 return {run,el,calls,sandbox};
}
test("Bundle flows from example to insights, both perspectives, training and clear",()=>{
 const {el,run,calls}=fixture();
 el("use").onclick();el("analyze").onclick();
 assert.match(el("insights").innerHTML,/Mira/);assert.match(el("insights").innerHTML,/Aarav/);
 run("view=0;renderInsights()");assert.match(el("insights").innerHTML,/Aarav ka nazariya/);
 run("view=1;renderInsights()");assert.match(el("insights").innerHTML,/Mira ka nazariya/);
 run("go('practice')");el("entry").value="You idiot";el("quick").onclick();
 assert.match(el("practice").innerHTML,/insult/);
 run("person=1;renderPractice()");assert.doesNotMatch(el("practice").innerHTML,/You idiot/);
 run("clearAll()");el("yes").onclick();
 assert.equal(el("chat").value,"");assert.equal(run("report"),null);assert.equal(run("historyBy[0].length"),0);
 assert.equal(calls.length,0);
});
test("Practice and analysis respect both consents and only transmit selected data",async()=>{
 const {run,el,calls}=fixture();
 el("use").onclick();el("analyze").onclick();run("go('practice'); server={configured:true}");
 el("entry").value="How do I apologise?";el("aiCoach").onclick();
 assert.ok(el("modal").open);assert.ok(el("send").disabled);
 el("ok0").checked=true;el("ok0").onchange();await el("send").onclick();assert.equal(calls.length,0);
 el("ok1").checked=true;el("ok1").onchange();assert.equal(el("send").disabled,false);
 await el("send").onclick();assert.equal(calls.length,1);assert.equal(calls[0][0],"/coach");
 assert.equal(calls[0][1].lines[0].speaker,"A");assert.doesNotMatch(JSON.stringify(calls),/Mira|Aarav/);
 assert.match(el("practice").innerHTML,/Helpful words/);
 run("analyze(true)");
 assert.equal(el("ok0").checked,false);
 assert.equal(el("ok1").checked,false);
 assert.equal(el("send").disabled,true);
 await el("send").onclick();assert.equal(calls.length,1);
});
test("User content stays escaped",()=>{
 const {el}=fixture();
 el("chat").value="A: <img src=x>\nB: I am sorry <test>";el("analyze").onclick();
 assert.doesNotMatch(el("insights").innerHTML,/<img/);assert.match(el("insights").innerHTML,/&lt;img/);
});
test("Synthetic quiet gap and manual transcript",()=>{
 const {el,run,calls}=fixture();
 const levels=run("measurements(Float32Array.from({length:2000},(_,i)=>i<500||i>=1400?0.1:0),1000)");
 assert.match(levels,/1 quiet gaps/);
 el("speaker").value="Name";el("transcript").value="hello\nworld";el("addNote").onclick();
 assert.equal(el("chat").value,"Name: hello world");assert.equal(calls.length,0);
});
test("Five reply language options and a threat override",()=>{
 const {run,el,calls}=fixture();
 run("go('live')");
 const texts=new Set();
 for(const lang of ["en","hi","bn","banglish","hinglish"]){
   el("language").value=lang;el("exampleLive").onclick();
   const data=run("proposals");texts.add(data.gentle);
   assert.ok(data.clarify.length && data.boundary.length);
   if(lang==="bn")assert.match(data.clarify,/[\u0980-\u09ff]/);
   if(lang==="hi")assert.match(data.clarify,/[\u0900-\u097f]/);
 }
 assert.equal(texts.size,5);assert.equal(calls.length,0);
 el("incoming").value="I will kill you";el("incoming").oninput();
 assert.equal(run("proposals"),null);assert.ok(el("smartReplies").disabled);
});
test("Windows rows are ordered and timestamps removed, including last-sender check",()=>{
 const {run}=fixture();
 run("var rr=interpretWindows([{left:.61,right:.98,top:40,text:'Hello 8:36 pm'},{left:.06,right:.45,text:'Hi',top:1}])");
 assert.equal(run("rr[0].side"),"left");
 assert.equal(run("latestIncoming(rr,'left')"),"");
 assert.equal(run("latestIncoming(rr,'right')"),"Hello");
 assert.equal(run("interpretWindows([{left:.12,right:.88,text:'Hey'}])[0].side"),"unclear");
});
test("Screenshot review, manual speaker correction and add to chat",()=>{
 const {run,el,calls}=fixture();
 run("reviewRows([{side:'left',text:'Hello'},{side:'unclear',text:'Hey'}],'Local')");
 el("includeShot").onclick();assert.equal(el("chat").value,"");
 el("reviewShot").value="Partner: Hello\nMe: Hey";el("reverse").onclick();
 el("includeShot").onclick();assert.equal(el("chat").value,"Me: Hello\nPartner: Hey");
 assert.equal(el("reviewShot").value,"");assert.equal(calls.length,0);
});
test("Live reply data goes online only after two new approvals",async()=>{
 const {run,el,calls}=fixture();
 run("server={configured:true};go('live')");el("language").value="bn";
 el("incoming").value="Hi";el("background").value="Today";el("smartReplies").onclick();
 el("ok0").checked=true;await el("send").onclick();assert.equal(calls.length,0);
 el("ok1").checked=true;el("ok1").onchange();await el("send").onclick();
 assert.equal(calls[0][0],"/reply");
 assert.deepEqual(Object.keys(calls[0][1]).sort(),["consent","context","incoming","language"]);
 assert.equal(calls[0][1].language,"bn");
});
test("Capture requires both checks and rejects whole-screen sharing",async()=>{
 const {run,el,sandbox}=fixture();let requested=0,stopped=0;
 sandbox.navigator={mediaDevices:{getDisplayMedia:async()=>{
    requested++;const track={getSettings:()=>({displaySurface:"monitor"}),stop(){stopped++}};
    return {getVideoTracks:()=>[track],getTracks:()=>[track]};
 }}};
 run("server={configured:false,localOCR:true};go('live')");
 el("shareA").checked=true;await el("connect").onclick();assert.equal(requested,0);
 el("shareB").checked=true;await el("connect").onclick();
 assert.equal(requested,1);assert.equal(stopped,1);assert.equal(run("sharing"),null);
 assert.equal(el("shareA").checked,false);
});
test("Changed frame triggers a local read, identical frames are skipped, typing pauses",async()=>{
 const {run,el,sandbox}=fixture();let n=0;
 sandbox.fetch=async(path,opt)=>{
   n++;assert.equal(path,"/local-read");assert.equal(JSON.parse(opt.body).localOnly,true);
   return {ok:true,json:async()=>({lines:[{text:"Tum badal gaye",top:5,left:.04,right:.46}],lang:"en-GB"})};
 };
 el("side").value="left";
 run("server={localOCR:true}; sharing={}; watching=true;selectionMade=true;cropData=()=>'sample'");
 await run("readLive()");await run("readLive()");
 assert.equal(n,1);assert.equal(el("incoming").value,"Tum badal gaye");
 assert.match(run("proposals.clarify"),/badal/);
 el("incoming").oninput();assert.equal(run("watching"),false);
});
test("Private board uses actual evidence and does not transmit chats",()=>{
 const {el,run,calls}=fixture();
 run("go('board')");assert.match(el("boardBody").innerHTML,/Try example/);
 el("use").onclick();el("analyze").onclick();run("go('board')");
 const html=el("boardBody").innerHTML;
 assert.match(html,/Mira/);assert.match(html,/Aarav/);
 assert.match(html,/Chat #/);assert.match(html,/shared milestones/);
 assert.equal(calls.length,0);
 el("worldTab").onclick();assert.match(el("boardBody").innerHTML,/standalone demo/);
 assert.doesNotMatch(el("boardBody").innerHTML,/Mira|Aarav/);
 assert.equal(calls.length,0);
});
test("Repeated phrases cannot multiply points, risky lines are excluded",()=>{
 const {el,run}=fixture();
 el("chat").value="A: Sorry\nA: Sorry\nB: idiot, I understand";
 el("analyze").onclick();
 assert.equal(run("privateProgress(report.people[0],[]).score"),1);
 assert.equal(run("privateProgress(report.people[1],[]).score"),0);
 assert.equal(run("privateProgress(report.people[0],[{role:'me',source:'question',text:'Can we talk?'}]).score"),1);
 assert.equal(run("privateProgress(report.people[0],[{role:'me',source:'draft',text:'Can we talk?'}]).score"),3);
});
test("Warnings pause private rankings",()=>{
 const {el,run}=fixture();el("chat").value="A: I will kill you\nB: Please stop";
 el("analyze").onclick();run("go('board')");
 assert.match(el("boardBody").innerHTML,/Ranking paused/);
 assert.doesNotMatch(el("boardBody").innerHTML,/scoreBadge/);
});
test("World check-in sends only a role pass, action and UTC day",async()=>{
 const {run,el,sandbox}=fixture(),bodies=[];
 el("use").onclick();el("analyze").onclick();
 sandbox.fetch=async(path,opts)=>{
   assert.equal(path,"/board");bodies.push(JSON.parse(opts.body));
   return {ok:true,json:async()=>({day:"2026-12-21",start:"2026-12-21",entries:[],total:0,
      pair:{you:"A",alias:"Mint 123",joined:true,confirmed:true,partner:false}})};
 };
 run("server={board:'shared'};rememberPass('test-pass');go('board');setTab('world')");
 await run("boardRequest('state')");await run("boardRequest('confirm')");
 assert.deepEqual(bodies[1],{key:"test-pass",action:"confirm",day:"2026-12-21"});
 assert.doesNotMatch(JSON.stringify(bodies),/Mira|Aarav|message|chat/);
 assert.match(el("boardBody").innerHTML,/Withdraw today/);
 assert.doesNotMatch(el("boardBody").innerHTML,/test-pass/);
});
for(const mode of ["offline","pages"]){
 test(mode+" handles unavailable controls without sending anything",async()=>{
  const {el,run,calls}=fixture(mode);
  for(const id of ["deep","transcribe","readShot","smartReplies","connect"]){
    await el(id).onclick();
    assert.equal(el("modal").open,true,id);
    assert.equal(el("modalTitle").textContent,"Under development",id);
    assert.match(el("modalBody").innerHTML,/fallback/);
    el("close").onclick();
  }
  run("shot=source={};");
  el("cloudShot").onclick();assert.match(el("modalBody").innerHTML,/AI screenshot/);
  el("close").onclick();run("source=shot=null");
  el("use").onclick();el("deep").onclick();el("fallback").onclick();
  assert.equal(run("current"),"insights");
  run("go('practice')");el("entry").value="Mujhe bura laga";el("aiCoach").onclick();
  assert.equal(el("modalTitle").textContent,"Under development");
  el("fallback").onclick();assert.match(el("practice").innerHTML,/Mujhe bura laga/);
  run("go('board')");el("worldTab").onclick();
  assert.match(el("boardBody").innerHTML,/Under development/);
  assert.equal(calls.length,0);
  assert.equal(el("saveOffline").hidden,mode!=="pages");
  if(mode==="pages")assert.equal(el("openRepo").href,"https://github.com/example/dono");
 });
 test(mode+" can start from empty Insights or Practice",()=>{
   for(const view of ["insights","practice"]){
     const {el,run,calls}=fixture(mode);run("go('"+view+"')");
     assert.match(el("modalBody").innerHTML,/Try example/);el("startGuide").onclick();
     assert.equal(run("current"),view);assert.equal(calls.length,0);
   }
 });
}
test("Local launcher with no key explains setup, retains working basic mode",async()=>{
 const {el,run,calls}=fixture("local");
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(calls.map(t=>t[0]),["/status"]);
 assert.equal(run("server.board"),"local");
 el("deep").onclick();assert.equal(el("modalTitle").textContent,"Setup required");
 assert.match(el("modalBody").innerHTML,/Start-Dono-AI.cmd/);
 el("close").onclick();el("use").onclick();el("analyze").onclick();
 assert.equal(run("current"),"insights");assert.equal(calls.length,1);
});
