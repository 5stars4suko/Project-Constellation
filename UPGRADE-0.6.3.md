# Project Constellation v0.6.3 Alpha

## Dashboard and Nexus visual refresh
- Unified dark navy and lavender appearance, redesigned Discord sign-in page, sidebar, server overview, module shortcuts, analytics cards, settings forms and mobile layout.
- Pulse charts now include a numeric scale, date labels and a distinct treatment for missing coverage.
- Public Nexus star map has a decorative starfield, real server icons, actual category labels, independent network/alliance/rivalry visibility, selected-star connection emphasis, a clearable profile inspector, improved map-fit and zoom controls, keyboard navigation and responsive directories.
- Automatic map refresh keeps the camera position while exploring. A failed refresh retains the last successful data and displays an offline status.
- All existing bot features, dashboard actions, API routes, Discord sign-in, privacy controls and network data remain unchanged.

## Upgrade
1. Extract this release and replace the project files in the existing repository.
2. Commit and deploy the existing Railway service.
3. Keep the existing DATABASE_URL, Discord credentials, OAuth redirect URL and all other environment variables. No new database migration, domain, or slash command registration is needed for these UI changes.
4. Open /dashboard and /map. Refresh if a browser has an old tab open.

The map includes decorative background stars; only the labeled, clickable stars represent actual public server profiles.
