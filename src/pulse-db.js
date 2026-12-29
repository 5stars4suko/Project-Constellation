import {q} from './db.js';
export async function initPulse(){await q(`
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS pulse_report_channel text;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS pulse_alerts boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS pulse_weekly boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS pulse_weekly_ai boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS pulse_ai boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS pulse_benchmark boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS pulse_invites boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS pulse_timezone text NOT NULL DEFAULT 'UTC';
CREATE TABLE IF NOT EXISTS pulse_daily (guild_id text REFERENCES guilds ON DELETE CASCADE,day date NOT NULL,messages bigint NOT NULL DEFAULT 0,joins integer NOT NULL DEFAULT 0,leaves integer NOT NULL DEFAULT 0,voice_minutes bigint NOT NULL DEFAULT 0,samples integer NOT NULL DEFAULT 0,members integer NOT NULL DEFAULT 0,last_sample timestamptz,PRIMARY KEY(guild_id,day));
CREATE TABLE IF NOT EXISTS pulse_users (guild_id text REFERENCES guilds ON DELETE CASCADE,day date NOT NULL,user_key text NOT NULL,messages integer NOT NULL DEFAULT 0,voice integer NOT NULL DEFAULT 0,last_voice timestamptz,PRIMARY KEY(guild_id,day,user_key));
CREATE TABLE IF NOT EXISTS pulse_channels (guild_id text REFERENCES guilds ON DELETE CASCADE,day date NOT NULL,channel_id text NOT NULL,messages bigint NOT NULL DEFAULT 0,voice bigint NOT NULL DEFAULT 0,PRIMARY KEY(guild_id,day,channel_id));
CREATE TABLE IF NOT EXISTS pulse_hours (guild_id text REFERENCES guilds ON DELETE CASCADE,utc_hour timestamptz NOT NULL,messages bigint NOT NULL DEFAULT 0,voice bigint NOT NULL DEFAULT 0,PRIMARY KEY(guild_id,utc_hour));
CREATE TABLE IF NOT EXISTS pulse_cohorts (guild_id text REFERENCES guilds ON DELETE CASCADE,user_key text NOT NULL,joined_at timestamptz NOT NULL,left_at timestamptz,valid boolean NOT NULL DEFAULT true,PRIMARY KEY(guild_id,user_key,joined_at));
CREATE TABLE IF NOT EXISTS pulse_invite_state (guild_id text REFERENCES guilds ON DELETE CASCADE,code_key text NOT NULL,label text NOT NULL,uses integer NOT NULL,PRIMARY KEY(guild_id,code_key));
CREATE TABLE IF NOT EXISTS pulse_invite_daily (guild_id text REFERENCES guilds ON DELETE CASCADE,day date NOT NULL,code_key text NOT NULL,label text NOT NULL,joins integer NOT NULL DEFAULT 0,PRIMARY KEY(guild_id,day,code_key));
CREATE TABLE IF NOT EXISTS pulse_notifications (guild_id text REFERENCES guilds ON DELETE CASCADE,kind text NOT NULL,period text NOT NULL,created_at timestamptz DEFAULT now(),PRIMARY KEY(guild_id,kind,period));
CREATE TABLE IF NOT EXISTS pulse_ai_cache (guild_id text REFERENCES guilds ON DELETE CASCADE,cache_key text NOT NULL,result text NOT NULL,provider text NOT NULL,model text NOT NULL,created_at timestamptz DEFAULT now(),PRIMARY KEY(guild_id,cache_key));
CREATE TABLE IF NOT EXISTS pulse_ai_usage (scope text NOT NULL,day date NOT NULL,calls integer NOT NULL DEFAULT 0,PRIMARY KEY(scope,day));
CREATE INDEX IF NOT EXISTS pulse_cohort_range ON pulse_cohorts(guild_id,joined_at);
CREATE INDEX IF NOT EXISTS pulse_users_range ON pulse_users(guild_id,day);
CREATE INDEX IF NOT EXISTS pulse_daily_range ON pulse_daily(day,guild_id);
`);}
