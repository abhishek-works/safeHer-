# 🛡️ SafeHer — AI-Powered Women Safety Surveillance and Emergency Response System

**SafeHer** is an emergency response, safety surveillance, and real-time dispatch platform designed to protect women in distress. It integrates mobile browser sensors (Camera, Microphone, High-Precision GPS) with an event-driven Node.js & Socket.IO backend, a PostgreSQL/PostGIS database, an AI safety inference engine, and real-time command portals for Women, Police Officers, and Family Guardians.

---

## 🌟 Key Capabilities

1. **3-Second SOS Panic Shield**:
   - Hold-to-trigger countdown with visual and tactile feedback.
   - Guaranteed cancel on release before 3 seconds without creating false alarms.
   - **Single-Incident Architecture**: Exactly ONE emergency record is created, fanout to Police Command and all verified Family contacts simultaneously.
2. **Real-Time Multi-Party Dispatch Hub (Socket.IO)**:
   - Synchronous live tracking between Woman, Police Command Desk, and Family Members.
   - Live GPS breadcrumbs stream directly to Leaflet tactical maps.
3. **Acoustic Distress AI & 3x HELP Detection**:
   - WebAudio API audio analyzer sampling acoustic energy.
   - Temporal sliding window evaluation: 3 qualified distress shouts (`HELP`, `SCREAM`, `PANIC`) trigger an automated `AUDIO_EMERGENCY` incident with cooldown debounce.
4. **Surveillance Camera & AI Inference Abstraction**:
   - Live camera stream with FPS and environmental telemetry.
   - Pluggable AI inference interface (`IAIInferenceProvider`) supporting both the built-in deterministic demo engine and external Python FastAPI services via environment variables.
5. **Police CAD Command Center (`/police/dashboard`)**:
   - 3-pane tactical command console (Active Queue, Live Tactical Map, Incident Actions).
   - Full lifecycle management: **Acknowledge $\to$ Dispatch Unit $\to$ Mark Responding $\to$ Resolve** with mandatory resolution reports and audit trails.
6. **Family Guardian Portal (`/family/dashboard`)**:
   - Isolated emergency view for verified trusted contacts.
   - Live victim location, police status stream, and one-tap direct calling.
7. **SafeMap & Privacy-Preserving Incident Heatmap (`/safemap`)**:
   - Hazard-aware routing comparing Fastest vs Safest Route based on historical incident density, risk zones, lighting, and police kiosk proximity.
   - Grid-aggregated spatial heatmap masking exact residential coordinates.
8. **Admin Operations & End-to-End Demo Suite (`/admin`)**:
   - Real-time simulation triggers for Demo SOS, Demo HELP x3, Demo AI Approach, Demo AI Struggle, and Demo AI Critical.
   - CSV Bulk Importer for historical police/government safety datasets.

---

## 📐 System Architecture

```mermaid
graph TD
    subgraph Client [React + TypeScript + Vite + Tailwind CSS]
        WomanApp[Woman Dashboard<br/>Camera, Mic, GPS, 3s SOS]
        PoliceApp[Police Command Center<br/>Tactical Map, CAD Dispatch]
        FamilyApp[Family Dashboard<br/>Live Tracking, Direct Action]
        AdminApp[Admin & SafeMap<br/>Heatmap, CSV Import, Demo Mode]
    end

    subgraph Server [Node.js + Express + TypeScript]
        AuthModule[JWT Auth & RBAC]
        SOSEngine[SOS & Incident Manager]
        AIRiskEngine[AI Risk Engine & Temporal Correlator]
        AudioEngine[Audio Emergency Evaluator]
        SocketHub[Socket.IO Real-time Hub]
        SafeRouteEngine[SafeMap & Heatmap Aggregator]
        DispatchService[Mock Police Dispatch Provider]
        NotificationService[Notification Dispatcher]
    end

    subgraph DataStore [Storage Layer]
        PG[(PostgreSQL + PostGIS / SQLite)]
    end

    subgraph AIExternal [External AI Service]
        FastAPI[Python FastAPI AI Microservice]
    end

    WomanApp -->|REST / JWT| AuthModule
    WomanApp -->|Socket.IO Events & GPS| SocketHub
    WomanApp -->|Media Chunks / Signals| AIRiskEngine
    PoliceApp -->|Socket.IO Incident Rooms| SocketHub
    PoliceApp -->|REST Actions| SOSEngine
    FamilyApp -->|Socket.IO Live Tracking| SocketHub
    SOSEngine --> PG
    AIRiskEngine -->|HTTP or Mock| FastAPI
    SOSEngine --> DispatchService
    SOSEngine --> NotificationService
    NotificationService --> SocketHub
```

