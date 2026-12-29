import {Client,Events,GatewayIntentBits,Partials} from 'discord.js';
import {config,required} from './config.js';
import {commands} from './commands.js';
import {init,q,pool,guildRow,award,sanctioned} from './db.js';
import {handle} from './handlers.js';
import {enqueue,forward,editRelay,deleteRelay} from './relay.js';
import {createHash} from 'node:crypto';

required('token','clientId','dbUrl');
await init();
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildMessages,GatewayIntentBits.MessageContent],partials:[Partials.Message,Partials.Channel]});
const log=(where,e)=>console.error(`${where}:`,e?.message||e);
const lastMessage=new Map();
function xpEligible(m){const normalized=m.content?.trim().toLowerCase().replace(/\s+/g,' ')||'';if(normalized.length<6)return false;const digest=createHash('sha256').update(normalized).digest('hex');const key=`${m.guildId}:${m.author.id}`;const old=lastMessage.get(key),now=Date.now();lastMessage.set(key,{digest,time:now});if(lastMessage.size>5000)for(const [k,v] of lastMessage)if(now-v.time>600000)lastMessage.delete(k);return !old||old.digest!==digest||now-old.time>600000;}

client.once(Events.ClientReady,async ready=>{
  console.log(`✦ Project Constellation online as ${ready.user.tag}`);
  try {
    if(ready.user.id!==config.clientId)throw new Error('DISCORD_CLIENT_ID does not match the bot token.');
    if(config.devGuild){const guild=await ready.guilds.fetch(config.devGuild);await guild.commands.set(commands);}else await ready.application.commands.set(commands);
    console.log(`Registered ${commands.length} ${config.devGuild?'development-guild':'global'} commands.`);
    for(const guild of ready.guilds.cache.values())await q('UPDATE guilds SET member_count=$2,icon=$3 WHERE guild_id=$1',[guild.id,guild.memberCount,guild.iconURL()]);
  }catch(e){log('Startup command registration/sync',e);}
});
client.on(Events.InteractionCreate,i=>handle(i).catch(e=>log('Interaction',e)));
client.on(Events.MessageCreate,message=>{
  if(!message.inGuild()||message.author.bot||message.webhookId||message.system)return;
  // Tracking and relay are independent opt-in features.
  (async()=>{const g=await guildRow(message.guildId);if(!g)return;if(g.tracking&&!await sanctioned(message.author.id,message.guildId))await award(message,xpEligible(message));})().catch(e=>log('Activity tracking',e));
  if(message.member)enqueue(async()=>{const g=await guildRow(message.guildId);if(g)await forward(client,message,g);});
});
client.on(Events.MessageUpdate,(_old,message)=>enqueue(()=>editRelay(client,message)));
client.on(Events.MessageDelete,message=>enqueue(()=>deleteRelay(client,message.id)));
client.on(Events.MessageBulkDelete,messages=>enqueue(async()=>{for(const id of messages.keys())await deleteRelay(client,id);}));
async function countMember(member,kind){const g=await guildRow(member.guild.id);if(!g)return;await q('UPDATE guilds SET member_count=$2 WHERE guild_id=$1',[member.guild.id,member.guild.memberCount]);if(g.tracking&&!member.user.bot)await q(`INSERT INTO activity_daily(guild_id,${kind}) VALUES($1,1) ON CONFLICT(guild_id,day) DO UPDATE SET ${kind}=activity_daily.${kind}+1`,[member.guild.id]);if(kind==='leaves')await q('DELETE FROM members WHERE guild_id=$1 AND user_id=$2',[member.guild.id,member.id]);}
client.on(Events.GuildMemberAdd,m=>countMember(m,'joins').catch(e=>log('Join',e)));
client.on(Events.GuildMemberRemove,m=>countMember(m,'leaves').catch(e=>log('Leave',e)));
client.on(Events.GuildUpdate,(_old,g)=>q('UPDATE guilds SET icon=$2,member_count=$3 WHERE guild_id=$1',[g.id,g.iconURL(),g.memberCount]).catch(e=>log('Guild update',e)));
client.on(Events.GuildDelete,g=>q('UPDATE guilds SET celestial_enabled=false,discovery=false WHERE guild_id=$1',[g.id]).catch(e=>log('Guild removal',e)));
client.on(Events.ChannelDelete,c=>q('UPDATE guilds SET celestial_enabled=false,celestial_channel=NULL WHERE celestial_channel=$1',[c.id]).catch(e=>log('Channel removal',e)));
client.on(Events.Error,e=>log('Discord error',e));
const shutdown=async()=>{client.destroy();await pool.end();process.exit(0);};
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
try{await client.login(config.token);}catch(e){log('Login',e);await pool.end();process.exitCode=1;}
