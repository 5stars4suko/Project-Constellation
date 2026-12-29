import {PermissionFlagsBits,ChannelType} from 'discord.js';
import {config} from './config.js';
import {q,one,guildRow,sanctioned,enabled} from './db.js';
import {clean,relayBody,plainMentions,elapsedCooldown} from './core.js';
const cooldowns=new Map();
const webhooks=new Map();
let queue=Promise.resolve();
export function enqueue(fn) {queue=queue.then(fn).catch(e=>console.error('Celestial task failed:',e.message));return queue;}
export function canRelay(message,guild) {return Boolean(guild?.celestial_enabled && guild.celestial_channel===message.channelId && !message.author?.bot && !message.webhookId && message.member && (message.member.permissions.has(PermissionFlagsBits.ManageGuild)|| (guild.staff_role && message.member.roles.cache.has(guild.staff_role))));}
export async function verifyChannel(guild,channel) {
  if(!channel || channel.type!==ChannelType.GuildText || channel.guildId!==guild.id) throw new Error('Select a text channel belonging to this server.');
  const me=guild.members.me || await guild.members.fetchMe();
  const required=[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ManageWebhooks,PermissionFlagsBits.ReadMessageHistory];
  if(!channel.permissionsFor(me)?.has(required))throw new Error('I need View Channel, Send Messages, Manage Webhooks and Read Message History in the Celestial channel.');
  return channel;
}
export async function getWebhook(client,channel) {
  await verifyChannel(channel.guild,channel);
  if(webhooks.has(channel.id))return webhooks.get(channel.id);
  const hooks=await channel.fetchWebhooks();
  const hook=hooks.find(w=>w.name==='Constellation Relay'&&w.owner?.id===client.user.id&&w.token) || await channel.createWebhook({name:'Constellation Relay',reason:'Opt-in Project Constellation Celestial Chat'});
  webhooks.set(channel.id,hook); return hook;
}
function expireHook(channelId){webhooks.delete(channelId);}
async function resolveReply(message) {
  if(!message.reference?.messageId)return null;
  const id=message.reference.messageId;
  const r=await one(`SELECT r.author_name,r.community_name FROM relays r LEFT JOIN relay_copies c ON c.source_id=r.message_id WHERE (r.message_id=$1 AND r.channel_id=$2) OR (c.message_id=$1 AND c.channel_id=$2) LIMIT 1`,[id,message.channelId]);
  return r?`${r.author_name} (${r.community_name})`:null;
}
function messageBody(message,replyTo){return relayBody({userTag:message.author.username,userId:message.author.id,content:message.content,attachments:[...message.attachments.values()],replyTo});}
async function withLimit(items,fn) {for(let i=0;i<items.length;i+=5)await Promise.allSettled(items.slice(i,i+5).map(fn));}
export async function forward(client,message,guild) {
  if(!canRelay(message,guild) || !await enabled() || await sanctioned(message.author.id,message.guildId))return;
  if(!message.content?.trim()&&!message.attachments.size)return;
  if(!elapsedCooldown(cooldowns,`${message.guildId}:${message.author.id}`,Date.now(),config.cooldown)){await message.react('⏳').catch(()=>{});return;}
  // The queue processes create/edit/delete in arrival order. Unique source IDs prevent duplicates.
  const r=await one('INSERT INTO relays(message_id,guild_id,channel_id,user_id,author_name,community_name) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING message_id',[message.id,message.guildId,message.channelId,message.author.id,message.author.username,guild.name]);
  if(!r)return;
  const reply=await resolveReply(message);
  const body=messageBody(message,reply);
  const {rows}=await q(`SELECT guild_id,celestial_channel FROM guilds g WHERE celestial_enabled=true AND celestial_channel IS NOT NULL AND guild_id<>$1 AND NOT EXISTS(SELECT 1 FROM sanctions s WHERE s.kind='guild' AND s.target_id=g.guild_id AND (s.until_at IS NULL OR s.until_at>now()))`,[message.guildId]);
  await withLimit(rows,async dest=>{
    try {
      const target=await client.channels.fetch(dest.celestial_channel);
      if(!target||target.guildId!==dest.guild_id)return;
      const webhook=await getWebhook(client,target);
      const copy=await webhook.send({username:`✦ ${clean(guild.name,70).replace(/discord/gi,'Dіscord').replace(/clyde/gi,'Clydе')||'Community'}`,avatarURL:guild.icon||undefined,content:body,allowedMentions:plainMentions,flags:4});
      try {await q('INSERT INTO relay_copies(source_id,guild_id,channel_id,message_id,webhook_id) VALUES($1,$2,$3,$4,$5)',[message.id,dest.guild_id,target.id,copy.id,webhook.id]);}
      catch(error){await webhook.deleteMessage(copy.id).catch(()=>{});throw error;}
    } catch(e){expireHook(dest.celestial_channel);console.error(`Relay delivery to ${dest.guild_id} failed:`,e.message);}
  });
}
async function copyHook(client,copy) {const c=await client.channels.fetch(copy.channel_id);if(!c||c.guildId!==copy.guild_id)return null;const hooks=await c.fetchWebhooks();return hooks.get(copy.webhook_id)||null;}
export async function editRelay(client,message){
  const source=await one('SELECT * FROM relays WHERE message_id=$1 AND deleted=false',[message.id]);
  if(!source)return;
  if(await sanctioned(source.user_id,source.guild_id)||!await enabled())return;
  if(message.partial)message=await message.fetch().catch(()=>null);
  if(!message||message.author?.id!==source.user_id)return;
  const body=messageBody(message,await resolveReply(message));
  const {rows}=await q('SELECT * FROM relay_copies WHERE source_id=$1',[source.message_id]);
  await withLimit(rows,async copy=>{try{const hook=await copyHook(client,copy);if(hook?.token)await hook.editMessage(copy.message_id,{content:body,allowedMentions:plainMentions,flags:4});}catch(e){console.error('Relay edit failed:',e.message);}});
}
export async function deleteRelay(client,id){
  const source=await one('UPDATE relays SET deleted=true WHERE message_id=$1 AND deleted=false RETURNING message_id',[id]);
  if(!source)return;
  const {rows}=await q('SELECT * FROM relay_copies WHERE source_id=$1',[id]);
  await withLimit(rows,async copy=>{try{const hook=await copyHook(client,copy);if(hook?.token)await hook.deleteMessage(copy.message_id);}catch(e){console.error('Relay delete failed:',e.message);}});
}
export async function reportRelay(guildId,messageId,reporter,reason) {
  const source=await one(`SELECT r.* FROM relays r LEFT JOIN relay_copies c ON c.source_id=r.message_id WHERE (r.message_id=$1 AND r.guild_id=$2) OR (c.message_id=$1 AND c.guild_id=$2) LIMIT 1`,[messageId,guildId]);
  if(!source)return null;
  const report=await one('INSERT INTO reports(source_id,reporter_id,reason) VALUES($1,$2,$3) ON CONFLICT(source_id,reporter_id) DO NOTHING RETURNING id',[source.message_id,reporter,reason]);
  return {source,report};
}
