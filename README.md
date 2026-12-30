# ✦ Project Constellation — v0.6.4 Alpha

**Current update:** [UPGRADE-0.6.4.md](UPGRADE-0.6.4.md) automatically generates a permanent public community invite during /setup.

**Previous update:** [UPGRADE-0.6.3.md](UPGRADE-0.6.3.md) refreshes the web dashboard and interactive star map without changing the database or OAuth configuration.

**Previous update:** [UPGRADE-0.6.2.md](UPGRADE-0.6.2.md) adds a shareable bot information panel, private interactive guides and second-server setup. 28 top-level slash commands.

**Current update:** [UPGRADE-0.6.1.md](UPGRADE-0.6.1.md) fixes the PostgreSQL hourly analytics alias causing the Pulse 42601 error and adds named query diagnostics.

**Current update:** [UPGRADE-0.6.0.md](UPGRADE-0.6.0.md) covers the Discord-authenticated web dashboard, Railway OAuth setup, live server settings, Pulse analytics, Rivalry, Eclipse and Nexus management. There are now 27 top-level slash commands.

**Current update:** [UPGRADE-0.5.0.md](UPGRADE-0.5.0.md) covers Nexus star map, discovery, recruitment, cross-server chats, promotion feeds and Railway public networking. There are now 26 top-level slash commands.

**Current update:** [UPGRADE-0.4.0.md](UPGRADE-0.4.0.md) explains Pulse analytics, community health, reports, AI providers, and upgrade instructions. There are now 23 top-level slash commands.

**Current update:** [UPGRADE-0.3.0.md](UPGRADE-0.3.0.md) covers Eclipse, global and community events, quests, boss battles, collectibles, and automatic Event War scoring. The project now has 21 top-level slash commands. Keep your existing PostgreSQL database when upgrading.

**Updating from Phase 1? Read [UPGRADE-0.2.0.md](UPGRADE-0.2.0.md) first.** It contains the new Rivalry and Alliances features, commands, migration instructions, scoring rules, and deployment smoke test. The Phase 1 setup/reference below is still valid for first-time installation; references to future competitive features in the original section are superseded by the upgrade guide. There are now 17 top-level commands.

**Every server is a star. Together, they form a universe.**

Developed for Star Development · 5stars4suko

This section documents the original Phase 1 foundation, retained in this Phase 2 update. It uses Discord.js 14, Node.js 22.12+ and PostgreSQL. The source contains no tokens, API keys, or live Discord server configuration.

## What's included

- Server registration and configuration, persistent community IDs, profiles, public discovery, community levels, XP, personal privacy and friendships.
- An official hub setup that creates information, community and support categories/channels, the Celestial Chat channel, a promotion channel and private moderation logs. Existing named channels in those categories are reused; existing permissions are not overwritten.
- Celestial Chat opt-in using a newly-created or existing text channel. Manage Server members and one configured staff role can relay; others cannot relay. Bot-created channels allow ordinary members to read but deny sending by default. Administrators bypass Discord channel permission overrides, so the bot also performs its own sender authorization.
- Webhook relays with originating server icon/name and actual sender username/ID, attachment links, cross-server reply attribution, anti-loop filtering, cooldowns, suppressed mentions and embed previews, edit and deletion propagation (best effort), and network reports.
- Developer-only suspensions, report resolution, XP adjustments, stats and maintenance mode. Developer privileges are controlled by the environment, not ordinary server permissions.
- Public server promotion in the official hub (once per 24 hours per server, public discovery and a valid invite required).
- Opt-in activity aggregation and message XP. Five personal/community XP per eligible message, one award per global user per minute, minimum normalized message length and repeat-message check while the bot is running. No analytics AI in this release.

## 1. Create the Discord application

