# A sunflower for her 🌻

React + TypeScript (Vite) front end, small Express server.

## Run it
Needs Node 22.12 or newer.

    npm install
    npm run dev        # open http://localhost:5173

To try it on your phone (same Wi-Fi): `npm run build && npm start`,
then open `http://<your computer's IP>:3001`.

## Make it yours: `server/config.json`
Edits apply on the next page load, with no restart (locally; a hosted copy needs a redeploy).

| Setting | What it does |
|---|---|
| `herName` | Greeting and tap screen |
| `fromName` | Signature under quotes that have no author |
| `song` | Put your mp3 in `server/media/` and set `/media/yourfile.mp3`. `""` for silence |
| `quote.mode` | `custom` = your lines, `api` = public API, `mix` = half and half |
| `quote.custom` | Your own messages. Keep just one to always show that one |
| `quote.api` | `url` plus `textPath` / `authorPath`: where the text sits in the JSON (`0.q` = first item, field `q`) |

If the API is down or rate limited, one of your custom quotes shows instead.
The default API, ZenQuotes, asks free users to show the credit link, which the card does.

## Put it online
Any host that runs Node works (Render, Railway, a VPS):
build command `npm install && npm run build`, start command `npm start`.
A static-only host (GitHub Pages) will not work because of the backend.

Anyone with the link can see the page, your messages and the song, so keep private things out.

## Where to tweak the look
- `src/Sunflower.tsx` — the flower, face and eye tracking
- `src/styles.css` — colours and animation timing
