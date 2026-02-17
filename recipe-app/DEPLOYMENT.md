# Quick Start Guide - Recipe Planner Deployment

Follow these steps in order to get your recipe app live!

## ✅ Step 1: Get Your Firebase Config (5 minutes)

1. Open Firebase Console: https://console.firebase.google.com
2. Select your existing project
3. Click the gear icon (⚙️) → "Project Settings"
4. Scroll to "Your apps" section
5. Click the web icon `</>` to add a web app
6. Give it a name: "Recipe Planner"
7. **Copy the firebaseConfig object** - you'll need this!

It looks like this:
```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  // ... etc
};
```

## ✅ Step 2: Enable Firestore (3 minutes)

1. In Firebase Console, click "Firestore Database" in left menu
2. Click "Create database"
3. Select "Start in production mode"
4. Choose your region (select one close to you)
5. Click "Enable"
6. Once created, go to "Rules" tab
7. Replace the rules with:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```
8. Click "Publish"

## ✅ Step 3: Configure Your App (2 minutes)

1. Download/extract the recipe-app folder I provided
2. Open `src/firebase.js` in a text editor
3. Replace the placeholder config with YOUR Firebase config from Step 1
4. Save the file

## ✅ Step 4: Test Locally (5 minutes)

1. Open Terminal/Command Prompt
2. Navigate to the recipe-app folder:
   ```bash
   cd path/to/recipe-app
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open http://localhost:3000 in your browser
6. Try adding a recipe to verify everything works!

## ✅ Step 5: Push to GitHub (5 minutes)

1. Create a new repository on GitHub.com
   - Click the "+" icon → "New repository"
   - Name it "recipe-planner"
   - Don't initialize with README
   - Click "Create repository"

2. In your terminal (in the recipe-app folder), run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Recipe Planner"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/recipe-planner.git
   git push -u origin main
   ```
   
   Replace `YOUR_USERNAME` with your actual GitHub username!

## ✅ Step 6: Deploy to Vercel (5 minutes)

1. Go to https://vercel.com
2. Click "Sign Up" and choose "Continue with GitHub"
3. Authorize Vercel to access your GitHub
4. Click "Add New..." → "Project"
5. Find your "recipe-planner" repository
6. Click "Import"
7. Vercel auto-detects settings - just click "Deploy"
8. Wait 1-2 minutes for deployment
9. You'll get a URL like: `https://recipe-planner-xyz.vercel.app`

## ✅ Step 7: Add to Phone/Laptop Home Screen

**iPhone (Safari):**
1. Visit your Vercel URL
2. Tap the Share button (square with arrow)
3. Scroll and tap "Add to Home Screen"
4. Name it "Recipes"
5. Tap "Add"

**Android (Chrome):**
1. Visit your Vercel URL
2. Tap the menu (⋮)
3. Tap "Add to Home screen"
4. Name it "Recipes"
5. Tap "Add"

**Laptop (Chrome/Edge):**
1. Visit your Vercel URL
2. Look for the install icon in the address bar
3. Click "Install"

## 🎉 You're Done!

Your wife can now access the app from:
- Her phone (via home screen icon)
- Her laptop (via the Vercel URL or installed app)
- All data syncs automatically via Firebase!

## 📝 Sharing the Link

Your app's URL is permanent. You can:
- Bookmark it
- Email it to yourself
- Share it with family

Everyone who has the link can add recipes (since we set Firebase rules to public).
If you want private recipes, let me know and I'll help you add authentication!

## ❓ Common Issues

**"Firebase config error"**
→ Double-check you pasted YOUR config in `src/firebase.js`

**"Permission denied" in Firebase**
→ Check your Firestore rules allow read/write

**Can't push to GitHub**
→ Make sure you replaced YOUR_USERNAME with your actual GitHub username

**Vercel deployment failed**
→ Check all files are in the root folder (package.json, etc.)

---

Need help? Just ask! Enjoy your recipe app! 👨‍🍳✨
