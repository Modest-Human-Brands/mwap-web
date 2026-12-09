<h1 align="center">MWap Web</h1>

<p align="center">
  <strong>Dashboard for creating, editing and publishing MWap sites.</strong>
</p>

<p align="center">
  <a href="https://github.com/shba007/mwap-web/actions/workflows/integrate.yml"><img src="https://img.shields.io/github/actions/workflow/status/shba007/mwap-web/integrate.yml?branch=develop&label=CI&style=flat-square" alt="CI" /></a>
  <a href="https://github.com/shba007/mwap-web/blob/main/LICENSE"><img src="https://img.shields.io/github/license/shba007/mwap-web?style=flat-square" alt="License" /></a>
</p>

---

MWap Web is the Vue 3 single-page dashboard for MWap: list sites, run the setup wizard, edit a site, manage brand and view analytics. It talks to the MWap service through `src/api` (ofetch); with `VITE_MWAP_WEB_USE_MOCKS=true` it runs on mock data from `src/mock`.

## Quick Start

```bash
bun install
bun run dev
```

Copy `.env.example` to `.env` and set the `VITE_MWAP_WEB_*` variables (API URL, API key, sites URL, optional site domain, mocks toggle, Google Analytics ID).

## Scripts

| Script                          | Does                            |
| ------------------------------- | ------------------------------- |
| `dev`                           | Start the dev server (`vp dev`) |
| `build` / `preview`             | Production build / preview it   |
| `test:unit`                     | Run Vitest through `vp test`    |
| `lint` / `format`               | Oxlint (with fixes) / Oxfmt     |
| `docker:build` / `docker:start` | Build and run the Nginx image   |

## Docker Deployment

The repository includes a production-grade multi-stage container setup:

```bash
# Build the Docker image
bun run docker:build

# Run the container (maps host port 5000 -> container port 8080)
bun run docker:start
```

- **Builder Stage**: `oven/bun:1-alpine` runs `bun install --frozen-lockfile` and `bun run build`.
- **Runner Stage**: `nginx:alpine` serves static files from `/usr/share/nginx/html`.
- **Nginx Config**: Configured in [`nginx.conf`](nginx.conf) to listen on port `8080`, with gzip compression enabled and client-side SPA routing (`try_files $uri $uri/index.html =404;`).

---

<details>
<summary><strong>Local Development & Architecture Notes</strong></summary>

### System Requirements

- **Package Manager / Runtime**: [Bun](https://bun.sh/) `^1.2.9` (lockfile version `1.4.3`) or [Node.js](https://nodejs.org/) (`^22.18.0 || ^24.11.0 || >=26.0.0`).
- **Security Scanner** (optional): [Gitleaks](https://github.com/gitleaks/gitleaks) for local secret detection.

### Git Hooks

The repository uses [Husky](https://typicode.github.io/husky/) with automated pre-commit and commit-msg hooks:

- **`pre-commit`**: Scans the staged diff with Gitleaks when installed, then runs `vp staged` using the tasks configured in `vite.config.ts`.
- **`commit-msg`**: Validates commit messages with `@commitlint/cli` using Conventional Commits.

### Code Style & Formatting

Linter and formatter configurations are managed via Vite-Plus in [`vite.config.ts`](vite.config.ts):

- Single quotes (`singleQuote: true`)
- No semicolons (`semi: false`)
- Oxlint plugins: `typescript`, `unicorn`, `oxc`, `vue`, `vitest`

</details>

---

## License

Published under the [MIT](https://github.com/shba007/mwap-web/blob/main/LICENSE) license.

<br>

<a href="https://github.com/shba007/mwap-web/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=shba007/mwap-web" alt="Contributors" />
</a>