# Project Constellation v0.6.4 Alpha

## Automatic community invites

When an administrator runs /setup and the community is public and discoverable, the bot automatically creates an unlimited-use, non-expiring Discord invite and saves it as the community invite. The same saved link is used for promotion, discovery, recruitment and the Nexus star map.

- No invite needs to be entered. Welcome/onboarding channels are preferred; the bot uses only eligible, publicly viewable text channels with Create Invite permission.
- A saved invite is reused when setup is run again. If Discord confirms it has been revoked or expired, the bot attempts to generate a replacement.
- To replace the saved invite intentionally, run /setup refresh_invite:true. An old invite may remain valid until manually revoked in Discord.
- A custom invite can still be provided using the optional invite field.
- No automatic invite will be created for private, undiscoverable, or moderation-hidden communities.
- If the bot cannot create a link, setup still saves the community and gives an actionable warning. Grant Create Invite in a suitable public text channel and rerun /setup.
- In the dashboard, the existing invite can be viewed or edited. Automatic creation occurs during the Discord /setup command.

## Upgrade

Replace the existing repository files, redeploy Railway, and keep the existing environment variables and database. The bot registers the revised slash command on startup. Existing servers may need to enable Create Invite (also called Create Instant Invite) on the bot's role and in the target public channel. Newly generated information-panel bot invite links request that permission automatically. Refresh the hub's information panel using /info panel.

Previously saved communities and invites remain intact. Changing a profile to private stops public listings but does not revoke any previously shared Discord invite; administrators can revoke invites in Discord's server settings.
