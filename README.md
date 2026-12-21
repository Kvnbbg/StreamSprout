# StreamSprout

[Project map](PROJECT_MAP.md): entry points, change boundaries, interactions and checks.

## First contribution

[Start with the local health check](https://github.com/Kvnbbg/StreamSprout/issues/50). Document an observed result or report a blocked setup step with the error redacted; no model key is needed to contribute to the guide. [How these projects review contributions](https://github.com/Kvnbbg/kvnbbg/blob/main/CONTRIBUTING.md).

**StreamSprout** is a VALORANT esports command desk that combines roster management, scouting analytics, and an LLM-powered assistant in one Node.js + Express experience. The static frontend (HTML/CSS/JS) lives in `public/`, while the Express API in `server/` powers `/players`, `/search-players`, `/build-team`, and `/ask`.

> **Note:** The Java/Spring artifacts (`POM.xml`, `TensorFlowLlmApplication.java`) are experimental and **not wired into the Node build**. The primary stack is Node.js + Express + static HTML/CSS/JS.

## Start here

Start with the Node.js app below. After launching it locally, open [the health check](http://localhost:5000/health) before troubleshooting the interface. Use sample roster data and the optional mock response to try the workflow without an external model call. The Java experiments and payment blueprint are not part of this quick start.

[Browse related projects on the Kvnbbg profile](https://github.com/Kvnbbg).

## What StreamSprout Delivers

- **Roster management:** create and search VALORANT player profiles.
- **Analytics snapshot:** quick visibility into role and agent coverage.
- **LLM assistant:** ask scouting or strategy questions via `/ask`.
- **Single-stack setup:** Express serves the static UI and APIs from one Node process.

## Project Layout

- `server/` → Node.js + Express API (`/players`, `/search-players`, `/build-team`, `/ask`).
- `public/` → static HTML/CSS/JavaScript frontend.
- `valor_db` → PostgreSQL schema for the `players` table.
- `src/`, `POM.xml`, `TensorFlowLlmApplication.java` → experimental Java/Spring artifacts (not part of the Node build).
- `docs/modernization/payments-blueprint.md` → payments + ledger + profitability blueprint.

## Local Development

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment variables

Create a `.env` file in the repo root.

```bash
# Server
PORT=5000
LOG_LEVEL=info

# PostgreSQL (either provide DATABASE_URL or the DB_* fields below)
DATABASE_URL=postgres://user:password@localhost:5432/valor_db
DB_USER=your_username
DB_PASSWORD=your_password
DB_HOST=localhost
DB_NAME=valor_db
DB_PORT=5432

# LLM (Amazon Bedrock proxy or compatible endpoint)
BEDROCK_API_KEY=your_bedrock_api_key
BEDROCK_API_ENDPOINT=https://your-bedrock-endpoint

# Optional: return a deterministic response without calling the LLM
LLM_MOCK_RESPONSE="Sample scouting insight"
```

### 3) Set up the database

```bash
createdb valor_db
psql -d valor_db -f valor_db
```

### 4) Run the app

```bash
npm start
```

Then open `http://localhost:5000` to load the UI served from `public/`.

### 5) Check the local server

With the server running on the default port, run:

```bash
curl --fail --include http://localhost:5000/health
```

Expect HTTP `200 OK` and a JSON body of `{"status":"ok"}`. This confirms
the Express process is listening and its health route responds. To verify
database access or model availability, test the corresponding roster or
assistant route with the backend you have configured.

## API Routes

- `GET /health` → health check.
- `GET /players` → list all players.
- `GET /players/:id` → get a player by id.
- `POST /players` → create a player.
- `GET /search-players?name=` → search by name.
- `POST /build-team` → filter by role + agent.
- `POST /crew/handoff` → propose coverage for simultaneous activities using declared availability and skill IDs.
- `POST /roster/manifest` → fill up to five role/agent slots from the stored roster without a model call.
- `POST /ask` → ask the LLM assistant.

### Roster continuity mode

With the local server running, use this when Bedrock is unavailable or you want a deterministic result:

```bash
curl --fail http://localhost:5000/roster/manifest \
  -H 'Content-Type: application/json' \
  -d '{"slots":[{"role":"Duelist"},{"role":"Duelist","agent":"Jett"}]}'
```

Each player is assigned to at most one slot. The planner maximizes filled slots and reports gaps as `player: null` with `status: partial`. It never invents players, ranks them by performance, writes the roster or calls a model. It still needs the local Express server and its configured roster store. The in-memory setup works without PostgreSQL but starts empty and loses data on restart.

### Civilian team handoff

For a volunteer shift or workshop, use `POST /crew/handoff` to see which simultaneous activities still need coverage. This local request takes only pseudonymous IDs and declarations; it does not read or write the VALORANT roster and does not call an AI model.

```bash
curl --fail http://localhost:5000/crew/handoff \
  -H 'Content-Type: application/json' \
  -d '{"slots":[{"id":"notes","requires":["record"]},{"id":"review","requires":["record","review"]}],"crew":[{"id":"p1","available":true,"skills":["record","review"]},{"id":"p2","available":true,"skills":["record"]}]}'
```

Each person can cover at most one slot in the same request. The result distinguishes no declared skill match, an unavailable match, and competition for the same available person. It is a handoff aid, not proof of qualifications or staffing fitness. Use IDs such as `p1`, not names or contact details. If skill coverage ties, the input slot order and sorted crew IDs keep results reproducible.

## Evidence and limits

- [Application entry point](server/index.js), [PostgreSQL schema](valor_db) and [test runner](scripts/test-runner.js) are in this repository.
- The [`players` schema](valor_db) stores records entered into your own database. This repository does not establish a current Riot data feed or publish live scouting statistics. Use data you have permission to process.

## Testing

```bash
npm test
```

Integration tests use an in-memory repository and exercise the Express API routes directly.

## Contributing

1. Check existing issues and PRs before opening a new one.
2. Describe the affected route or UI action, the expected behavior and, for a bug, the steps to reproduce it.
3. Keep the change focused, run `npm test` and report what you actually checked.
4. Open a PR from a feature branch. Use test data and never include a real `.env` file.

## License

MIT. See [`LICENSE`](LICENSE).
