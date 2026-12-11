# 1 Million Checkboxes

A real-time collaborative checkbox board where users can interact with one million checkboxes, with updates synchronized across connected clients and multiple backend instances.

Built to explore scalable frontend rendering, authentication, shared state management, real-time communication, and distributed backend architecture.

## Features

- **1,000,000 checkboxes** — A shared board containing one million unique checkboxes.
- **Paginated data loading** — Loads 500 checkboxes per page across 2,000 pages.
- **Infinite scrolling** — Automatically loads additional pages as users scroll.
- **Windowed rendering** — Keeps the number of mounted page elements under control instead of rendering the entire board at once.
- **Real-time synchronization** — Checkbox updates are broadcast to connected clients using Socket.IO.
- **Cross-instance communication** — Valkey Pub/Sub distributes updates between multiple backend instances.
- **Persistent shared state** — Valkey stores checked checkbox states.
- **Authbase OIDC authentication** — Users must authenticate before checking or unchecking boxes.
- **Session management** — Authenticated sessions are stored and validated through Valkey.
- **Rate limiting** — Each authenticated user can perform one checkbox operation every 5 seconds.
- **Optimistic UI updates** — The interface updates immediately and rolls back when a request fails.
- **Animated notifications** — Glassmorphism toast notifications communicate rate-limit responses.
- **Smooth scrolling** — Lenis provides smooth scrolling.
- **Responsive interface** — Designed for mobile, tablet, and desktop screens.

## Tech Stack

### Frontend

| Technology | Purpose |
|---|---|
| TypeScript | Type safety |
| Vite | Development server and build tool |
| Tailwind CSS v4 | Styling |
| Socket.IO Client | Real-time communication |
| Lenis | Smooth scrolling |
| Intersection Observer API | Infinite scrolling and page visibility tracking |
| CSS Animations | Checkbox animations, skeletons, and notifications |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | HTTP API and routing |
| TypeScript | Type safety |
| Socket.IO | Real-time server communication |
| ioredis | Valkey communication |
| Valkey 8 | Shared data storage, sessions, and Pub/Sub |
| express-rate-limit | Request rate limiting |
| rate-limit-redis | Shared rate-limit storage |
| cookie-parser | Cookie handling |
| CORS | Cross-origin resource sharing |
| dotenv | Environment configuration |

### Infrastructure and Tools

- Docker
- Docker Compose
- Valkey
- pnpm workspaces
- Authbase (OIDC authentication provider)

## Architecture

The application uses a shared Valkey instance for checkbox state, sessions, and rate-limit storage.

Multiple backend instances can serve different frontend clients while sharing the same underlying state.

```mermaid
flowchart TB
    U1[Frontend A]
    U2[Frontend B]

    B1[Backend Instance A]
    B2[Backend Instance B]

    V[(Shared Valkey)]

    U1 <-->|HTTP / Socket.IO| B1
    U2 <-->|HTTP / Socket.IO| B2

    B1 -->|Read / Write| V
    B2 -->|Read / Write| V

    B1 -->|Publish checkbox:updated| V
    B2 -->|Publish checkbox:updated| V

    V -->|Pub/Sub| B1
    V -->|Pub/Sub| B2

    B1 -->|Socket.IO broadcast| U1
    B2 -->|Socket.IO broadcast| U2
```

### Why Valkey Pub/Sub?

Socket.IO broadcasts events to clients connected to the same Socket.IO server instance.

When multiple backend instances are running, a client connected to Backend A would not automatically receive an event emitted only by Backend B.

To solve this, the application uses Valkey Pub/Sub.

The update flow:

1. A user checks or unchecks a checkbox.
2. The request reaches a backend instance.
3. The backend updates the shared checkbox state in Valkey.
4. The backend publishes an event to the `checkbox:updated` channel.
5. Every backend instance subscribed to that channel receives the event.
6. Each instance broadcasts the update to its connected Socket.IO clients.
7. Connected clients update their interfaces.

This allows clients connected to different backend instances to receive the same real-time updates.

**Important:** Pub/Sub is used for event delivery, not permanent storage. Valkey's checkbox Hash is the source of truth. When a page loads or refreshes, its latest state is fetched from Valkey.

## Data Storage with Valkey

Instead of storing one million checkbox records in a traditional database, the application uses a Valkey Hash.

The Hash key is:

```text
checkboxes
```

Each checked checkbox is stored as a field:

```text
checkboxes
    42       -> 1
    105      -> 1
    987      -> 1
    1200     -> 1
```

Only checked checkboxes are stored.

### Checking a checkbox

Uses:

```text
HSET checkboxes 42 1
```

### Unchecking a checkbox

Uses:

```text
HDEL checkboxes 42
```

### Fetching a page

The application uses `HMGET` to retrieve the states of the 500 checkbox indexes belonging to the requested page.

This avoids loading the entire board's state for every page request.

### Checkbox indexing

