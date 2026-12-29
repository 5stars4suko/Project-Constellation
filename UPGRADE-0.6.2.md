# Project Constellation v0.6.2 Alpha — Information panel and onboarding

## How a second (or any additional) server joins

1. A member with Manage Server permission in the second server clicks the Add to your server button on the official information panel.
2. They select THEIR server and authorize the bot. They do not need to host another bot, create a database, supply any API keys or run hub setup.
3. In that Discord server, they run /setup and choose the server name, description, category, invite, visibility and discovery options. Example:
   /setup name:Example SMP category:Minecraft SMP visibility:public discovery:true tracking:true
   Enter the server's own Discord invite in the invite option. For private registration, select visibility:private and discovery:false.
4. To opt into Celestial Chat, use /celestial setup mode:create staff_role:@Staff or select an existing channel. Each server connects individually. Messages and attachments from authorized staff are shared with other connected servers; notify your staff.
5. Enable Pulse tracking with /pulse settings tracking:true, enable optional AI with /pulse settings ai:true, and enable official Eclipse events with /eclipse settings global:true on public communities.
6. Run /community to find this server's CON-ID, /settings to review configuration, /dashboard for the authenticated web dashboard, and /network map for the public star map.

If /setup and other commands only appear in the original hub, check the Railway bot service's DEV_GUILD_ID variable. Remove it (or leave it empty) for production global slash commands and redeploy. The bot logs should say "Registered 28 global commands." Discord takes time to propagate commands. In the Discord Developer Portal, ensure Guild Install and Public Bot are enabled if other owners need to add the bot, with bot and applications.commands scopes. User-install only is not sufficient. Do not grant Administrator permission; the suggested invite includes permissions necessary for the available channels and relay functionality.

## Main hub information panel

After upgrading, run:
   /info panel channel:#get-the-bot

The public information panel explains everything in a compact three-embed message: Celestial Chat, Rival, Eclipse, Pulse, Nexus, global profiles, friends, promotion and dashboard. Members can use the **Setup guide**, **All features**, and **Command guide** buttons for a more detailed private (ephemeral) response. Link buttons are included for installing the bot, official hub (if set), star map and dashboard (if configured), and optionally Terms of Service and Privacy Policy.

- /info view: private copy of the overview, available to everyone.
- /info panel [channel]: Manage Server required; creates a panel or refreshes the existing tracked panel in the chosen text channel. Does not require the community to be registered first.
- /hub setup: also posts or refreshes the information panel in the hub's get-the-bot text channel. Legacy invite-only messages may remain; remove them manually if desired.
- Panel requires View Channel, Send Messages, Embed Links and Read Message History.
- Existing setup, network, Pulse hotfix and database data preserved.

## Optional links

You may set these Railway environment variables if your legal pages are published:
   TERMS_URL=https://your-published-terms-url
   PRIVACY_URL=https://your-published-privacy-url

Only valid HTTPS links appear. Existing HUB_INVITE, NEXUS_PUBLIC_URL and DASHBOARD_PUBLIC_URL determine the other link buttons. No additional API key is required.

## Upgrade
Back up the PostgreSQL database and replace your existing bot source files with this release. Keep the existing Railway service/database/environment variables. Redeploy. The info panel uses the existing settings table; there are no destructive migrations. Run /info panel in the main hub and verify the buttons with a regular account.
