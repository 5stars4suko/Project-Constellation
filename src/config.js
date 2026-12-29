import 'dotenv/config';
export const config = {
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.DISCORD_CLIENT_ID,
  dbUrl: process.env.DATABASE_URL,
  hubGuild: process.env.HUB_GUILD_ID || '',
  hubInvite: process.env.HUB_INVITE || '',
  developers: new Set((process.env.DEVELOPER_IDS || '').split(',').map(x=>x.trim()).filter(Boolean)),
  devGuild: process.env.DEV_GUILD_ID || '',
  ssl: process.env.DATABASE_SSL === 'true',
  cooldown: Math.max(1000, Math.min(30000, Number(process.env.RELAY_COOLDOWN_MS)||3000))
};
export function required(...keys) { for (const key of keys) if (!config[key]) throw new Error(`Missing required configuration: ${key}`); }
