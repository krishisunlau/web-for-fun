# 🌱 tiny world

A cozy little mini-games website. Plain HTML, CSS, and JavaScript.

Tap the rainbow button in the bottom-right to set your name. It's saved in your browser, and the site uses it to greet you.

## Run locally
```
npm start
```
Then open http://localhost:3000. Nothing to install, it just needs Node.

## Put it on GitHub Pages
1. Push this repo to GitHub.
2. On GitHub, open the repo's **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**, then pick `main` and `/ (root)`, and click **Save**.
4. After a minute your site is live at `https://<your-username>.github.io/<repo-name>/`.

## Adding a game
1. In `games.js`, write a function `myGame(root, ctx)` that builds the game inside `root` (use `ctx.name()` for the player's name). If it uses timers or key listeners, return a function that stops them.
2. Add it to the `GAMES` object at the bottom of `games.js`.
3. Add a card in `index.html` with `data-game="yourKey"` (copy the Memory Match card).
4. Put any game-specific styles in `style.css`.
