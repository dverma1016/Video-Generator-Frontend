# Frontend

React/Vite client for the video studio.

```powershell
cd frontend
npm install
npm run build
npm run dev
```

During development, Vite proxies `/api` to `http://127.0.0.1:8000`. In production, serve `dist/` as static files and route `/api` to the deployed backend.

The frontend contains no backend runtime assets, secrets or generated video output.

## Deploying (Vercel or any Node host)

The studio is a Next.js app. Its API route handler (`src/app/api/[[...path]]/route.ts`) forwards requests to the backend and adds the server-side key. The optional studio sign-in is handled by `src/proxy.ts`.

Environment variables (server-side only, see `.env.example`):

| Name | What |
|---|---|
| `BACKEND_URL` | the backend's https address, no trailing slash |
| `API_ACCESS_KEY` | the same secret as the backend's `API_ACCESS_KEY` |
| `STUDIO_PASSWORD` | password for the whole studio (browser sign-in box). Set it: without it anyone with the address can use your API quotas and YouTube channel. |

```
npm install
npm run build
npm start        # or let the host run the build
```

On Vercel: import the `Video-Generator-Frontend` repository, framework Next.js (detected), add the three variables, deploy. Calls that run for minutes (picture and voice remakes) can hit the host's request time limit: the free Vercel plan stops a request after about 10 seconds to 1 minute, so long jobs are started and then watched by polling (as the studio already does), and a plan with a longer limit is safer.
