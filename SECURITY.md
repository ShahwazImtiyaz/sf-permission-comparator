# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability, please open a [GitHub Issue](../../issues) or contact the maintainer directly. Do not include exploit details in public issues.

## Design Principles

SF Permission Comparator is a **local-only** tool. It listens on the loopback interface only and never transmits your Salesforce credentials to any external server. The one exception for *data* is the optional "Ask Me" assistant (see Data Handling).

## Security Controls

| Control | Implementation |
|---------|---------------|
| Network exposure | Server binds to `127.0.0.1` only — unreachable from the LAN / Wi-Fi |
| DNS rebinding | `Host` header must be `localhost`, `127.0.0.1` or `[::1]` on the exact listening port; anything else gets 403 |
| App token | A random per-launch token is embedded in `index.html` and required (`X-App-Token`) on every `/api` call except the two OAuth navigation endpoints (protected by single-use PKCE `state`). Blocks other local users and any page that cannot read our origin |
| CSRF protection | State-changing requests need `X-Requested-With` or a same-origin `Origin`; cross-origin requests rejected; no CORS headers are sent |
| SSRF prevention | `instanceUrl` must be `https`, a `*.salesforce.com` host (non-org hosts such as `www`/`help`/`login` blocked), no port or userinfo; only the normalized origin is ever used |
| Path allow-list | REST paths are normalized (`../`, encoded dots) and must resolve under `/services/` on every proxy endpoint |
| Path traversal | `path.basename()` + `path.resolve()` guard before reading `~/.sfdx/` auth files; usernames must be strings, cannot start with `-` |
| Token exposure | `accessToken` never included in org-listing responses; fetched only on demand; all API responses are `Cache-Control: no-store` |
| HTTPS enforcement | `sfGet` rejects non-HTTPS connections at the application layer |
| OAuth security | PKCE flow (S256), single-use `state` and auth codes; `clientId` format-validated; a token must be returned before a code is issued |
| File permissions | OAuth config and the port file are written `0600`; the port file is never written through a symlink |
| Command injection | All child processes use `execFile` with argument arrays — no shell string interpolation; AppleScript is passed inline (no temp script file) |
| Crash resistance | Async handlers are wrapped; all inputs type-checked; a final error handler returns generic JSON (no stack traces or paths) |
| Rate limiting | Per-endpoint buckets (credential endpoints 10/min, agent 20/min, Chrome org listing 60/min) |
| AI assistant isolation | The `claude` CLI is run with no built-in tools, no MCP servers, and an empty private working directory; `<` in data is escaped so data cannot forge the delimiter |
| Security headers | CSP (incl. `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`, `frame-ancestors 'none'`), X-Frame-Options, X-Content-Type-Options, Referrer-Policy |
| Input validation | Salesforce IDs validated against 15/18-char alphanumeric format before SOQL use |

## Data Handling

- **Chrome cookie decryption** — uses macOS Keychain (`Chrome Safe Storage`). The AES key is derived in-memory and never written to disk.
- **Salesforce tokens** — stored in `sessionStorage` (cleared when tab closes). Never written to `localStorage` or disk.
- **Org credentials** — read from `~/.sfdx/` (Salesforce CLI) or Chrome cookies at runtime. Never copied or cached by the app beyond a 5-second in-memory cache.
- **Ask Me assistant** — when you use it, the permission data currently loaded in the UI (user names, profile and permission-set names, permission flags) and your question are sent to Claude via your local `claude` CLI. It is optional; nothing is sent unless you ask a question.
- **No telemetry** — apart from the Ask Me assistant above, the app makes no outbound connections other than to your Salesforce org's API endpoints.

## Known Limitations

- Packaged binaries are ad-hoc signed (not notarized) and the launcher removes the macOS quarantine flag; they embed the Node runtime that `pkg` provides (Node 18). Prefer building from source with a current Node if that matters to you.
- macOS Keychain: choosing "Always Allow" for `Chrome Safe Storage` lets any process running as you read that key without a prompt.

## Supported Versions

Security fixes are applied to the latest release only.
