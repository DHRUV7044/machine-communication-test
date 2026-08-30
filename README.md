# Machine Communication Tester

A client-side frontend application for verifying machine-to-machine communication API endpoints and executing chat tests.

## Features
- **State Dashboards**: Frontend, Backend, and Target Machine status indicators showing real-time ping responses.
- **Two-Person Chat Box**: Live messaging window enabling two-person chat with usernames.
- **Page Visibility Hooks**: Automatically stops polling while the tab is running in the background to save API quotas, resuming once focus returns.
- **XSS Protection**: Sanitizes messages before updating the DOM to block HTML injection.

## Architecture
- **Frontend**: Single-page application built on standard HTML, CSS, and JS using modern typography (Plus Jakarta Sans, JetBrains Mono).
- **Serverless API Backend**: Runs a Vercel serverless function (`api/messages.js`) that handles CORS headers.
- **Database Storage**: The Vercel function reads and appends messages directly to a JSON file (`data/messages.json`) in the GitHub repository using a GitHub PAT.\n