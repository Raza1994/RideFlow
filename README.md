# RideFlow

RideFlow is an educational, AI-assisted urban ride-booking MVP built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **React Leaflet**, **FastAPI**, **SQLAlchemy**, and **SQLite**. It integrates live **OpenStreetMap** tiles, **Nominatim** geocoding, and **OSRM** road routing.

---

## Features

- **Passenger Dashboard**
  - Search real-world pickup and destination locations via Nominatim autocomplete.
  - View pickup, destination, and multiple nearby **Bike**, **Auto**, and **Car** icons on an interactive Leaflet map. Nearby vehicle markers move slightly at intervals to create an Uber-style demo experience; these are simulated positions, not live driver GPS.
  - Preview real road routes, distances, and travel durations via OSRM.
  - Compare estimated fares across Bike, Auto, and Car, book rides, track ride status, and cancel eligible rides.
- **Driver Dashboard**
  - View open ride requests on both a list and an interactive pickup map.
  - Accept available rides (with duplicate-acceptance protection).
  - Start and complete assigned rides and review trip history.
- **Admin Dashboard**
  - Monitor total rides and status breakdowns (`REQUESTED`, `ACCEPTED`, `STARTED`, `COMPLETED`, `CANCELLED`).
  - Inspect recent rides with passenger, driver, distance, fare, and status details.

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Leaflet, Lucide Icons, Axios
- **Backend:** Python 3.12, FastAPI, SQLAlchemy, Pydantic, SQLite, HTTPX, Pytest
- **External Services:** OSRM Public Routing API, OpenStreetMap Tiles, Nominatim Geocoding API

---

## Project Structure

```text
RideFlow/
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions CI (pytest + frontend build)
├── backend/
│   ├── app/
│   │   ├── routers/            # auth, locations, rides, admin endpoints
│   │   ├── services/           # fare, OSRM routing, Nominatim location services
│   │   ├── auth.py             # Educational demo token & password helpers
│   │   ├── config.py           # Environment configuration
│   │   ├── database.py         # SQLAlchemy engine & session setup
│   │   ├── main.py             # FastAPI app & health check
│   │   ├── models.py           # User & Ride ORM models
│   │   ├── schemas.py          # Pydantic request/response schemas
│   │   └── seed.py             # Demo accounts & sample Delhi rides
│   ├── tests/                  # Pytest starter suite
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/         # Navbar, RideMap, LocationAutocomplete, VehicleSelector, StatusBadge
│   │   ├── hooks/              # useDebounce
│   │   ├── pages/              # LoginPage, PassengerDashboard, DriverDashboard, AdminDashboard
│   │   ├── services/           # Axios API client
│   │   ├── types/              # TypeScript interfaces
│   │   ├── utils/              # Formatters & vehicle metadata
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   └── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## Installation Requirements

- **Python** 3.11+ (tested on Python 3.12)
- **Node.js** 20+ and **npm**
- Internet access for OpenStreetMap tiles, Nominatim search, and OSRM routing

---

## Local Setup & Execution

### 1. Environment Configuration (Optional)

Copy `.env.example` to `.env` if you want to customize URLs or ports:

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux Terminal:**
```bash
cp .env.example .env
```

### 2. Backend Installation & Execution

**Windows PowerShell:**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**macOS / Linux Terminal:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The backend will start at `http://localhost:8000` and automatically create & seed `rideflow.db`.

- **Interactive API Docs (Swagger UI):** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`

### 3. Frontend Installation & Execution

Open a second terminal at the project root:

**Windows PowerShell & macOS / Linux Terminal:**
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Accounts

All demo accounts share the password **`rideflow123`** and can also be selected with one click on the login screen:

| Role | Email | Password |
| :--- | :--- | :--- |
| Passenger | `passenger@rideflow.demo` | `rideflow123` |
| Driver 1 | `driver@rideflow.demo` | `rideflow123` |
| Driver 2 | `driver2@rideflow.demo` | `rideflow123` |
| Admin | `admin@rideflow.demo` | `rideflow123` |

---

## Database & External Services

- **Database:** Local SQLite (`backend/rideflow.db`) managed via SQLAlchemy. Historical rides retain the road distance and fare recorded at booking time.
- **OSRM Routing:** Road distance, travel duration, and GeoJSON route geometry are fetched via the backend from `OSRM_BASE_URL` (default `https://router.project-osrm.org`). If OSRM is unreachable or no route exists, the API returns an explicit error and allows retrying.
- **Nominatim Geocoding:** Pickup and destination search queries are proxied through `/api/locations/search` to `NOMINATIM_BASE_URL` (default `https://nominatim.openstreetmap.org`) with debounced input on the frontend.

---

## Running Automated Tests

Backend tests use `pytest` with an isolated SQLite test database (`test_rideflow.db`) and mocked external routing calls so they run deterministically offline.

**Windows PowerShell:**
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

**macOS / Linux Terminal:**
```bash
cd backend
pytest -v
```

---

## GitHub Actions CI

The workflow at `.github/workflows/ci.yml` runs automatically on `push` and `pull_request` to `main`/`master`:
1. **`backend-tests`**: Sets up Python 3.12, installs `backend/requirements.txt`, and runs `pytest -v`.
2. **`frontend-build`**: Sets up Node.js 20, runs `npm ci`, and verifies `npm run build` (`tsc -b && vite build`).

---

## Known Limitations & Production Readiness

RideFlow is an educational MVP designed for local development and workshops:
- **Vehicle markers:** Nearby cars, autos, and bikes on the passenger map use simulated positions for demonstration only. They do not represent real drivers or live GPS tracking.
- **Authentication:** Uses lightweight HMAC-signed demo tokens and is **not** intended for production deployment without proper JWT rotation, HTTPS, and hardened session management.
- **Public APIs:** Relies on public Nominatim and OSRM demo servers, which have rate limits and no SLA. A production deployment should self-host OSRM/Nominatim or use a commercial routing/geocoding provider.
- **Database:** Uses local SQLite; a production deployment should use PostgreSQL with Alembic migrations and connection pooling.
- **Deployment:** For production, run FastAPI behind a reverse proxy (e.g., Nginx/Caddy) with Gunicorn/Uvicorn workers, serve the built `frontend/dist` static bundle, and configure strict `CORS_ORIGINS` and `AUTH_SECRET_KEY` environment secrets.
