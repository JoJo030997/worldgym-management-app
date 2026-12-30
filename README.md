# Gym Management App (Web & Desktop)

**Live Demo:** https://jojo030997.github.io/worldgym-management-app/ *(runs in localStorage demo mode with sample data)*

![Gym Management App Dashboard Screenshot](docs/screenshot.png)

A responsive React + Vite + Tailwind CSS gym operations and membership management application, packaged with optional Electron desktop support and Firebase Firestore integration.

## Features

- Dashboard KPIs, member directory, membership plans, overdue/upcoming payment tracking, reports, and settings
- Live Demo mode backed by `localStorage` when Firebase credentials are not configured
- Responsive UI styled with Tailwind CSS and design tokens (`tokens.json`)
- Optional Firebase Firestore sync configured via environment variables
- Electron wrapper (`electron-main.cjs`) for standalone Windows desktop usage

## Tech Stack

- React + Vite + Tailwind CSS + Recharts
- Electron
- Firebase Firestore (optional, env-configured)

## Local Setup

```bash
npm install
cp .env.example .env
# Optional: fill in your Firebase web config in .env (otherwise runs in Demo Mode)
npm run dev
```

## Build

```bash
npm run build
```
