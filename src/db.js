import {DEFAULT_WELCOME} from './welcome-core.js';
import pg from 'pg';
import {config} from './config.js';
export const pool = new pg.Pool({connectionString:config.dbUrl, ...(config.ssl?{ssl:{rejectUnauthorized:true}}:{}),max:10,connectionTimeoutMillis:10000});
pool.on('error',err=>console.error('Database pool error:',err.message));
export const q = (sql,args=[])=>pool.query(sql,args);
export const one = async (sql,args=[]) => (await q(sql,args)).rows[0] || null;
export async function init() {
  await q(`
  CREATE TABLE IF NOT EXISTS guilds (
    guild_id text PRIMARY KEY, network_id bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
    name text NOT NULL, description text NOT NULL DEFAULT '', category text NOT NULL DEFAULT 'Other',
    icon text, invite text, visibility text NOT NULL DEFAULT 'public', discovery boolean NOT NULL DEFAULT true,
    tracking boolean NOT NULL DEFAULT false, xp bigint NOT NULL DEFAULT 0, member_count integer NOT NULL DEFAULT 0,
    celestial_channel text UNIQUE, staff_role text, celestial_enabled boolean NOT NULL DEFAULT false,
    announcement_channel text, event_channel text, promo_channel text, logs_channel text,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
  );
  ALTER TABLE guilds ADD COLUMN IF NOT EXISTS welcome_enabled boolean NOT NULL DEFAULT false;
  ALTER TABLE guilds ADD COLUMN IF NOT EXISTS welcome_channel text;
  ALTER TABLE guilds ADD COLUMN IF NOT EXISTS welcome_message text NOT NULL DEFAULT 'Welcome {member} to **{server}**! You are member #{member_count}.';
  CREATE TABLE IF NOT EXISTS profiles (
    user_id text PRIMARY KEY, username text NOT NULL, bio text NOT NULL DEFAULT '', visibility text NOT NULL DEFAULT 'public',
    xp bigint NOT NULL DEFAULT 0, last_xp timestamptz, created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS members (guild_id text REFERENCES guilds ON DELETE CASCADE, user_id text REFERENCES profiles ON DELETE CASCADE, last_seen timestamptz DEFAULT now(), PRIMARY KEY(guild_id,user_id));
  CREATE TABLE IF NOT EXISTS friendships (requester text NOT NULL, recipient text NOT NULL, accepted boolean NOT NULL DEFAULT false, created_at timestamptz DEFAULT now(), PRIMARY KEY(requester,recipient), CHECK(requester<>recipient));
  CREATE UNIQUE INDEX IF NOT EXISTS unique_friend_pair ON friendships (LEAST(requester,recipient), GREATEST(requester,recipient));
  CREATE TABLE IF NOT EXISTS sanctions (kind text NOT NULL, target_id text NOT NULL, reason text NOT NULL, until_at timestamptz, actor text NOT NULL, PRIMARY KEY(kind,target_id));
  CREATE TABLE IF NOT EXISTS relays (message_id text PRIMARY KEY, guild_id text NOT NULL, channel_id text NOT NULL, user_id text NOT NULL, author_name text NOT NULL, community_name text NOT NULL, created_at timestamptz DEFAULT now(), deleted boolean NOT NULL DEFAULT false);
  CREATE TABLE IF NOT EXISTS relay_copies (source_id text REFERENCES relays ON DELETE CASCADE, guild_id text NOT NULL, channel_id text NOT NULL, message_id text UNIQUE NOT NULL, webhook_id text NOT NULL, PRIMARY KEY(source_id,guild_id));
  CREATE TABLE IF NOT EXISTS reports (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, source_id text NOT NULL, reporter_id text NOT NULL, reason text NOT NULL, created_at timestamptz DEFAULT now(), status text DEFAULT 'open', UNIQUE(source_id,reporter_id));
  CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY,value text NOT NULL);
  CREATE TABLE IF NOT EXISTS activity_daily (guild_id text REFERENCES guilds ON DELETE CASCADE, day date NOT NULL DEFAULT CURRENT_DATE, messages bigint DEFAULT 0, joins integer DEFAULT 0, leaves integer DEFAULT 0, PRIMARY KEY(guild_id,day));
  CREATE TABLE IF NOT EXISTS promotions (guild_id text PRIMARY KEY REFERENCES guilds ON DELETE CASCADE, last_sent timestamptz DEFAULT now());
  CREATE INDEX IF NOT EXISTS relays_created_idx ON relays(created_at);
  `);
}
export const guildRow=id=>one('SELECT * FROM guilds WHERE guild_id=$1',[id]);
export async function profile(user) {return one('INSERT INTO profiles(user_id,username) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET username=excluded.username RETURNING *',[user.id,user.username]);}
export async function registerGuild(guild, values={}) {
  const prior=await guildRow(guild.id);
  const d={name:guild.name,description:'',category:'Other',icon:guild.iconURL(),invite:null,visibility:'public',discovery:true,tracking:false,celestial_channel:null,staff_role:null,celestial_enabled:false,announcement_channel:null,event_channel:null,promo_channel:null,logs_channel:null,nexus_map:true,pulse_ai:false,eclipse_enabled:false,welcome_enabled:false,welcome_channel:null,welcome_message:DEFAULT_WELCOME,rival_channel:null,nexus_promo_channel:null,pulse_report_channel:null,...prior,...values};
  return one(`INSERT INTO guilds(guild_id,name,description,category,icon,invite,visibility,discovery,tracking,member_count,celestial_channel,staff_role,celestial_enabled,announcement_channel,event_channel,promo_channel,logs_channel,nexus_map,pulse_ai,eclipse_enabled,welcome_enabled,welcome_channel,welcome_message,rival_channel,nexus_promo_channel,pulse_report_channel) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26) ON CONFLICT(guild_id) DO UPDATE SET name=excluded.name,description=excluded.description,category=excluded.category,icon=excluded.icon,invite=excluded.invite,visibility=excluded.visibility,discovery=excluded.discovery,tracking=excluded.tracking,member_count=excluded.member_count,celestial_channel=excluded.celestial_channel,staff_role=excluded.staff_role,celestial_enabled=excluded.celestial_enabled,announcement_channel=excluded.announcement_channel,event_channel=excluded.event_channel,promo_channel=excluded.promo_channel,logs_channel=excluded.logs_channel,nexus_map=excluded.nexus_map,pulse_ai=excluded.pulse_ai,eclipse_enabled=excluded.eclipse_enabled,welcome_enabled=excluded.welcome_enabled,welcome_channel=excluded.welcome_channel,welcome_message=excluded.welcome_message,rival_channel=excluded.rival_channel,nexus_promo_channel=excluded.nexus_promo_channel,pulse_report_channel=excluded.pulse_report_channel,updated_at=now() RETURNING *`,[guild.id,d.name,d.description,d.category,guild.iconURL(),d.invite,d.visibility,d.discovery,d.tracking,guild.memberCount,d.celestial_channel,d.staff_role,d.celestial_enabled,d.announcement_channel,d.event_channel,d.promo_channel,d.logs_channel,d.nexus_map,d.pulse_ai,d.eclipse_enabled,d.welcome_enabled,d.welcome_channel,d.welcome_message,d.rival_channel,d.nexus_promo_channel,d.pulse_report_channel]);
}
export const sanctioned=async(user,guild)=>Boolean(await one(`SELECT 1 FROM sanctions WHERE ((kind='user' AND target_id=$1) OR (kind='guild' AND target_id=$2)) AND (until_at IS NULL OR until_at>now())`,[user,guild]));
export const enabled=async()=>!(await one("SELECT 1 FROM settings WHERE key='maintenance' AND value='true'"));
export async function award(message,eligible=true) {
  const p=await profile(message.author);
  await q('INSERT INTO members(guild_id,user_id) VALUES($1,$2) ON CONFLICT(guild_id,user_id) DO UPDATE SET last_seen=now()',[message.guildId,p.user_id]);
  if(eligible)await q(`WITH boost AS (SELECT CASE WHEN EXISTS(SELECT 1 FROM eclipse_events e JOIN guilds g ON g.guild_id=$2 WHERE e.kind='supernova' AND e.status='active' AND e.ends_at>now() AND e.guild_id IS NULL AND g.eclipse_enabled AND g.visibility='public') THEN 10 ELSE 5 END AS amount), earned AS (UPDATE profiles SET xp=xp+(SELECT amount FROM boost),last_xp=now() WHERE user_id=$1 AND (last_xp IS NULL OR last_xp < now()-interval '60 seconds') RETURNING user_id) UPDATE guilds SET xp=xp+(SELECT amount FROM boost) WHERE guild_id=$2 AND EXISTS(SELECT 1 FROM earned)`,[p.user_id,message.guildId]);
  await q('INSERT INTO activity_daily(guild_id,messages) VALUES($1,1) ON CONFLICT(guild_id,day) DO UPDATE SET messages=activity_daily.messages+1',[message.guildId]);
}
