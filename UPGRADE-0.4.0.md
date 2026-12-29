# Project Constellation v0.4.0 Alpha — Pulse Analytics & AI

## Update on Railway

1. Back up the existing PostgreSQL database; keep it connected to the same bot service.
2. Extract the ZIP and replace the files in your existing GitHub repository with the contents of `Project-Constellation`.
3. Redeploy on Railway. Look for `project-constellation@0.4.0-alpha.1 start`, the online message, and **23 registered slash commands**. Startup uses additive schema migrations. Existing profiles, XP, all registered communities, Celestial Chat, wars, alliances, and Eclipse events remain in the database.
4. Create a private staff channel such as `#pulse-reports` hidden from @everyone. Run `/pulse settings tracking:true report_channel:#pulse-reports alerts:true weekly_reports:true`. All Pulse commands require Manage Server and reply privately. Reports delivered into the configured channel require the bot's View Channel, Send Messages and Embed Links permissions; the channel cannot be visible to @everyone. Review additional role access yourself.

No new environment variables are required for ordinary analytics or rule-based recommendations. Existing tracking-enabled servers begin collecting the new analytics when updated; new stats cannot reconstruct prior messages, voices or member cohorts.

## AI setup (optional, actual provider calls)

Set these variables on the **bot** Railway service, then redeploy:

| Variable | Example / description |
|---|---|
| `PULSE_AI_PROVIDER` | `groq`, `gemini`, `openai`, or `openrouter` |
| `PULSE_AI_API_KEY` | Your selected provider's private API key |
| `PULSE_AI_MODEL` | Exact current model ID available to your provider account. For OpenRouter use its author/model slug. Do not include `models/` for Gemini (the adapter also accepts that prefix). |
| `PULSE_AI_DAILY_LIMIT` | Optional, default `5` uncached requests per community per UTC day |
| `PULSE_AI_GLOBAL_DAILY_LIMIT` | Optional, default `100` uncached requests across all communities per UTC day |

Alternatively, the key can be stored as `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY` or `OPENROUTER_API_KEY`, matching the selected provider. Keep keys in Railway variables; never submit keys in Discord or commit them. Zero as a usage limit disables provider calls. Check model availability, provider terms, pricing and quotas yourself.

Provider documentation: https://console.groq.com/docs ; https://ai.google.dev/gemini-api/docs ; https://platform.openai.com/docs ; https://openrouter.ai/docs .

In your Discord server, run `/pulse settings ai:true`. Then use `/pulse ai overview` or `/pulse ai ask question:How can we improve new member retention?`. AI modes overview, ask, strategy, review and report use a bounded aggregate snapshot and selected query. They do not read message contents, raw member IDs, guild names, channel names, invite URLs or user lists. Channel numbers in AI analysis are anonymized; use `/pulse channels` for the local channel names. The question text you type is sent to the external provider, so do not include personal information or secrets. Responses cache for up to six hours; usage is transactionally limited per UTC day. An unavailable/misconfigured provider returns **clearly labelled rule-based recommendations**, not a fabricated AI result. `/pulseadmin status` displays readiness and usage without exposing keys.

To allow the weekly report to also request an AI summary (consumes quota), explicitly enable all three settings: `/pulse settings ai:true weekly_reports:true weekly_ai:true`. Otherwise automated reports only use local analytics and deterministic recommendations. AI opt-in does not automatically enable AI for all servers.

## Command guide

| Command | Function |
|---|---|
| `/pulse overview` | Community health score, engagement, growth, retention and peak activity |
| `/pulse growth` | Joins, departures, net change and daily join trends |
| `/pulse activity` | Human messages, daily/unique active members, sampled voice, peak hour |
| `/pulse channels` | Most active and previously active/inactive channels |
| `/pulse retention` | Observed matured seven-day join-episode retention |
| `/pulse invites` | Best-effort invite attribution (optional separate opt-in) |
| `/pulse report` | Private report with deterministic recommendations |
| `/pulse compare` | Anonymous similar-size peer averages after opt-in and a minimum five peers |
| `/pulse alerts` | Check growth, message-decline, departure, retention and inactive-channel signals |
| `/pulse settings` | Enable/disable tracking, private report channel, alerts, weekly reporting, AI, benchmarking, invite attribution, timezone |
| `/pulse ai overview`, `/pulse ai ask`, `/pulse ai strategy`, `/pulse ai review`, `/pulse ai report` | Actual configured AI provider or clearly labelled rule fallback |
| `/pulse purge confirm:true` | Delete this community's Pulse-specific analytics and cached AI reports, and disable collection/opt-ins. Existing Phase 1 XP/aggregates, wars and events remain; previously delivered Discord messages remain. |
| `/pulseadmin status`, `/pulseadmin clear_cache` | Allow-listed network developer tools |

