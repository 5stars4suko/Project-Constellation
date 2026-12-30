import {Client,Events,GatewayIntentBits,Partials} from 'discord.js';
import {config,required} from './config.js';
import {commands} from './commands.js';
import {init,q,pool,guildRow,award,sanctioned} from './db.js';
import {handle} from './handlers.js';
import {sendWelcome} from './welcome.js';
import {enqueue,forward,editRelay,deleteRelay} from './relay.js';
import {createHash} from 'node:crypto';
import {initRival} from './rival-db.js';
import {rivalTick,recordMember,recordWarMessage,recordVoice} from './rivalry.js';
import {initEclipse} from './eclipse-db.js';
import {eclipseTick} from './eclipse.js';
import {initPulse} from './pulse-db.js';
import {pulseMessage,pulseVoice,pulseMember,queueInvite} from './pulse-data.js';
import {pulseTick} from './pulse.js';
import {initNexus} from './nexus-db.js';
import {initDashboard} from './dashboard.js';
import {startNexusWeb} from './nexus-web.js';
import {nexusQueue,forwardNexus,editNexus,deleteNexus} from './nexus-chat.js';

required('token','clientId','dbUrl');
await init();
await initRival();
await initEclipse();
await initPulse();
await initNexus();
await initDashboard();
await q("UPDATE wars SET status='review',outcome_reason='Bot restarted during war initialization; review and void if no snapshot was recorded.' WHERE status='starting'");

const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildMessages,GatewayIntentBits.MessageContent,GatewayIntentBits.GuildVoiceStates,GatewayIntentBits.GuildInvites],partials:[Partials.Message,Partials.Channel]});
const nexusWeb=startNexusWeb(client);
const log=(where,e)=>console.error(`${where}:`,e?.message||e);
const lastMessage=new Map();
function xpEligible(m){const normalized=m.content?.trim().toLowerCase().replace(/\s+/g,' ')||'';if(normalized.length<6)return false;const digest=createHash('sha256').update(normalized).digest('hex');const key=`${m.guildId}:${m.author.id}`;const old=lastMessage.get(key),now=Date.now();lastMessage.set(key,{digest,time:now});if(lastMessage.size>5000)for(const [k,v] of lastMessage)if(now-v.time>600000)lastMessage.delete(k);return !old||old.digest!==digest||now-old.time>600000;}

