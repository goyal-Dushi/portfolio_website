# OpenCode Guide: Portfolio Website

This repository is a full-stack application with a defined workflow and dependencies. Adherence to explicit commands and build order is crucial for successful development and deployment.

## 📚 Setup and Environment
- **Dependencies**: Always run `npm install` first.
- **Environment Variables**: Crucial secrets and configurations must be set in a local `.env` file in the project root. Required keys include:
    - `PORT`: Backend listening port.
    - `EMAIL`: Your Gmail login email address.
    - `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_REDIRECT_URI`: All Google OAuth credentials are mandatory for the contact form API.

## 🚀 Workflow Commands
### 1. Development Mode (Development Start)
Development requires running both the frontend and backend servers simultaneously using:
```bash
npm run dev
```
*Note: This command uses `concurrently` to coordinate two services: `vite` (client) and `nodemon` (server).*

### 2. Production Build
The build process is mandatory and sequential.
1. Build the client (FE): `npm run build:client` (Uses `vite build`).
2. Build the server (BE): `npm run build:server` (Uses `tsc -p tsconfig.server.json` to compile TypeScript to `dist/src/server.js`).
*Run the full build using:*
```bash
npm run build
```

### 3. Running Production Code
After a successful build, the server must be run using the compiled JavaScript:
```bash
npm start
```

## 🧱 Architecture Notes
*   **Front-end**: Lives in `client/`. Configured by `vite.config.ts`.
*   **Back-end**: Core logic resides in `src/`. Uses Express/TypeScript.
*   **Deployment**: Vercel deployment handles:
    - Serving static assets from `dist/client`.
    - Routing API calls to the compiled server entry point (`src/server.ts`).
*   **Inter-Service Communication**: The Vue/React client should proxy API calls to `http://localhost:8080` during development, corresponding to the Express server running on that port.