---

## 📁 Monorepo Structure

```text
safeher/
├── client/                     # React + Vite + TypeScript Frontend
│   ├── src/
│   │   ├── auth/              # AuthContext & Session management
│   │   ├── components/        # Navbar, SOSButton, CameraStream, AudioVisualizer, LeafletMap
│   │   ├── pages/             # WomanDashboard, PoliceDashboard, FamilyDashboard, SafeMapPage, AdminPage, LoginPage
│   │   ├── services/          # API Client
│   │   ├── socket/            # Socket.IO Context & Handshake
│   │   └── types/             # Frontend Domain Interfaces
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── server/                     # Node.js + Express + TypeScript Backend
│   ├── src/
│   │   ├── config/            # Database connection & Environment loader
│   │   ├── controllers/       # Auth, Incident, Police, Contact, AI, SafeMap, Heatmap, Admin
│   │   ├── database/          # SQL Schema Migrations & Pre-Seeded Accounts
│   │   ├── middleware/        # JWT Auth, RBAC, Rate Limiting, Error Handling
│   │   ├── providers/         # AI Provider, Mock Police Dispatch, Notifications
│   │   ├── repositories/      # SQL Repositories for Users, Incidents, Locations, Contacts, Heatmap
│   │   ├── routes/            # Express Routers
│   │   ├── services/          # SOS Engine, AI Risk Engine, Audio Engine, SafeRoute Engine
│   │   ├── sockets/           # Socket.IO Real-time Hub & Handshake Auth
│   │   ├── __tests__/         # Automated Test Suite (Jest + Supertest)
│   │   ├── app.ts             # Express Application Factory
│   │   └── server.ts          # Server Bootstrap Entry Point
│   ├── package.json
│   └── tsconfig.json
├── docker-compose.yml          # Full-Stack Containerization (PostgreSQL/PostGIS, Server, Client)
└── README.md
```

---

## 🚀 Quickstart Guide

### Prerequisites
- **Node.js**: v18+ (tested on Node v22)
- **NPM**: v9+
- *(Optional for Docker)*: Docker Desktop

### 1. Local Development (Instant Zero-Dependency Setup)

```bash
# 1. Clone repository
cd Safe_HER

# 2. Run backend test suite (Verifies Database, Auth, SOS, AI, Heatmap)
cd server
npm test

# 3. Start Backend Server (Runs on http://localhost:5000)
npm run dev

# 4. In a separate terminal, Start Frontend Client (Runs on http://localhost:5173)
cd ../client
npm run dev
```

### 2. Docker Setup

```bash
docker-compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API & Socket.IO: `http://localhost:5000`
- PostgreSQL: `localhost:5432`

---

## 🔑 Pre-Seeded Demo Accounts

The system automatically initializes and seeds standard test accounts:

| Role | Email | Password | Dashboard URL |
| :--- | :--- | :--- | :--- |
| **👩 Woman (Aditi)** | `aditi@safeher.local` | `AditiSafe2026!` | `/` |
| **👮 Police Officer** | `inspector.sharma@police.gov.in` | `PoliceDuty2026!` | `/police/dashboard` |
| **👨‍👧 Family Contact** | `rajesh.father@family.local` | `FamilySafe2026!` | `/family/dashboard` |
| **⚙️ Admin Core** | `admin@safeher.local` | `AdminSecret2026!` | `/admin` |

