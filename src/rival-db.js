import {q,pool} from './db.js';
export async function tx(fn){const c=await pool.connect();try{await c.query('BEGIN');const out=await fn(c);await c.query('COMMIT');return out;}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}}
export const row=async(c,sql,args=[])=> (await c.query(sql,args)).rows[0]||null;
export async function initRival(){await q(`
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS rival_channel text;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS rival_rp integer NOT NULL DEFAULT 0;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS rival_season integer NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS alliances (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL, leader_guild text NOT NULL UNIQUE REFERENCES guilds(guild_id), icon text, xp bigint DEFAULT 0, rp integer DEFAULT 0, season integer DEFAULT 0, created_at timestamptz DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS alliance_name_unique ON alliances(lower(name));
CREATE TABLE IF NOT EXISTS alliance_members (alliance_id bigint REFERENCES alliances ON DELETE CASCADE, guild_id text UNIQUE REFERENCES guilds ON DELETE CASCADE, PRIMARY KEY(alliance_id,guild_id));
CREATE TABLE IF NOT EXISTS alliance_invites (alliance_id bigint REFERENCES alliances ON DELETE CASCADE, guild_id text REFERENCES guilds ON DELETE CASCADE, expires_at timestamptz NOT NULL DEFAULT now()+interval '7 days', PRIMARY KEY(alliance_id,guild_id));
CREATE TABLE IF NOT EXISTS wars (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, a_guild text REFERENCES guilds NOT NULL, b_guild text REFERENCES guilds NOT NULL, a_name text NOT NULL,b_name text NOT NULL,
 a_alliance bigint,b_alliance bigint, type text NOT NULL, mode text NOT NULL, visibility text NOT NULL, status text NOT NULL DEFAULT 'pending',
 duration_hours integer NOT NULL, growth_mode text NOT NULL DEFAULT 'percentage', activity_mode text NOT NULL DEFAULT 'per_member', team_size integer NOT NULL DEFAULT 5, rounds integer NOT NULL DEFAULT 10,
 rules text NOT NULL DEFAULT '', proposed_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), started_at timestamptz, ends_at timestamptz, quiz_started_at timestamptz, settle_at timestamptz,
 questions jsonb, last_announced integer NOT NULL DEFAULT -1, a_score numeric NOT NULL DEFAULT 0,b_score numeric NOT NULL DEFAULT 0, winner text, season integer, finalized_at timestamptz,
 result_proposed_side text, evidence text, result_confirmed boolean DEFAULT false, outcome_reason text, challenge_note text, CHECK(a_guild<>b_guild)
);
CREATE TABLE IF NOT EXISTS war_guilds (war_id bigint REFERENCES wars ON DELETE CASCADE,guild_id text REFERENCES guilds ON DELETE CASCADE,side text NOT NULL, locked boolean DEFAULT true, baseline integer DEFAULT 0,PRIMARY KEY(war_id,guild_id));
CREATE UNIQUE INDEX IF NOT EXISTS war_active_guild ON war_guilds(guild_id) WHERE locked;
CREATE TABLE IF NOT EXISTS war_roster (war_id bigint REFERENCES wars ON DELETE CASCADE, user_id text NOT NULL, guild_id text NOT NULL, side text NOT NULL,PRIMARY KEY(war_id,user_id));
CREATE TABLE IF NOT EXISTS war_members (war_id bigint REFERENCES wars ON DELETE CASCADE,guild_id text NOT NULL,user_id text NOT NULL,baseline boolean NOT NULL DEFAULT false,present boolean NOT NULL DEFAULT true,present_at_end boolean,joined_at timestamptz,eligible boolean NOT NULL DEFAULT true,PRIMARY KEY(war_id,guild_id,user_id));
CREATE TABLE IF NOT EXISTS rival_seen (guild_id text REFERENCES guilds ON DELETE CASCADE,user_id text NOT NULL,first_seen timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(guild_id,user_id));
CREATE TABLE IF NOT EXISTS war_activity (war_id bigint REFERENCES wars ON DELETE CASCADE,user_id text NOT NULL,guild_id text NOT NULL,side text NOT NULL,day date NOT NULL DEFAULT CURRENT_DATE,messages integer NOT NULL DEFAULT 0,voice integer NOT NULL DEFAULT 0,last_message timestamptz,last_voice timestamptz,last_hash text,PRIMARY KEY(war_id,user_id,day));
CREATE TABLE IF NOT EXISTS war_answers (war_id bigint REFERENCES wars ON DELETE CASCADE,round integer NOT NULL,user_id text NOT NULL,side text NOT NULL,answer integer NOT NULL,points integer NOT NULL,created_at timestamptz DEFAULT now(),PRIMARY KEY(war_id,round,user_id));
CREATE TABLE IF NOT EXISTS war_awards (war_id bigint REFERENCES wars ON DELETE CASCADE,side text NOT NULL,points integer NOT NULL,category text NOT NULL,reason text NOT NULL,actor text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(war_id,side,category,reason));
CREATE INDEX IF NOT EXISTS wars_status_end ON wars(status,ends_at);
CREATE UNIQUE INDEX IF NOT EXISTS war_pending_pair ON wars(least(a_guild,b_guild),greatest(a_guild,b_guild)) WHERE status='pending';
CREATE TABLE IF NOT EXISTS war_actors (war_id bigint REFERENCES wars ON DELETE CASCADE,user_id text NOT NULL,side text NOT NULL,PRIMARY KEY(war_id,user_id));
CREATE TABLE IF NOT EXISTS war_boards (war_id bigint REFERENCES wars ON DELETE CASCADE,guild_id text NOT NULL,channel_id text NOT NULL,message_id text NOT NULL,updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(war_id,channel_id));
CREATE TABLE IF NOT EXISTS rival_trophies (season integer NOT NULL,scope text NOT NULL,place integer NOT NULL,entity_id text NOT NULL,name text NOT NULL,rp integer NOT NULL,PRIMARY KEY(season,scope,place));
CREATE INDEX IF NOT EXISTS war_members_score ON war_members(war_id,guild_id,baseline,present);
CREATE INDEX IF NOT EXISTS war_guild_lookup ON war_guilds(guild_id,locked);
`);}
