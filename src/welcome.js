import {ChannelType,PermissionFlagsBits as P} from 'discord.js';
import {guildRow} from './db.js';
import {welcomePayload} from './welcome-core.js';

export async function sendWelcome(member){
  if(member.user?.bot)return false;
  const g=await guildRow(member.guild.id);
  if(!g?.welcome_enabled||!g.welcome_channel||!g.welcome_message)return false;
  const channel=await member.guild.channels.fetch(g.welcome_channel).catch(()=>null);
  const me=member.guild.members.me||await member.guild.members.fetchMe().catch(()=>null);
  if(!me||!channel||channel.guildId!==member.guild.id||channel.type!==ChannelType.GuildText||!channel.permissionsFor(me)?.has([P.ViewChannel,P.SendMessages]))return false;
  await channel.send(welcomePayload(g.welcome_message,member));
  return true;
}
