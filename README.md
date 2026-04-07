# AI Code Optimizer

A production-style async AI code analysis system with caching, queues, and fault-tolerant multi-provider fallback.

**Tech:** React | Node.js | BullMQ | Redis | MongoDB | OpenRouter | Gemini | OpenAI

## Key Highlights

- Redis caching avoids repeated AI calls and significantly reduces response time for identical inputs.
- BullMQ enables non-blocking API design by offloading AI processing to background workers.
- Multi-provider fallback increases reliability across unstable or rate-limited AI services.
- Production-style architecture with clear separation of API, queue, worker, cache, and database layers.

## Design Decisions

- A queue is used instead of synchronous processing so the API can return quickly while long-running AI work happens in the background.
- Redis caching is used to avoid repeating identical AI analysis, which reduces latency and unnecessary provider calls.
- A multi-provider fallback chain is used so the system can stay useful even when one provider is rate-limited, unavailable, or unstable.
- Frontend polling is used because job completion is asynchronous, and a simple status-check loop keeps the client flow easy to reason about.

## Overview

AI Code Optimizer is a full-stack project for reviewing backend and API code snippets. It combines a React frontend, an Express API, BullMQ job processing, MongoDB persistence, Redis caching, and a multi-provider AI fallback chain to simulate a real-world production workflow.

The goal is simple: submit backend code, process optimization analysis asynchronously, cache repeat requests, and present results in a clean UI.

## Example Flow

### First request (cache miss)

* Cache MISS
* Job created (BullMQ)
* Worker processes AI
* Result stored in MongoDB and Redis

### Second identical request (cache hit)

* Cache HIT
* Response returned instantly
* No new BullMQ job created
* No MongoDB write

## Architecture

### Sequence Flow

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant API as Backend API
    participant RC as Redis Cache
    participant Q as BullMQ Queue
    participant W as Worker
    participant AI as AI Providers
    participant DB as MongoDB

    FE->>API: POST /optimize
    API->>RC: Check cache by normalized code hash
    alt Cache hit
        RC-->>API: Cached result
        API-->>FE: Return cached response
    else Cache miss
        API->>DB: Create pending result
        API->>Q: Enqueue optimization job
        API-->>FE: Return jobId + pending status
        Q->>W: Deliver job
        W->>AI: Analyze code with fallback chain
        AI-->>W: Provider response
        W->>DB: Save completed result
        W->>RC: Cache successful result
        loop Poll until completed
            FE->>API: GET /result/:jobId
            API->>DB: Read job result
            DB-->>API: Result status/data
            API-->>FE: Pending or completed response
        end
    end
```
### Visual Architecture

```mermaid
flowchart LR
    FE[Frontend]
    API[Express API]
    CACHE[(Redis Cache)]
    QUEUE[[BullMQ Queue]]
    WORKER[Optimizer Worker]
    DB[(MongoDB)]

    subgraph PROVIDERS[AI Provider Chain]
        OR[OpenRouter]
        GM[Gemini]
        OA[OpenAI]
        OR -. fallback .-> GM
        GM -. fallback .-> OA
    end

    subgraph OBS[Observability]
        LOG[Structured Logs]
        MET[Prometheus Metrics]
    end

    FE -->|POST /optimize\nGET /result/:jobId| API
    API -->|cache lookup| CACHE
    CACHE -->|cache hit| API
    API -->|cache miss: enqueue job| QUEUE
    API -->|create/read result| DB
    QUEUE --> WORKER
    WORKER -->|analyze code| PROVIDERS
    WORKER -->|save completed result| DB
    WORKER -->|cache successful result| CACHE
    API -. requestId + app logs .-> LOG
    API -. request metrics .-> MET
    WORKER -. job/provider logs .-> LOG
    WORKER -. worker metrics .-> MET
```
Request flow:

1. The frontend sends code to `POST /optimize`.
2. The backend checks Redis for a cached result using a normalized hash of the input.
3. On cache hit, the API returns the result immediately.
4. On cache miss, the backend creates a pending MongoDB record and queues a BullMQ job.
5. The worker processes the job through the AI provider chain.
6. Successful provider-backed results are saved to MongoDB and Redis.
7. The frontend polls `GET /result/:jobId` until the job completes.

## Features

- Monaco editor based code input
- Express API for job submission and result retrieval
- BullMQ-powered async processing with Redis
- MongoDB persistence for optimization results
- Redis caching for duplicate code inputs
- Multi-provider AI fallback chain:
  - OpenRouter
  - Gemini
  - OpenAI
  - final fallback response
- Provider badges in frontend history
- Copy-to-clipboard for optimized code
- Cache and queue utility scripts for local maintenance

## Tech Stack

### Frontend

- React
- `react-scripts`
- `@monaco-editor/react`

### Backend

- Node.js
- Express
- MongoDB with Mongoose
- Redis
- BullMQ
- ioredis

## Prerequisites

Install and run the following locally before starting the project:

- Node.js (latest LTS recommended)
- npm
- MongoDB
- Redis

Recommended:

- Node.js 20 LTS for the smoothest experience with `react-scripts`

## Project Structure

```text
AI-Code-Optimizer/
  backend/
    config/
    controllers/
    models/
    routes/
    scripts/
    services/
    workers/
    .env.example
    package.json
    server.js
  frontend/
    src/
    .env.example
    package.json
  .gitignore
  LICENSE
  README.md
