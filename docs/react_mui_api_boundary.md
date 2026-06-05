# React + MUI API boundary

This migration keeps Python as the automation/config/task runtime and moves UI work behind HTTP and SSE APIs.

## Run in source mode

Backend:

```bash
python -m backend --host 127.0.0.1 --port 8000
```

React development server:

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` and `/health` to `127.0.0.1:8000`.

Production/static mode:

```bash
cd frontend
npm install
npm run build
cd ..
python -m backend --host 127.0.0.1 --port 8000
```

The backend serves `frontend/dist` when it exists.

## Electron boundary

Electron is not introduced in this branch.

A future Electron main process should only:

- start `python -m backend --host 127.0.0.1 --port 0` or a chosen port;
- read the backend startup line: `BAAH backend listening on http://host:port`;
- wait for `/health`;
- load the React UI from that backend URL or pass `?apiBaseUrl=http://host:port`;
- close the Python child process on app exit.

React does not depend on Electron globals. API location is resolved from `?apiBaseUrl=`, `VITE_API_BASE_URL`, or same-origin paths.

## Implemented API

- `GET /health`
- `GET /api/configs`
- `POST /api/configs`
- `POST /api/configs/copy`
- `PUT /api/configs/{name}/rename`
- `GET /api/configs/{name}`
- `PUT /api/configs/{name}`
- `GET /api/software-config`
- `PUT /api/software-config`
- `GET /api/i18n/{language}`
- `GET /api/version/check`
- `POST /api/tasks/run`
- `POST /api/tasks/stop`
- `GET /api/tasks/status`
- `GET /api/tasks/logs/{name}`
- `GET /api/tasks/logs/{name}/stream`

Config file names are normalized to a local `.json` file and rejected if they contain path separators or traversal segments.