client.once(Events.ClientReady,async ready=>{
  console.log(`✦ Project Constellation online as ${ready.user.tag}`);
  try {
    if(ready.user.id!==config.clientId)throw new Error('DISCORD_CLIENT_ID does not match the bot token.');
    if(config.devGuild){const guild=await ready.guilds.fetch(config.devGuild);await guild.commands.set(commands);}else await ready.application.commands.set(commands);
    console.log(`Registered ${commands.length} ${config.devGuild?'development-guild':'global'} commands.`);
    for(const guild of ready.guilds.cache.values()){await q('UPDATE guilds SET member_count=$2,icon=$3 WHERE guild_id=$1',[guild.id,guild.memberCount,guild.iconURL()]);queueInvite(guild,false).catch(e=>log('Pulse invite baseline',e));}
  }catch(e){log('Startup command registration/sync',e);}
  eclipseTick(client).then(()=>rivalTick(client)).catch(e=>log('Network scheduler',e));
  pulseTick(client).catch(e=>log('Pulse scheduler',e));
});
client.on(Events.InteractionCreate,i=>handle(i).catch(e=>log('Interaction',e)));
client.on(Events.MessageCreate,message=>{
  if(!message.inGuild()||message.author.bot||message.webhookId||message.system)return;
  // Tracking and relay are independent opt-in features.
  (async()=>{const g=await guildRow(message.guildId);if(!g)return;if(g.tracking&&!await sanctioned(message.author.id,message.guildId)){await Promise.allSettled([award(message,xpEligible(message)),pulseMessage(message)]).then(results=>{for(const r of results)if(r.status==='rejected')log('Activity tracking',r.reason);});}})().catch(e=>log('Activity tracking',e));
  if(message.member)enqueue(async()=>{const g=await guildRow(message.guildId);if(g)await forward(client,message,g);});
  if(message.member)nexusQueue(()=>forwardNexus(client,message));
  recordWarMessage(message).catch(e=>log('War activity',e));
});
client.on(Events.MessageUpdate,(_old,message)=>{enqueue(()=>editRelay(client,message));nexusQueue(()=>editNexus(client,message));});
client.on(Events.MessageDelete,message=>{enqueue(()=>deleteRelay(client,message.id));nexusQueue(()=>deleteNexus(client,message.id));});
client.on(Events.MessageBulkDelete,messages=>{enqueue(async()=>{for(const id of messages.keys())await deleteRelay(client,id);});nexusQueue(async()=>{for(const id of messages.keys())await deleteNexus(client,id);});});
async function countMember(member,kind){const g=await guildRow(member.guild.id);if(!g)return;await q('UPDATE guilds SET member_count=$2 WHERE guild_id=$1',[member.guild.id,member.guild.memberCount]);if(g.tracking&&!member.user.bot)await q(`INSERT INTO activity_daily(guild_id,${kind}) VALUES($1,1) ON CONFLICT(guild_id,day) DO UPDATE SET ${kind}=activity_daily.${kind}+1`,[member.guild.id]);if(kind==='leaves')await q('DELETE FROM members WHERE guild_id=$1 AND user_id=$2',[member.guild.id,member.id]);}
client.on(Events.GuildMemberAdd,m=>{sendWelcome(m).catch(e=>log('Welcome message',e));countMember(m,'joins').catch(e=>log('Join',e));recordMember(m,true).catch(e=>log('War join',e));pulseMember(m,true).catch(e=>log('Pulse join',e));});
client.on(Events.GuildMemberRemove,m=>{countMember(m,'leaves').catch(e=>log('Leave',e));recordMember(m,false).catch(e=>log('War leave',e));pulseMember(m,false).catch(e=>log('Pulse leave',e));});
for(const event of [Events.InviteCreate,Events.InviteDelete])client.on(event,invite=>{const guild=client.guilds.cache.get(invite.guild?.id);if(guild)queueInvite(guild,false).catch(e=>log('Pulse invite update',e));});
client.on(Events.GuildUpdate,(_old,g)=>q('UPDATE guilds SET icon=$2,member_count=$3 WHERE guild_id=$1',[g.id,g.iconURL(),g.memberCount]).catch(e=>log('Guild update',e)));
client.on(Events.GuildDelete,g=>q('UPDATE nexus_chat_links SET active=false WHERE guild_id=$1',[g.id]).catch(e=>log('Nexus guild removal',e))); 
client.on(Events.GuildDelete,g=>q('UPDATE guilds SET celestial_enabled=false,discovery=false,welcome_enabled=false WHERE guild_id=$1',[g.id]).catch(e=>log('Guild removal',e)));
client.on(Events.ChannelDelete,c=>q('UPDATE nexus_chat_links SET active=false WHERE channel_id=$1',[c.id]).catch(e=>log('Nexus channel removal',e)));
client.on(Events.ChannelDelete,c=>q('UPDATE guilds SET nexus_promo_channel=NULL WHERE nexus_promo_channel=$1',[c.id]).catch(e=>log('Nexus promo channel removal',e)));
client.on(Events.ChannelDelete,c=>q('UPDATE guilds SET celestial_enabled=false,celestial_channel=NULL WHERE celestial_channel=$1',[c.id]).catch(e=>log('Channel removal',e)));
client.on(Events.ChannelDelete,c=>q('UPDATE guilds SET welcome_enabled=false,welcome_channel=NULL WHERE welcome_channel=$1',[c.id]).catch(e=>log('Welcome channel removal',e)));
client.on(Events.Error,e=>log('Discord error',e));
let schedulerBusy=false;
const warTimer=setInterval(async()=>{if(!client.isReady()||schedulerBusy)return;schedulerBusy=true;try{await eclipseTick(client);await rivalTick(client);}catch(e){log('Network scheduler',e);}finally{schedulerBusy=false;}},15000);
let voiceBusy=false;const voiceTimer=setInterval(async()=>{if(!client.isReady()||voiceBusy)return;voiceBusy=true;try{await recordVoice(client);}catch(e){log('Voice scoring',e);}finally{voiceBusy=false;}},60000);
let pulseBusy=false;const pulseTimer=setInterval(async()=>{if(!client.isReady()||pulseBusy)return;pulseBusy=true;try{await pulseVoice(client);await pulseTick(client);}catch(e){log('Pulse sampling',e);}finally{pulseBusy=false;}},60000);
const shutdown=async()=>{clearInterval(warTimer);clearInterval(voiceTimer);clearInterval(pulseTimer);nexusWeb?.close();client.destroy();await pool.end();process.exit(0);};
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
try{await client.login(config.token);}catch(e){log('Login',e);nexusWeb?.close();await pool.end();process.exitCode=1;}



