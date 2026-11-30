# crypto-market-analytics

A web application that fetches daily BNB/USDT market data from the public Binance API, runs statistical analysis on it and presents the results as charts and summaries, using bitcoin (BTC/USDT) as the market benchmark. Built as part of the **Group Practical Project** (_Grupowy projekt praktyczny_) course.

> **Status:** in development. The backend downloads, validates and stores the daily candles and serves them through the API; the frontend shows the BNB/USDT dashboard (price chart, descriptive statistics, volatility, drawdown, return distribution, correlation and beta against BTC). Not implemented yet: event study and volume analysis, E2E tests.
> Items marked **[TBD]** have not been decided by the team yet. Items marked _(planned)_ do not exist in the repository yet.

---

## Table of contents

1. [Project context](#1-project-context)
2. [Goal and scope](#2-goal-and-scope)
3. [Team and responsibilities](#3-team-and-responsibilities)
4. [Tech stack](#4-tech-stack)
5. [Architecture overview](#5-architecture-overview)
6. [Repository structure](#6-repository-structure)
7. [Getting started](#7-getting-started)
8. [Configuration](#8-configuration)
9. [Documentation](#9-documentation)
10. [AI usage policy](#10-ai-usage-policy)
11. [Contributing](#11-contributing)

---

## 1. Project context

The project is carried out at the request of the course supervisor and is the basis for passing the course.

## 2. Goal and scope

**Goal:** build an application that retrieves daily BNB/USDT candles from Binance, analyses how BNB behaves on its own and against the market (BTC/USDT), and presents the results to the user.

**In scope:**

- fetching daily OHLCV candles for `BNBUSDT` and `BTCUSDT` from the public Binance REST API (no account or API key) and storing them locally,
- data validation and calculation of daily returns,
- statistical analysis: descriptive statistics, volatility, drawdowns, return distribution, correlation and beta against BTC, event study around Binance-related events and volume analysis — see [`docs/analysis/metody-statystyczne.md`](docs/analysis/metody-statystyczne.md),
- charts and tables in a Vue.js web interface with a selectable date range (from 1 January 2023 to yesterday),
- project and analysis documentation,
- application testing.

**Out of scope:** trading, price forecasting and investment recommendations, real-time data, user accounts, exchanges other than Binance. Full scope: [`docs/requirements/wymagania-i-zakres.md`](docs/requirements/wymagania-i-zakres.md).

> This is an educational project. Results of the analyses are not investment advice.

## 3. Team and responsibilities

| Member                                             | Area                         | Responsibilities                                   |
| -------------------------------------------------- | ---------------------------- | -------------------------------------------------- |
| [@KubisB](https://github.com/KubisB)               | Coordination and development | Coordination, CI and pull request reviews; backend |
| [@maciekk707](https://github.com/maciekk707)       | Development                  | Frontend                                           |
| [@elkrix](https://github.com/elkrix)               | Documentation and analysis   | Project documentation, statistical analysis        |
| [@mmichalskii1](https://github.com/mmichalskii1)   | Documentation and analysis   | Project documentation, statistical analysis        |
| [@KusmierekKuba](https://github.com/KusmierekKuba) | QA                           | Test strategy, testing, quality verification       |

## 4. Tech stack

| Layer                          | Technology                                                                                                   | Status    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ | --------- |
| Backend                        | C# / ASP.NET Core Web API (controllers, OpenAPI) on .NET 10 LTS (`net10.0`)                                  | Decided   |
| Frontend                       | Vue 3 + TypeScript, Vite; ESLint, Oxlint and Prettier                                                        | Decided   |
| Charts                         | Lightweight Charts (price and volume), Chart.js via vue-chartjs (other charts)                               | Decided   |
| Data source                    | Binance public REST API (`https://data-api.binance.vision`, `GET /api/v3/klines`), daily candles, no API key | Decided   |
| Data storage                   | SQLite via Entity Framework Core 10 (migrations), file in `data-base/`                                       | Decided   |
| Backend tests                  | xUnit, integration tests with `WebApplicationFactory`                                                        | Decided   |
| Frontend unit tests            | Vitest, Vue Test Utils                                                                                       | Decided   |
| E2E tests                      | _[TBD]_                                                                                                      | **[TBD]** |
| Data analysis and verification | Python, Jupyter notebooks (pandas, numpy, scipy, matplotlib)                                                 | Decided   |
| Version control                | Git                                                                                                          |           |

## 5. Architecture overview

Daily candles for `BNBUSDT` and `BTCUSDT` are downloaded from the public Binance API once a day, after the daily candle closes at midnight UTC. Only closed candles are kept; they are validated and stored locally, so the application can still show the last saved data when the API is unavailable. The backend serves the stored candles and the data status; it never calls Binance while handling a request.

The frontend reads the analysis period from `/api/data-status`, downloads the candles of both pairs for the selected period from `/api/candles` (with 200 extra days before the start for the moving averages) and currently calculates returns and statistics in the browser (`src/frontend/src/stats/`). The dashboard shows:

- a short description of BNB and the period selector,
- a candlestick or line chart of BNB/USDT with volume and SMA 20, 50 and 200,
- a table of descriptive statistics of daily returns, including the largest drawdown,
- 30-day rolling volatility (annualised), drawdown from the peak and a histogram of daily log returns with a normal curve,
- the comparison with bitcoin: correlation, beta, R² and rolling correlation,
- the date of the last stored data in the footer.

Results are cross-checked against reference calculations in Python. A diagram will be added later.

Details and technical decisions will be kept in `docs/architecture/` _(planned)_.

## 6. Repository structure

Entries marked _(planned)_ do not exist yet.

```
crypto-market-analytics/
├── .github/
│   └── workflows/ci.yml                   # CI: build, lint and tests on every push and pull request
├── .vscode/
│   ├── extensions.json                    # recommended VS Code extensions
│   └── settings.json                      # shared VS Code settings (format on save, ESLint for src/frontend)
├── docs/                                  # project and analysis documentation (Polish)
│   ├── analysis/                          # statistical methods, pair selection, results
│   │   └── notebooks/                     # Jupyter notebooks for analysis and verification, requirements.txt
│   ├── architecture/                      # architecture, diagrams, technical decisions (planned)
│   └── requirements/                      # requirements, scope, user stories
├── data-base/                             # local SQLite database, created on first run (not committed)
├── src/
│   ├── backend/
│   │   └── CryptoMarketAnalytics.Api/     # ASP.NET Core Web API (.NET 10)
│   └── frontend/                          # Vue 3 + TypeScript + Vite application
│       └── src/
│           ├── api/                       # calls to the backend API (/api/candles, /api/data-status)
│           ├── components/                # dashboard sections: charts, statistics table, period selector, footer
│           ├── composables/               # loading the candles of both pairs for the selected period
│           ├── data/                      # list of Binance-related events (for the event study)
│           └── stats/                     # returns, statistics, volatility, drawdown, correlation, formatting
├── tests/
│   ├── backend/
│   │   └── CryptoMarketAnalytics.Api.Tests/  # xUnit unit and integration tests
│   ├── frontend/                          # Vitest unit tests for the Vue application
│   └── e2e/                               # end-to-end tests (planned)
├── .editorconfig                          # shared code formatting rules (C# and frontend)
├── .gitattributes                         # LF line endings on every OS
├── .gitignore                             # single ignore file for the whole repository
├── .prettierrc.json                       # Prettier settings for src/frontend and tests/frontend
├── AGENTS.md                              # guidelines for AI assistants working on the repository
├── CLAUDE.md                              # points Claude Code to AGENTS.md
├── CryptoMarketAnalytics.slnx             # .NET solution (new XML solution format)
├── dotnet-tools.json                      # local .NET tools (dotnet-ef for migrations); `dotnet tool restore`
├── global.json                            # pins .NET SDK 10 (newer 10.x feature bands allowed)
└── README.md
```

All tests live in `tests/`, separate from the application code. The frontend tooling (Vitest, ESLint, Oxlint, Prettier) is configured in `src/frontend` and also covers `tests/frontend`; run it through the npm scripts in `src/frontend`.

## 7. Getting started

### Prerequisites

- Git
- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) (LTS), e.g. `winget install Microsoft.DotNet.SDK.10`
- [Node.js](https://nodejs.org/) `^22.18.0` or `>=24.12.0` (the project was set up with Node 26 LTS) and npm
- Python 3.12+ (analysis notebooks only) — pinned dependencies in `docs/analysis/notebooks/requirements.txt`, setup steps in [`docs/analysis/notebooks/README.md`](docs/analysis/notebooks/README.md)

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/KubisB/crypto-market-analytics.git
cd crypto-market-analytics

# 2. Backend: build, test and run over HTTP (http://localhost:5299), the address the frontend uses
dotnet tool restore
dotnet build
dotnet test
dotnet run --project src/backend/CryptoMarketAnalytics.Api --launch-profile http

# 3. Frontend (in a second terminal): install and run the dev server (http://localhost:5173)
cd src/frontend
npm install
npm run dev
```

Open `http://localhost:5173` for the dashboard. In development the Vite dev server forwards every `/api/*` request to the backend at `http://localhost:5299`, so the frontend calls the API with relative URLs (e.g. `fetch('/api/candles?...')`). Check that the backend is running: `GET http://localhost:5299/api/health` returns `Healthy`.

Without `--launch-profile http` the backend starts with the `https` profile (`https://localhost:7134` and `http://localhost:5299`) and redirects HTTP requests to HTTPS, so requests forwarded by the frontend dev server end up on a different origin and the browser blocks them. The `https` profile is useful for the backend alone (e.g. Scalar); it needs the development certificate to be trusted once per machine with `dotnet dev-certs https --trust` (Windows and macOS; on Linux see [trusting the certificate on Linux](https://learn.microsoft.com/aspnet/core/security/enforcing-ssl#trust-https-certificate-on-linux)).

On the first start the backend creates the SQLite database `data-base/market.db` and downloads the whole history from Binance (about 1600 candles per pair, a few seconds). Until then `/api/candles` answers `503` with the code `data-not-available`. Afterwards the data is refreshed in the background once a day after midnight UTC. To start from scratch, stop the backend and delete `data-base/`.

### API endpoints

| Endpoint                                                        | Description                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`                                               | health check, returns `Healthy`                                                                                                                                                                                                                                                                                  |
| `GET /api/data-status`                                          | what data is stored and how fresh it is: last closed day, last synchronised day and time per pair, whether the data is up to date, pair status on Binance                                                                                                                                                        |
| `GET /api/candles?symbol=BNBUSDT&from=2026-10-01&to=2026-10-31` | stored closed daily candles for the given UTC days (inclusive) and the days without a valid candle (`missingDays`); candles whose close changed by more than 50% are marked `flaggedForReview`. `symbol` is one of `Market:Symbols`, `from` not earlier than `earliestDate` (2022-06-15), `to` at most yesterday |

Errors are returned as problem details (`application/problem+json`) with a stable `code` field for the frontend: `invalid-parameter`, `unsupported-symbol`, `invalid-date-range`, `date-before-earliest`, `date-not-closed` (400) and `data-not-available` (503).

The API is described with OpenAPI, generated from the code and its XML comments. In the Development environment (on `http://localhost:5299` or `https://localhost:7134`, depending on the profile):

- `/scalar` — interactive API reference (Scalar): endpoints, parameters, response schemas and a "try it" client,
- `/openapi/v1.json` — the OpenAPI document itself.

Example requests are also in `src/backend/CryptoMarketAnalytics.Api/CryptoMarketAnalytics.Api.http` (VS Code REST Client, Visual Studio, Rider).

### Useful commands

| Where          | Command                                                                                                               | What it does                                                                          |
| -------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| root           | `dotnet build`                                                                                                        | build the solution                                                                    |
| root           | `dotnet test`                                                                                                         | run backend tests                                                                     |
| root           | `dotnet ef migrations add <Name> --project src/backend/CryptoMarketAnalytics.Api --output-dir Persistence/Migrations` | add a database migration after changing the model                                     |
| `src/frontend` | `npm run dev`                                                                                                         | dev server with hot reload                                                            |
| `src/frontend` | `npm run test:unit`                                                                                                   | run the tests from `tests/frontend` in watch mode (`npx vitest run` for a single run) |
| `src/frontend` | `npm run lint`                                                                                                        | Oxlint and ESLint with auto-fix (`src/frontend` and `tests/frontend`)                 |
| `src/frontend` | `npm run format`                                                                                                      | format the frontend code and `tests/frontend` with Prettier                           |
| `src/frontend` | `npm run check:lint`                                                                                                  | lint without auto-fix; fails on any error or warning (used by CI)                     |
| `src/frontend` | `npm run check:format`                                                                                                | check formatting without changing files (used by CI)                                  |
| `src/frontend` | `npm run build`                                                                                                       | type-check and production build to `dist/`                                            |

## 8. Configuration

- Application settings: `appsettings.json` and `appsettings.Development.json`.
- Analysed pairs and period are in the `Market` section of `appsettings.json`: `Symbols` (`BNBUSDT`, `BTCUSDT`), `AnalysisStartDate` (`2023-01-01`), `WarmupDays` (`200`, data before the start needed by rolling indicators) and `LargePriceChangeThreshold` (`0.5`, daily change flagged for manual review).
- Binance API settings are in the `Binance` section: `BaseUrl` (`https://data-api.binance.vision`), optional `FallbackBaseUrl` used when the primary server fails (`https://api.binance.com`), `Timeout` and `UserAgent`.
- `Storage:DatabasePath` is the SQLite file, relative to the project directory (`../../../data-base/market.db`, i.e. `data-base/` in the repository root).
- `Synchronization`: `Enabled`, `CheckInterval` (`00:15:00`) — how often the backend checks whether yesterday's candle is stored; Binance is called only when it is not — and `ClosedCandleDelay` (`00:05:00`) — how long after midnight UTC yesterday's candle is downloaded.
- All sections are validated at startup: a missing or invalid value stops the application with an error naming the setting.
- The Binance market data API is public, so **no API key is needed** to run the application at the start.
- If secrets are added later, they are **never committed to the repository**.
  The required values will be listed in `.env.example` _(planned)_; copy it to `.env` and fill in your own values.
- `.env` and any other secrets are excluded in `.gitignore`.

## 9. Documentation

Project documentation lives in `docs/` and is written in Polish.

| Document                                          | Location                                                                             |
| ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Requirements and scope, data source (Binance API) | [`docs/requirements/wymagania-i-zakres.md`](docs/requirements/wymagania-i-zakres.md) |
| Statistical methods, formulas and test data       | [`docs/analysis/metody-statystyczne.md`](docs/analysis/metody-statystyczne.md)       |
| Choice of trading pairs                           | [`docs/analysis/wybor-par-walutowych.md`](docs/analysis/wybor-par-walutowych.md)     |
| Architecture                                      | `docs/architecture/` _(planned)_                                                     |

## 10. AI usage policy

The team uses AI assistants (e.g. Claude, Copilot) as part of the development
and documentation process. Shared instructions for AI tools live in
[`AGENTS.md`](AGENTS.md).

Ground rules:

- AI output is a draft. The author of a change is responsible for reviewing,
  understanding and testing it before opening a pull request.
- Statistical results and conclusions are verified by a human against the
  source data before they go into the documentation.
- No secrets (API keys, `.env` contents) are ever pasted into AI tools.
- Code review applies equally to AI-assisted and hand-written changes.

## 11. Contributing

- Every change goes through a pull request; nobody pushes directly to `main`.
- One branch = one logical change = one pull request. Keep pull requests small.
- **Branch names:** `<type>/<short-description>`, in English, lowercase, words separated by hyphens, describing _what_ changes (not _where_). Examples: `feat/binance-klines-client`, `fix/drawdown-start-date`, `docs/event-study-method`.
- **Commit messages:** [Conventional Commits](https://www.conventionalcommits.org/), imperative mood, e.g. `feat: add Binance klines client`, `fix: exclude unclosed candle`.
- **Types** (for both branches and commits): `feat` (new functionality), `fix` (bug fix), `docs` (documentation), `test` (tests only), `refactor` (no behaviour change), `chore` (setup, dependencies, configuration), `ci` (pipelines).
- Before opening a pull request: `dotnet build`, `dotnet test`, and in `src/frontend` `npm run check:lint`, `npm run check:format`, `npx vitest run` and `npm run build` must pass.
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) runs the same checks for the backend and the frontend on every push and on every pull request to `main`. A pull request is merged only when CI is green.
- Code, comments, commit messages and this README are in English; documentation in `docs/` is in Polish.

---

_Educational project. Market data and analysis results are for demonstration purposes only._
