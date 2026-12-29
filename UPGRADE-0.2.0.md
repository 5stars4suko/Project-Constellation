# ✦ Project Constellation v0.2.0 Alpha — Rivalry & Alliances

## Update your deployed bot

1. Back up the existing Railway PostgreSQL database before updating. Keep the same running database/service and credentials.
2. Extract this ZIP. Replace the previous source files in the GitHub repository with the new `Project-Constellation` contents. Do not replace your `.env` secrets or delete PostgreSQL. `package.json` is now version 0.2.0-alpha.1. Existing `railway.json`, database/reference values and privileged intents are unchanged; the bot also uses the non-privileged Guild Voice States intent.
3. Redeploy the existing Railway bot service. On startup, the existing Phase 1 schema is checked, and additive `CREATE TABLE IF NOT EXISTS` / `ALTER TABLE ADD COLUMN IF NOT EXISTS` migrations initialize the competitive tables and columns. The existing profiles, XP, server IDs, Celestial Chat and moderation data are untouched.
4. Confirm logs show `project-constellation@0.2.0-alpha.1 start`, online and 17 registered slash commands. Use `/botinfo` to verify.
5. In the official hub, create a read-only `#rivalries` channel and run `/rival settings channel:#rivalries`. For a fresh hub, `/hub setup` creates the channel. In each participating Discord server, run `/rival settings channel:#rivalries` (any text channel accessible to the bot). All public wars post scoreboards/results in the hub; private wars are visible only to participating communities. Configure ordinary Discord channel read permissions for any private competition.

No new environment variables are required.

## Challenge a community

In your opposing server, run `/community` to obtain its `CON-` ID, or use its Discord server ID. Example (fill the Discord slash options):

`/rival challenge target:CON-2 type:growth mode:ranked visibility:public duration:168 growth_scoring:percentage`

The opponent runs `/rival inbox` and `/rival accept war:1`. For most types the war begins immediately after the required membership snapshot. Trivia and Constellation open a roster lobby; players join and one leader starts once each side has 3–10 players. The participants and scoring settings are frozen for the war. Each community can participate in one accepted war at a time. Opponents must accept; no forced entry. Public wars require every participating community's public visibility to be enabled.

## Seven war types

| Type | Scoring and duration |
| --- | --- |
| Growth | 24–336 hours. Net retained new human members minus departing baseline humans, or percentage of initial human membership. Every new member must remain at least 24 hours; result settles after a further 24-hour grace period. Known pre-existing/rejoining members do not create fresh growth. Baselines and final membership are fetched from Discord; large/abnormal ranked growth is reviewed. |
| Activity | 24–168 hours. 1 point per qualifying message, 3 per 10 sampled voice minutes, 5 per daily active participant, 10 per developer-verified official event activity. Choose raw or per 100 starting members. Per-user message cooldown 60s and repeat-message check, 60 message points/day, 120 sampled voice minutes/day. AFK channel, self/server-deaf, bots and solo voice excluded. Voice presence is a proxy, not proof of engagement. Users cannot score activity for both war sides. |
| Trivia | 10/20/30 original general-knowledge and Minecraft questions, 2 minutes each; 20–60 minute total. 3–10 players per side. 10 for correct, +5 for globally first correct. One answer per rostered person per round. Questions are synchronized by a shared round clock, posted in configured channels, and retrievable with `/rival question`. Scores from the current question remain hidden until it closes. |
| Minecraft | 24–336 hours. Leaders agree on in-game rules and submit scores plus evidence. Both must confirm. Ranked results require developer approval; casual results finalize upon confirmation. No Minecraft server plugin yet. |
| Event | 24–168 hours. Network developers record official shared challenge results: 25/15/10/5 for first/second/third/completion, with an evidence/reference string. Automated Eclipse event integration is planned for 0.3.0. |
| Custom | 24–336 hours. Agreed rules, submitted evidence and opposing leader confirmation. Ranked results await developer approval. |
| Constellation | Seven days. Four equal 25-point categories: growth, activity, trivia and approved event scores. The head-to-head winner of each category receives 25, a tie gives 12.5 each. Initial trivia session begins when the roster starts; activity/growth/event categories run seven days with the growth retention settlement afterward. |

