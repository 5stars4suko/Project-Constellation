import {ChannelType,PermissionFlagsBits as P} from 'discord.js';
import {one,q} from './db.js';
import {plainMentions} from './core.js';
import {infoOverview,getInfoGuide,INFO_PREFIX} from './info-content.js';
const payload=clientId=>({...infoOverview(clientId),allowedMentions:plainMentions});
export async function postInfoPanel(client,channel,guildId){
  if(!channel||channel.type!==ChannelType.GuildText||channel.guildId!==guildId)throw new Error('Select a text channel in this server.');
  if(!channel.permissionsFor(channel.guild.members.me)?.has([P.ViewChannel,P.SendMessages,P.EmbedLinks,P.ReadMessageHistory]))throw new Error('I need View Channel, Send Messages, Embed Links and Read Message History in the information channel.');
  const key='info_panel:'+guildId+':'+channel.id,old=await one('SELECT value FROM settings WHERE key=$1',[key]);
  if(old){const message=await channel.messages.fetch(old.value).catch(e=>{if(e.code===10008)return null;throw e;});if(message?.author?.id===client.user.id){await message.edit(payload(client.user.id));return {id:message.id,updated:true};}}
  const message=await channel.send(payload(client.user.id));
  try{await q('INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=excluded.value',[key,message.id]);}catch(e){await message.delete().catch(()=>{});throw e;}
  return {id:message.id,updated:false};
}
export async function infoCommand(i,sub){
  if(sub==='view')return i.editReply(payload(i.client.user.id));
  if(sub!=='panel')throw new Error('Unknown information command.');
  if(!i.memberPermissions?.has(P.ManageGuild))throw new Error('Manage Server is required to publish the public panel.');
  const channel=i.options.getChannel('channel')||i.channel;
  const member=await i.guild.members.fetch(i.user.id);
  if(!channel?.permissionsFor(member)?.has(P.ViewChannel))throw new Error('Choose a channel you can access.');
  const result=await postInfoPanel(i.client,channel,i.guildId);
  return i.editReply({content:(result.updated?'Updated':'Published')+' the Project Constellation information panel in <#'+channel.id+'>. [Open panel](https://discord.com/channels/'+i.guildId+'/'+channel.id+'/'+result.id+')',allowedMentions:plainMentions});
}
export async function handleInfoButton(i){
  if(!i.isButton()||!i.customId.startsWith(INFO_PREFIX)||!i.inGuild())return false;
  const guide=getInfoGuide(i.customId.slice(INFO_PREFIX.length));
  await i.reply({...guide||{content:'This guide is unavailable.'},flags:64,allowedMentions:plainMentions});
  return true;
}