- Total checkboxes: 1,000,000
- Page size: 500
- Total pages: 2,000
- Valid indexes: 0–999,999

The backend validates checkbox indexes before updating the Hash.

## Authentication with Authbase

The application uses Authbase as its OpenID Connect authentication provider.

Users must authenticate before performing checkbox operations.

### Authentication flow

1. The user clicks the sign-in button.
2. The frontend redirects to the backend `/auth/login` endpoint.
3. The backend redirects the user to Authbase.
4. Authbase authenticates the user and returns an authorization code to `/auth/callback`.
5. The backend exchanges the authorization code at Authbase's `/o/tokeninfo` endpoint.
6. The backend requests user information from `/o/userinfo`.
7. The backend creates a new application session.
8. The session is stored in Valkey with a 24-hour expiration.
9. The backend sets an HTTP-only `sessionId` cookie.
10. The user is redirected back to the frontend.

### Session storage

Sessions use a Valkey key with this structure:

```text
session:{sessionId}
```

The value contains the authenticated user's ID.

Session configuration:

- Random session ID generated using Node.js `crypto.randomBytes`.
- HTTP-only cookie.
- 24-hour cookie expiration.
- 24-hour Valkey session expiration.
- Secure cookie enabled in production.
- `SameSite=Lax`.

The authentication middleware checks the session cookie against Valkey before allowing checkbox modifications.

Unauthenticated requests receive HTTP `401 Unauthorized`.

## Rate Limiting

The application enforces a five-second cooldown for checkbox operations.

### Rules

- One checkbox operation every 5 seconds.
- Checking and unchecking share the same cooldown.
- Limits are applied per authenticated user.
- The rate limiter runs after session authentication.
- Rate-limit counters are stored in Valkey.
- The same limit applies across multiple backend instances.

### Implementation

The application uses:

- `express-rate-limit`
- `rate-limit-redis`
- Valkey as the shared rate-limit store.

Configuration:

```ts
windowMs: 5 * 1000,
limit: 1,
```

When a user exceeds the limit, the backend responds with:

```http
HTTP/1.1 429 Too Many Requests
```

The frontend then:

1. Reverts the optimistic checkbox update.
2. Plays the existing checkbox rollback animation.
3. Displays an animated glassmorphism toast notification.
4. Automatically dismisses the notification after 2 seconds.

This ensures that the restriction is enforced by the backend rather than relying only on frontend behavior.

## Frontend Performance

Rendering one million DOM elements simultaneously would be expensive.

The frontend uses several techniques to keep rendering manageable.

### Pagination

Each page contains 500 checkboxes.

The application supports 2,000 pages.

### Infinite scrolling

The `IntersectionObserver` API watches a sentinel element at the end of the board.

When the sentinel enters the viewport, the next page is loaded automatically.

### Windowed rendering

The application keeps a limited window of pages mounted around the active page.

It uses a window radius of two pages to avoid rendering every loaded page simultaneously.

### Page caching

Loaded page data is kept in a JavaScript `Map` to avoid unnecessary repeat requests.

### Content visibility

CSS `content-visibility: auto` allows the browser to skip rendering work for offscreen page blocks.

### Skeleton loading

Skeleton tiles are displayed while page data is being fetched.

Failed page requests display a retry control.

### Optimistic updates

When a user clicks a checkbox:

1. The UI updates immediately.
2. The backend request is sent.
3. If successful, the shared state is persisted.
4. If unsuccessful, the UI reverts to its previous state.

## Real-Time Communication

Socket.IO is used for real-time updates.

The event name is:

```text
checkbox:updated
```

The event payload:

```json
{
  "index": 42,
  "checked": true
}
```

When a checkbox changes, the backend publishes the event through Valkey Pub/Sub.

Each backend instance then broadcasts the event through its Socket.IO server.

This keeps connected clients synchronized without requiring them to refresh the page.

## API Reference

Base URL:

```text
http://localhost:4000
```

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Checks backend health |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| GET | `/auth/login` | Starts Authbase login |
| GET | `/auth/callback` | Handles the OIDC callback |

### Checkboxes

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| GET | `/api/checkboxes?page=1` | Public | Retrieves 500 checkbox states |
| POST | `/api/checkboxes/check` | Required | Checks a checkbox |
| POST | `/api/checkboxes/uncheck` | Required | Unchecks a checkbox |

### Check a checkbox

Request:

```http
POST /api/checkboxes/check
Content-Type: application/json
```

```json
{
  "index": 42
}
```

Successful response:

```json
{
  "success": true,
  "message": "Checkbox checked successfully"
}
```

### Uncheck a checkbox

Request:

```http
POST /api/checkboxes/uncheck
Content-Type: application/json
```

```json
{
  "index": 42
}
```

Successful response:

```json
{
  "success": true,
  "message": "Checkbox unchecked successfully"
}
```

