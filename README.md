# Pagebot v3

Pagebot runs a Facebook Messenger Page webhook and a browser chat with Gemini. It starts without credentials so you can run the tests and inspect the UI locally.

## Run locally

Use Node.js 24.15 or newer in the 24.x line, or a supported version in `package.json`. From the repository root, run these PowerShell commands. Copy the example only the first time.

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm test
npm start
```

Open [localhost:3000](http://localhost:3000). The health check at `/health` returns JSON. Restart the process after changing environment variables. Set production values in your hosting platform, and keep your local `.env` private. Replace any credentials that appeared in previous versions.

## Configuration

| Variable | Purpose |
| --- | --- |
| `PAGE_ACCESS_TOKEN` | Page token for outbound Messenger requests and menu sync |
| `VERIFY_TOKEN` | A private value you choose and enter in the Meta webhook setup |
| `APP_SECRET` | Meta app secret used to validate incoming webhook signatures |
| `ADMIN_IDS` | Comma-separated Page-scoped sender IDs for administrator commands. Empty disables them |
| `GRAPH_API_VERSION` | Graph API version, default `v27.0` |
| `GEMINI_API_KEY` | Server-side key for browser chat and the Messenger AI fallback |
| `GEMINI_MODEL` | Gemini model ID, default `gemini-3.6-flash` |
| `SHOTI_API_KEY` | Optional key for the short video provider |
| `PORT` | Local listening port, default 3000 |

For Messenger, connect your Page in [Meta for Developers](https://developers.facebook.com/), set the three Messenger variables, and expose the application over HTTPS. Configure `https://your-host/webhook` with the matching verify token. Subscribe the Page to messages and messaging postbacks. Send `help`, `help 2`, `help all` or `/id` to test delivery.

Run `npm run sync-menu` only when you want to update the Page's public commands. It changes your Page's Messenger profile. Normal startup and the automated tests leave the Page alone.

## Behavior and deployment

- The `commands` directory contains one JavaScript module per command. The filename must match the exported name. The registry in `handlers` supplies help, dispatch and menu sync. Role 0 is administrator-only.
- If Gemini is configured, ordinary messages go to Gemini. The AI command accepts images from Messenger. Other commands can pass arguments or media to third-party providers. Review the providers before enabling public access. Their availability can change.
- Browser chat stores up to 50 successful exchanges on the current device. Each prompt is sent independently. Clear chat removes the stored exchanges. Older HTML chat snapshots are ignored.
- The web chat endpoint is public when configured. Limit usage and spending at your hosting provider. Rate limits and message deduplication are in memory per process. Deployments with multiple instances need shared storage for global limits and deduplication.
- For a Node host, install with `npm ci --omit=dev` and launch with `npm start`. Vercel uses the exported Express app in `api/index.js`, rewrites in `vercel.json`, and static files in `public`. Use the project root as the deployment root.
- GitHub Actions runs tests on Node 22 and 24. The tests use a local HTTP server, simulated provider responses and a DOM implementation. Live delivery, third-party service availability and deployment require separate checks.

## Adding a command

For example, save this as `commands/ping.js` and restart the server. Send `ping` or `/ping` in Messenger. The shared sender handles reply splitting, so command modules can return its promise directly.

```js
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'ping',
  description: 'Check whether the bot is responding',
  execute(id, args, token) {
    return sendMessage(id, { text: 'Pong!' }, token);
  }
};
```

## Credits

French Clarence Mangigo created Pagebot. Clarence, Kyle, Christel and Akira wrote the original guide. Thanks to Deku, Kaiz-Api and Hiroshi for their API contributions.
