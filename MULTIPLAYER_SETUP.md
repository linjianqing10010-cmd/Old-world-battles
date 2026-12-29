# Online Multiplayer & GitHub Pages Setup Guide (5 Minutes, Free Tier)

Your game already works **immediately in Local 2-Tab Test Mode** on your PC (just open `http://127.0.0.1:8766/` in **two browser tabs**, create a room in Tab 1, and join from the Public Lobby or Invite Code in Tab 2!).

To enable **live online multiplayer with friends & strangers on GitHub Pages** (100% free, zero backend server to deploy, never auto-pauses):

---

## Step 1 — Create a Free Firebase Project (2 minutes)
1. Go to [https://console.firebase.google.com/](https://console.firebase.google.com/) and click **Create a project**.
2. In the left menu, click **Build → Firestore Database → Create database**.
3. Choose any region near you and start in **Production mode** (or Test mode).
4. Open the **Rules** tab in Firestore and paste these simple room rules, then click **Publish**:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /owb_rooms/{roomId} {
         allow read, write: if true;
       }
     }
   }
   ```
5. Click the **gear icon (Project Settings) → General → Your apps → Web (`</>`)** to register a web app.
6. Copy the `firebaseConfig` object (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

---

## Step 2 — Paste Your Config into `js/mp_config.js` (30 seconds)
Open `js/mp_config.js` and replace `firebase: null` with your copied config:
```javascript
window.OWB_MP_CONFIG = {
  firebase: {
    apiKey: "AIza...",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef123456"
  },
  quickTurnMinutes: 4,
  quickReactionSeconds: 20,
  longTurnHours: 12,
};
```
*(Firebase client web config keys are designed to be public in frontend apps — security is handled by Firestore Rules.)*

---

## Step 3 — Upload Folder to GitHub Pages (2 minutes)
1. Create a new repository on [GitHub](https://github.com/new) (e.g. `old-world-battles`).
2. Upload the contents of `New Old World Battles` (`index.html`, `style.css`, `js/`, `src/`, `assets/`, `art/`, `figs/`, `t/`, `audio/`).
3. Go to **Repository Settings → Pages → Source: Deploy from a branch (`main` / root) → Save**.
4. Share your live link (`https://<your-username>.github.io/old-world-battles/`) with friends!

## Supported Online Modes
- **Quick Active (3–5 min turns):** Alternating unit-by-unit deployment + **20-second live reaction/dispel prompt** for the defending player + automatic defensive saves so combat stays fast.
- **Long Async (12-hour turns):** Simultaneous secret deployment + automatic AI/standing-order defensive rolls & reactions + **"What Happened Last Turn"** catch-up summary + **Claim Victory** unlock after 12h.
- **Public Lobby & Private Invite Codes (`OWB-XXXX`)** + **In-Room Chat** + **Multiple Active Games Hub** (both Online & vs. Computer).
