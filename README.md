# HackNadu (HackFinder Karnataka)

A responsive, mobile-first web app where college students discover hackathons across Karnataka and India. Built with **React + Vite + TypeScript + Tailwind CSS + Three.js + Firebase (Auth, Cloud Firestore, Hosting) + Gemini AI**.

---

## Features

### Student Side
- **Authentication**: Email/Password login & signup, Google Sign-In, and "Forgot Password?" reset flow.
- **Regional Tabs**: Switch between **Karnataka Hackathons** and **National Hackathons**.
- **Search & Filters**: Filter by city (Bengaluru, Mysuru, Mangaluru, Hubballi, Belagavi, Online), mode (online/offline/hybrid), fee (Free/Paid), and tags.
- **Auto-Hide Expired**: Hackathons whose registration deadline has passed are automatically hidden.
- **Detail Page**: Full details, **Register Now**, **Open in Maps**, **WhatsApp Share**, and **Save/Bookmark**.
- **Multi-Language**: Switch UI between **English (`EN`)**, **Kannada (`ಕನ್ನಡ`)**, **Hindi (`हिन्दी`)**, and **Tamil (`தமிழ்`)**.
- **AI & ML**:
  - **Recommended for You**: Content-based filtering using **TF-IDF + Cosine Similarity** with a city boost based on the student's profile (`branch`, `skills`, `interests`, `city`).
  - **HackFinder AI Chatbot**: Answers student questions using only published hackathons.

### Admin Side (`/admin` & `/admin/login`)
- **Single Admin**: Controlled by `admins/{uid}` in Firestore (students cannot write to `admins` or access `/admin`).
- **Dashboard Counts**: Total, Published, Drafts, and Closing Soon.
- **Full CRUD**: Add, edit, delete, and publish/unpublish hackathons.
- **Poster Upload**: Compresses uploaded poster images under 200 KB directly in the browser.
- **Duplicate Warning**: Warns admin if a similar title and nearby start date already exist.

### Design & PWA
- Dark theme with glassmorphism, custom animated cursor on desktop, and a lazy-loaded **Three.js** 3D hero (with reduced-motion and low-memory fallback).
- Mobile-first for Android (`360px+`) with bottom navigation and installable **PWA** (`manifest.json` + `sw.js`).

---

## Folder Structure

```text
├── firestore.rules          # Firestore security rules (student vs admin)
├── public/
│   ├── icon.svg             # App icon
│   ├── manifest.json        # PWA manifest
│   └── sw.js                # Service worker
├── server/                  # Optional Express + Gemini AI backend
│   ├── db.ts
│   └── index.ts
├── src/
│   ├── components/          # AiChatbot, BottomNav, CodeCursor, Footer, Hero3D, ProtectedRoute
│   ├── contexts/            # AuthContext (Firebase Auth + admins/{uid}), LanguageContext
│   ├── lib/                 # firebase.ts, imageCompress.ts, ml.ts (TF-IDF + duplicate check)
│   ├── pages/               # LoginPage, AdminLoginPage, AdminDashboard, StudentHome, HackathonDetail, SavedHackathons, ProfilePage
│   └── types/               # TypeScript interfaces
├── .env.example             # Environment variable template
└── package.json
```

---

## Setup Guide

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Firebase config from **Firebase Console → Project Settings**:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Optional: Gemini API Key for backend AI endpoints
GEMINI_API_KEY=your_gemini_api_key
```

### 3. Firebase Console Setup
1. **Authentication**: Enable **Email/Password** and **Google** under **Authentication → Sign-in method**.
2. **Cloud Firestore**: Create a Firestore database, then open **Rules**, paste `firestore.rules`, and click **Publish**.
3. **Make Yourself Admin**:
   - Create your account in **Authentication → Users** (or sign up in the app) and copy your **User UID**.
   - In **Firestore Database → Data**, click **Start collection** → Collection ID: `admins` → Document ID: `<your-uid>` → Field: `role`, Value: `admin` → **Save**.

### 4. Run Locally
```bash
npm run dev
```
Open **http://localhost:5173** (Admin login: **http://localhost:5173/admin/login**).

---

## Deploy Free to Firebase Hosting

```bash
npm run build
npm install -g firebase-tools
firebase login
firebase init hosting   # select dist as public directory, single-page app: Yes
firebase deploy
```
