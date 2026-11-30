# 🚀 How to Host Your Snake Game Online

Your Snake game is now a fully self-contained, responsive Progressive Web App (PWA) with zero runtime dependencies. You can host it for free on any modern web host.

---

## Option 1: GitHub Pages (Recommended — 100% Free & Easy)

Since this project is already a Git repository, GitHub Pages is the simplest zero-cost hosting method:

1. **Push your code to GitHub**:
   ```bash
   cd Snake
   git add .
   git commit -m "Add responsive web app version of Snake"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO_NAME>.git
   git push -u origin main
   ```
2. On GitHub, open your repository's **Settings** tab.
3. Click **Pages** in the left sidebar (under "Code and automation").
4. Under **Branch**, select `main` and set the folder to `/ (root)`.
5. Click **Save**.
6. Within ~1 minute, your game will be live at:
   `https://<YOUR_USERNAME>.github.io/<YOUR_REPO_NAME>/`

---

## Option 2: Vercel (Instant Deploy)

1. Run the following command inside the `Snake` directory:
   ```bash
   npx vercel
   ```
2. Follow the prompts (press Enter to accept default settings).
3. Vercel will instantly build and give you a live production URL (e.g., `https://snake-game.vercel.app`).

Configuration is already pre-tuned in [`vercel.json`](file:///Users/mdnafiziqbal/mac_stroage/GAME/Snake/vercel.json) with asset caching headers.

---

## Option 3: Netlify (Drag-and-Drop or CLI)

### Method A: Web UI
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop the `Snake` folder into your browser window.
3. It deploys immediately with a free `.netlify.app` domain.

### Method B: Terminal CLI
```bash
npx netlify deploy --prod --dir=.
```

Configuration is already pre-tuned in [`netlify.toml`](file:///Users/mdnafiziqbal/mac_stroage/GAME/Snake/netlify.toml).

---

## Option 4: Cloudflare Pages

1. Log in to your Cloudflare dashboard and go to **Compute (Workers) > Pages**.
2. Connect your GitHub repository (or direct upload).
3. Build settings:
   - Framework preset: `None`
   - Build output directory: `.`
4. Click **Deploy**.

---

## Option 5: Firebase Hosting

If you use Firebase:
```bash
npm install -g firebase-tools
firebase login
firebase init hosting # Select existing project or create new
firebase deploy
```
Configuration is already pre-tuned in [`firebase.json`](file:///Users/mdnafiziqbal/mac_stroage/GAME/Snake/firebase.json).

---

## 📱 Testing on Your Phone / Local Network

To play immediately on your computer and mobile phone connected to the same Wi-Fi:

1. Start the local server:
   ```bash
   cd Snake
   python3 -m http.server 8000
   ```
2. On your computer: open `http://localhost:8000`.
3. On your phone: find your computer's local IP address (e.g. `ifconfig | grep "inet "`), and open `http://<YOUR_IP>:8000` in Safari or Chrome.
4. On iOS Safari tap **Share > Add to Home Screen** (or on Android Chrome tap **Add to Home Screen**) to install it as a full-screen native-like app!
