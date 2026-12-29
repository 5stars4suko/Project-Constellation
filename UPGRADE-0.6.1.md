# Project Constellation v0.6.1 Alpha — Pulse database hotfix

## What was wrong

Pulse overview and AI both read the hourly activity aggregate. PostgreSQL returned SQLSTATE 42601 (syntax error) because its HOUR keyword requires an explicit AS when used as an output alias. The hourly query used a bare hour alias. The hotfix explicitly selects AS "hour" and groups/orders by the first expression.

All seven Pulse read queries now use explicit output aliases and typed date/time parameters. If a read query fails, the Railway log records the failing query name, SQLSTATE, and error message. The Discord response identifies the failed query and code. This makes it possible to distinguish database errors from Discord API errors.

## Upgrade

1. Back up your PostgreSQL database.
2. Replace the existing bot repository files with the contents of this Project-Constellation folder, then redeploy the existing Railway bot service.
3. Keep the existing environment variables, including DATABASE_URL, DISCORD_TOKEN, DISCORD_CLIENT_ID, and all Pulse AI provider settings. No database reset, new AI key, or schema change is needed.
4. Run /pulse overview and verify an analytics embed appears. Then run /pulse settings tracking:true ai:true if you have not already opted in, followed by /pulse ai overview.
5. If a request still fails, copy the Railway line beginning "Pulse SQL" or "Pulse command", including the SQLSTATE and statement name. Do not share secrets or database connection strings.

The dashboard also uses the corrected shared Pulse analytics function. Existing reports, activity data and AI usage limits are retained.

## Verification

All 47 local unit tests and JavaScript syntax checks passed. PostgreSQL's documented keyword rules confirm the corrected HOUR alias. Live execution against your Railway PostgreSQL database and AI provider has not been performed from this environment; validate after deploying.