```

## Environment Variables

Copy `backend/.env.example` to `backend/.env` for backend configuration.

Backend example:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/ai-optimizer
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
OPENROUTER_API_KEY=your_openrouter_api_key
GEMINI_API_KEY=your_gemini_api_key
OPENAI_API_KEY=your_openai_api_key

# Optional debug flag
AI_TEST_MODE=false
```

Copy `frontend/.env.example` to `frontend/.env` when you want to override the backend URL.

Frontend example:

```env
REACT_APP_API_BASE_URL=http://localhost:5000
```

Notes:

- `OPENROUTER_API_KEY` is the primary AI provider key.
- `GEMINI_API_KEY` is the first fallback key.
- `OPENAI_API_KEY` is the second fallback key.
- `REACT_APP_API_BASE_URL` controls how the frontend reaches the backend.
- The frontend falls back to `http://localhost:5000` locally if `REACT_APP_API_BASE_URL` is not set.
- Never commit real `.env` files or secrets to GitHub.

## Installation

Install frontend and backend dependencies separately.

### Backend

```bash
cd backend
npm install
```

### Frontend

```bash
cd frontend
npm install
```

Create local env files from the examples.

macOS / Linux:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

## Running Locally

Start MongoDB and Redis first.

Then run the backend API, backend worker, and frontend in separate terminals.

### 1. Start the backend API

```bash
cd backend
npm run dev
```

### 2. Start the worker

```bash
cd backend
npm run worker:dev
```

### 3. Start the frontend

```bash
cd frontend
npm start
```

Local URLs:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`
- Health check: `GET http://localhost:5000/health`

## API Endpoints

### `POST /optimize`

Submit code for optimization.

Request body:

```json
{
  "code": "your backend or API code"
}
```

Cache hit response:

```json
{
  "source": "cache",
  "data": {
    "code": "...",
    "issues": ["..."],
    "optimizedCode": "...",
    "suggestions": ["..."],
    "performanceScore": 7,
    "provider": "OpenRouter",
    "createdAt": "..."
  }
}
```

Queue miss response:

```json
{
  "source": "ai",
  "data": {
    "jobId": "mongo_result_id",
    "status": "pending"
  }
}
```

### `GET /result/:jobId`

Get the result for a queued job.

Pending response:

```json
{
  "status": "pending"
}
```

Completed response:

```json
{
  "status": "completed",
  "data": {
    "code": "...",
    "issues": ["..."],
    "optimizedCode": "...",
    "suggestions": ["..."],
    "performanceScore": 7,
    "provider": "Gemini",
    "createdAt": "..."
  }
}
```

## AI Provider Chain

The worker uses the following fallback order:

1. OpenRouter
2. Gemini
3. OpenAI
4. Final fallback response if all providers fail

Behavior details:

- Any non-empty provider output is treated as usable success.
- Strict JSON is preferred, but not required.
- If JSON parsing fails, the system preserves the raw text and normalizes it into a structured response.
- Final fallback output is not cached.

## Redis Caching

A separate Redis namespace is used for caching.

Cache key format:

```text
cache:optimize:<sha256-hash>
```

What is cached:

- `code`
- `issues`
- `optimizedCode`
- `suggestions`
- `performanceScore`
- `provider`
- `createdAt`

What is not cached:

- BullMQ internal queue keys
- pending jobs
- MongoDB documents directly
- fallback or invalid responses

Cache behavior:

- identical normalized input returns immediately from cache
- cache hit skips BullMQ and MongoDB writes
- successful provider-backed results are cached for 30 minutes
- local fallback and final fallback responses are intentionally excluded

## Utility Scripts

Run these from `backend/`.

### App scripts

```bash
npm start
npm run dev
npm run worker
npm run worker:dev
```

### Cache scripts

List all optimizer cache keys:

```bash
npm run cache:list
```

Get one cache entry by exact key:

```bash
npm run cache:get -- --key cache:optimize:<hash>
```

Get one cache entry by code:

```bash
npm run cache:get -- --code "const a = 1;"
```

Delete one cache entry by exact key:

```bash
npm run cache:delete -- --key cache:optimize:<hash>
```

Delete one cache entry by code:

```bash
npm run cache:delete -- --code "const a = 1;"
```

Clear all optimizer cache keys only:

```bash
npm run cache:clear
```

### Queue scripts

Show queue job counts:

