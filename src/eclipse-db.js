import {q} from './db.js';
export async function initEclipse(){await q(`
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS eclipse_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS eclipse_title text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS eclipse_constellation text;
CREATE TABLE IF NOT EXISTS eclipse_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, guild_id text REFERENCES guilds(guild_id) ON DELETE CASCADE,kind text NOT NULL,name text NOT NULL,description text NOT NULL DEFAULT '',creator text NOT NULL,seed text NOT NULL,
 status text NOT NULL DEFAULT 'scheduled',starts_at timestamptz NOT NULL,ends_at timestamptz NOT NULL,created_at timestamptz DEFAULT now(),ended_at timestamptz,limit_players integer NOT NULL DEFAULT 0,
 boss_hp integer NOT NULL DEFAULT 0,boss_max integer NOT NULL DEFAULT 0,schedule_key text UNIQUE,reminded boolean DEFAULT false,last_wave integer DEFAULT -1,champion text,final_reason text
);
CREATE TABLE IF NOT EXISTS eclipse_players (event_id bigint REFERENCES eclipse_events ON DELETE CASCADE,user_id text NOT NULL,guild_id text NOT NULL REFERENCES guilds(guild_id),username text NOT NULL,joined_at timestamptz DEFAULT now(),points bigint NOT NULL DEFAULT 0,actions integer DEFAULT 0,successes integer DEFAULT 0,PRIMARY KEY(event_id,user_id));
CREATE TABLE IF NOT EXISTS eclipse_actions (event_id bigint REFERENCES eclipse_events ON DELETE CASCADE,user_id text NOT NULL,guild_id text NOT NULL,step text NOT NULL,points integer NOT NULL DEFAULT 0,success boolean NOT NULL DEFAULT false,created_at timestamptz DEFAULT now(),PRIMARY KEY(event_id,user_id,step));
CREATE TABLE IF NOT EXISTS eclipse_inventory (user_id text REFERENCES profiles(user_id) ON DELETE CASCADE,item text NOT NULL,quantity integer NOT NULL DEFAULT 1,created_at timestamptz DEFAULT now(),PRIMARY KEY(user_id,item));
CREATE TABLE IF NOT EXISTS eclipse_results (event_id bigint REFERENCES eclipse_events ON DELETE CASCADE,guild_id text NOT NULL,points bigint NOT NULL,place integer,players integer NOT NULL,PRIMARY KEY(event_id,guild_id));
CREATE TABLE IF NOT EXISTS eclipse_boards (event_id bigint REFERENCES eclipse_events ON DELETE CASCADE,guild_id text NOT NULL,channel_id text NOT NULL,message_id text NOT NULL,updated_at timestamptz DEFAULT now(),PRIMARY KEY(event_id,channel_id));
CREATE TABLE IF NOT EXISTS eclipse_matches (event_id bigint REFERENCES eclipse_events ON DELETE CASCADE,round integer NOT NULL,slot integer NOT NULL,a text,b text,winner text,finished boolean NOT NULL DEFAULT false,starts_at timestamptz NOT NULL,ends_at timestamptz NOT NULL,a_correct boolean,a_at timestamptz,b_correct boolean,b_at timestamptz,evidence text,PRIMARY KEY(event_id,round,slot));
CREATE TABLE IF NOT EXISTS eclipse_quest_claims (scope text NOT NULL,owner_id text NOT NULL,quest text NOT NULL,period date NOT NULL,claimed_at timestamptz DEFAULT now(),PRIMARY KEY(scope,owner_id,quest,period));
ALTER TABLE eclipse_actions ADD COLUMN IF NOT EXISTS evidence text;
CREATE TABLE IF NOT EXISTS eclipse_reward_ledger (event_id bigint REFERENCES eclipse_events ON DELETE CASCADE,scope text NOT NULL,owner_id text NOT NULL,xp integer NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(event_id,scope,owner_id));
CREATE INDEX IF NOT EXISTS eclipse_event_time ON eclipse_events(status,starts_at,ends_at);
CREATE INDEX IF NOT EXISTS eclipse_actions_actor ON eclipse_actions(user_id,created_at);
CREATE INDEX IF NOT EXISTS eclipse_actions_guild ON eclipse_actions(guild_id,created_at);
CREATE INDEX IF NOT EXISTS eclipse_players_guild ON eclipse_players(guild_id,event_id);
`);}
