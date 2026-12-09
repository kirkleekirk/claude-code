# Novella — visual novel studio (prototype)

Make visual novels for the web and Android. A built-in **story builder** turns your story, pictures and sounds into a playable game. Everything runs on your device: no account, no API keys, no internet.

## Try it

```sh
cd novella
npm start            # then open http://localhost:8080
```

On a phone, open the same address from a computer on your Wi-Fi (`http://<computer-ip>:8080`), or host the `novella` folder on any static web host.

## Build a story

1. **Build a story** → paste or open your story. It reads prose with "quoted dialogue", screenplays, chat logs (`Mika: Hi!`), Markdown, Twine (Twee), ink and Ren'Py scripts.
2. Add pictures, music and sounds (optional). Names like `mika happy.png` or `park night.jpg` help, but the builder also looks at the pictures themselves (cut-out characters vs. backgrounds, colours, day/night).
3. **Build my game**. It casts the characters, picks backgrounds, faces, music by mood, sound effects, weather and transitions, then shows a report of every choice it made. The result is an ordinary script you can edit.

The builder is a rule-based program, not a chatbot: it stages your own text and files and never writes or filters story content.

## Share

The **Share** tab makes:

- **Android app (.apk)** — built and signed in the browser. Back up the signing key so later updates install over the old version.
- **Web game (.zip)** — upload to itch.io, GitHub Pages or any host; installable as an app.
- **Single .html file** — plays offline anywhere.
- **Backup (.novella)** — the whole project.

Adult games: turn on **Settings → Content warning**. Google Play does not allow sexually explicit content; itch.io (marked 18+) and direct APK downloads are the usual routes.

## Develop

```sh
npm test             # engine, story builder and Android packaging tests
npm run e2e          # plays the tutorial in a headless browser
```

`engine/` is the game runtime (plain scripts, no build step), `studio/` the editor app, `studio/ai/` the story builder.
