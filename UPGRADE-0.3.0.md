# ✦ Project Constellation v0.3.0 Alpha — Eclipse Events & Quests

## Upgrade (existing Railway deployment)

1. Back up your PostgreSQL database first. Keep the same connected database and Railway bot service; do not recreate it or replace its environment variables.
2. Replace the files in your GitHub repository with the contents of the new `Project-Constellation` folder. Redeploy using `npm start` as before.
3. Look for `project-constellation@0.3.0-alpha.1 start`, then the bot online and **21 registered slash commands**. Additive migrations automatically create the new Eclipse tables and add the profile/guild fields. There are no new environment variables or privileged gateway intents. Your prior settings, users, XP, alliance membership, rankings, rivalry history and Celestial Chat mappings are preserved.
4. In the official hub, create `#cosmic-events` and run `/eclipse settings channel:#cosmic-events global:true`. A new hub's `/hub setup` also creates that channel. Participating public servers use the same command to opt in and select their own event channels. The hub receives official announcements even if its participant opt-in is off. Global opt-in is off by default for other guilds.
5. For scheduled official events, run `/eclipseadmin schedule enabled:true` as an allow-listed developer. The scheduler is intentionally opt-in. Use `/eclipseadmin create` to immediately test a single official event without enabling recurring events.

## Official global events

| Event | Gameplay |
| --- | --- |
| Supernova | Double normal eligible message XP in globally opted-in communities where activity tracking is already enabled. Existing message cooldowns/caps remain. Optional event check-in once per UTC day. |
| Meteor Shower | Every 15-minute cycle, a deterministic random five-minute meteor window opens and is announced. `/eclipse play` collects one meteor per registered player per wave. Common 5, rare 10, legendary 25 points. Actual rarities are approximately 70% common, 25% rare, 5% legendary; earned collectible items persist. |
| Cosmic Hunt | Every five minutes, registered players receive a seeded riddle/code challenge; solve using `/eclipse play`. Correct answer earns 10 points, one attempt per round. |
| Starfall | Each two-minute round gives a seeded numeric/pattern challenge. Correct answers earn 5 points and a Fallen Star collectible. |
| Black Hole | A shared Void Devourer world boss with configurable HP (10,000 default). A correct two-minute challenge deals 50 damage, limited by remaining HP. One shared health bar and damage ranking. Boss defeated ends the event early. |
| Convergence | Global single-elimination puzzle tournament; 2–32 registered players, random seeded bracket with byes as necessary, five-minute rounds. First correct answer wins a match, earns 20 event points and advances. A match with no correct answer eliminates both players. |

## Community-hosted events

`/eclipse create type:<type>` schedules a local event visible to its own community. Provide description/rules, optional start delay and duration, and player limit. The channel is configured via `/eclipse settings`.

- **Trivia:** seeded multiple-choice questions from the general knowledge/Minecraft question bank; answer with the displayed option number, 10 points per correct answer.
- **Guessing:** solve clues to find hidden numbers, 10 points per correct answer.
- **Treasure Hunt:** seeded riddles, 10 points per correct answer.
- **Community Challenge:** two-minute seeded pattern and math challenges, five points per correct answer.
- **Minecraft / Custom:** host supplies clear rules, participants register, host submits one verified score per participant via `/eclipse award`, with evidence reference. These do not grant Event War placement points.
- **Tournament:** single-elimination manual bracket for e.g. a PvP/minigame competition. Players pre-register, bot seeds brackets with byes, host reports each valid match winner and evidence through `/eclipse match_result`. Matches have up to one hour or the event deadline, whichever is earlier. The bot handles advancement; it cannot verify actual in-game results yet.

Tournament registration requires at least two minutes of lead time (30 minutes default), 2–32 entrants, and at least 15 minutes duration. If fewer than two people register, the event is cancelled. Global Convergence uses automatic puzzle results while the local Tournament mode uses host-submitted results.

## Event workflow and commands

| Command | Function |
| --- | --- |
| `/eclipse list` | Browse upcoming/active events |
| `/eclipse status event:<ID>` | Persistent live event scoreboard |
| `/eclipse join event:<ID>` | Register (one representation community per global event) |
| `/eclipse challenge event:<ID>` | View a temporary puzzle, meteor availability or other instructions |
| `/eclipse play event:<ID> round:<round> answer:<answer>` | Attempt current round or collect/check in (omit answer and round for meteors/supernova) |
| `/eclipse bracket event:<ID>` | View the tournament pairs and results |
| `/eclipse settings` | Set announcements and global opt-in |
| `/eclipse create` | Community host event scheduling |
| `/eclipse award` | Record one manual Minecraft/custom result per participant with evidence |
| `/eclipse match_result` | Report an eligible manual tournament match winner and evidence |
| `/eclipse end`, `/eclipse cancel` | Host concludes/cancels community events |
| `/eclipseadmin create` | Allow-listed developers schedule an official global event |
| `/eclipseadmin schedule`, `/eclipseadmin list` | Recurring official schedule control and list |
| `/eclipseadmin end`, `/eclipseadmin cancel` | Network admin event conclusion/cancellation |
| `/quest list`, `/quest claim` | Daily, weekly, and community quest progression and rewards |
| `/collection view`, `/collection equip` | Item inventory and earned title/constellation equipment |

