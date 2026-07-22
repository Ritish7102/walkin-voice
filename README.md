# LPU Walk-In Feedback — voice proxy

Keeps the Groq API key off GitHub. The browser sends audio here;
this service calls Groq and returns English text.

Pick **one** stack — Node or Python. Do not deploy both.

## Files
- `server.js` + `package.json`  → Node version
- `main.py` + `requirements.txt` → Python version
- `.env.example` → shows which variables to set (never commit a real `.env`)

## Deploy on Render
1. Push this folder to a GitHub repo (the `.gitignore` keeps `.env` out).
2. Render → New → Web Service → connect the repo.
3. Settings:

   **Node**
   - Build command: `npm install`
   - Start command: `npm start`

   **Python**
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

4. Environment → Add environment variable:
   - `GROQ_API_KEY` = your new Groq key
   - `ALLOWED_ORIGINS` = `https://yourname.github.io`
5. Deploy, then open the service URL in a browser.
   You should see: `Walk-In voice endpoint OK`
6. Paste that URL into `VOICE_URL` in the HTML form.

## Note on the free tier
Free Render services sleep after ~15 minutes idle and take 30–60s to wake.
The first student to use the mic after a quiet spell will wait.
Either use a paid instance, or keep the Apps Script voice route instead.
