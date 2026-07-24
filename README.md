# Dencewance — BJMC UG News Platform

**Dencewance** (originally *ALOK*) is a premium, production-ready digital news and media platform designed specifically for BJMC (Bachelor of Journalism and Mass Communication) UG students. It features an advanced administration panel, news CRUD operations, automated summary generation, video rendering pipelines, and data-driven student timelines.

Developed and engineered by **Team Microbytes**.

---

## 🚀 Live Services
- **Frontend App:** [https://codespaces-react-rho-ashen.vercel.app/](https://codespaces-react-rho-ashen.vercel.app/)
- **Backend API:** [https://server-tan-iota-18.vercel.app](https://server-tan-iota-18.vercel.app)
- **API Health Check:** [https://server-tan-iota-18.vercel.app/api/health](https://server-tan-iota-18.vercel.app/api/health)

---

## 🛠️ Project Structure & Setup

This repository contains both the frontend (React + Vite) and backend (Express.js) codebases.

### Prerequisites
- Node.js >= 22.0.0
- npm or yarn

### 1. Frontend Setup
```bash
# Install dependencies
npm install

# Start local development server (runs on port 3000)
npm run dev
```

### 2. Backend Setup
```bash
# Navigate to backend directory
cd server

# Install dependencies
npm install

# Run backend development server (runs on port 4000)
npm run dev
```

---

## 🔑 Admin Console Setup
- Configure your admin login credentials by setting the `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables in your backend `.env` file.
- **Note:** Only the primary administrator (User ID `1`) is permitted to access the admin console for critical data operations.

---

## ✨ Core Features
- **Comprehensive News Publisher:** A 30+ field advanced news creation system with rich-text capabilities.
- **Role-Based Access Control (RBAC):** Distinct interfaces for Administrators, Editors, and Authors.
- **Multilingual Support:** Hindi/English auto-detection and transition tools featuring built-in OCR capabilities.
- **Modern Responsive Design:** Optimized for mobile, tablet, and desktop viewing.
- **Real-time Engine:** Active websocket connections for live comment updating without browser refresh.

---

## 📦 Deployment

### Production Build
```bash
# Build Frontend
npm run build

# Build Backend
cd server && npm run build
```

### Deploying to Vercel
Deploy the backend server and frontend client using Vercel Serverless:
```bash
# Deploy Backend
cd server && vercel --prod

# Deploy Frontend
cd .. && vercel --prod
```

---

## 🛡️ Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS 4.0, Zustand, Lucide Icons
- **Backend:** Express.js, Socket.io
- **Database:** SQLite3 / PostgreSQL compatibility
- **Deployment:** Vercel Serverless

---

## 📄 Documentation & Guides
All development history, migration steps, and system architecture guides are archived under the `docs/archive/` folder.
- [Database Schema & Migration](docs/archive/BACKEND_MIGRATION_GUIDE.md)
- [System Architecture Specification](docs/archive/SYSTEM_ARCHITECTURE.md)
- [Vercel & Appwrite Setup](docs/archive/DEPLOY-APPWRITE-RENDER.md)

---

### Credits
Designed, engineered, and maintained by **Team Microbytes** © 2026. All rights reserved.
