# Project Constellation v0.6.0 Alpha — Web Dashboard

The dashboard runs on the *same Railway service and public domain* as the v0.5.0 Nexus star map. The Discord bot and dashboard share the existing PostgreSQL database; changes made in the dashboard affect the live bot configuration.

## Upgrade from v0.5.0
1. Back up your database, then replace the existing source with the new Project-Constellation folder. Keep your existing Railway service and database.
2. Preserve variables such as DISCORD_TOKEN, DISCORD_CLIENT_ID, DATABASE_URL, HUB_GUILD_ID, DEVELOPER_IDS, NEXUS_PUBLIC_URL, and Pulse AI variables.
3. In Discord Developer Portal (https://discord.com/developers/applications), open the SAME Project Constellation application. In the OAuth2 section, find or reset the **Client Secret** (not the bot token). Store it privately in the Railway bot service as DISCORD_CLIENT_SECRET. Do not share it in Discord, commit it to code, or paste it into a public file.
4. In the OAuth2 Redirects section, add the following exact URI, replacing the example domain with your Railway bot domain:

    https://your-bot.up.railway.app/auth/discord/callback

    Save the redirect. Use the same domain in the environment variable. If you already have NEXUS_PUBLIC_URL set, the web dashboard uses it automatically. Optionally set DASHBOARD_PUBLIC_URL to the HTTPS origin instead. The registered redirect must match the generated redirect exactly; do not add a trailing slash.
5. If you haven't generated a public domain yet, use Railway bot service Settings > Networking/Public Networking to generate one. Keep PostgreSQL private. The HTTP listener uses the service's PORT (3000 fallback).
6. Redeploy. Visit https://your-bot.up.railway.app/dashboard or run /dashboard in Discord. Sign in with Discord, authorize identify and guilds, then choose a server. Only servers where you have owner, administrator or Manage Server permissions and the bot is installed are eligible; permissions are checked again on each server API request.
7. The existing public star map remains at /map and /. To test the dashboard, use two Discord accounts (one with Manage Server and one without), confirm the restricted account cannot access a protected server even if it knows the server ID, save a non-sensitive setting, confirm /settings reflects the change, and check Pulse and recruitment sections.

## New features
- OAuth2 sign-in, community switcher and private server-specific views.
- Overview: Discord member count, community XP, current rank/RP, active wars, current module statuses and audit activity.
- Server settings: community name, description, category, invite, privacy/discovery, tags, language, declared activity, map listing, optional AI, analytics and event settings, announcement/report/war/promotion channels. The bot checks channel permissions; Pulse reporting requires a channel hidden from @everyone.
- Pulse: 7-, 14- and 30-day activity, growth, unique active users, health, retention, voice minutes, daily message chart, and optional AI overview. Short tracking history and insufficient cohorts are labeled. AI uses the existing provider, limits and cache.
- Rival: view war scores and history, and current alliance. Start/accept/manage matches and alliances in Discord through /rival and /alliance.
- Eclipse: view local and opted-in global events, participants and community points. Create and participate via /eclipse in Discord.
- Nexus: public star map link, create and close recruitment listings, inspect specialized chat connections, disconnect chats; create/reconnect chats in Discord via /network chat.
- Celestial: inspect connection status and disconnect in settings; connect in Discord with /celestial setup.
- New /dashboard command directly opens the web dashboard.

## Security and privacy
Discord OAuth2 authorization code flow uses a random state cookie, a server-side client secret, and HTTPS-only HttpOnly SameSite cookies. The dashboard keeps only a hashed session token in PostgreSQL, session identity, CSRF token, initially authorized guild IDs and expiry. It does not persist Discord access or refresh tokens. Sessions expire after 12 hours; signing out invalidates the current session. Every protected server request is scoped by the selected guild ID and requires current Manage Server permissions via Discord. Write requests require the correct origin and session CSRF token. Settings can change only allowlisted options; developer flags, rank points, arbitrary roles and bot secrets are not writable. Private data and dashboard responses are not cached. A session guild list is based on the guilds authorized at login; sign out and sign in again after gaining server permissions.

## Important limitations
This is an alpha. Competitive state transitions, creating/joining events, creating chat channels, and developer moderation remain slash-command workflows; the dashboard shows their data and supports safe configuration. The dashboard is not a replacement for Discord's administration UI. No separate web host is needed. Live OAuth, database migrations and role/channel permission checks must be verified on the deployed Railway service. Local unit and syntax checks do not constitute a penetration test.
