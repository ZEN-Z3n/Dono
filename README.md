![Dono — Ek chat, do nazariye](assets/dono.svg)

# Dono

**[Open Dono online](https://zen-z3n.github.io/Dono/)** · [Download the project ZIP](https://github.com/ZEN-Z3n/Dono/archive/refs/heads/main.zip)

Review a two-person conversation from both sides, practise a reply and decide what to send yourself. The interface uses Hinglish and English. Draft suggestions are available in Hinglish, English, हिन्दी, বাংলা and Banglish.

**Works offline. No sign-in, installation or API key needed for basic mode.**

[Hinglish user guide](GUIDE.md) · [Privacy](SECURITY.md) · [GitHub Pages and deployment](PUBLISH.md)

## Try it in a minute

1. [Open the website](https://zen-z3n.github.io/Dono/) on your phone or computer. Basic analysis runs in your browser.
2. Choose **Use this example → Analyse chat**. Select a name to see the original line, how it could come across and a possible rewrite.
3. Open **Practice** to check your own wording, or **Live reply → Try example** for three editable drafts.

For offline use, choose **Download offline** at the bottom of the website or extract the project ZIP and open `Dono.html`. Optional online AI features require the local app and your own API key.

Try this fictional exchange if you want to paste your own sample.

```text
Mira: Tum badal gaye ho. Aaj reply nahi aaya.
Aarav: Meeting mein tha. Bak bak band karo.
Mira: Mujhe bura laga. Ek chhota update chahiye tha.
Aarav: Sorry, aise nahi bolna tha. Kya hum ab baat karein?
```

Dono looks for visible wording such as blame, dismissal or listening. It can suggest a question to clarify what someone meant. The other person can tell you whether the interpretation fits.

## Choose a mode

| Mode | How to start | What works |
| --- | --- | --- |
| Offline or GitHub Pages | Open `Dono.html` locally, or [use Dono online](https://zen-z3n.github.io/Dono/) | Paste chat, import a UTF-8 text file, review both views, practise replies, copy drafts and see private milestones |
| Local app | Windows users can double-click `Start-Dono.cmd`. On macOS or Linux, run `python3 server.py` | Basic features and a local two-tab leaderboard. Windows also offers OCR and optional screen reading with supported language packs and browsers |
| Optional online AI | Windows users can double-click `Start-Dono-AI.cmd`. On macOS or Linux, run `python3 server.py --ask-key` | AI feedback, screenshot extraction, voice transcription and contextual replies after both people approve each request |

The local server uses **Python 3.10+** and its standard library. No pip installation is needed for local use. Keep the terminal open while using the app. Press **Ctrl+C** to stop it. If a browser does not open, use the local address printed in the terminal.

The AI launcher accepts a key at a hidden terminal prompt. An existing `OPENAI_API_KEY` environment variable also enables the optional integration. API access, model availability and usage charges depend on your provider account. Never paste a key into a chat, issue or HTML file.

## What to expect

- **Screenshot and audio** — Paste a screenshot with Ctrl+V, crop it and review the speaker labels. Upload or record audio where supported. Manual transcripts work without a server. Automatic reading and transcription depend on the selected mode.
- **Live reply** — Paste the latest message to get three drafts. Optional Windows screen reading works on a user-selected window or tab. Direct WhatsApp, Instagram and Messenger account sync is under development. Dono does not send messages.
- **Leaderboard** — Private progress uses the current chat and practice drafts. The Windows launcher can test pairing across two tabs with the same local server. Public worldwide ranking is under development. The optional shared server is a separate pilot.
- **Unavailable features** — A notice explains what is missing and suggests a working alternative. The browser demo is a static app and never asks for a secret key.

Only use conversations with everyone's permission. Both views are visible on the same device. Basic feedback relies on word matching and can miss context, teasing or sarcasm. Milestones count observed phrases and practice, not anyone's character or the health of a relationship.

## Development

The editable HTML, CSS and JavaScript are in [ui](ui/). Run these commands from the project root after editing them. The client tests use Node.js 20+ and built-in modules.

```sh
python build.py
python build.py --check
python -m unittest discover -s tests -v
node tests/client.test.js
```

Use `python3` in place of `python` if needed. Commit the generated files `Dono.html`, `docs/index.html` and `assets/dono.svg`. The build is deterministic. The checks use synthetic messages, in-memory requests and simulated API responses. No paid API calls are needed.

| File | Purpose |
| --- | --- |
| [server.py](server.py) | Loopback web app and optional AI requests |
| [windows_ocr.py](windows_ocr.py) | Windows text recognition |
| [ranking.py](ranking.py) | SQLite pairing and weekly check-ins |
| [world.py](world.py) | Separate shared-board WSGI application |
| [tests](tests/) | Client, server, privacy and packaging tests |

Before opening an issue, try a built-in example. Use [the reporting guide](SECURITY.md) to keep private data out of GitHub.
