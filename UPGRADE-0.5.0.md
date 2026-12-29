# Project Constellation v0.5.0 Alpha — Nexus

Nexus connects registered Discord communities through a public interactive map, community discovery, recruitment and opt-in specialized chat. All existing Rival, Eclipse, Pulse and Celestial data remain in your PostgreSQL database.

## Railway upgrade (from v0.4.0)

1. Back up the existing PostgreSQL database. Extract this archive and replace the previous bot source with the contents of the Project-Constellation folder. Keep your existing Railway service and database (do not create a new one).
2. Preserve all existing environment variables, especially DISCORD_TOKEN, DISCORD_CLIENT_ID, DATABASE_URL, HUB_GUILD_ID, HUB_INVITE, DEVELOPER_IDS, and any Pulse AI variables.
3. In the bot service on Railway, open Settings > Networking/Public Networking and generate a public domain. The bot starts an HTTP listener on Railway's PORT (fallback 3000). Use the corresponding port in the networking configuration. Do not expose the PostgreSQL service.
4. Add NEXUS_PUBLIC_URL with your generated HTTPS domain (for example https://your-bot.up.railway.app). Redeploy. If you do not set the variable, the Discord map command explains the missing configuration.
5. Check deployment logs for the Nexus star map listener and 26 registered commands. Open the public domain in your browser, then try /network map. No Discord login is required to view the public map.
6. On a development guild, run /network settings and try /network discover. Verify that private servers, disabled discovery and map opt-outs do not show on the map. Check /network chat using two consenting test guilds. Confirm relayed copies cannot ping users and that edits/deletes propagate.

Database migrations are additive and run at startup. Do not delete or recreate the database to upgrade. If using global commands, Discord may take time to refresh slash commands. Use DEV_GUILD_ID for a development guild only if needed.

## What is new

### Public star map
- Real server icons fetched through Discord guild metadata (a letter fallback if the server has no icon).
- Public registered, discoverable communities with map enabled are grouped by category. Larger communities have larger stars, rank determines the outline, and the official hub receives special styling if publicly visible.
- Alliance, active public rivalry and hub connections are displayed as distinct lines. Private wars and hidden communities do not appear.
- Search by name, description or tags, filter by category and rank, pan/zoom, view a selected community and open its configured Discord invite.
- The map shows up to 300 matching communities at once. Search to narrow results. It refreshes every minute.
- /network settings map:false hides the server from the map, while /setup visibility:private or discovery:false hides public discovery and recruitment as well. Public data includes name, public description, icon, configured invite, member count, tags, category, language, declared activity and rank; the Discord CDN icon URL inherently contains the server ID.

### Discord commands
- /network map, stats, discover, recommend, settings
- /network discover category: language: tag: search: min_members: max_members: activity: rank: recruiting:
- /network settings language:English tags:smp,vanilla,content creators activity:regular recruiting:true
- /network recommend ai:true: ranked matching with optional AI explanations. Rules-based matching remains usable without any API key. Admin opt-in via /network settings ai:true and public discovery are required; the optional provider receives only anonymous matching metadata (category, language, tags, member counts and declared activity; do not put personal information into tags). It shares Pulse's existing provider, quota and cache. No separate key is needed. Actual provider billing and free-model availability depend on your provider/account.
- /recruitment create category: title: description: requirements: instructions: days: (1–30, default seven)
- /recruitment list, view, apply, close. Up to five active listings per server; applying provides instructions and an invite, not an automatic application submission.
- /friends leaderboard, communities, notifications, invite: accepted friends only, private profiles excluded from other users' activity rankings and shared communities, friend event DMs require recipient opt-in. Shared communities are based on observed tracked activity, not a full membership inventory.

### Specialized chats
- /network chat type:alliance mode:create staff_role:@Staff (current alliance by default).
- /network chat type:rivalry scope:WAR_ID mode:create staff_role:@Staff (accepted active war).
- /network chat type:event scope:EVENT_ID mode:create senders:members (official upcoming or active event, community must enable global events).
- /network chat type:recruitment mode:create senders:members (public discovery required).
- Both communities must individually opt into the same chat scope. Alliance and private rivalry channels require staff-only relaying and a channel hidden from @everyone. Staff should review ALL role permissions on existing channels before connecting.
- The bot needs View Channel, Send Messages, Read Message History and Manage Webhooks, plus Manage Channels to create a channel. Existing channels' permissions are NOT overwritten.
- Source sender name, Discord user ID, messages and attachments are copied across the participating communities. Never post secrets. Copy edits/deletes are best-effort; local history remains after disconnection. Disconnect with /network disconnect type: scope: and review via /network chats. Membership, war/event eligibility and sanctions are checked before each relay. Reports go to /dev reports and the configured private hub moderation channel.
- Each channel can only belong to one relay connection. Use separate channels for Nexus and Celestial.

### Promotion feed
- /network settings promo_channel:#server-promo promo_filter:All (or a single community category).
- /promote posts to the official hub and opt-in feeds, once per 24 hours per server.
- /network settings disable_promo:true disables that feed.
- /networkadmin hide community:CON-123 hidden:true and /networkadmin remove_listing listing:123 are restricted to configured developer IDs.

## Known limits
This is an alpha, not a full dashboard. Public live hosting requires Railway networking. Live Discord, PostgreSQL migrations and real AI requests need deployment verification. No full OAuth dashboard or automatic application form is included in this release. Existing features remain in UPGRADE-0.2.0.md through UPGRADE-0.4.0.md.
