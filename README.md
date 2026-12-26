# Saitama Project

A responsive, offline-first workout tracker for building toward 100 push-ups, 100 sit-ups, 100 squats, and a 10 km run each day.

**Live demo:** [ADD DEPLOY LINK]

## Screenshots

### Home
![Home screenshot](docs/screenshots/home.png)

### Today
![Today screenshot](docs/screenshots/today.png)

### Calendar
![Calendar screenshot](docs/screenshots/calendar.png)

### Stats
![Stats screenshot](docs/screenshots/stats.png)

## Features

- **Today screen:** Overall progress ring plus one card per exercise (push-ups, sit-ups, squats, run) with live animated progress rings and numbers, quick-add buttons (`+5`, `+10`, `Custom`; run uses `+0.5`, `+1`, `Custom`), custom numeric input with validation, inline undo toast, rest day toggle, and pain check-in.
- **Completion feedback:** Generated Web Audio API click on add and chime when an exercise target is reached, Web Speech API announcement ("Daily training complete") when all four targets finish, optional vibration feedback, and a small one-time confetti burst inside the completion dialog. Separate on/off toggles in Settings for sound, voice, and vibration. Respects `prefers-reduced-motion`.
- **Levels and custom targets:** Three level presets — **Beginner** (`20/20/20/2 km`), **Intermediate** (`50/50/50/5 km`), and **Saitama** (`100/100/100/10 km`). Custom targets can be saved at any time without altering past days' saved target snapshots. Level-up is only suggested (never automatic) after 14 pain-free completed workout days.
- **Calendar and streaks:** Month view color-coded for full, partial, planned rest, and missed days. Tracks current streak, best streak, and total completed days. Planned weekly rest days do not break streaks. Tap any day to inspect details, log reps, toggle rest/pain status, or save notes.
- **Stats and personal records:** 7-day and 30-day bar charts switching between reps, run distance (km), and goal completion percentage, plus lifetime totals and personal records.
- **Offline PWA support:** Web app manifest, face-cropped favicons and PWA icons (including maskable), and a service worker generated at build time that precaches routes and static assets.
- **JSON backup and restore:** Export all workouts and settings to a JSON file, and import backups with confirmation (Merge or Replace).

## Tech Stack

From `package.json`:

- **Framework:** Next.js (`^16.5.3`, static export)
- **UI:** React (`^19.3.1`), React DOM (`^19.3.1`)
- **Language:** TypeScript (`^7.1.2`)
- **Styling:** Tailwind CSS (`^4.3.5`, `@tailwindcss/postcss`)
- **Storage:** IndexedDB via `idb` (`^8.0.4`)
- **Charts:** Recharts (`^3.11.3`)
- **Icons:** Lucide React (`^1.96.0`)
- **Typography:** Bebas Neue and Poppins via `next/font/google`

## Run Locally

Requires Node.js 22+.

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check
npm run lint

# Build static export and generate service worker
npm run build
```

Note: On Node `22.11.0`, Tailwind CSS 4 requires `--experimental-require-module` during `npm run build` (Node `22.12+` does not need the flag):

```powershell
# PowerShell
$env:NODE_OPTIONS="--experimental-require-module"; npm run build
```

To regenerate favicons and PWA icons from `public/athlete.jpeg`:

```bash
npm run generate:icons
```

## Install as PWA

### Android (Chrome)
1. Open the deployed site in Chrome.
2. Tap the menu button in the top-right corner.
3. Select **Add to Home screen** or **Install app**.

### iPhone (Safari)
1. Open the deployed site in Safari.
2. Tap the **Share** button.
3. Scroll down and tap **Add to Home Screen**.

## Data Note

There is no login, account, or cloud sync. All workout logs and settings are saved only in your browser's IndexedDB on that device. Use **Export JSON** in Settings to back up your data or move it to another device.

## Safety Note

Start with a lower level that matches your current fitness, take planned rest days, and stop immediately if you feel sharp or joint pain. Consult a qualified professional if you are unsure what training volume is safe for you.

## Disclaimer

This is a fan project and is not affiliated with, endorsed by, or connected to *One Punch Man*. All character art belongs to its respective owners.
