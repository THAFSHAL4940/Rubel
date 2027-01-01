# ELRUB — Your Money, Simplified

A clean, offline-ready personal monthly expense tracker built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Recharts**, and **vite-plugin-pwa**.

## Features

- **INR (`en-IN`) currency formatting** across KPIs, charts, forms, and exports.
- **Month switcher & summary dashboard** with editable monthly budgets and color-shifting utilization bars (`<75%` green, `75–99%` amber, `100%+` red).
- **Quick expense entry** (title optional, category required), 8 default categories plus custom categories, payment modes (`UPI`, `Card`, `Cash`, `Net Banking`), inline editing, and confirmed deletion.
- **Search, filters & sorting** with reactive **Category Donut** and **Daily Spending Trend Bar** charts.
- **Offline PWA support** — installable on Android, iOS, and desktop with automatic offline asset caching.
- **Data portability** — CSV export (monthly or all), JSON backup export/import (replace or merge), sample data loader, and versioned `localStorage` persistence (`elrub_state_v1`).

## Local Development

```bash
npm install
npm run dev
```

## Build & Preview PWA Locally

```bash
npm run build
npm run preview
```

## Deploy (Vercel)

Connect this GitHub repository to [Vercel](https://vercel.com). Default settings work automatically:
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
