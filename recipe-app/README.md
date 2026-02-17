# Recipe Planner App

A beautiful, feature-rich recipe management and meal planning application with cross-device syncing.

## Features

- 📚 **Recipe Collection** - Store unlimited recipes with ingredients, steps, prep time, and more
- 🔗 **Recipe URLs** - Save links to original online recipes
- ❤️ **Favorites** - Mark your go-to recipes for quick access
- 🔍 **Search & Filter** - Find recipes by name, description, or category
- 📅 **Weekly Meal Planner** - Plan your meals for the entire week
- 🛒 **Smart Shopping Lists** - Auto-generate shopping lists from your meal plan
- ☁️ **Cloud Sync** - Access your recipes on any device (phone, tablet, laptop)
- 🎨 **Beautiful UI** - Clean, modern teal design that's easy on the eyes

## Prerequisites

- Node.js 18+ installed
- Firebase account (you already have this!)
- Git installed
- GitHub account (for deployment)

## Setup Instructions

### Step 1: Firebase Configuration

1. Go to your Firebase Console (https://console.firebase.google.com)
2. Select your project (or create a new one)
3. Click on "Project Settings" (gear icon)
4. Scroll down to "Your apps" section
5. Click on the web icon (</>) to add a web app
6. Register your app with a nickname (e.g., "Recipe Planner")
7. Copy the `firebaseConfig` object

### Step 2: Configure the App

1. Open `src/firebase.js` in your code editor
2. Replace the placeholder config with your actual Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "YOUR_ACTUAL_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_ACTUAL_PROJECT_ID",
  storageBucket: "YOUR_ACTUAL_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_ACTUAL_MESSAGING_SENDER_ID",
  appId: "YOUR_ACTUAL_APP_ID"
};
```

### Step 3: Set Up Firestore Database

1. In Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in production mode" (we'll add rules next)
4. Select a location close to you
5. Click "Enable"

6. Go to the "Rules" tab and replace with these rules:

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

**Note:** These rules allow anyone to read/write. For a production app with user authentication, you'd want more restrictive rules.

### Step 4: Local Testing

1. Open terminal in the project folder
2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open http://localhost:3000 in your browser
5. Test adding a recipe to make sure Firebase is working!

## Deploying to Vercel

### Step 1: Push to GitHub

1. Create a new repository on GitHub (don't initialize with README)
2. In your project folder terminal, run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/recipe-planner.git
   git push -u origin main
   ```

### Step 2: Deploy with Vercel

1. Go to https://vercel.com
2. Sign up/login with your GitHub account
3. Click "Add New..." → "Project"
4. Import your `recipe-planner` repository
5. Vercel will auto-detect it's a Vite app
6. Click "Deploy"
7. Wait for deployment to complete (usually 1-2 minutes)

### Step 3: Access Your App

1. Vercel will give you a URL like `https://recipe-planner-xyz.vercel.app`
2. Visit the URL on your phone and laptop
3. Add it to your home screens for easy access!

**On iPhone:**
- Open in Safari
- Tap the Share button
- Tap "Add to Home Screen"

**On Android:**
- Open in Chrome
- Tap the menu (three dots)
- Tap "Add to Home Screen"

## Usage Tips

- **Add recipes manually** or paste URLs from your favorite cooking sites
- **Plan your week** on Sunday, then generate a shopping list
- **Check off items** as you shop - they stay checked!
- **Star your favorites** for quick access to go-to meals
- All data syncs automatically across devices

## Troubleshooting

**Recipes not syncing?**
- Check your Firebase config in `src/firebase.js`
- Check Firestore rules allow read/write
- Check browser console for errors (F12)

**Can't deploy to Vercel?**
- Make sure your code is pushed to GitHub
- Check that `package.json` exists in the root folder

**App is slow?**
- Firestore free tier has limits - should be fine for personal use
- Check your internet connection

## Future Enhancements

Possible additions:
- User authentication (each person has their own recipes)
- Recipe photos/images
- Nutritional information
- Cooking timers
- Print-friendly recipe cards
- Recipe import from popular sites
- Meal plan templates

## Support

Created with love for home cooks! If you run into issues during setup, just let me know.

Enjoy your recipe planning! 👨‍🍳
