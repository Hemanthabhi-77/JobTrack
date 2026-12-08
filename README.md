# JobTrack — Job Application Tracker

A responsive React dashboard that helps job seekers organize applications, monitor recruitment progress, and keep track of follow-ups in one place.

## 📸 Dashboard Preview

![JobTrack Dashboard](dashboard.png)

## Overview

JobTrack is a personal job-search management app built with React and Vite. It provides a central place to record applications, update their status, review progress, and keep important follow-up dates visible.

## Features

- **Dashboard overview** — view application totals and status summaries.
- **Application management** — add, edit, and delete job applications.
- **Application details** — record company, job role, location, application date, status, follow-up date, and notes.
- **Kanban board** — organize applications by Applied, Interview, Selected, and Rejected; drag cards between columns on supported devices.
- **Table view** — review application details in a structured list.
- **Search** — find applications by company, role, or location.
- **Follow-up reminders** — see overdue and upcoming follow-ups.
- **Analytics** — view application activity across the last six months.
- **Light and dark themes** — switch themes from Settings.
- **Local data persistence** — applications and theme preference are saved in browser Local Storage.
- **Backup and restore** — export applications to a JSON file and import a previous JobTrack backup.

## Tech Stack

- React 19
- JavaScript
- Vite
- HTML
- CSS
- Browser Local Storage

## Getting Started

### Prerequisites

- Node.js
- npm

### Run locally

1. Clone the repository:

   ```bash
   git clone https://github.com/Hemanthabhi-77/JobTrack.git
   ```

2. Open the project folder:

   ```bash
   cd JobTrack
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL printed in your terminal (Vite usually uses `http://localhost:5173`).

### Create a production build

   ```bash
   npm run build
   ```

The production-ready files are generated in the `dist` folder.

## Data & Privacy

JobTrack currently stores application data in the browser's Local Storage on the device and browser where it is used. It does not currently provide account login, a hosted database, or automatic cloud synchronization. Use the JSON export option in Settings to keep a backup of your applications.

## Future Improvements

- Optional cloud sync and user accounts
- More detailed application insights
- Improved accessibility and keyboard navigation

## Author

**Hemanth A M**

- GitHub: [@Hemanthabhi-77](https://github.com/Hemanthabhi-77)

---

If you find this project useful, feel free to explore the repository and share feedback.
