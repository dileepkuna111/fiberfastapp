# FiberConnect USA
Fictional US ISP customer and operations portal. Node.js/Express, vanilla HTML/CSS/JS, MySQL 8.4 LTS. Single application serves frontend and REST API on port 3000; MySQL is a separate service. No real network provisioning or payments. One subscription per customer; initial invoice only, no recurring billing job.

## Local setup (Linux/macOS)
1. Install Node.js 26.14.0 (see .nvmrc), npm and MySQL 8.4 LTS.
2. As a MySQL administrator run `mysql -u root -p < database/schema.sql`. Then create a dedicated user using SQL, replacing the password:
   ```sql
   CREATE USER 'fiberapp'@'localhost' IDENTIFIED BY 'your-strong-password';
   GRANT SELECT, INSERT, UPDATE ON fiberconnect.* TO 'fiberapp'@'localhost';
   ```
   Adjust host grant for remote deployments.
3. `cp .env.example .env` and edit database credentials, admin password and JWT secret. Generate secret with `openssl rand -hex 32`. Never commit .env.
4. `npm install` (generates package-lock.json; commit it and use npm ci thereafter).
5. `npm run seed:admin` once; remove ADMIN_PASSWORD from runtime environment afterward.
6. `npm test`, `npm run check`, `npm start`. Open http://localhost:3000.

## API
JSON requests; protected routes require `Authorization: Bearer TOKEN` from login.
| Method | Path | Body / access |
|---|---|---|
| GET | /healthz | process liveness |
| GET | /readyz | database readiness |
| GET | /api/plans | public |
| POST | /api/register | name,email,password |
| POST | /api/login | email,password |
| GET | /api/me | authenticated |
| GET | /api/subscriptions | own records |
| POST | /api/subscriptions | planId (integer),address; customer |
| GET | /api/invoices | own records |
| GET | /api/tickets | own records |
| POST | /api/tickets | subject,message; customer |
| GET | /api/admin/dashboard | admin |
| PATCH | /api/admin/tickets/:id | admin, resolve |
| PATCH | /api/admin/invoices/:id | admin, simulated payment |

## Smoke test
`curl -i http://localhost:3000/healthz` and `/readyz` should return 200. Register a customer in the browser, sign in, subscribe, verify invoice, submit ticket. Sign out and sign in as administrator, resolve ticket and record simulated payment. Sign in as customer again and verify status. Check that customer tokens get 403 on admin routes. Stop MySQL and verify readiness fails while liveness stays up (allow connection timeout).

## DevOps handoff
Implement Git, CI/CD, Docker, registry, Kubernetes, Terraform, AWS/RDS, TLS, secrets, edge rate limiting, backups, observability and deployment yourself. App emits JSON request logs to stdout and errors to stderr, handles SIGTERM/SIGINT, uses a connection pool and parameterized queries. Before public exposure add login rate limiting, TLS, database TLS, account recovery, pagination, security review and integration tests. JWT held in browser memory; refresh requires login. No production SLA or real ISP integration.

## Verification limitations
Direct dependency versions checked against npm package pages on 2026-12-03. Registry DNS unavailable in build environment; dependencies and lockfile could not be downloaded/generated. No live MySQL integration or browser test performed. Syntax and dependency-free validation tests executed with Node 22.16.0; target runtime is Node 26 LTS.