### Common HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 400 | Invalid checkbox index or page |
| 401 | Authentication required or invalid session |
| 429 | Checkbox rate limit exceeded |

## Project Structure

```text
1-million-checkboxes/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── redis.ts
│   │   │
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts
│   │   │   └── checkbox.controller.ts
│   │   │
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.ts
│   │   │   ├── error.middleware.ts
│   │   │   └── rate-limit.middleware.ts
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   └── checkbox.routes.ts
│   │   │
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   └── checkbox.service.ts
│   │   │
│   │   ├── utils/
│   │   │   └── checkbox.utils.ts
│   │   │
│   │   ├── app.ts
│   │   └── index.ts
│   │
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── main.ts
│   │   ├── smooth-scroll.ts
│   │   ├── style.css
│   │   ├── toast.ts
│   │   └── vite-env.d.ts
│   │
│   ├── index.html
│   └── package.json
│
├── docker-compose.yml
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- pnpm
- Docker
- Git

You also need a configured Authbase application with a valid client ID, client secret, and callback URL.

### 1. Clone the repository

```bash
git clone https://github.com/Arshad-sayed/1_million_checkboxes.git

cd 1-million-checkboxes
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Start Valkey

The project uses Docker Compose to run Valkey 8.

```bash
docker compose up -d
```

Verify that the container is running:

```bash
docker exec -it checkboxes-valkey valkey-cli ping
```

Expected output:

```text
PONG
```

### 4. Configure the backend

Create a `.env` file inside the `backend` directory.

```env
PORT=4000

FRONTEND_URL=http://localhost:5173

REDIS_HOST=localhost
REDIS_PORT=6379

AUTHBASE_URL=https://your-authbase-instance
CLIENT_ID=your_client_id
CLIENT_SECRET=your_client_secret
```

Replace the Authbase URL and credentials with your actual application configuration.

Never commit your `.env` file or expose your client secret.

Make sure the registered Authbase redirect URI matches:

```text
http://localhost:4000/auth/callback
```

The frontend's current login link and default API URL use port `4000`. If you choose another backend port, update those frontend URLs to match.

### 5. Start the backend

```bash
pnpm dev:backend
```

Backend will run on:

```text
http://localhost:4000
```

### 6. Start the frontend

Open another terminal:

```bash
pnpm dev:frontend
```

Frontend will run on the Vite development server, normally:

```text
http://localhost:5173
```

To use a different backend URL, configure `VITE_API_BASE` in the frontend environment.

### 7. Open the application

Visit:

```text
http://localhost:5173
```

Sign in with Authbase to start interacting with the checkbox board.

## Running Multiple Backend Instances

The architecture supports multiple backend instances sharing one Valkey server.

For example:

**Backend A**

```bash
PORT=4000 FRONTEND_URL=http://localhost:5173 pnpm dev:backend
```

**Backend B**

```bash
PORT=6001 FRONTEND_URL=http://localhost:5174 pnpm dev:backend
```

Run a second frontend development server on port `5174` with its API base pointing to Backend B.

Both backend instances connect to the same Valkey server.

This allows you to test:

- Shared checkbox state.
- Cross-instance Pub/Sub events.
- Real-time synchronization between different backend instances.
- Shared user rate limits.

## Build

Build all workspace packages:

```bash
pnpm build
```

Build the backend independently:

```bash
cd backend
pnpm build
```

Build the frontend independently:

```bash
cd frontend
pnpm build
```

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `FRONTEND_URL` | Allowed frontend origin and post-login redirect |
| `REDIS_HOST` | Valkey host |
| `REDIS_PORT` | Valkey port |
| `AUTHBASE_URL` | Authbase server URL |
| `CLIENT_ID` | Registered Authbase application ID |
| `CLIENT_SECRET` | Registered Authbase application secret |
| `VITE_API_BASE` | Frontend backend API base URL |

## Engineering Concepts Explored

This project explores several practical backend and frontend engineering concepts:

- Scalable rendering of large datasets.
- Pagination and infinite scrolling.
- Redis-compatible data structures.
- Shared in-memory state using Valkey.
- Redis Pub/Sub messaging.
- Horizontal backend scaling concepts.
- WebSocket-based real-time communication.
- OpenID Connect authentication.
- Secure HTTP-only session cookies.
- Distributed rate limiting.
- Optimistic UI updates and rollback.
- Browser rendering optimization.
- Docker-based infrastructure.
- Monorepo and workspace management.

## Future Improvements

Potential areas for further development:

- Production deployment and environment configuration.
- Automated tests for API, authentication, and rate limiting.
- Observability, logging, and performance monitoring.
- Improved handling of Socket.IO reconnections.
- More advanced load and concurrency testing.
- Production-grade Valkey persistence and availability.
- CI/CD automation.

## Author

**Arshad Sayed**

- GitHub: [Arshad-sayed](https://github.com/Arshad-sayed)

Built as part of ChaiCode Web Development Cohort 2026.