```bash
npm run queue:list
```

Drain waiting and delayed jobs:

```bash
npm run queue:drain
```

Clear the entire `optimizer` queue:

```bash
npm run queue:clear
```

## Observability

The backend includes lightweight structured observability for both logs and metrics.

### Structured Logs

The API and worker use `pino` for JSON logs.

What is logged:

- API request lifecycle with `requestId`
- queue job enqueue and worker lifecycle events
- cache hit and cache miss events
- provider call start, success, and failure
- fallback transitions between AI providers
- MongoDB write success and failure

Request correlation:

- each API request gets a `requestId`
- the same `requestId` is passed into BullMQ job data
- worker and provider logs include `requestId` and `jobId`

### Prometheus Metrics

The backend exposes custom Prometheus metrics at:

```text
GET /metrics
```

Available metrics:

- `requests_total`
- `provider_calls_total{provider}`
- `provider_failures_total{provider}`
- `fallback_total`
- `cache_hits_total`
- `cache_misses_total`
- `jobs_completed_total`
- `jobs_failed_total`
- `api_latency_ms`
- `provider_latency_ms{provider}`
- `job_processing_time_ms`

Metrics reset:

```text
GET /metrics?reset=true
```

Notes:

- `/metrics` requests are excluded from request counters and API latency tracking
- metrics are stored in process memory and reset when the process restarts
- `?reset=true` resets only the API process metrics, not a separate worker process

## Development Notes

### Platform and deployment note

The application code does not rely on hardcoded local filesystem paths. Backend scripts use relative paths, and the frontend reads its API base URL from `REACT_APP_API_BASE_URL`.

This makes the project portable across Windows, macOS, Linux, and cloud environments such as AWS.

One local-only caveat: the repo path currently contains `&`, which can break some standard npm binary wrappers on Windows. To work around that, the project scripts call the underlying Node entry files directly. This is a development-environment workaround, not a runtime dependency.

### Frontend behavior

- polls every 2 seconds for pending jobs
- shows cached results immediately without polling
- shows provider badges in result history

### Worker behavior

- updates MongoDB results to `completed` or `failed`
- stores successful provider-backed results in Redis cache
- avoids caching local fallback and final fallback responses

## Troubleshooting

### Frontend `react-scripts` path issue

If you see path errors involving `react-scripts`, run the existing `npm start` script from `frontend/` and do not replace it with the default CRA wrapper command.

### Worker or API not updating

Make sure all required processes are running:

- MongoDB
- Redis
- backend API
- backend worker
- frontend

### Cache not hitting

Check the following:

- the second request uses the same normalized code input
- the first request completed successfully using a real provider
- the result was not a fallback response
- Redis is running and reachable

### Queue not processing

Check queue state:

```bash
cd backend
npm run queue:list
```

If jobs remain in `waiting`, confirm the worker is running.

## Deployment Notes

Before deploying publicly:

- set `REACT_APP_API_BASE_URL` to your deployed backend URL
- configure backend environment variables in your hosting platform
- ensure MongoDB and Redis are reachable from the backend runtime
- run the BullMQ worker as a separate long-running process
- verify CORS settings if frontend and backend use different origins

## Security Notes

The repo includes a root `.gitignore` that ignores real `.env` files while keeping `.env.example` files tracked.

Before pushing to GitHub:

- ensure real `.env` files are not tracked
- remove any real secrets from tracked files
- rotate any key that may have been exposed locally
- avoid committing cache dumps, logs, or provider responses that include sensitive code

## Known Limitations

- Free AI providers can be inconsistent, slower, or temporarily unavailable.
- Some provider responses may be loosely structured even though the app normalizes them.
- Redis caching only stores successful provider-backed responses.
- The frontend uses `react-scripts`, which may show deprecation warnings on newer Node.js versions.
- Queue processing is asynchronous, so a cache miss will not return a completed analysis immediately.

## Possible Improvements

- Add Docker support for frontend, backend, Redis, and MongoDB
- Add automated tests for cache hit and cache miss behavior
- Add a dev-only endpoint to inspect cache entries from the browser
- Add queue retry policies and job backoff configuration
- Add authentication and rate limiting for public deployment

## Why This Project

This project demonstrates real-world backend system design:

- async processing using queues instead of blocking APIs
- handling unreliable external AI services with fallback logic
- reducing cost and latency using Redis caching
- designing systems that remain functional under failure

It works well as a portfolio project because it reflects how production systems are often built: resilient, queue-driven, and designed around failure handling.

## Key Learnings

Building this project reinforces a few important engineering concepts:

- queue-based async processing for long-running workloads
- handling unreliable third-party APIs with layered fallback logic
- designing caching systems using normalization, hashing, and TTL
- building fault-tolerant systems that degrade gracefully instead of crashing

## License

This project is licensed under the MIT License. See the [LICENSE](./LICENSE) file for details.











