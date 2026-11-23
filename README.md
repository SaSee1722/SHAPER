# SHAPER

SHAPER is an AI-powered personal life assistant built with **Expo (SDK 58)**, **React Native**, **TypeScript**, **Expo Router**, **SQLite (`expo-sqlite`)**, and **Zustand**, paired with a lightweight Node.js backend proxy for secure AI credentials.

## Architecture

### Primary Navigation (3 Screens)
1. **Today** (`src/app/(tabs)/index.tsx` -> `src/screens/Today/TodayScreen.tsx`):
   - Personalized greeting, current date, daily progress ring, water intake progress
   - Category organization: **Health**, **Education**, **Work**, **Personal Habits**, **Personal Goals**
   - Daily timeline & anytime blocks with task completion, postpone, skip, and AI reschedule handoffs
   - Pending AI approval cards (`ProposalCard`), proactive insights, and missed/unresolved tasks
2. **Reports** (`src/app/(tabs)/reports.tsx` -> `src/screens/Reports/ReportsScreen.tsx`):
   - Five analytical sections computed strictly from recorded SQLite data:
     - **Health Analysis** (exercise consistency, sleep bar chart, water/meals/weight, general nutrition guidance)
     - **Education Analysis** (study hours, subjects, active learning roadmaps & understanding scores)
     - **Work Analysis** (working hours, completed vs total, peak productivity window, free time)
     - **Habit Analysis** (habit consistency, wake/sleep targets, positive & struggling patterns)
     - **Overall Performance** (daily/weekly/monthly rates, 7-day trend chart, strengths & weaknesses, goal stats)
3. **AI Assistant** (`src/app/(tabs)/assistant.tsx` -> `src/screens/Assistant/AssistantScreen.tsx`):
   - Minimal messaging UI with persistent SQLite history, voice input (`expo-audio` + backend `/v1/transcribe`), evening daily review mode, and inline approval cards for major schedule/goal changes.

First-time users are routed to **Conversational Onboarding** (`src/app/onboarding.tsx`), which gathers Basic, Health, Education, Work, and Lifestyle details one question at a time, creates an initial weekly plan & learning roadmap for approval, and then opens Today on all subsequent launches. Settings, backend connection checks, reminders, profile updates, and JSON backup export/import live in a lightweight modal (`src/app/settings.tsx`).

### Layers
- `src/database/` — SQLite schema (`schema.ts`), connection (`db.ts`), typed repositories (`repositories.ts`) covering all profiles, goals, habits, schedules, tasks, task history, health logs, daily reports, conversations, messages, insights, learning roadmaps, daily reviews, memories, and proposals.
- `src/services/ai/` — Secure backend client (`client.ts`, `config.ts`), tool schemas (`tools.ts`), tool executor (`toolExecutor.ts`), context/memory builder (`contextBuilder.ts`), and multi-round tool-calling loop (`assistantService.ts`).
- `src/services/scheduling/` — Free-slot computation, adaptive rescheduling preserving original task history, missed-task detection, and approval proposal execution (`planner.ts`).
- `src/services/analytics/` — Real data aggregations & grounded proactive insights (`analyticsService.ts`).
- `src/services/education/` — Multi-stage learning roadmaps with understanding-gated advancement (`roadmapService.ts`).
- `src/services/health/` — Health logging, general wellness guidance, and USDA FoodData Central lookup via backend (`healthService.ts`).
- `src/services/notifications/` — Local scheduled reminders for tasks and daily evening reviews (`notifications.ts`).
- `src/services/backup/` — Local JSON snapshot export/import via `expo-file-system`, `expo-sharing`, and `expo-document-picker` (`backupService.ts`).
- `server/` — Zero-dependency Node.js (>=22.18) TypeScript backend holding `LLM_API_KEY`, `TRANSCRIBE_API_KEY`, and `FDC_API_KEY` safely off-device.

---

## Running Locally

### 1. Start the Secure AI Backend
Provider API keys live **only** in `server/.env` and are never bundled into the mobile app.

```bash
cd server
cp .env.example .env
# Edit server/.env and set LLM_API_KEY (plus optional TRANSCRIBE_MODEL / FDC_API_KEY)
npm start
```

The server listens on `http://0.0.0.0:8787` and exposes:
- `GET /health` — Configuration & readiness status
- `POST /v1/chat` — OpenAI-compatible chat completions with tool calling + server-enforced safety policy
- `POST /v1/transcribe` — Audio transcription for voice input
- `GET /v1/nutrition?query=...` — Live USDA FoodData Central lookup

### 2. Configure & Run the Mobile App

```bash
cp .env.example .env
# Update EXPO_PUBLIC_SHAPER_API_URL if testing on a physical device on your LAN
npx expo start
```

You can also update and test the backend URL directly inside the app via **Settings** (gear icon).

## Verification Commands

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

## On-Device Privacy & Backups
There is no login or remote account. All personal profiles, schedules, logs, and conversation history reside locally on your device in SQLite (`shaper.db`). Use **Settings -> Export JSON / Import JSON** to back up or restore your data.
