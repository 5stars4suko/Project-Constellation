# Project Constellation v0.6.5 Alpha

## Guided setup

Run /setup with no options to open a private, administrator-only interactive wizard. Existing slash options remain supported as a fast/advanced path (for example /setup refresh_invite:true).

1. Community profile: edit name/description and select category.
2. Discovery and invite: select public/discoverable, unlisted or private; opt into the star map; automatically generate or reuse a public invite, or supply a custom link.
3. Celestial Chat: keep, create, connect an existing channel or disable. Choose optional staff role. Understand that authorized messages and attachments are shared with participating servers.
4. Features and channels: opt into Pulse tracking, Pulse AI, Eclipse and announcement/event channels.
5. Network channels: configure Rival announcements, incoming Nexus promotions and a private Pulse report destination.
6. Welcome messages: enable or disable, select a text channel, customize the message, preview and reset.
7. Review and finish: save all settings together. Back and Cancel are available throughout. The draft expires after 15 minutes of inactivity or if the bot restarts.

New wizard profiles default to public and discoverable, with the star map enabled, matching earlier setup defaults. Change these choices before finishing if you want an unlisted/private profile. Pulse AI, event participation and welcome messages are optional. The standard wizard creates no channels or public invites until Finish setup.

## AutoSetup

Run /autosetup with Manage Server permission. The bot scans compatible existing text channels and reads visible channel/category names to infer the dominant emoji, bracket/separator, capitalization and supported small-cap styling. It suggests destinations for welcome, announcements, Eclipse events, Celestial Chat, Rival notifications, Nexus promotions and private Pulse reports.

The confirmation preview lists channels to reuse and proposed missing channels. Choose Create missing & continue, Use existing only, or Cancel. Missing channels are created inside a visually matched category named Project Constellation, reusing that category if it already exists. Existing channels are not moved, renamed, or overwritten. A category is unnecessary if every destination can be reused.

New public channels are read-only by default, except for the bot and the initiating administrator. Pulse reports are private to the bot, initiating administrator and administrators. The bot does not enable weekly reports or activity collection without opting in. The wizard opens with the suggested destinations prefilled; you can change every choice before finishing. Channels approved and created by AutoSetup remain even if the later wizard is cancelled.

Automatic style matching is rule-based rather than AI-dependent; unusual naming conventions may fall back to ordinary names. Inaccessible channels or uncertain names are not reused. The bot requires Manage Channels to create channels, Create Invite to make public invites, and Manage Webhooks for Celestial Chat. If a new Celestial staff role cannot be granted channel access automatically, set its permissions manually or grant the bot Manage Roles. Existing channel permissions are not changed.

## Welcome messages

Welcome is per server and sends only for new human members. Choose the message text and channel in /setup; edit it at any time by rerunning the wizard.

Supported placeholders:
- {member}: mentions the newly joined member.
- {username}: their username.
- {server}: Discord server name.
- {member_count}: current server member count.

Default: Welcome {member} to **{server}**! You are member #{member_count}.

Messages accept Markdown and newlines, with a 1500-character template limit. Mass mentions, role mentions and unrelated user pings are disabled. If the channel disappears or the bot cannot post, no welcome is sent.

## Upgrade

Replace the project files in the existing GitHub repository and redeploy the Railway service. Keep the same database and environment variables. The bot adds the welcome columns on startup and registers the new /autosetup command automatically. No data reset is required. Refresh your official information panel with /info panel.

The Discord Server Members privileged gateway intent must be enabled for member-join welcome events (already needed by the bot). Test the wizard, category creation, and a member join in a test server after redeploying. Existing communities retain their saved configuration.
