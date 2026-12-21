'use strict';
const Dono = (() => {
  const samples = [
    {title:"Late replies", chat:`Mira: Tum badal gaye ho. Aaj bhi mere message ka reply nahi aaya.
Aarav: Yaar, bak bak band karo. Meeting mein tha.
Mira: Mujhe bura laga. Bas ek chhota sa update chahiye tha.
Aarav: Sorry, aise nahi bolna tha. Agli baar busy hua toh message kar dunga.
Mira: Thank you. Kya hum raat ko call kar sakte hain?`},
    {title:"Thoda space", chat:`Kabir: We need to talk. Abhi call karo!
Riya: I feel overwhelmed. Mujhe thoda time chahiye.
Kabir: You always run away. Tumhe meri parwah hi nahi hai.
Riya: Main abhi break chahti hoon. 8 baje call karein?
Kabir: Okay, I understand. 8 baje baat karte hain.`},
    {title:"Trust", chat:`Aadi: Agar pyaar hai toh password do.
Noor: Password private hai. Mujhe uncomfortable lag raha hai.
Aadi: Tum hamesha kuch chhupati ho.
Noor: Mujhe trust chahiye. Kya hum uss baat pe discuss kar sakte hain jo tumhe pareshaan kar rahi hai?`}
  ];
  const clean = x=>x.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,"").trim();
  function parse(input) {
    const names=[], lines=[], errors=[];
    if(input.length>30000) errors.push("30,000 characters tak ka ek hissa chuno.");
    const rows=clean(input).split(/\r?\n/);
    rows.forEach((row,i)=>{
      let v=clean(row);
      if(!v) return;
      v=v.replace(/^(?:\[\d[^\]]{2,55}\]\s*|\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{1,4},?\s+\d{1,2}:\d\d(?::\d\d)?(?:\s*[ap]\.?m\.?)?\s*[-–]\s*|\d{1,2}:\d\d(?:\s*[ap]m)?\s*[-–]\s*)/i,"");
      if(/^(?:messages and calls are end-to-end encrypted|you created group|you blocked this contact)/i.test(v))return;
      const m=v.match(/^([^:\n]{1,48})\s*:\s*(.+)$/u);
      if(!m || !clean(m[1]) || !clean(m[2]) || /^https?$/i.test(clean(m[1]))) {
        if(errors.length<2)errors.push(`Line ${i+1} ko “Naam: message” format mein likho.`);
        return;
      }
      if(/^(?:<media omitted>|this message was deleted|<attached:.*>)$/i.test(clean(m[2])))return;
      const name=clean(m[1]),key=name.toLowerCase();
      let who=names.findIndex(n=>n.toLowerCase()===key);
      if(who<0)who=names.push(name)-1;
      lines.push({who,text:clean(m[2]),id:lines.length+1});
    });
    if(names.length>2) errors.unshift("Sirf do logon ki chat rakho. Teen ya zyada naam mile.");
    if(names.length<2 && errors.length===0)errors.push("Dono ki kam se kam ek-ek line chahiye.");
    if(lines.length>200) errors.unshift("200 se kam messages ka ek hissa chuno.");
    return {names,lines,errors};
  }
  // The quick check only detects visible wording. Its counts are per message.
  const rules=[
    ["threat","Dhamki","risk",/\b(?:maar (?:dalunga|dunga|dungi|dalungi|doonga)|jaan se maar|thappad (?:mar|maar)|kill you|hurt you if|hit you|beat you up|(?:photos?|pics?|video|nudes?) (?:viral|leak|public)|leak your|i['’]?ll ruin you)\b|मार दूँगा|मार दूंगा|মেরে ফেল/iu,
      "Is line mein dhamki jaise shabd hain. Agar yeh real threat hai toh argument rokna aur safe rehna pehle aata hai.",
      "Main yeh baat yahin rok raha hoon. Dhamki dena galat hai."],
    ["control","Dabav","risk",/\b(?:password (?:do|de|bhej|batao)|send (?:me )?your (?:password|live location)|prove (?:that )?you love me|agar (?:mujhse )?(?:pyaar|pyar).*?(?:toh?|then) |live location bhej|if you (?:really )?love me[,]? (?:then |you['’]?ll |give |send ))/i,
      "Pyaar ki shart ya private access ki demand se mana karne ki jagah kam ho sakti hai.",
      "Mujhe insecurity ho rahi hai. Tumhari privacy ka respect hai. Kya hum iski wajah par baat kar sakte hain?"],
    ["insult","Gaali / insult","risk",/\b(?:ch[uoo]+tiy[ae]+|ch[uoo]+tiye|bhosd\w*|bhench\w*|behench\w*|madarch\w*|mc|bc|bkl|gand[uú]|haram[kz]\w*|kam[i]+n[ae]|kutt[aiye]+|saal[ae]|stupid|idiot|loser|moron|bitch|asshole|dumbass|fuck(?:ing)? (?:you|off|idiot)|worthless|bewak[oou]+f|pagal(?: hai| ho)?|boka ?choda|balchoda)\b|चूतिय|साला|बेवकूफ|पागल|বোকাচোদা|গাধা/iu,
      "Ye shabd insult ki tarah lag sakte hain. Dekho kis ko bole gaye, aur kya ye kisi aur ki baat quote kar rahe the.",
      "Mujhe gussa aa raha hai. Main bura bolne se pehle rukna chahta hoon. Thodi der baad baat karein?"],
    ["dismiss","Baat kaatna","risk",/\b(?:bak\s*bak|bakwas|bakwaas|chup (?:kar|ho|rah)|shut (?:the \w+ )?up|drama (?:band|mat|kar)|stop (?:your )?drama|overreact(?:ing)?|i don['’]?t care|mujhe (?:koi )?far[aqk]+ nahi padta|faltu (?:ki )?baat|who cares)\b|बकबक|चुप कर|বকবক|চুপ কর/i,
      "Baat ko side karne se doosre ko lag sakta hai ki tum sunna hi nahi chahte. Break ki zarurat seedhe bolo.",
      "Abhi mera dhyaan bat raha hai. Tumhari baat important hai. 20 minute baad araam se sunoon?"],
    ["blame","General blame","risk",/\b(?:(?:tum|tu|aap|tumi)\s+(?:toh? |bilkul |bahut |bohot |kitn[aei] |ekdum |hi )?(?:badal (?:g[aey]+[iyea]*|gye|gayi|gyi)|hamesha|har baar|kabhi (?:bhi )?(?:nahi|nhi|nai)|sob somoy|bodle)|tumhe (?:meri )?(?:parwah|fikar|fikr|kadar)(?: hi)? (?:nahi|nhi)|you(?:['’]ve| have)? (?:always|never|changed|don['’]?t care)|sab tumhari galti|all your fault)\b|तुम बदल|तुम हमेशा|তুমি বদলে|তুমি সবসময়/i,
      "Ek incident ko poore insaan se jod diya gaya ho sakta hai. Kya hua aur uska tum par kya asar hua, woh batao.",
      "Mujhe humare beech thodi doori lag rahi hai. Kya hum ek specific baat discuss kar sakte hain?"],
    ["demand","Turant demand","risk",/\b(?:abhi (?:ke abhi )?(?:call|reply|phone) (?:karo|kar|do)|answer me now|reply right now)\b/i,
      "Turant response ka pressure ho sakta hai. Saamne wale se poochho ki kab time hai.",
      "Mujhe baat karni hai. Tumhare liye kab theek rahega?"],
    ["sorry","Maafi","good",/\b(?:sorry|my bad|my fault|meri galti|maaf (?:kar|kardo)|galat bola|i apologiz[es]?)\b|माफ़|माफ कर|দুঃখিত/i,
      "Maafi ki koshish dikhi. Uske saath ek concrete change jodna helpful ho sakta hai.",
      "Maine jo kaha uske liye sorry. Agli baar gusse mein bolne se pehle rukunga."],
    ["listen","Sunna aur respect","good",/\b(?:thank(?:s| you)|shukriya|samajh (?:gaya|gyi|gayi|raha|rahi)|i (?:understand|hear you|respect)|i['’]?m listening|tumhari baat important|sun raha|sun rahi|theek keh|you['’]?re right)\b|समझ ग|ধন্যবাদ|বুঝতে পার/i,
      "Yahan acknowledgement dikha. Jo samjha hai, use apne words mein repeat karke check karo.",
      "Mujhe lag raha hai iss baat se tumhe hurt hua. Kya maine sahi samjha?"],
    ["feel","Feeling batana","good",/\b(?:mujhe (?:bura|dukh|hurt|gussa|dar|akela|insecure|uncomfortable|anxiety|tension|udaas|pareshan)|i feel|i felt|i miss|i was hurt|amar kharap|mujhe .{0,22}(?:chahiye|lag rahi hai))\b|मुझे बुरा|খারাপ লাগ/i,
      "Apni feeling ya zarurat saamne rakhi. Ek chhoti request se baat aur clear ho sakti hai.",
      "Isse mujhe bura laga. Jab tum free ho, kya hum is par baat kar sakte hain?"],
    ["ask","Milkar solution","good",/\b(?:kya (?:hum|ham)|can we|could we|would you|kaise (?:kar|help)|kab (?:theek|sahi|free)|agli baar|next time|baad (?:mein )?(?:baat|call)|baje (?:baat|call)|break le|let['’]?s talk|can i|kya main)\b|क्या हम|আমরা কি/i,
      "Ek option ya next step saamne rakha. Doosre ko time badalne ya mana karne ki jagah do.",
      "Kya ye time theek hai, ya tum koi aur time suggest karna chahoge?"]
  ].map(([id,label,type,rx,why,rewrite])=>({id,label,type,rx,why,rewrite}));
  const topics=[
    ["Replies",/\b(?:text|repl(?:y|ies)|messages?|msg|seen|update|jawab|respond)\b|मैसेज|জবাব/i],
    ["Time & calls",/\b(?:call|time|waqt|samay|late|phone|baje|busy|meeting|minutes?|min|free)\b|समय|সময়/i],
    ["Space",/\b(?:space|break|pause|akele|akela|alone|overwhelmed|baad mein|thodi der|thoda time)\b/i],
    ["Trust & privacy",/\b(?:trust|bharosa|shak|suspicious|doubt|private|privacy|password|location|vishwas|yakeen|insecurity)\b|भरोसा|বিশ্বাস/i],
    ["Closeness",/\b(?:miss|pyaar|pyar|care|attention|parwah|fikr|love|doori|saath|distance)\b|प्यार|ভালোবাস/i],
    ["Respect",/\b(?:respect|izzat|shout|gali|gaali|insult|tameez|tone|chillao|disrespect)\b/i],
    ["Plans",/\b(?:plan|plans|promise|cancel|date|meet|milna|milne|trip)\b/i],
    ["Family",/\b(?:family|mummy|papa|parents|gharwale|maa|mom|dad)\b/i]
  ];
  function inspect(text){
    const s=text.normalize("NFKC").toLowerCase();
    const tags=rules.filter(r=>r.rx.test(s) && !(r.id==="sorry"&&/(?:not|never) sorry|sorry (?:but|if you)/i.test(s)) && !(r.id==="listen"&&/don['’]?t understand|thanks for nothing/i.test(s)));
    const toneByTag={threat:"Threatening",control:"Pressuring",insult:"Insulting",dismiss:"Dismissive",blame:"Accusing",demand:"Demanding",sorry:"Apologetic",listen:"Receptive",feel:"Open",ask:"Collaborative"};
    const tone=toneByTag[tags[0]?.id] ||
      (/\b(?:gussa|angry|irritated|frustrated)\b|😡|😤/.test(s)?"Frustrated":
       /\b(?:hurt|sad|udas|udaas|dukhi|lonely|bura laga)\b|😔|😢/.test(s)?"Hurt":
       /\b(?:love you|miss you|proud of you|take care)\b|❤|🥰/.test(s)?"Warm":
       /[!?]{3,}/.test(s)?"Emphatic":s.endsWith("?")?"Questioning":"Unclear");
    return {tags,tone,risk:tags.some(t=>t.type==="risk"),good:tags.some(t=>t.type==="good"),topics:topics.filter(([,rx])=>rx.test(s)).map(([name])=>name)};
  }
  function insight(m){
    let main=m.tags[0],reply=m.topics.includes("Replies");
    if(!main)return {why:"Is line ka tone sirf words se clear nahi hai. Baat ka context dono se check karo.",rewrite:"Tumhara matlab thoda aur samjhaoge? Main confirm karna chahta hoon."};
    if(main.id==="blame" && reply)return {...main,rewrite:"Aaj reply nahi mila toh mujhe bura laga. Busy ho toh kya ek chhota update de sakte ho?"};
    return main;
  }
  function perspective(p){
    let ids=p.rows.flatMap(m=>m.tags.map(t=>t.id));
    if(ids.includes("threat"))return ["Dhamki ke shabdon ko seriously lo. Unke peeche koi khaas motive assume karna zaroori nahi hai.","Abhi safe rehne ke liye mujhe kya chahiye?"];
    if(ids.includes("control"))return ["Ho sakta hai reassurance chahiye ho. Isse pressure daalna theek nahi ho jaata.","Privacy ka respect karte hue trust kaise banayein?"];
    if(ids.includes("dismiss")||p.topics.includes("Space"))return ["Shayad us waqt break chahiye tha, ya baat samajhne mein dikkat hui. Wajah poochh kar check karo.","Abhi baat karne ka time hai ya thoda break chahiye?"];
    if(p.topics.includes("Replies"))return ["Ho sakta hai reply ke timing ko lekar expectations alag hon. Ek message se interest ka pata nahi chalta.","Busy hone par kis tarah ka update theek lagega?"];
    if(ids.includes("blame")||p.topics.includes("Closeness"))return ["Shayad koi khaas moment hurtful laga ho, ya pehle wali closeness miss ho rahi ho.","Kis moment par tumhe aisa laga?"];
    if(ids.includes("insult"))return ["Frustration ek possibility hai. Wajah clear nahi hai aur insult ki zimmedari bolne wale ki hai.","Kya hum bina gaali ke issue par baat kar sakte hain?"];
    if(ids.includes("sorry"))return ["Shayad baat sudhaarne ki koshish thi. Aage kya badlega ye poochhna useful hoga.","Agle time hum kya alag kar sakte hain?"];
    return ["Motive samajhne ke liye aur context chahiye. Tone aur intention alag ho sakte hain.","Main kya samajh nahi paaya? Kya tum apne words mein bataoge?"];
  }
  function report(data){
    const rows=data.lines.map(l=>({...l,...inspect(l.text)}));
    const people=data.names.map((name,who)=>{
      const own=rows.filter(l=>l.who===who),risky=own.filter(m=>m.risk),positive=own.filter(m=>m.good);
      const focus=rules.map(t=>own.find(m=>m.tags.includes(t))).find(Boolean)||own[0];
      const person={name,who,rows:own,risky,positive,focus,topics:[...new Set(own.flatMap(l=>l.topics))],abuse:own.filter(m=>m.tags.some(t=>t.id==="insult"))};
      person.possible=perspective(person);
      return person;
    });
    const shared=people[0].topics.filter(t=>people[1].topics.includes(t));
    return {people,rows,shared,danger:rows.some(m=>m.tags.some(t=>t.id==="threat"))};
  }
  function coach(text,original){
    const m={...inspect(text),text};
    const previous=original?.tags.find(t=>t.type==="risk");
    if(m.tags.some(t=>t.id==="threat"))return "Dhamki wali line ko mat bhejo. Abhi conversation roko aur distance rakho. Gusse mein turant reply dena zaroori nahi hai.";
    if(m.risk)return insight(m).why+" Ek option — “"+insight(m).rewrite+"”";
    const changed=previous?"Pehle “"+previous.label+"” flag hua tha. Naye draft mein woh wording nahi mili. ":"";
    if(m.good && text.includes("?"))return changed+"Tumne apni baat rakhi aur jawaab ki jagah bhi di. Ab ek baar check karo ki jo kaha woh sach mein tum kehna chahte ho.";
    if(m.good)return changed+"Isme achha step dikha — "+m.tags[0].label.toLowerCase()+". End mein ek sawaal try karo, “Tumhare liye kya theek rahega?”";
    if(previous?.id==="dismiss")return changed+"Ab batao ki tum kab dhyaan se sun sakte ho. Ek sawaal jodo, “Kis waqt baat karna theek rahega?”";
    return changed+"Abhi feeling aur request clear nahi hain. Try karo, “Jab ___ hua toh mujhe ___ laga. Kya hum ___ kar sakte hain?”";
  }
  return {samples,parse,report,inspect,insight,coach};
})();
if(typeof module!=="undefined")module.exports=Dono;
