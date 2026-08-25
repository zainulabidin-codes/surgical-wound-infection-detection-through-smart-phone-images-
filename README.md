# Surgical Wound Infection Detection

> AI-powered smartphone imaging platform for early surgical wound infection detection and clinical monitoring.

This repository contains a full-stack system designed to analyze smartphone images of surgical wounds to evaluate infection risk. The system consists of four integrated modules: a Python-based Machine Learning inference and training service (FastAPI), a Node.js backend API (Fastify), a cross-platform mobile app (React Native / Expo), and a web dashboard for clinical curators (React / Vite).

## Table of Contents

- [Background](#background)
- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Install &amp; Setup](#install--setup)
  - [1. Machine Learning Module (`ml/`)](#1-machine-learning-module-ml)
  - [2. Backend API Service (`backend/`)](#2-backend-api-service-backend)
  - [3. Mobile Frontend App (`frontend/`)](#3-mobile-frontend-app-frontend)
  - [4. Clinical Curator Dashboard (`dashboard/`)](#4-clinical-curator-dashboard-dashboard)
- [Usage](#usage)
  - [Running the Complete System](#running-the-complete-system)
  - [Mobile Device Testing Requirements](#mobile-device-testing-requirements)
- [API Reference](#api-reference)


## Background

Surgical Site Infections (SSIs) are among the most common post-operative complications. Early detection of infection allows timely clinical intervention and improves patient outcomes. This project provides an accessible, mobile-first solution that enables users to upload or capture images of surgical wounds, runs automated image quality and relevance checks, and leverages machine learning models to assess infection risk levels.

## Architecture Overview

```
 ┌──────────────────────────────────┐        ┌──────────────────────────────────┐
 │    Mobile Frontend (Expo)        │        │   Clinical Dashboard (Vite)      │
 │  - Camera / Gallery selection    │        │  - Patient case review           │
 │  - Infection prediction UI       │        │  - Analytics & Firebase storage  │
 └─────────────────┬────────────────┘        └─────────────────┬────────────────┘
                   │                                           │
                   ▼                                           ▼
 ┌──────────────────────────────────────────────────────────────────────────────┐
 │                        Node.js Fastify Backend (Port 3000)                  │
 │  - Multi-part image proxy                                                    │
 │  - Forwarding to ML inference pipeline                                       │
 └─────────────────────────────────┬────────────────────────────────────────────┘
                                   │
                                   ▼
 ┌──────────────────────────────────────────────────────────────────────────────┐
 │                     Python FastAPI ML Service (Port 8000)                   │
 │  - Image quality check (blur, brightness, contrast)                          │
 │  - Image relevance check                                                     │
 │  - RandomForest / CNN classifier for wound infection prediction              │
 └──────────────────────────────────────────────────────────────────────────────┘
```
## Project Structure

```
.
├── backend/                  # Node.js Fastify API server
│   ├── server.js             # Main API server entry point
│   └── package.json          # Node dependencies for backend
├── dashboard/                # Clinical Curator Web Dashboard (React + Vite)
│   ├── src/                  # React components and views
│   └── package.json          # Node dependencies for dashboard
├── frontend/                 # Mobile App (React Native + Expo)
│   ├── screens/              # App screens (Login, Signup, MainScreen)
│   ├── App.js                # React Native main component
│   └── package.json          # Expo project configuration
├── ml/                       # Machine Learning Python environment & scripts
│   ├── data/                 # Datasets (raw & processed)
│   ├── scripts/              # Dataset prep, training & FastAPI inference scripts
│   │   ├── prepare_dataset.py
│   │   ├── train_model.py
│   │   └── inference_service.py
│   └── requirements.txt      # Python dependencies file
├── TESTING.md                # End-to-end manual testing guide
└── README.md                 # Project documentation
```

---

## Prerequisites

Before starting, ensure you have the following installed on your system:

- **Node.js**: `v18.0.0` or higher
- **npm**: `v9.0.0` or higher
- **Python**: `v3.9` to `v3.11`
- **Git**: For version control
- **Expo Go App**: Required for testing the mobile frontend on physical mobile devices (Android / iOS).

---

## Install & Setup

Follow the steps below to set up each of the 4 system modules.

### 1. Machine Learning Module (`ml/`)

The ML module handles dataset preparation, model training, image quality evaluation, and model inference via FastAPI.

1. Navigate to the `ml` directory:

   ```bash
   cd ml
   ```
2. Create a Python virtual environment:

   - **Windows:**
     ```cmd
     python -m venv venv
     ```
   - **macOS / Linux:**
     ```bash
     python3 -m venv venv
     ```
3. Activate the virtual environment:

   - **Windows (Command Prompt):**
     ```cmd
     venv\Scripts\activate
     ```
   - **Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux:**
     ```bash
     source venv/bin/activate
     ```
4. Install the required Python packages using the exact file [`requirements.txt`](<file:///c:/Users/Admin/Desktop/fyp%20latest/AI/ml/requirements.txt>):

   ```bash
   pip install -r requirements.txt
   ```
5. *(Optional)* Prepare dataset and train model:

   - Place raw wound images into `ml/data/raw/healthy` and `ml/data/raw/infected`.
   - Run dataset preparation:
     ```bash
     python scripts/prepare_dataset.py
     ```
   - Train the classifier model:
     ```bash
     python scripts/train_model.py
     ```

---

### 2. Backend API Service (`backend/`)

The backend is built with **Node.js** and **Fastify**. It acts as an API gateway between the mobile/web clients and the Python ML service.

1. Navigate to the `backend` directory:

   ```bash
   cd backend
   ```
2. Install Node modules:

   ```bash
   npm install
   ```

---

### 3. Mobile Frontend App (`frontend/`)

The frontend is a **React Native** application built with **Expo** (SDK 54).

1. Navigate to the `frontend` directory:

   ```bash
   cd frontend
   ```
2. Install Node modules:

   ```bash
   npm install
   ```

---

### 4. Admin Dashboard (`dashboard/`)

The dashboard is a web app built with **React** and **Vite** for clinical monitoring and dataset management.

1. Navigate to the `dashboard` directory:

   ```bash
   cd dashboard
   ```
2. Install Node modules:

   ```bash
   npm install
   ```

---

## Usage

### Running the Complete System

To run the complete system, open **4 separate terminal windows** for each module:

#### Terminal 1: ML Inference Service (Python / FastAPI)

```bash
cd ml
# Activate virtual environment first
# Windows: venv\Scripts\activate | macOS/Linux: source venv/bin/activate
python -m uvicorn scripts.inference_service:app --reload --host 0.0.0.0 --port 8000
```

> Running on: `http://localhost:8000`

#### Terminal 2: Backend API (Node.js / Fastify)

```bash
cd backend
npm run dev
```

> Running on: `http://localhost:3000`
> *(To connect to a custom ML URL, set `PYTHON_SERVICE_URL=http://<ip>:8000 npm run dev`)*

#### Terminal 3: Mobile Frontend (React Native / Expo)

```bash
cd frontend
npm start
```

> Running Expo DevTools in terminal. Press `w` for web preview, `a` for Android emulator, or `i` for iOS simulator.

#### Terminal 4: Admin Dashboard

```bash
cd dashboard
npm run dev
```

> Running on: `http://localhost:5173`

---

### Mobile Device Testing Requirements

To test the mobile frontend app on a physical smartphone (Android or iOS):

1. **Install Expo Go**:

   - Download and install the **Expo Go** application on your mobile device from the **Google Play Store** (Android) or **Apple App Store** (iOS).
   - Ensure Expo Go is updated to the latest version (compatible with Expo SDK 54).
2. **Same Network Connectivity**:

   - Both your host computer (running the backend and ML services) and your mobile phone **MUST be connected to the exact same Wi-Fi / local network**.
   - If they are on different networks (e.g., computer on Wi-Fi and phone on cellular data), the mobile app will fail to communicate with your local backend server.
3. **Connecting the App to your Backend**:

   - Scan the QR code displayed in your terminal after executing `npm start` inside `frontend/`.
   - The app automatically detects your computer's local IP address (`http://<your-machine-ip>:3000`). If manual configuration is needed, verify `BACKEND_URL` in [`frontend/screens/MainScreen.js`](<file:///c:/Users/Admin/Desktop/fyp%20latest/AI/frontend/screens/MainScreen.js>).

---

## API Reference

### Backend Endpoints (`http://localhost:3000`)

| Method   | Endpoint                 | Description                                                           |
| :------- | :----------------------- | :-------------------------------------------------------------------- |
| `GET`  | `/health`              | Server health check endpoint.                                         |
| `POST` | `/image/quality-check` | Forwards image to ML service to check blur, contrast, and resolution. |
| `POST` | `/image/predict`       | Uploads image (`multipart/form-data`) for infection prediction.     |

### ML Service Endpoints (`http://localhost:8000`)

| Method   | Endpoint           | Description                                                             |
| :------- | :----------------- | :---------------------------------------------------------------------- |
| `GET`  | `/health`        | Service health status.                                                  |
| `POST` | `/quality-check` | Evaluates image blur score, brightness, and resolution.                 |
| `POST` | `/predict`       | Returns risk level (`healthy` / `infected`) and probability scores. |

---