Most analytics commands accept `days:7`, `14`, or `30`; interactive reports include today's partial UTC day and previous equal-length period, and indicate observed-day coverage. Weekly auto-reports run Monday after 12:00 UTC and use seven complete UTC days. The optional IANA timezone shows an approximate local counterpart for the peak UTC hour. Automatic alerts use seven complete days, require sufficient comparable observed days, and deduplicate each alert per UTC week. Milestones are sent once when the observed member total crosses the threshold.

### Health score methodology

This is an interpretable heuristic, not an AI diagnosis. Engagement (35%) is daily active members relative to a 10% indicative participation target. Growth (25%) begins at 50 and moves by 10 score points per net growth percentage point. Retention (25%) uses matured seven-day retention only if five or more observed joins qualify. Consistency (15%) is the share of tracked days with observed activity. Values clamp to 0–100; missing components are excluded and the remaining weights renormalize. Fewer than three observed days produces no score. Coverage and partial periods may bias comparisons; don't assume difficult moderation decisions or causes from a score.

### Collection and privacy

- Tracking uses the existing `/setup tracking:true` opt-in, or `/pulse settings tracking:true`. Pulse records aggregate daily counts and sampled minute-level voice presence; human active users are pseudonymized by one-way guild-specific hashes for distinct counts and cohorts. Raw conversation text is not stored by Pulse. Voice samples exclude bot, AFK-channel and deaf states; sampled person-hours are estimates, not verified speaking time. Bot outages/missing access mean incomplete data. No historical backfill is invented.
- Retention measures observed join episodes that survived to day seven. Rejoins may count as new episodes, and missing joins/departures while offline reduce accuracy. The API cannot prove why people leave. Disabling tracking stops future collection; purge explicitly deletes Pulse data. Enable only after informing your community about analytics.
- Invite attribution needs the bot's optional **Manage Server** permission and `/pulse settings invite_tracking:true`. It compares invite use snapshots; exactly one unambiguous increment is attributed, otherwise it records Unattributed. Actual invite codes are hashed and labels are masked; vanity invites, concurrent joins, missing/deleted invites or outages cannot reliably be attributed.
- Anonymous benchmarking requires explicit opt-in and tracking for each peer, only compares community size within 50–200%, and suppresses averages when fewer than five other similarly sized eligible communities are available. No peer names or individual stats are exposed.
- Private report channels are checked each send, but owners must ensure only authorized staff roles have access. No AI sends from a server without opt-in. AI provider data policies apply to the aggregate request and explicit question. Cached results expire from reuse after six hours and are pruned after seven days. Analytics records remain until purge; usage counters are kept for 90 days. Run one replica in Alpha.

## Smoke tests

After redeployment, test `/pulse settings tracking:true` in a registered test guild, send human messages in different channels, join/leave test voice sessions, and verify `/pulse overview`, activity, channel and growth reports. Retention needs matured observed cohorts, and health needs at least three days. Enable a private channel and alert/weekly options; verify public-channel rejection. If you configure AI, test a request and repeat it to verify the cache; test missing model/key or quota fallback. Benchmark results should remain suppressed unless at least five comparable opted-in peers exist. Verify the earlier `/rival`, `/eclipse`, and `/celestial` commands continue to work.

Local JS syntax, command-schema, metric and privacy-shaping tests are included. The live Discord API, PostgreSQL migrations, AI credentials/model availability and actual remote provider requests must be tested on deployment. No API keys or live data were used while building. Dependencies install through Railway; no new npm dependencies are needed. Next phase: Nexus discovery and interactive network star map.
