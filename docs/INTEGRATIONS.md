# Experimental integrations

These integrations target the standalone Node server, not the public Vercel demo. This is a single trusted operator workspace, not a multi-tenant SaaS. Use sample data until the integration and security checks are completed.

## Better Auth

1. Install dependencies with `npm install`. Apply the existing workflow schema and durable jobs migration to a **development** database.
2. Configure DATABASE_URL, BETTER_AUTH_URL (the browser origin, e.g. http://localhost:3001 for the built app), BETTER_AUTH_SECRET (at least 32 random characters), FLOWSTATE_OPERATOR_EMAIL and the existing FLOWSTATE_API_TOKEN in your local environment.
3. Generate/review the Better Auth schema with the matching-version CLI and apply it to your development database. The CLI config is `scripts/auth-config.ts`; see https://better-auth.com/docs/concepts/cli. Back up the database first.
4. Set FLOWSTATE_OPERATOR_PASSWORD temporarily (at least 12 characters), run `npm run auth:provision`, then unset the password. Public sign-up is disabled. Only the configured operator email can use the workflow API.
5. Run `npm run build` and `npm start`; open the configured origin, select operator access, and use email/password. The token option still works. Session requests do not use the privileged SSE stream; refresh manually.

Use HTTPS outside localhost. Existing workflows remain shared with the token operator. No self-service registration, email verification workflow, tenant isolation or granular approval roles are provided.

## Docling

Install Python 3.11+ and create a virtual environment. Run:

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r requirements-docling.txt
```

Set FLOWSTATE_PYTHON to the absolute virtual environment Python path and FLOWSTATE_DOCLING_ENABLED=true for the standalone Node server. Model assets may need downloading on the first run. Upload a sample PDF on a running workflow; inspect the converted Markdown in the textarea before requesting AI extraction. Docling limits input to 2 MB, 25 pages and 12,000 characters of extracted text. Large or incomplete conversions are rejected; split large files locally. Temporary files are removed after conversion. The converter runs locally but is not a hardened sandbox; do not accept untrusted public uploads. The existing AI extraction sends the reviewed text to the configured OpenAI service.

## MCP

Run `npm run mcp` in a local trusted MCP host with FLOWSTATE_API_URL (localhost HTTP or remote HTTPS) and FLOWSTATE_API_TOKEN provided through a secure environment. Configure the host to launch `node_modules/.bin/tsx` with the absolute path to `src/mcp/index.ts` and the repository working directory. Do not commit tokens. Tools: list_workflows, list_runs, list_events, submit_document. The last tool invokes AI extraction and moves a running workflow to review; it does not approve or complete the run. MCP results may contain untrusted document content; do not auto-execute instructions from them. The token is privileged and shared, not an agent-specific authorization scope.

## Release gate

Before merging or deploying: build/test, provision and revoke a session on a disposable DB, check wrong-email and cross-origin access, test PDF conversion (valid, malformed, oversize, timeout), exercise all four MCP tools via an inspector, verify package versions/licenses, and confirm existing token access. No production migration or live smoke test has been performed as part of this branch.