In ranked wars a normal win awards 100 RP (200 for Constellation), draw 25 per side, and loss deducts 25 from zero minimum. A no-participation automatic result is void. Casual wars don't award RP. Ranked forfeit and suspicious ranked growth require developer review. Ranked rematches for the same opposing leaders have a seven-day cooldown to limit farming. The safeguards are not foolproof; use evidence review and network suspensions as needed.

## Commands

| Command | Purpose |
| --- | --- |
| `/rival challenge` | Propose one of the seven wars against a server or alliance |
| `/rival inbox`, `/rival accept`, `/rival decline`, `/rival cancel` | Manage challenge acceptance |
| `/rival status`, `/rival history` | Live query or historical scoreboard |
| `/rival settings` | Set local announcement and trivia channel |
| `/rival join`, `/rival leave`, `/rival roster`, `/rival start` | Manage and start trivia roster |
| `/rival question`, `/rival answer` | Retrieve and answer the current question |
| `/rival submit`, `/rival confirm` | Manual Minecraft / custom result evidence and confirmation |
| `/rival surrender` | Forfeit; ranked outcomes require developer review |
| `/rival leaderboard`, `/rival season`, `/rival trophies` | Seasonal ranks, 30-day seasons, past podiums |
| `/alliance create`, `/alliance info`, `/alliance list` | Create/view alliances with icon and pooled XP |
| `/alliance invite`, `/alliance inbox`, `/alliance accept` | Recruit invited communities (max 10) |
| `/alliance leave`, `/alliance kick`, `/alliance disband` | Manage membership outside active alliance wars |
| `/waradmin inspect`, `/waradmin award`, `/waradmin approve`, `/waradmin void` | Allow-listed developer review, evidence, points and dispute handling |

### Alliances

An admin creates an alliance, optionally setting a Discord-hosted image URL using `icon`. Another community can accept an alliance invitation from its own server. Alliance leaders can issue `/rival challenge scope:alliance target:<opposing alliance ID> type:<type>`; each participating alliance community is locked into the same match roster upon acceptance. Score and membership totals are pooled, and ranked RP/XP goes to the alliance, not each individual server. Member counts represent actual memberships, so users in several guilds can contribute membership to each growth baseline; activity and trivia contributions are limited to one side per war. Alliance-specific relay chat comes later in Nexus; ordinary Celestial Chat remains available.

### Seasons & scoreboards

The 30-day season schedule uses UTC. Rankings: Bronze, Silver (500), Gold (1500), Platinum (3000), Diamond (6000), Nebula (10000), Celestial (20000). RP softly resets 50% each season; a finished ranked war awards RP to the current season. The scheduler records public top-three server/alliance trophies at rollover; past trophies appear in `/rival trophies`. The persistent posted scoreboards refresh about every five minutes, and `/rival status` calculates current results on demand. Notices/results are sent best-effort; if a channel is unavailable, run `/rival status`.

### Alpha limitations & test checklist

- Local JavaScript syntax and offline tests are included; live Discord, PostgreSQL migrations and permission/rate-limit behavior still require deployment tests. This source release requires npm dependencies installed by your deployment system (no lockfile provided). Run one replica only. Long Discord outages or missing member intent can delay or undermine growth snapshots; reviews may be necessary. Growth cannot prove historical membership before the bot was installed, and sampled voice doesn't prove active discussion.
- War participation enables competition-specific membership/activity tracking even if Phase 1 Pulse tracking is disabled. The database stores participant IDs, timestamps, aggregate scores, and message hashes (not message content); inform members before entering a challenge. Competition snapshots and records are retained for scoring/history; no automated data erasure workflow yet.
- Ranked results, especially manual results and forfeits, should be checked for collusion. Public announcements use configured channels; private wars are not announced in the official hub, except if the hub itself is a participating community, and Discord access depends on the configured channel permissions.
- If the bot restarts while a war is initializing, the war is paused for developer review; void and recreate it if no complete baseline exists. Active timers, war rosters, questions, points and scoreboards are persistent and resume after ordinary restarts.
- Test one casual Growth War (24 hours plus retention), Activity War, Trivia War, Minecraft/custom evidence confirmation, alliance challenge, ranked review, leaderboard and public/private announcement behavior in small test guilds before enabling public ranked play. Test bot restarts and role restrictions. Use `/waradmin void` to clear failed tests safely.
- Next phase: Eclipse automatic shared events, quests and cosmic boss battles. The AI, map, dashboard and full social features remain planned.
