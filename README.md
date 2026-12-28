# Margaret — A Conversation in Care

Margaret is a small training app for practising kind, respectful conversations in care. She is a fictional 82-year-old resident with mild memory loss who is reluctant to have a shower. The goal is to listen, understand her concerns, and respect her choices—not to persuade her into a shower.

> This is a fictional learning exercise, not medical advice or a replacement for supervised training. Please do not enter real student, resident, patient, or health information.

## Try it

- **App:** [margaret-care-conversation.vercel.app](https://margaret-care-conversation.vercel.app/)
- **Backend health:** [margaret-care-conversation.onrender.com/api/health](https://margaret-care-conversation.onrender.com/api/health)

## Screenshots

![Conversation screen with Margaret's opening message and voice controls](./ss/image1.png)

![Conversation screen showing a student listening to Margaret's concerns](./ss/image2.png)

![Conversation screen with session information and token usage](./ss/image3.png)

## What you can do

- Speak to Margaret or type a message. She replies with text and can speak it aloud.
- Margaret can remember details from earlier in the session, such as a worry about slipping.
- She responds more positively to patience and choice, and becomes less comfortable if the student rushes or pressures her.
- If a student appears genuinely distressed, the simulation pauses, steps out of character, and recommends speaking with a trainer.
- End the conversation to get feedback on empathy, listening, consent, dignity, and adapting to Margaret's needs. The full report needs at least two student messages.
- If Groq is unavailable, a labelled scripted mode lets you keep trying the interface.

## How it works

The browser handles the screens, voice controls, and temporary transcript. The Next.js app sends each message to a FastAPI service. The service checks for distress, keeps short-lived session memory, and asks Groq for Margaret's reply. At the end, it sends the transcript for feedback. If the safety check detects distress, the service pauses the roleplay instead.

## Tools used and why

| Tool | What it does here | Why it fits this prototype |
|---|---|---|
| **Next.js and TypeScript** | Build the welcome, conversation, and feedback screens | Next.js is a good fit for a small web app; TypeScript helps catch mistakes while changing the UI |
| **FastAPI and Python** | Handle chat, safety checks, session memory, and feedback | Keeps the server logic in one small API and makes it easy to test |
| **Groq (`openai/gpt-oss-20b`)** | Write Margaret's replies, check for distress, and assess the transcript | Provides the language model through an API; the Free plan has usage limits, and scripted replies are available if the API cannot be used |
| **Browser speech features** | Turn speech into text and read replies aloud | Avoids adding a separate speech service; typing remains available when voice input is unsupported |
| **Tailwind CSS, Framer Motion, and Lucide** | Style the screens, add small transitions, and display icons | Helped keep the interface clear and consistent without a large UI framework |
| **Browser session storage and server memory** | Hold the current conversation temporarily | Keeps the prototype simple and avoids a transcript database; the trade-off is that server restarts clear session memory |

## Run it on your computer

You need Python 3.12 and Node.js/npm. Run the backend and frontend in separate PowerShell windows.

### Backend

```powershell
cd D:\Margaret\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Add your Groq key to `backend\.env`:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

Keep the key private. If `.env` already exists, edit it instead of copying over it. Start the server:

```powershell
python -m uvicorn app.main:app --reload --port 8000
```

Check `http://localhost:8000/api/health` for the backend status.

### Frontend

```powershell
cd D:\Margaret\frontend
npm.cmd install
Copy-Item .env.example .env.local
```

Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` in `frontend\.env.local`, then start the app:

```powershell
npm.cmd run dev
```

Open `http://localhost:3000`. Chrome or Edge works best for speech input; you can type if speech recognition is unavailable.

## Where it is deployed

The **website is on Vercel** because it builds and serves the Next.js frontend directly. The **API is on Render** because it runs the Python FastAPI server. Keeping them separate lets each service be deployed on a platform suited to it.

- In Vercel, `NEXT_PUBLIC_API_BASE_URL` points to `https://margaret-care-conversation.onrender.com`.
- In Render, `GROQ_API_KEY` and `GROQ_MODEL` are backend environment settings, and `CORS_ORIGINS` allows the Vercel website to call the API.
- The Groq key belongs only in Render's backend environment settings, never in the frontend.

The Render service uses Python 3.12.8. Its build command is `pip install -r requirements.txt`, and its start command is `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

## Checks

Run backend tests:

```powershell
cd D:\Margaret\backend
.\.venv\Scripts\python.exe -m pytest -q
```

Run the frontend linter:

```powershell
cd D:\Margaret\frontend
npm.cmd run lint
```

For a quick manual check, try a calm conversation, then start a separate one and speak more forcefully. You can also test the distress pause with a phrase like “I'm really overwhelmed,” then end a longer conversation to see the feedback report.

## Privacy and limits

Text messages may be sent to Groq when AI mode is active. The app does not save transcripts in a permanent database, but session details are held temporarily in the browser and backend memory. Do not enter real or identifying information. Browser voice support varies, Groq's Free plan has rate limits, and a backend restart clears its in-memory sessions.

The separate [design note](./DESIGN_DECISIONS.md) explains the main trade-offs, an example cost estimate, and ideas for improving the prototype.
