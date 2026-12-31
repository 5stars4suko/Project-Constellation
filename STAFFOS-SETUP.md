# StaffOS hub setup (Project Constellation 0.6.6 Alpha)

This is a small update to the last stable Project Constellation release (0.6.5), not the unfinished 0.7 overhaul. Existing Constellation behavior and PostgreSQL data are not changed.

1. Deploy this ZIP as the existing Railway/GitHub bot source, preserving all environment variables. If DEV_GUILD_ID is set to another server, change it to the new server ID or remove it to expose global commands.
2. Make a new Discord server named StaffOS. Add Project Constellation. Temporarily give its bot role Administrator and place it above all template roles.
3. Run /staffos setup to preview the layout. Run /staffos setup confirm:True to create it. The invoking member needs Administrator.
4. The setup creates 7 roles, 4 categories and 15 channels, and verifies channel overwrites. The Discord server owner receives Founder when Discord permits the assignment; otherwise assign it manually. Assign other roles manually. Founder and Administrator have full admin access. Moderator has moderation privileges without Administrator, Manage Roles or Manage Channels. Owner-discussion is restricted to Server Owner and staff. Development is Founder/Administrator only, staff-chat and support-logs are staff only. Public info channels are read-only, and Support Team can write setup/contact information and manage support threads.
5. Forums and announcement channels are created when Discord Community is enabled. Otherwise, regular text channels are created instead. Existing compatible channels are retained.
6. Review permissions, post your official invite/rules, and remove Project Constellation (or its temporary Administrator permission) once satisfied.

Optional Railway variable STAFFOS_SETUP_GUILD_ID restricts this setup command to one server. Otherwise only Discord administrators can invoke it in a guild where the bot is installed. Existing unrelated categories/channels are not touched, and setup stops if a template category contains any other channel. It will not turn a pre-existing non-admin role into an administrator role: rename that role before proceeding. If an operation fails, the command reports the partial progress; rerun to reuse the created template roles and channels.
