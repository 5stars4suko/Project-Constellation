import {q} from './db.js';
export async function initNexus(){await q(`
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_language text NOT NULL DEFAULT 'Unspecified';
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_tags text[] NOT NULL DEFAULT '{}';
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_activity text NOT NULL DEFAULT 'unspecified';
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_recruiting boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_map boolean NOT NULL DEFAULT true;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_ai boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_hidden boolean NOT NULL DEFAULT false;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_promo_channel text;
ALTER TABLE guilds ADD COLUMN IF NOT EXISTS nexus_promo_filter text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS nexus_friend_notifications boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS nexus_listings (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,guild_id text REFERENCES guilds ON DELETE CASCADE,category text NOT NULL,title text NOT NULL,description text NOT NULL,requirements text NOT NULL DEFAULT '',instructions text NOT NULL DEFAULT '',creator text NOT NULL,created_at timestamptz DEFAULT now(),expires_at timestamptz NOT NULL,status text NOT NULL DEFAULT 'open');
CREATE TABLE IF NOT EXISTS nexus_chat_links (guild_id text REFERENCES guilds ON DELETE CASCADE,type text NOT NULL,scope text NOT NULL,channel_id text UNIQUE NOT NULL,staff_role text,senders text NOT NULL DEFAULT 'staff',active boolean NOT NULL DEFAULT true,created_at timestamptz DEFAULT now(),PRIMARY KEY(guild_id,type,scope));
CREATE TABLE IF NOT EXISTS nexus_relays (message_id text PRIMARY KEY,guild_id text NOT NULL,channel_id text NOT NULL,type text NOT NULL,scope text NOT NULL,user_id text NOT NULL,author_name text NOT NULL,community_name text NOT NULL,created_at timestamptz DEFAULT now(),deleted boolean DEFAULT false);
CREATE TABLE IF NOT EXISTS nexus_relay_copies (source_id text REFERENCES nexus_relays ON DELETE CASCADE,guild_id text NOT NULL,channel_id text NOT NULL,message_id text UNIQUE NOT NULL,webhook_id text NOT NULL,PRIMARY KEY(source_id,guild_id));
CREATE TABLE IF NOT EXISTS nexus_friend_invites (event_id bigint REFERENCES eclipse_events ON DELETE CASCADE,sender text NOT NULL,recipient text NOT NULL,created_at timestamptz DEFAULT now(),PRIMARY KEY(event_id,sender,recipient));
CREATE INDEX IF NOT EXISTS nexus_listings_open ON nexus_listings(status,expires_at,guild_id);
CREATE INDEX IF NOT EXISTS nexus_chat_scope ON nexus_chat_links(type,scope,active);
`);}