Scoreboards refresh approximately every five minutes and are also available on demand. Upcoming events announce registration and one reminder during the last hour. All eligibility, round attempts, boss HP, tournament matches, rewards and successful completions use persistent database state. If a round closes between viewing and submitting, specify its `round` number so a stale answer isn't applied to a newer challenge.

## Recurring schedule

All schedule boundaries are UTC. Developers opt in with `/eclipseadmin schedule enabled:true`. A two-week rotation cycles Supernova, Meteor, Cosmic Hunt, and Starfall (three-hour events, fixed 14-day intervals from 2026-01-01 at 18:00 UTC). A monthly boss is scheduled for the first day of the month at 18:00 UTC and lasts up to 24 hours. Convergence is scheduled at season start on 30-day intervals from the same epoch, at 18:00 UTC with a registration window and up to two hours of bracket time. The scheduler posts upcoming event boards, records unique schedule keys so restarting doesn't duplicate them, and skips expired windows. Disabling scheduling stops new recurring entries, but leaves already scheduled events for cancellation or play.

## Quests & collectible rewards

Nine starting quests:

| Period | Quest | Reward |
| --- | --- | ---: |
| Daily | Join one Eclipse event | 25 personal XP |
| Daily | Complete three successful actions | 40 XP |
| Daily | Earn 30 event points | 50 XP |
| Weekly | Successfully participate in three distinct events | 100 XP |
| Weekly | Complete ten successful actions | 120 XP |
| Weekly | Claim five daily quests | 150 XP |
| Community weekly | Earn 100 community event points | 150 community XP |
| Community weekly | Ten distinct members make successful event contributions | 200 community XP |
| Community weekly | Win one rivalry | 250 community XP |

Daily resets at 00:00 UTC. Weekly and community quests start Monday UTC. Claims are idempotent (one per quest per period); community claims require Manage Server. Active events can contribute to quest progress before they finish.

Completing an event with positive points earns XP and a badge. Leading participants earn unlockable titles and constellations; tournament champion earns the champion cosmetic. Boss podium titles require a successful defeat. Meteor rarities and fallen stars are added when claimed, even if the event is later cancelled. Completion XP is capped to 500 per user and 1,500 per community each UTC day, separate from quest and normal message XP. `/collection equip slot:title item:title:boss` and `/collection equip slot:constellation item:constellation:boss` equip unlocked items in `/profile view`; use `none` to unequip.

## Automatic Rivalry integration

Official competitive global Eclipse events, except Supernova, that start and end entirely within an active Event/Constellation/Activity War automatically score at event completion. Community podiums use total verified event points (ties share a place). Event War and Constellation: each side earns 25/15/10/5 for its best participating community's first/second/third/completion placement, once per event. Activity/Constellation: a valid positive-scoring participant receives 10 activity points for their war side per completed event, with one-side locking. The overall war scheduler waits briefly for relevant finishing events rather than finalize before they score. Existing `/waradmin award` remains for legitimate externally approved event results; do not double award an automatic event manually.

## Smoke tests before public launch

1. Verify Phase 1 setup/relay and Phase 2 war commands still work after redeploy. Run `/botinfo`.
2. Configure two public test communities with their own event channels and global opt-ins. Ensure `/eclipse settings` allows opting out; global game participation is denied without opt-in.
3. Developer creates a quick Starfall or Cosmic Hunt with `duration:5`, users in both guilds join, retrieve challenges, submit answers with correct/stale round numbers, verify one-attempt rule, observe global scoreboard, finish/restart, check rewards only once, claim quest and equip earned cosmetic.
4. Test a Supernova with tracking enabled and verify regular XP increases from 5 to 10 under its existing cooldown. Opt out and confirm no multiplier.
5. Test Meteor Shower with a 30-minute duration; confirm random wave notification, duplicate claim rejection and visible inventory. Test Black Hole with 100 HP using two or more correct challenges; verify global shared HP and early victory.
6. Test community trivia/guess/custom/minecraft and tournament with multiple people. Try submitting a second manual score, unauthorized host actions and invalid match winners. Test Convergence with at least two players, registration closes on start; verify bracket progression and persisted winner.
7. For automatic Event War scoring, create a casual Event War between test communities, then schedule a global Eclipse event wholly inside its dates. Both communities participate. When the Eclipse event concludes check `/rival status` for automatic event points. Don't enter them manually.

## Verification and limitations

This is an Alpha source release. Local JavaScript syntax/command-schema and pure event/scoring tests are provided. Real Discord delivery, PostgreSQL migrations and concurrency must be verified in your Railway test deployment. Package dependencies are installed on deployment; no lockfile was generated in the restricted development environment. Run one bot replica. Network outages can delay rounds, scheduled announcements, deadlines and live boards; source SQL protects duplicate claims and results, not uninterrupted availability. The local puzzles are deliberately lightweight and may repeat. Players' event participation, display names, actions, tournament IDs and aggregate points are persistent; public global event rankings identify their communities/users. Hosts record evidence for manual competitions; automated in-game validation is planned, and private Discord message contents are not used for these quests. Inform players of public ranking behavior before they register.

**Next release:** v0.4.0 Pulse analytics and AI advisor. Nexus map, full dashboard and premium remain later phases.