> **Quick Switcher**: Click the **Demo Persona** badges in the top navigation bar to instantaneously switch personas across multiple browser tabs!

---

## 🎮 End-to-End Live Demo Scenarios

Open two adjacent browser windows:
- **Window A**: Logged in as **Woman** (`/`) or **Admin** (`/admin`).
- **Window B**: Logged in as **Police Officer** (`/police/dashboard`) or **Family** (`/family/dashboard`).

### Scenario 1: 3-Second SOS Panic Button
1. In Window A, press and hold the large SOS button. Notice the 3... 2... 1... countdown.
2. Releasing at 2 seconds cancels without incident.
3. Holding for the full 3 seconds creates **ONE** emergency incident.
4. In Window B, the Police console and Family portal immediately pulse with real-time sound, GPS location marker, and caller identity.

### Scenario 2: Acoustic 3x HELP Detection
1. In Admin panel, click **Trigger Audio 3x HELP**.
2. Evaluator registers 3 distress detections within 15 seconds.
3. Backend automatically promotes to `AUDIO_EMERGENCY` incident with high severity and alerts all listening dashboards.

### Scenario 3: AI Safety Escalation
1. In Admin panel, trigger **Demo AI Approach** or **Demo AI Critical**.
2. Notice the real-time AI risk indicator update in the woman's surveillance feed.
3. Persistent critical detection escalates to an `AI_SAFETY_EVENT` incident attached to the user's active session.

### Scenario 4: Police Dispatch Workflow
1. In Police Command, click **Acknowledge**.
2. Click **Dispatch Unit** (PCR-904 assigned).
3. Click **On-Scene**.
4. Enter resolution report and click **Resolve & Close Incident**.
5. All dashboards instantly sync to resolved safe status.

---

## 🤖 AI Service Contract & External Replacement

SafeHer is built with an interchangeable AI Inference Provider architecture.

### Environment Variable Switch
To connect an external Python FastAPI machine learning service, set:
```env
AI_PROVIDER=fastapi
AI_SERVICE_URL=http://localhost:8001
AI_SERVICE_TOKEN=your_secret_token
```

### Expected FastAPI Request/Response Contract

**Vision Inference Endpoint**: `POST /api/v1/inference/vision`
```json
// Request
{
  "userId": "usr-woman-aditi-01",
  "imageBase64": "...",
  "telemetry": { "fps": 30, "lux": 65 }
}

// Response
{
  "timestamp": "2026-08-24T18:00:00.000Z",
  "riskLevel": "CRITICAL",
  "riskScore": 94,
  "confidence": 0.96,
  "objects": ["person", "person"],
  "trackedPersons": [{ "id": "p1", "distanceCategory": "CONTACT", "approachSpeed": "RAPID" }],
  "events": ["STRUGGLE_DETECTED", "FALL_DETECTED"],
  "reasonCodes": ["STRUGGLE_DETECTED", "FALL_DETECTED"],
  "message": "AI safety signal detected: Physical struggle pattern identified."
}
```

**Audio Inference Endpoint**: `POST /api/v1/inference/audio`
```json
// Response
{
  "event": "HELP",
  "confidence": 0.95,
  "rmsVolume": 0.84,
  "timestamp": "2026-08-24T18:00:00.000Z",
  "detectedPhrases": ["HELP", "PLEASE HELP"]
}
```

---

## 🔒 Security & Privacy Architecture

- **No Raw Video/Audio Recording Storage**: The browser processes frames and audio energy for inference; raw media streams are never stored permanently on disk.
- **Privacy-Preserving Heatmap**: Historical incident points are aggregated into $275\text{m}$ spatial grid clusters, preventing reverse-lookup of victim residential addresses.
- **Role-Based Incident Authorization**: Only verified family members and on-duty police officers can enter live incident rooms.
- **Idempotency Safeguard**: SOS requests enforce idempotency keys to eliminate accidental double-triggering.