1. Go to https://discord.com/developers/applications and create **Project Constellation**.
2. On the **Bot** page, create/reset the bot token and keep it private. Enable **Server Members Intent** and **Message Content Intent**. These are required for member counts, activity tracking and opt-in Celestial Chat. For a verified bot, privileged intents may require Discord approval.
3. Copy the Application ID from General Information. Enable Developer Mode in your Discord client to copy server and user IDs.
4. Install the bot in the official hub and one or two test servers with scopes `bot` and `applications.commands`. Give it View Channel, Send Messages, Read Message History, Embed Links, Manage Channels, Manage Webhooks, Manage Messages, and Add Reactions. Administrator is not required. The bot must be allowed to access chosen channels and manage their webhooks.

## 2. Deploy on Railway

1. Extract the ZIP. Upload the **contents** of `Project-Constellation` (including the `src`, `test`, and `scripts` folders) to a new GitHub repository. Do not upload a real `.env` or token.
2. Create a Railway project, add PostgreSQL, and deploy the bot service from your GitHub repository.
3. Add these variables on the **bot service**, not the database service:

| Variable | Value |
| --- | --- |
| `DISCORD_TOKEN` | Bot token |
| `DISCORD_CLIENT_ID` | Application ID |
| `DATABASE_URL` | Reference to PostgreSQL's `DATABASE_URL` (e.g. `${{Postgres.DATABASE_URL}}` if the service is named Postgres) |
| `HUB_GUILD_ID` | Your official Constellation server ID |
| `HUB_INVITE` | Your official server's Discord invite URL |
| `DEVELOPER_IDS` | Your Discord user ID; comma-separated for other trusted developers |
| `DEV_GUILD_ID` | Optional: a test server ID to register commands in that server only. Leave unset for global commands. |
| `DATABASE_SSL` | Optional: `true` when your provider requires TLS and supports trusted certificates |
| `RELAY_COOLDOWN_MS` | Optional: per-staff-user, per-server cooldown; defaults to 3000 ms |

4. Deploy. The included Railway configuration runs `npm start`. The bot initializes database tables and registers slash commands automatically when it logs in. Do not run multiple replicas in Alpha; the relay and repeat-message state are process-local.
5. Look for `Project Constellation online` and `Registered 14 ... commands` in logs (the actual command count is printed). If commands are missing, verify the application ID, scopes, development guild setting, and allow time for global commands to propagate. For a manual deploy run `npm run deploy` with the variables configured.

### Local development

```powershell
Copy-Item .env.example .env
# Edit .env with your own credentials and a reachable PostgreSQL database.
npm install
npm run check
npm test
npm start
```

## 3. Initial hub setup

In your official server, run `/hub setup` as the guild owner or a configured developer with Manage Server. Select `staff_role` if you want a particular role to send from the official hub. Optionally provide existing Celestial, promotion and private logs channels. This creates the hub structure and posts an Add Bot link in `get-the-bot`. Review the channel permissions and add your own welcome/rules/announcements content. If selecting an existing channel, you must configure its send/read permissions yourself.

## 4. Connecting another community

Use `/setup name:Module SMP category:Minecraft SMP celestial:create staff_role:<your staff role> tracking:true` (select the options in Discord). Set description, discovery, and visibility as desired. Public discoverable communities automatically receive a permanent invite; the invite option is only for a custom link. This registers your server, creates `celestial-chat`, and connects it. To configure an existing text channel, choose `celestial:existing` and the `channel` option. You can also run `/celestial setup mode:create` or `mode:existing` later.

Only members with Manage Server or the configured staff role are relayed. If switching staff roles, review the channel's Discord permission overrides yourself. Members may still read incoming messages if the channel is visible. Every authorized post is sent to other connected communities, including the official hub. Do not use this channel for private conversations or staff secrets.

## Command reference

