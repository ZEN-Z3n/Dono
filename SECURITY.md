# Privacy and responsible reporting

Use fictional messages for issues, pull requests and tests. Do not upload personal chats, voice recordings, screenshots, API keys, invites, private passes or local databases to GitHub.

## Reporting a concern

Use GitHub private vulnerability reporting if the repository owner has enabled it. Otherwise, ask the maintainer for a private reporting channel without describing sensitive details publicly. Include the affected feature, release or commit and a minimal reproduction with synthetic inputs.

## Data boundaries

- The offline and GitHub Pages editions run the basic checks in the browser. They do not probe for a backend. The hosting provider still receives ordinary page requests. Browser extensions, clipboard history and operating system records are outside Dono's control.
- The Windows OCR helper receives only the selected crop from the app over loopback. A shared tab or window can show other chats if you navigate away. Stop sharing before switching conversations.
- The optional local server listens on loopback. Keep it private. Do not forward it through a tunnel. Enter an API key only in the terminal prompt, or use the server's environment. The app never needs a social account password.
- For each AI request, two people should review the payload and confirm separately. The two checkboxes on a shared screen do not verify identity. Labels are replaced for chat analysis but text, images and recordings can still identify people. Read [OpenAI's data controls](https://developers.openai.com/api/docs/guides/your-data) before using real content.
- The optional leaderboard stores random aliases, hashed passes, check-ins and timestamps. The private pass controls one side of the pair. Keep it in a password manager. Clear removes the conversation from the current session. Remove pair deletes a pair's leaderboard entries. A public ranking can be observed or copied by others.

## Operational limits

The project is a prototype. The word checks can miss abuse, flag quotations or get the speaker wrong. A threat warning is a cue for caution. An absence of warnings does not establish safety. Do not use scores to determine fault or pressure someone to participate.
