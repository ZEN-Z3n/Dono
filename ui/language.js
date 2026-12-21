const languageNames={hinglish:"Hinglish",en:"English",hi:"हिन्दी",bn:"বাংলা",banglish:"Banglish"};
function language(){return Object.hasOwn(languageNames,$("language").value)?$("language").value:"hinglish"}
function multi(a,b,c,d,e){return [a,b,c,d,e][Object.keys(languageNames).indexOf(language())]}
function exercisePrompt(){
  return multi("Apne words mein wahi baat dobara bolo. Main tumhare draft par feedback dunga.","Try saying it again in your own words. I’ll give you feedback.","अपनी बात दोबारा लिखो। मैं तुम्हारे जवाब पर सुझाव दूँगा।","নিজের ভাষায় কথাটা আবার লেখো। তোমার উত্তরের ওপর পরামর্শ দেব।","Nijer bhashay kothata abar lekho. Tomar uttorer upor poramorsho debo.");
}
function coachWords(text,original){
  if(language()==="hinglish")return Dono.coach(text,original);
  const m=Dono.inspect(text);
  if(m.tags.some(t=>t.id==="threat"))return multi("","Do not send a threat. Stop and step away.","धमकी मत भेजो। अभी बातचीत रोक दो।","হুমকি পাঠিও না। এখন কথা থামাও।","Humki pathio na. Ekhon kotha thamao.");
  if(m.risk)return multi("","That may sound hurtful. Name the specific event instead. Try “I’m upset. Can we pause and talk later?”","यह बात चुभ सकती है। घटना साफ़ बताओ। जैसे, “मैं परेशान हूँ। थोड़ा रुककर बात करें?”","এভাবে বললে কষ্ট লাগতে পারে। কী ঘটেছে বলো। যেমন, “আমার মন খারাপ। একটু পরে কথা বলি?”","Ebhabe bolle koshto lagte pare. Ki ghoteche bolo. Jemon, “Amar mon kharap. Ektu pore kotha boli?”");
  if(m.good||/[?？]/u.test(text))return multi("","You’ve left room for a response or shared a feeling. Check that the other person can say no.","तुमने अपनी बात रखी या जवाब की जगह दी। देखो कि सामने वाला मना भी कर सके।","তুমি নিজের কথা বলেছ বা উত্তরের জায়গা রেখেছ। ও যেন না-ও বলতে পারে।","Tumi nijer kotha bolechho ba uttorer jayga rekhechho. O jeno na-o bolte pare.");
  return multi("","Give one example, explain how you felt and make one small request.","एक उदाहरण दो, अपनी भावना बताओ और एक छोटी सी बात पूछो।","একটা উদাহরণ দাও, কেমন লেগেছে বলো আর ছোট একটা অনুরোধ করো।","Ekta udahoron dao, kemon legechhe bolo ar chhoto ekta onurodh koro.");
}
function localSuggestions(raw){
  const text=raw.toLowerCase(),m=Dono.inspect(text),has=id=>m.tags.some(t=>t.id===id);
  if(has("threat")||/মেরে ফেল|जान से मार|मार डाल|খুন কর|mere felbo|mar dalunga|i will hurt you/.test(text))
    return {urgent:true,advice:multi("Dhamki lag rahi hai. Reply karna zaroori nahi. Safety pe dhyaan do aur kisi trusted person se help lo.","This sounds threatening. You don’t owe a reply. Prioritize safety and seek trusted support.","धमकी लग रही है। जवाब देना ज़रूरी नहीं। सुरक्षित रहो और किसी भरोसेमंद से मदद लो।","হুমকি মনে হচ্ছে। উত্তর দেওয়া জরুরি নয়। নিরাপদে থাকো, বিশ্বাসযোগ্য কারও সাহায্য নাও।","Humki mone hochhe. Uttor deoa joruri noy. Nirapode thako, bishwasto karo sahajyo nao.")};
  const sensitive=has("control")||/password|passcode|otp\b|পাসওয়ার্ড|पासवर्ड/.test(text);
  const rude=has("insult")||has("dismiss")||/চুপ কর|বকবক|बकवास/.test(text);
  const topic=sensitive?"privacy":rude?"respect":/badal|changed|bodle|बदल|বদলে/.test(text)?"change":/reply|seen|message|jawab|জবাব|উত্তর|রিপ্লাই|जवाब|मैसेज/.test(text)?"late":/space|break|পরে|একা|একটু সময়|बाद में|अकेल/.test(text)?"space":has("sorry")||/দুঃখিত|সরি|মাফ|মাপে|माफ/.test(text)?"sorry":/call|কল|ফোন|baat kar|কথা|बात कर/.test(text)?"call":/miss you|yaad aa|মিস কর|মনে পড়|याद आ/.test(text)?"miss":"default";
  const rows={
    change:multi("Tumhe aisa laga, ye samajhna mere liye important hai.|Kis baat se tumhe laga ki main badal gaya hoon?|Ek specific incident se shuru karein? Main bina blame ke baat karna chahta hoon.",
    "I want to understand why things feel different to you.|When did you first feel that something had changed between us?|Can we talk about one moment at a time, without judging each other?",
    "तुम्हें ऐसा क्यों लगा, ये समझना मेरे लिए ज़रूरी है।|किस बात से तुम्हें लगा कि मैं बदल गया हूँ?|एक बार में एक घटना पर बिना इल्ज़ाम लगाए बात करें?",
    "তোমার কেন এমন মনে হচ্ছে সেটা বুঝতে চাই।|কোন মুহূর্তে মনে হল আমি বদলে গেছি?|একে অন্যকে দোষ না দিয়ে একটা ঘটনা নিয়ে কথা বলি?",
    "Tomar keno emon mone hochhe seta bujhte chai.|Kokhon mone holo ami bodle gechhi?|Dosh na diye ekta ghotona niye kotha boli?"),
    late:multi("Reply ka wait karna bura lag sakta hai. Tumhari baat sun raha hoon.|Tumhe ek chhota update chahiye tha ya thoda aur time saath mein?|Har baar turant reply mushkil hai. Dono ke liye kya workable rahega?",
    "Waiting for a reply can be frustrating. I hear you.|Would a quick update help, or did you want more time together?|I can’t always reply right away. Can we find a rhythm that works for both of us?",
    "जवाब का इंतज़ार बुरा लग सकता है। मैं सुन रहा हूँ।|तुम्हें बस एक छोटा सा अपडेट चाहिए था या साथ में और समय?|हर बार तुरंत जवाब देना मुश्किल है। हम दोनों के लिए क्या ठीक रहेगा?",
    "উত্তরের অপেক্ষায় থাকলে খারাপ লাগতে পারে। আমি শুনছি।|ছোট একটা খবর চেয়েছিলে, নাকি একটু বেশি সময় একসঙ্গে?|সব সময় সঙ্গে সঙ্গে উত্তর দেওয়া কঠিন। দুজনের জন্য কী ঠিক হবে?",
    "Uttorer opekkhay thakle kharap lagte pare. Ami shunchhi.|Chhoto ekta update chaichhile, naki aro shomoy ekshathe?|Shob shomoy sathe sathe reply deoa kothin. Dujoner jonno ki thik hobe?"),
    respect:multi("Tumhari baat sunni hai, par ye shabd hurt kar rahe hain.|Kis baat par gussa aaya? Bina insult ke bata sakte ho?|Gaali ke saath baat continue nahi karunga. Thoda break lete hain.",
    "I want to hear you, and those words hurt.|What upset you? Can you tell me without insulting me?|I’m pausing this conversation while there’s name-calling.",
    "मैं तुम्हारी बात सुनना चाहता हूँ, पर ये शब्द चुभ रहे हैं।|किस बात पर गुस्सा आया? बिना गाली दिए बता सकते हो?|गाली के साथ बात आगे नहीं बढ़ेगी। अभी थोड़ा रुकते हैं।",
    "তোমার কথা শুনতে চাই, তবে এই কথাগুলো কষ্ট দিচ্ছে।|কী নিয়ে রাগ হয়েছে? অপমান না করে বলবে?|গালাগাল চললে এখন কথা থামাব।",
    "Tomar kotha shunte chai, tobe ei kothagulo koshto dichhe.|Ki niye rag hoyechhe? Opoman na kore bolbe?|Galagal cholle ekhon kotha thamabo."),
    privacy:multi("Tumhari chinta sun sakta hoon. Private cheezein private rakhna chahta hoon.|Kaunsi baat se trust ko lekar doubt hua?|Main password ya private access share nahi karunga.",
    "I can listen to your concern while keeping my privacy.|What made you feel unsure about trust here?|I won’t share passwords or private access.",
    "तुम्हारी चिंता सुन सकता हूँ। मेरी निजता भी ज़रूरी है।|किस बात से भरोसे पर सवाल आया?|मैं पासवर्ड या निजी एक्सेस साझा नहीं करूँगा।",
    "তোমার চিন্তার কথা শুনতে চাই। আমার গোপনীয়তাও জরুরি।|কী থেকে বিশ্বাস নিয়ে সন্দেহ হল?|আমি পাসওয়ার্ড বা ব্যক্তিগত অ্যাক্সেস দেব না।",
    "Tomar chintar kotha shunte chai. Amar privacy-o joruri.|Ki theke bishwas niye shondeho holo?|Ami password ba personal access debo na."),
    space:multi("Theek hai, thoda time le lo.|Baad mein tum khud baat karna chahoge?|Abhi pause karte hain. Jab dono ready honge tab baat karenge.",
    "Okay, take the time you need.|Would you prefer to reach out when you feel ready?|Let’s pause until we’re both ready.",
    "ठीक है, जितना समय चाहिए ले लो।|जब तैयार हो तब खुद बात करना चाहोगे?|दोनों तैयार हों तभी बात करेंगे।",
    "ঠিক আছে, যতটা সময় লাগে নাও।|প্রস্তুত হলে তুমি নিজে থেকে জানাবে?|দুজনেই তৈরি হলে আবার কথা বলি।",
    "Thik achhe, jotota shomoy lage nao.|Ready hole tumi nije theke janabe?|Dujonei ready hole abar kotha boli."),
    sorry:multi("Sorry bolne ke liye thank you. Maine suna.|Aage hum kya alag kar sakte hain?|Mujhe thoda waqt chahiye. Baad mein baat karte hain.",
    "Thank you for apologizing. I hear you.|What could we do differently next time?|I need some time before I’m ready to talk more.",
    "माफ़ी माँगने के लिए शुक्रिया।|अगली बार हम क्या अलग कर सकते हैं?|मुझे थोड़ा समय चाहिए। बाद में बात करते हैं।",
    "ক্ষমা চাওয়ার জন্য ধন্যবাদ।|পরের বার আমরা কী আলাদা করতে পারি?|আমার একটু সময় দরকার। পরে কথা বলি।",
    "Khoma chawar jonno dhonnobad.|Porer bar amra ki alada korte pari?|Amar ektu shomoy dorkar. Pore kotha boli."),
    call:multi("Haan, kya baat hai? Main sun raha hoon.|Call pe ya chat mein baat karna better lagega?|Kya hum dono ke liye ek convenient time choose karein?",
    "What’s on your mind? I’m listening.|Would you rather talk on a call or over text?|Can we pick a time that works for both of us?",
    "क्या बात है? मैं सुन रहा हूँ।|कॉल पर बात करें या मैसेज में?|दोनों के लिए सही समय चुन लें?",
    "কী হয়েছে? আমি শুনছি।|ফোনে কথা বলবে, নাকি মেসেজে?|দুজনের সুবিধামতো একটা সময় ঠিক করি?",
    "Ki hoyechhe? Ami shunchhi.|Phone e kotha bolbe, naki message e?|Dujoner subidhamoto ekta shomoy thik kori?"),
    miss:multi("Ye sunna mere liye special hai.|Kuch der saath baat karein?|Abhi rush mein hoon, thodi der baad baat karein?",
    "It means a lot that you told me.|Would you like to spend some time together soon?|Can we talk later when I can give you my attention?",
    "तुमने ये बात कही, मेरे लिए ख़ास है।|कुछ देर साथ बात करें?|थोड़ी देर बाद आराम से बात करें?",
    "তুমি বললে, ভালো লাগল।|একটু একসঙ্গে সময় কাটাব?|একটু পরে মন দিয়ে কথা বলি?",
    "Tumi bolle, bhalo laglo.|Ektu ekshathe shomoy katabo?|Ektu pore mon diye kotha boli?"),
    default:multi("Main sun raha hoon. Thoda aur bataoge?|Tum chahte ho main bas sunoon ya kuch suggest karoon?|Mujhe sochne ka thoda time chahiye. Baad mein baat karein?",
    "I’m listening. Can you tell me a bit more?|Would you like me to listen, or help think it through?|I need a moment to think. Can we talk later?",
    "मैं सुन रहा हूँ। थोड़ा और बताओगे?|तुम चाहते हो कि मैं बस सुनूँ या कोई सुझाव दूँ?|मुझे सोचने का थोड़ा समय चाहिए। बाद में बात करें?",
    "আমি শুনছি। আরেকটু বলবে?|শুধু শুনব, নাকি একসঙ্গে ভাবব?|আমার একটু ভাবার সময় দরকার। পরে কথা বলি?",
    "Ami shunchhi. Arektu bolbe?|Shudhu shunbo, naki eksathe bhabbo?|Amar ektu bhabar shomoy dorkar. Pore kotha boli?")
  };
  const [gentle,clarify,boundary]=rows[topic].split("|");
  return {gentle,clarify,boundary,urgent:false};
}