| Command | Access / purpose |
| --- | --- |
| `/setup`, `/settings` | Manage Server; register/configure or inspect the community |
| `/hub setup`, `/hub invite` | Hub owner/developer setup; anyone can retrieve configured invite |
| `/celestial setup`, `/celestial settings`, `/celestial disconnect` | Manage Server; connect, inspect, disconnect |
| `/celestial status`, `/celestial report` | View connection status or report a source/copy message ID |
| `/profile view`, `/profile edit`, `/privacy` | Global profile, bio, privacy |
| `/friends request`, `/friends accept`, `/friends remove`, `/friends list` | Global friend requests and list (use Discord's user option) |
| `/community`, `/discover`, `/leaderboard` | Community profile, public discovery, public XP rankings |
| `/promote` | Manage Server; public listing in hub promo channel, 24-hour cooldown |
| `/dev stats`, `/dev maintenance`, `/dev suspend`, `/dev unsuspend`, `/dev reports`, `/dev resolve`, `/dev xp` | Environment allow-listed developers only |
| `/help`, `/botinfo` | Help and network stats |

## Manual smoke test before opening access

1. Deploy with PostgreSQL; confirm startup and command registration succeed. Run `/botinfo`.
2. Run `/hub setup` in the hub, inspect all channels, verify the report logs are private, and check the Add Bot link.
3. Connect two test servers and a staff role. Send a message as a staff user in server A, verify copies in B and the hub with the correct icon and sender. Reply to a copy, edit the original, and delete it; verify propagation. Test attachments and mass mentions (forwarded messages must not ping).
4. Confirm ordinary users cannot relay and incoming webhook copies do not loop. Test cooldown, disconnect, re-connect, a deleted destination channel, and network maintenance.
5. Report a message ID from B. Confirm it is stored, appears in private hub logs when configured, and can be resolved by a developer. Verify non-developers cannot use `/dev`.
6. Enable tracking in test A, send an eligible message, verify XP and leaderboard. Test `/privacy` and friend request/accept from different accounts. Confirm a non-discoverable or private community does not appear in directory results.
7. Configure a public invitation, run `/promote`, and confirm a second attempt is rejected during cooldown. Restart the bot and verify persisted settings, XP, and message mappings.

## Data and Alpha limitations

- Celestial messages are deliberately shared across opted-in servers. Sender names, IDs and attachment links are visible to the network. Discord-hosted copies may persist if a destination is deleted, a webhook revoked, or API delivery fails. Edits/deletes are best effort, not guaranteed delivery. Long text is truncated; replies show attribution rather than Discord native reply threading.
- The database stores community settings, user metadata/XP, friendship links, aggregate daily counts, relay message IDs and sender IDs, and report reason text. It does not store full relayed message content or use external AI. Profiles default to public; users can set `/privacy visibility:private`. Tracking is off by default. Server administrators should inform their members before enabling tracking or relay. There is no automated data-erasure/retention workflow yet; establish appropriate moderation/privacy procedures before public launch.
- This first release uses one worker. There are no durable delivery retries, distributed queues, external backups, AI reports, premium, rankings/RP wars, Eclipse quests, full star map, or web dashboard yet.
- Offline verification: syntax and pure-function/command-shape tests are included. Live Discord API, PostgreSQL migrations and webhook delivery need the smoke test above. Package dependencies are declared but were not installed in the restricted creation environment; `npm install` is required. No lockfile is included; generate and commit one after installation for repeatable deploys.

## Planned versions

0.2.0 Rivalry: growth, activity, trivia, Minecraft, event, custom, and Constellation wars; alliances and ranked/casual modes.

0.3.0 Eclipse: global events, community challenges, quests, boss battles and seasonal rewards.

0.4.0 Pulse: community health, retention and activity analytics; AI summaries, strategy advice, AI providers and benchmarking.

0.5.0 Nexus: extended connections, recruitment, specialized network chat, AI discovery and actual Discord community icons on a network map.

0.6.0 Dashboard: Discord authentication, server management, developer administration and optional premium controls.

1.0.0 Public release after integration, privacy, moderation and load testing.




