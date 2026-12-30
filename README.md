<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/6e3fb209-6b0a-4f10-8bd0-756e66936135

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `GEMINI_API_KEY` and the `VITE_FIREBASE_*` values in [.env.local](.env.local).
   The Firebase web app variable names are listed in [.env.example](.env.example).
3. In Firebase Console, enable Email/Password under Authentication, create a Firestore database, and deploy [firestore.rules](./firestore.rules).
4. Run the app:
   `npm run dev`
