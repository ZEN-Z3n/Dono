# Dono kaise use karein

**[Dono online kholo](https://zen-z3n.github.io/Dono/)** · [English quick start](README.md) · [Hosting aur GitHub setup](PUBLISH.md)

## Do minute mein try karo

**Naye options** · Upar ke selector mein Hinglish, English, हिन्दी, বাংলা ya Banglish choose karo. Ye naye practice replies, Live reply suggestions aur online AI feedback ki language control karta hai. Interface aur basic report ki explanations Hinglish/English mein hain. Existing messages, transcripts aur purane reports translate nahi hote.

1. Phone ya laptop par [Dono online kholo](https://zen-z3n.github.io/Dono/). Basic check browser mein hota hai. Offline use ke liye neeche **Download offline** dabao ya project ZIP extract karke **Dono.html** kholo.
2. **Use this example** aur phir **Analyse chat** dabao. Mira aur Aarav ka example sirf demo hai.
3. **Dono** mein message counts, concern, green flags aur common topics dekho. Kisi naam par click karke personal feedback kholo.
4. **Practice** mein original line ko apne words mein likho. **Check draft** se wording par feedback milega. Partner ko koi message nahi jaata.
5. Session khatam hone par **Clear** dabao. Dono ek hi screen use karte hain, isliye apne practice drafts bhi review kar lo.

## Input

Har message ek alag line mein likho. Sirf do unique names ya nicknames use karo.

```text
Mira: Tum badal gaye ho. Aaj reply nahi aaya.
Aarav: Bak bak band karo. Meeting mein tha.
Mira: Mujhe bura laga. Ek chhota update chahiye tha.
Aarav: Sorry. Agli baar busy hua toh message kar dunga.
```

Common WhatsApp .txt timestamps supported hain. Unlabelled continuation lines ko pehli line se jodo. Group chats aur forwarded third-party details hatao. Ek baar mein 200 messages aur 30,000 characters tak. Basic check mein Hinglish aur English wording ke rules hain aur kuch Hindi terms hain. Slang, jokes, sarcasm, negation aur quoted words galat flag ho sakte hain. Counts messages ke hain. Ek message ek se zyada categories mein aa sakta hai.

## Screenshots

1. **Chat** mein Ctrl + V se image paste karo. Ya **Screenshot** mein PNG, JPG ya WebP drop ya upload karo. 12 MB tak ki image chuno.
2. Preview mein mouse se sirf baat-cheet ka area select karo. Left aur right dono columns rakho. Crop controls bhi use kar sakte ho. Naam, photo, notifications aur personal details hatao.
3. Windows mein ZIP extract karke **Start-Dono.cmd** se app chalao. Bina API key ke bhi **Read on Windows** kaam kar sakta hai. Ye Windows ke installed OCR language pack ka use karta hai. Hindi aur Bangla script ki accuracy installed recognition language par depend karti hai.
4. **AI reading** optional hai. Ismein OpenAI ko exact selected crop bhejne se pehle preview aur dono ka approval chahiye. Standalone HTML mein image dekhkar manually bhi text likh sakte ho.
5. Review mein **Partner** left aur **Me** right hai. Ulta ho toh **Swap sides** dabao. **Check** wali lines ko manually sahi karo. OCR mein line breaks aur timestamps galat ho sakte hain. Agar existing chat mein aur names hain toh unhi ko use karo. **Add to chat** ya **Suggest reply** chuno. Suggest reply last Partner line leta hai.

## Voice

- **Voice note** mein ek person ka naam likho. Us person ka ek short note upload karo ya permission ke saath **Record** dabao. Do log ek hi clip mein bol rahe hon toh unka transcript alag-alag labelled lines mein paste karo. Automatic speaker identification nahi hai.
- MP3, WebM, M4A, OGG, WAV, MP4 aur FLAC jaise formats try karo. Maximum 12 MB. 5 minute se chhoti clips chuno. Mic recording 3 minute par rukti hai. Browser aur recording format par playback depend karta hai.
- Note sun kar khud transcript likh sakte ho. **AI transcript** ke liye dono ki permission chahiye. Transcript mein nicknames, gaali, negation aur punctuation check karo. **Add to chat** dabao. Doosre person ke liye repeat karo.
- Jahan audio decode hota hai, local check 50 ms windows mein volume, quiet gaps aur relative volume change dikhaata hai. In measurements se gussa, sach, jhooth ya intention prove nahi hota. Chat edit karne par purani audio measurements reset ho jaati hain. Feedback transcript ke words par based hai.

## Live reply

- **Quick demo** · Live reply kholkar Try example dabao ya partner ka latest message paste karo. Suggestion choose karo, apne words mein edit karo aur Copy reply dabao. Chaho toh ise messenger mein khud paste karo.
- **Personal messenger on Windows** · ZIP extract karke Start-Dono.cmd kholo. Optional online AI ke liye Start-Dono-AI.cmd alag launcher hai. Desktop Chrome ya Edge mein Dono aur WhatsApp, Instagram, Messenger ya doosri chat ko alag visible windows mein side by side rakho.
- Dono log permission confirm karein. **Share chat window** mein sirf apni current conversation ka tab ya window chuno. Full desktop reject hota hai. Kisi social account ka password, token ya inbox access nahi chahiye. Ye user-selected screen sharing hai. Direct account sync, background inbox monitoring aur auto-send is project mein nahi hain.
- Preview mein current conversation ke bubbles ka area drag karke select karo. Partner ki side chuno. **Read once** se pehle check kar lo. **Start live reading** se visible area lagbhag har 3 second par check hoga. Badle hue crop ka text Windows par process hota hai. Latest readable line partner ki taraf ho tab basic suggestions update hote hain. Browser minimized ho, window protected ho ya text na mile toh message manually paste karo.
- **Pause** reading rokta hai. Window ka preview chalta rahega. **Stop sharing** browser stream bhi band karta hai. Dono tab hidden hone par reading pause hoti hai. Live view chhodne par ya 10 minute mein sharing band hoti hai. Doosri chat, account ya app par jaane se pehle Stop sharing dabao. Dono ko nahi pata ki selected window mein kaunsa account ya person hai.
- **Ask AI for replies** ka use tabhi karo jab incoming text aur optional context verify kar liya ho. Is action se live pixels upload nahi hote. Draft khud check karo. Sender, wording aur suggested meaning galat ho sakte hain. **Clear live** se incoming text aur live drafts hat jaate hain. Clipboard alag hai.

## Online AI aur automatic transcription

Python 3.10+ chahiye. Koi pip install nahi karna hai. API access aur billing ki zaroorat hai. OpenAI API usage par charge lag sakta hai.

- Windows mein **Start-Dono-AI.cmd** double-click karo. Ya project folder mein terminal se `python server.py --ask-key` run karo.
- [OpenAI API key](https://platform.openai.com/api-keys) ko sirf local terminal ke hidden prompt mein enter karo. Key ko chat ya source code mein paste mat karo. Enter khali chhodne se basic mode khulega. Agar `OPENAI_API_KEY` environment variable pehle se set hai toh app wahi use karega.
- Jo naya local browser tab khulta hai, usko use karo. Direct HTML file kholne se AI requests nahi chalti. Server sirf 127.0.0.1 par ek temporary port par sunta hai. Use publicly expose mat karo.
- **AI analysis** par dono data preview padho. Har person khud apna box tick kare. **Send to OpenAI** se ek request bheji jaayegi. Har nayi request ke liye dono ka consent phir se lagega. Agar kisi ko permission nahi deni, dialog band karo.
- **Ask AI coach** mein “Maine kahan baat kaati?” ya “Mujhe break chahiye tha. Kaise bolun?” jaise sawaal poochh sakte ho.
- Band karne ke liye **Clear** dabao, browser tab band karo aur terminal mein Ctrl+C dabao. Bina key ke full AI feature set ka live test nahi hua hai.

## Leaderboard

**Private** · Dono.html kholo, Leaderboard → Private → Try example dabao. Apna data use karne ke liye Chat → Analyse chat → Leaderboard kholo. Yeh same tab par dono ko dikhne wala personal view hai. Public board ko messages, private scores ya names nahi bheje jaate.

Har partner ke liye listening, feelings, shared plan, apology aur reply practice ka maximum ek-ek point hai. Line khol kar evidence dekho. Repeated phrases se extra points nahi milte. Risk flag wali line count nahi hoti. Practice mein Check draft se check kiye hue teen ya zyada words ke unflagged drafts ka practice point hai. AI ko poochhe gaye sawaal count nahi hote. Scores keyword matches hain aur sarcasm, language ya missing context se galat ho sakte hain. Har conversation mein maafi maangna zaroori nahi hai. Equal points par rank equal hai. Edit ya Clear se private session reset hota hai.

**Worldwide** · Public ranking sirf ek shared server ke participating couples ke beech hai. Is zip ke saath internet hosting active nahi hai. Direct HTML mein private board milta hai. Start-Dono.cmd ka Local test ek laptop ki database use karta hai. Local entries automatically kisi hosted board par upload nahi hoti.

### Pairing ko Windows par test karo

1. ZIP extract karke Start-Dono.cmd kholo. Basic mode mein API key ki zaroorat nahi hai.
2. Leaderboard → Worldwide → Create invite chuno. Sirf 16-character invitation partner ko do. Invite 15 minute tak ek baar use hota hai. New invite purane ko expire kar deta hai.
3. Local test ke liye **Open partner tab** se alag tab kholo. Partner alag tab mein Leaderboard → Worldwide se invite enter karke Join kare. Shared deployment mein partner apne device par same hosted address khole.
4. Pehle tab mein Refresh dabao. Dono ko same random alias aur alag partner letter milenge. Har partner **Keep your private pass** khol kar apna pass alag password manager mein rakhe. Sirf isi pass se apni side resume ho sakti hai. Isse doosre ko bhi tumhara control mil sakta hai, isliye pass share mat karo. Session storage same tab ke refresh ke liye hai. Tab close hone ya server ka port badalne ke baad **Already paired? Resume** se wapas aao.
5. Saath practice hui ho toh dono apne tab se **Review check-in** aur **Confirm today** dabayein. Partner ki latest status ke liye Refresh dabao. Ek hi UTC date ki dono confirmations ke baad ek point dikhega. Weekly maximum 7. UTC day India mein subah 5:30 par badalta hai. Monday 00:00 UTC ko naya week shuru hota hai. Ties equal rank share karte hain.
6. **Withdraw today** se aaj ki confirmation aur uska point hata sakte ho. **Remove pair & all check-ins** se poori pairing, dono passes aur points delete hote hain. Chat ka **Clear** alag hai. Public board par alias, rank aur weekly points dikhte hain. Server par pairing ke hashes, random alias, timing aur daily confirmations rehte hain. Purane week ke check-ins agle successful board request par clean hote hain. Unpaired rooms 24 ghante aur paired rooms 30 inactive din baad expire hote hain. Ek hi alias reuse hone se alag weeks ki entries ko link kiya ja sakta hai.

Confirmation self-reported hai. Koi ID verify nahi hoti, ek person bhi dono passes le sakta hai. Public ranking ko healthy relationship ya toxicity ka proof mat samjho. Pairing sirf leaderboard ke liye hai. Online AI ke approvals abhi bhi original same-screen checkboxes hain.

## Data aur limits

| Action | Kya jaata hai |
| --- | --- |
| Paste, import, record, playback, Analyse chat, Check draft | Content browser mein rehta hai |
| Read on Windows, Read once, Start live reading | Selected crop local Python server aur Windows OCR ko milta hai. Cloud call nahi hoti |
| AI reading | Consent preview mein dikhaya gaya PNG crop OpenAI ko jaata hai |
| Ask AI for replies | Latest message, optional context aur selected language. Screen image nahi |
| AI transcript | Selected audio local server se OpenAI ko jaata hai |
| AI analysis | A aur B labels ke saath parsed message text jaata hai |
| Ask AI coach | Parsed chat, selected side, current input aur us view ki latest 3 practice exchanges tak jaati hain |

Message ke andar ke naam, numbers aur addresses automatically hide nahi hote. Audio se awaaz identify ho sakti hai. Dono ki permission ke bina personal chat use mat karo. Checkboxes self-confirmation hain. App do alag insaan verify nahi karta. API ko pehle se bheja data Clear se wapas nahi aata. Server raw chats, recordings ya keys ko database ya request log mein save nahi karta. Browser, OS, extensions aur provider ki policies alag ho sakti hain.

Person ko “toxic” ya “green forest” declare karne ki jagah app behaviour aur examples dikhata hai. Similar topics ka matlab agreement nahi hai. Perspective ek possibility hai. Ek chat se kisi ke mann ki baat ya fault percentage verify nahi ho sakta. Practice personal feedback hai, model ko private data par train nahi kiya jaata. Threats ke indicators milne par joint practice pause hoti hai. Rules sab unsafe situations detect nahi kar sakte.

## Project notes

- `ui/` mein editable HTML, CSS aur JavaScript hain. Changes ke baad `python build.py` se standalone file rebuild karo.
- `windows_ocr.py` Windows PowerShell aur Windows.Media.Ocr use karta hai. Image local process ke input se pass hoti hai. Temporary audio ya screenshot files nahi banti. Agar Windows OCR unavailable hai, manual text input ya optional AI screenshot reading use karo.
- `server.py` local Python bridge hai. Text ke liye `gpt-5.4-mini` aur audio ke liye `gpt-transcribe` default model hain. Compatible alternatives ke liye `DONO_TEXT_MODEL` aur `DONO_VOICE_MODEL` environment variables use kar sakte ho. Text requests mein `store` false hai. API provider retention alag hai.
- Server tests ke liye `python -m unittest discover -s tests -v`. Client tests ke liye Node.js 20+ se `node tests/client.test.js`. Tests simulated API replies aur in-memory request/element doubles use karte hain. Tests se live billing nahi hoti.
- [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) · [Audio transcription](https://developers.openai.com/api/docs/guides/speech-to-text) · [Data controls](https://developers.openai.com/api/docs/guides/your-data)
