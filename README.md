# HackFinder Karnataka

A responsive, mobile-first web app where college students discover hackathons across Karnataka and India. Built with **React + Vite + TypeScript + Tailwind CSS + Three.js + Express + SQLite + Gemini AI**.

## Features
- **Two Roles**: `student` (default on signup) and `admin` (only you).
- **Student Dashboard**: Karnataka & National tabs, search & filters (city, mode, fee, tags), automatic hiding of expired deadlines, detail page with Google Maps, Register Now, WhatsApp share, and bookmarks.
- **Admin Dashboard (`/admin`)**: Stats (Total, Published, Drafts, Closing Soon), Add/Edit/Delete/Publish hackathons, poster upload, AI Auto-fill from announcement text, and duplicate warnings.
- **AI & ML**:
  - **Gemini AI Auto-fill** (admin) and **Student Chatbot** (answers using only published hackathons), called only from the backend with rate limiting.
  - **ML Recommendations**: Content-based filtering using TF-IDF + cosine similarity with a city boost.
- **3D & PWA**: Lazy-loaded Three.js hero with reduced-motion / weak-device fallback, mobile bottom navigation, and installable PWA.

## Quick Start (SQLite)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure `.env`**:
   Copy `.env.example` to `.env`:
   ```env
   PORT=3001
   JWT_SECRET=your-long-random-secret
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
   > Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/). Never put it in frontend code.

3. **Run the app** (starts both SQLite API on `:3001` and Vite on `:5173`):
   ```bash
   npm run dev
   ```
   The SQLite database (`hackfinder.db`) is created automatically with 4 `SAMPLE` hackathons.

4. **Make your account Admin**:
   First sign up on `http://localhost:5173/login`, then run:
   ```bash
   npm run make-admin -- your-email@example.com
   ```
   Refresh the page and you will see the **Admin** link. Students are blocked from `/admin` on both frontend and backend.
