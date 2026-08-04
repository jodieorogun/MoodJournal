# MoodJournal

A full-stack mood-journalling prototype that stores entries in MongoDB and uses a small Flask service to estimate sentiment. The React client can create, list, and delete journal entries through the Express API.

## Architecture

```text
React + Vite client  →  Express API  →  MongoDB
                              ↓
                       Flask ML service
```

The repository contains three independently run applications:

```text
.
├── client/    # React and Vite user interface
├── server/    # Express API and MongoDB models
└── ml/        # Flask sentiment-analysis service and saved model
```

## Features

- Create and view mood-journal entries
- Analyse entry text with the bundled sentiment model
- Persist entries in MongoDB
- Delete individual entries or clear the current development user's entries
- Check API and ML service health

## Prerequisites

- Node.js 20 or newer
- npm
- Python 3.11 or a compatible Python 3 release
- A MongoDB instance or MongoDB Atlas connection string

## Setup

### 1. Start the ML service

```bash
cd ml
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python app.py
```

The ML service runs at `http://127.0.0.1:6001` by default.

### 2. Configure and start the API

```bash
cd server
cp .env.example .env
npm install
npm start
```

Set `MONGODB_URI` in `server/.env` before starting. The API runs at `http://localhost:5001` by default.

### 3. Start the client

In a third terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL printed by Vite. During development, Vite proxies `/api` requests to the Express server.

## Configuration

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | API | Required | MongoDB connection string |
| `PORT` | API | `5001` | Express server port |
| `CLIENT_ORIGIN` | API | Any origin | Allowed browser origin |
| `ML_URL` | API | `http://127.0.0.1:6001` | ML service base URL |
| `ML_ENDPOINT` | API | `/analyze` | Sentiment endpoint |
| `ML_TIMEOUT_MS` | API | `5000` | ML request timeout in milliseconds |
| `VITE_API_URL` | Client | Empty/proxied in development | API base URL for deployments |

## Useful commands

From `client/`:

```bash
npm run dev
npm run lint
npm run build
npm run preview
```

From `server/`:

```bash
npm start
```

## API overview

- `GET /api/health` — API and ML service status
- `GET /api/entries` — list journal entries
- `POST /api/entries` — create and analyse an entry
- `DELETE /api/entries/:id` — delete one entry
- `DELETE /api/entries` — delete all entries for the development user

## Development status and privacy

This is a development prototype. The API currently assigns every request to one temporary in-memory development user rather than authenticating real users. Do not deploy it as-is or enter sensitive journal content into a public instance. Add authentication, per-user authorisation, production CORS settings, secrets management, and model monitoring before production use.

## License

This project is available under the [MIT License](LICENSE).
