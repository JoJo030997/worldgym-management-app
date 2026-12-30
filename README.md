# Gym Management App (Web & Desktop)

A responsive React + Vite + Tailwind CSS gym operations and membership management application, packaged with optional Electron desktop support and Firebase Firestore integration.

## Features

- Member management, attendance check-ins, plans, and dashboard views
- Responsive UI styled with Tailwind CSS and design tokens (`tokens.json`)
- Optional Firebase Firestore sync configured via environment variables
- Electron wrapper (`electron-main.cjs`) for standalone Windows desktop usage

## Tech Stack

- React + Vite + Tailwind CSS
- Electron
- Firebase Firestore (optional, env-configured)

## Local Setup

```bash
npm install
cp .env.example .env
# Optional: fill in your Firebase web config in .env
npm run dev
```

## Build

```bash
npm run build
```
