# OPTM Patient App — Enhanced

A fully functional, beautifully redesigned patient app for OPTM Health Care — Precision Musculoskeletal & Pain Recovery.

## Features

- **Welcome/Splash Screen** — Branded onboarding with HIPAA-secure badge
- **Dashboard (Home)** — Today's stats (pain score, meds, recovery day), daily exercise progress, and the **BioLeg Health Clock** showing biological vs chronological age
- **Care Plan** — Prescribed exercise library with tissue-type filtering, completion tracking, and session timer
- **Progress** — Pain & ROM trend charts, pain scale logger, flexibility log, recovery notes, and milestone badges
- **Meds** — Smart medication timetable, adherence tracking, low-stock alerts, and add/edit prescriptions
- **Profile** — Patient details, IDs, chronological vs biological age, recovery day

## Tech Stack

- React 19 + Vite
- Tailwind CSS (custom design system from stitch kit)
- Material Symbols icons
- Local storage ready (data persists via React state)

## Getting Started

```bash
# Navigate to the app folder
cd "C:\Users\trade\OneDrive\Desktop\OPTM Patient App=Final\Patient -App-OPTM"

# Install dependencies
npm install

# Start the dev server
npm run dev

# The app will open at http://localhost:5173
```

## Design System

The app uses a custom design token system derived from the stitch musculoskeletal recovery UI kit:

- **Primary**: Deep teal `#003641`
- **Secondary**: Emerald teal `#006b5f`
- **Background**: Soft lavender-white `#faf8ff`
- **Glassmorphism**: Frosted glass cards with backdrop blur
- **Typography**: Inter (400–800 weights)

## Project Structure

```
src/
  main.jsx      # Entry point
  App.jsx       # Main app with all pages and logic
  index.css     # Tailwind + custom styles
tailwind.config.js   # Design tokens
postcss.config.js    # PostCSS config
vite.config.js       # Vite config
index.html           # HTML entry
package.json         # Dependencies & scripts
```

## Pages & Navigation

- Bottom navigation bar: Home, Progress, Care Plan, Meds, Profile
- All navigation is client-side (instant page transitions)
- Each page has a sticky header with back button and user avatar
