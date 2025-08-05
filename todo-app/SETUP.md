# TodoSync Setup Guide

## Quick Firebase Setup

1. **Create Firebase Project:**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Click "Create a project"
   - Follow the setup wizard

2. **Enable Realtime Database:**
   - In your Firebase project, go to "Realtime Database"
   - Click "Create Database"
   - Choose "Start in test mode" for development
   - Select your preferred location

3. **Get Configuration:**
   - Go to Project Settings (gear icon)
   - Scroll down to "Your apps"
   - Click "Web" icon to add a web app
   - Copy the `firebaseConfig` object

4. **Update Configuration:**
   - Open `src/firebase.js`
   - Replace the demo config with your actual Firebase config

5. **Security Rules (Optional but Recommended):**
   ```json
   {
     "rules": {
       "todos": {
         "$userKey": {
           ".read": true,
           ".write": true,
           ".validate": "$userKey.matches(/^[A-Z0-9]{6}$/)"
         }
       }
     }
   }
   ```

## Environment Variables (Optional)

Create a `.env` file in the project root:

```env
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123def456
```

Then update `src/firebase.js` to use environment variables:

```javascript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};
```

## Testing Without Firebase

The app includes local storage fallback, so you can test it even without Firebase configured. Todos will save locally but won't sync between devices.

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

The build output will be in the `dist/` folder, ready for deployment to any static hosting service.

## Deployment Options

- **Vercel:** Connect your GitHub repo for automatic deployments
- **Netlify:** Drag and drop the `dist` folder
- **Firebase Hosting:** `npm install -g firebase-tools` then `firebase deploy`
- **GitHub Pages:** Use GitHub Actions for automated deployment