# RePairLink Frontend

Angular web app for **RePairLink**, a smart repair and service management platform. Customers find verified local repair providers by live GPS or by town, send Home Visit or Shop Visit requests and track them in real time. Providers manage their business and jobs. Admins verify providers and moderate the platform.

It talks to the FastAPI backend in [RePairLink_Backend](https://github.com/CCGP-004/RePairLink_Backend).

Project documentation (proposal, WBS, SRS, ER diagram, API documentation, test documentation and user manual) is in the main project repository: [RePairLink_Backend/Documents](https://github.com/CCGP-004/RePairLink_Backend/tree/main/Documents).

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Angular 21 (standalone components, signals, zoneless change detection) |
| Styling | Tailwind CSS 4 |
| Forms | Angular Reactive Forms |
| HTTP | `HttpClient` with an auth interceptor (JWT bearer token) |
| Real-time | Native `WebSocket` to `/api/v1/ws` |
| Location | Browser Geolocation API (no paid maps API) |
| Tests | Vitest (`ng test`) |

## Getting started

Prerequisites: Node.js 20.19+, 22.12+ or 24+, and the backend running on <http://localhost:8000> (see the backend README).

```bash
npm install
npm start            # http://localhost:4200
```

The backend's `CORS_ORIGINS` already allows `http://localhost:4200`.

| Command | What it does |
| --- | --- |
| `npm start` | Dev server with live reload, uses `src/environments/environment.development.ts` |
| `npm run build` | Production build into `dist/` |
| `npm test` | Unit tests |

### Trying each role

- **Customer** or **provider**: sign up at `/register`.
- **Admin**: admins cannot sign up. Create one in the backend with `python -m app.scripts.create_admin ...`.
- A new provider is hidden from search until an admin verifies it under **Admin → Provider verification**.

## One app for all roles

Customers, providers and admins use the same app and the same login. After login, each role lands on its own area:

| Role | Lands on | Area |
| --- | --- | --- |
| Customer | `/search` | search (`/search` → results at `/providers`), provider profiles, `/requests` (my requests), reports |
| Provider | `/provider/dashboard` | dashboard, incoming requests and active jobs (`/requests?status=…`), `/provider/services`, `/provider/reviews`, `/provider/profile` |
| Admin | `/admin` | dashboard, verification, users, requests, reports, inquiries, categories & towns, audit log |

The app shell in `app.ts` picks one of three layouts:

- **bare**: login and register (split screen, no navbar).
- **site**: guests and customers (white top navbar; on mobile, customers get a bottom tab bar).
- **portal**: providers and admins (dark sidebar, like the P-01 and A-01 wireframes).

Every area is **lazy-loaded** (customers never download the admin code) and protected by a route guard (`roleGuard`). The guards only hide screens. The backend checks the role on every endpoint.

## Project structure

```
src/
  environments/            apiUrl for development / production
  styles.css               Tailwind + shared classes (.btn, .card, .input, ...)
  app/
    app.ts / app.html      shell: navbar, notification badge, router outlet
    app.routes.ts          all routes, guards and lazy loading
    core/
      models/              TypeScript interfaces matching the backend schemas
      services/            one service file per backend area (see below)
      http/                API URL, auth interceptor, error-message helper
      guards/              authGuard, roleGuard, guestGuard
    shared/                status badge, star rating, pager, label pipe
    features/
      home/                landing page
      auth/                login, register
      providers/           search (GPS / town), provider profile + reviews
      requests/            list, new request, request detail (role-aware actions)
      provider/            business profile, services & price ranges
      account/             profile & password, notifications, support, my reports
      admin/               admin layout and pages (lazy-loaded)
```

## API services

Components never call `HttpClient` directly. Each backend area has its own service in `src/app/core/services/`:

| Service | Backend endpoints |
| --- | --- |
| `AuthService` | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`; also keeps the session (token + user) |
| `UserService` | `PATCH /users/me`, `POST /users/me/change-password` |
| `LocationService` | `GET /locations/towns`, `/towns/nearest`, admin `POST/PATCH/DELETE /locations/towns` |
| `CategoryService` | `GET /categories`, admin `POST/PATCH/DELETE /categories` |
| `ProviderService` | `GET /providers/search`, `/providers/{id}`, `/providers/{id}/reviews`, `GET/PUT /providers/me`, `/providers/me/services` |
| `RequestService` | `/requests` (create, list, detail), `accept`, `reject`, `complete`, `inspection-fees`, `review` |
| `ReportService` | `POST /reports`, `GET /reports/mine` |
| `InquiryService` | `POST /inquiries`, `GET /inquiries/mine` |
| `NotificationService` | `/notifications`, `unread-count`, `read`, `read-all`; holds the unread badge count |
| `AdminService` | all `/admin/*` endpoints |
| `RealtimeService` | WebSocket `/ws`: connects after login, reconnects, pings every 30 s |
| `GeolocationService` | browser GPS position |

To add an endpoint: add its types to `core/models/`, add a method to the matching service, then call that method from the component.

Errors: wrap any API error with `apiErrorMessage(err)` (from `core/http/api-error.ts`) to get a readable message, including FastAPI validation errors.

## Design

Colours and styling follow the team's Figma wireframe kit: grayscale with one red accent (`#E8001C`), the Inter font, an 8px grid and square corners. All tokens live in [src/styles.css](src/styles.css):

| Token / class | Use |
| --- | --- |
| `brand-600` (`#E8001C`) | primary buttons, links, active tab underline, "needs attention" tags |
| `ink` (`#262626`) | dark chrome: admin sidebar, table headers, footer, success toasts |
| `surface` (`#F2F2F2`) | page background behind white cards |
| `.btn` + `.btn-primary` / `.btn-secondary` / `.btn-danger` / `.btn-success` | buttons |
| `.chip-active` | selected filter chip (red outline) |
| `.tag`, `.tag-accent`, `.tag-dark` | outlined uppercase tags (status, verified, emergency) |
| `.eyebrow` | small red uppercase label above a section heading |

Screens built from a wireframe: S-01 landing, S-02 login, S-03 register, C-01 search, C-02 provider list, P-01 provider dashboard, A-01 admin dashboard, UI-01 components. Other screens use the same classes.

Maps use the free OpenStreetMap embed (no API key), see `shared/map-preview.ts`.

Use these classes and tokens instead of raw Tailwind colours, so a colour change is a one-line edit.

## Real-time updates

`RealtimeService` opens the WebSocket whenever a user is logged in. Components subscribe to events:

```ts
inject(RealtimeService)
  .on('request.status_changed')
  .pipe(takeUntilDestroyed())
  .subscribe((e) => { /* e.request_id, e.status */ });
```

The request list, request detail and notifications pages refresh on their own, and the navbar's unread badge updates live.

## Configuration

`src/environments/environment.development.ts` (used by `npm start`):

```ts
apiUrl: 'http://localhost:8000/api/v1'
```

`src/environments/environment.ts` (production build) uses `/api/v1`, for when the API is served from the same domain behind a reverse proxy. Change it to the API's full URL if the API runs elsewhere. The WebSocket URL is derived from `apiUrl` (`http`→`ws`, `https`→`wss`).

## Security note

An earlier commit in this repo contained malware: a hidden `.vscode/tasks.json` that ran `public/fonts/fa-solid-700.ttf`, which was really obfuscated JavaScript, as soon as the folder was opened in VS Code. It has been removed, and `.vscode/` is now in `.gitignore`. Before opening the project, check any new `.vscode/` folder or unusual file in `public/`.
