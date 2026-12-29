// ===== Online Multiplayer Configuration (GitHub Pages + Firebase Firestore) =====
// Leave FIREBASE_CONFIG as null to use built-in Local 2-Tab Test Mode right on your PC.
// To enable live online multiplayer on GitHub Pages (100% free tier, never auto-pauses):
//   1. Create a free project at https://console.firebase.google.com/
//   2. Enable Cloud Firestore (Production or Test mode) — see MULTIPLAYER_SETUP.md
//   3. Paste your web app config object below and push to GitHub Pages!

window.OWB_MP_CONFIG = {
  // Replace null with your Firebase config object:
  // firebase: {
  //   apiKey: "AIza...",
  //   authDomain: "your-project.firebaseapp.com",
  //   projectId: "your-project",
  //   storageBucket: "your-project.appspot.com",
  //   messagingSenderId: "1234567890",
  //   appId: "1:1234567890:web:abcdef123456"
  // }
  firebase: null,
  quickTurnMinutes: 4,      // 3-5 min active game turn timer (default 4 min)
  quickReactionSeconds: 20, // live reaction/dispel prompt timeout in Quick mode
  longTurnHours: 12,        // 12-hour correspondence turn timer
};
