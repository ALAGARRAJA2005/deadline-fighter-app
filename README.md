# DeadlineFighter — Academic Deadline Conflict Detector

Full-stack mobile application (**React Native / Expo**, **Node.js + Express**, **MongoDB Atlas**) that helps students manage assignments, exams, presentations, and submissions while detecting deadline collisions and overloaded days.

## Key Features
- **Assignment & Exam Calendar**: 14-day interactive timeline showing due deadlines and allocated study blocks.
- **Deadline Conflict Detection**: Automatically detects same-day deadline collisions, tight-window collisions (within 4 hours), and overloaded days exceeding daily study/deadline thresholds.
- **Workload Analysis**: 14-day daily workload breakdown, peak overloaded day highlight, and unplanned urgent deadline warnings.
- **Smart Task Prioritization**: Scores every active task (0–100) using urgency, remaining study hours, course grade weight %, and category.
- **Automatic Study-Time Allocation & Schedule Recommender**: Balances study sessions across lighter preceding days before overloaded due dates, with 1-tap apply to MongoDB.
- **Submission Reminders**: Local Android notifications scheduled 24h and user-configured lead time before each deadline.
- **In-App Server Switcher**: Switch between your free cloud Render backend URL and local Wi-Fi backend URL directly inside the APK.

---

## Free Deployment Guide (MongoDB Atlas + Render)

### 1. Free Database — MongoDB Atlas (M0 Free Forever)
1. Sign up at [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas) and create a **Free M0 Cluster**.
2. Under **Database Access**, create a username and password.
3. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) so Render can connect.
4. Click **Connect -> Drivers** and copy your connection string:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/deadline_conflict_detector?retryWrites=true&w=majority`

### 2. Free Backend Hosting — Render (Free Web Service)
This repo includes `render.yaml` configured for zero-cost deployment:
1. Push this repository to GitHub.
2. Go to [https://dashboard.render.com](https://dashboard.render.com) -> **New +** -> **Blueprint** (or **Web Service** pointing to `backend/`).
3. Select the repo (Render reads `render.yaml` automatically).
4. Set environment variable `MONGODB_URI` to your MongoDB Atlas URI.
5. Deploy! Render will give you a free HTTPS URL like `https://academic-deadline-conflict-api.onrender.com`.

### 3. Connect Your Android APK
1. Install `DeadlineFighter.apk` on your Android phone.
2. On the Sign In screen (or **Settings -> Backend Express URL**), tap **Server URL -> Change**.
3. Paste your Render HTTPS URL, tap **Test Connection**, and tap **Save URL**.
4. Tap **1-Tap Demo Student Login** or **Create Account** to start immediately!

---

## Local Development

### Backend (`backend/`)
```bash
cd backend
npm install
# Edit .env with your MONGODB_URI (MongoDB Atlas or local mongodb://127.0.0.1:27017/deadline_conflict_detector)
npm start
```

### Tests (`backend/`)
```bash
cd backend
npm test
```

### Mobile App (`mobile/`)
```bash
cd mobile
npm install
npx expo start
```
