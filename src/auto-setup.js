import {randomBytes} from 'node:crypto';
import {ChannelType,PermissionFlagsBits as P} from 'discord.js';
import {BRAND,plainMentions,safe} from './core.js';
import {guildRow,q} from './db.js';
import {planLayout} from './auto-layout.js';
export const AUTO_PREFIX='constellation:auto:';
const TTL=15*60*1000;
const button=(id,action,label,style)=>({type:2,style,label,custom_id:AUTO_PREFIX+id+':'+action});

export function createAutoSetup(wizard){
  const sessions=new Map(),busyGuilds=new Set();
  const prune=()=>{for(const [id,s] of sessions)if(!s.busy&&s.expires<Date.now())sessions.delete(id);};
  const admin=i=>i.inGuild()&&i.memberPermissions?.has(P.ManageGuild);
  const denied=(i,msg)=>i.reply({content:msg,flags:64,allowedMentions:plainMentions});
  function panel(s,error=''){
    const existing=s.plan.items.filter(x=>x.channelId),missing=s.plan.items.filter(x=>!x.channelId);
    const fields=[];
    if(error)fields.push({name:'Action needed',value:safe(error).slice(0,1024)});
    fields.push({name:'Reuse existing channels',value:existing.map(x=>x.label+' — <#'+x.channelId+'>').join('\n')||'No suitable existing channels found.'});
    fields.push({name:'Create missing channels',value:missing.map(x=>x.label+' — #'+safe(x.name)+(x.private?' (private)':'')).join('\n')||'All suggested channels already exist.'});
    if(missing.length)fields.push({name:'Category',value:safe(s.plan.categoryName)+(s.plan.categoryId?' (reuse existing category)':' (new category)')});
    return {content:'',embeds:[{title:'AutoSetup | Review suggested layout',description:'I matched existing channel names and inferred the server’s visual naming style. Existing channels will not be moved or renamed. Approve creation of missing channels, or continue using only what exists. You will review all settings before they are saved. New public channels are read-only by default; private Pulse reports are visible only to the initiating administrator, the bot and server administrators.',color:BRAND,fields,footer:{text:'No channels are created until you confirm.'}}],components:[{type:1,components:[button(s.id,'create',missing.length?'Create missing & continue':'Continue to setup',3),...(missing.length?[button(s.id,'existing','Use existing only',2)]:[]),button(s.id,'cancel','Cancel',4)]}],allowedMentions:plainMentions};
  }
  async function start(i){
    if(!admin(i))throw new Error('You need Manage Server to use AutoSetup.');
    prune();if(busyGuilds.has(i.guildId))throw new Error('AutoSetup is already creating channels. Try again shortly.');
    for(const [id,s] of sessions)if(s.guildId===i.guildId&&s.owner===i.user.id&&!s.busy)sessions.delete(id);
    if(sessions.size>=250)throw new Error('AutoSetup is busy. Try again shortly.');
    const guild=i.guild,prior=await guildRow(i.guildId),channels=[...(await guild.channels.fetch()).values()].filter(Boolean),actor=await guild.members.fetch(i.user.id),me=guild.members.me||await guild.members.fetchMe(),everyone=guild.roles.everyone;
    const {rows:relayRows}=await q('SELECT channel_id FROM nexus_chat_links WHERE guild_id=$1 AND active',[guild.id]);
    const relays=new Set(relayRows.map(r=>r.channel_id));
    const eligible=(c,t)=>{
      if(c.nsfw||relays.has(c.id)||t.key!=='celestialChannel'&&prior?.celestial_channel===c.id)return false;
      const required=t.key==='celestialChannel'?[P.ViewChannel,P.SendMessages,P.ManageWebhooks,P.ReadMessageHistory]:t.key==='welcomeChannel'?[P.ViewChannel,P.SendMessages]:[P.ViewChannel,P.SendMessages,P.EmbedLinks];
      if(!c.permissionsFor(actor)?.has(P.ViewChannel)||!c.permissionsFor(me)?.has(required))return false;
      const publicChannel=!!c.permissionsFor(everyone)?.has(P.ViewChannel);
      if(t.private)return !publicChannel;
      // Existing confirmed configurations may intentionally use a private channel.
      return publicChannel||prior?.[t.column]===c.id||t.key==='celestialChannel';
    };
    const plan=planLayout(channels,prior,eligible),s={id:randomBytes(9).toString('hex'),guildId:i.guildId,owner:i.user.id,plan,prior,expires:Date.now()+TTL,busy:false};
    sessions.set(s.id,s);return i.editReply(panel(s));
  }
  async function handle(i){
    if(!i.customId?.startsWith(AUTO_PREFIX))return false;
    prune();const [id,action]=i.customId.slice(AUTO_PREFIX.length).split(':'),s=sessions.get(id);
    if(!admin(i)||!s||s.guildId!==i.guildId||s.owner!==i.user.id){await denied(i,'This AutoSetup panel has expired or belongs to another administrator. Run /autosetup again.');return true;}
    if(s.busy||busyGuilds.has(s.guildId)){await denied(i,'AutoSetup is already in progress.');return true;}
    if(action==='cancel'){sessions.delete(id);await i.update({content:'AutoSetup cancelled. Nothing was created or saved.',embeds:[],components:[],allowedMentions:plainMentions});return true;}
    if(!['create','existing'].includes(action)){await denied(i,'Use the AutoSetup controls.');return true;}
    const guild=i.guild,me=guild.members.me,missing=s.plan.items.filter(x=>!x.channelId);
    if(action==='create'&&missing.length&&!me?.permissions.has(P.ManageChannels)){await i.update(panel(s,'Give the bot Manage Channels or select Use existing only.'));return true;}
    s.busy=true;busyGuilds.add(s.guildId);let created=0,failed=0,createdCelestialId=null;
    try{
      await i.deferUpdate();
      // Re-check the plan after confirmation, never move or rename a live channel.
      let category=s.plan.categoryId?await guild.channels.fetch(s.plan.categoryId).catch(()=>null):null;
      if(category?.type!==ChannelType.GuildCategory)category=null;
      if(action==='create'&&missing.length){
        if(!category){try{category=await guild.channels.create({name:s.plan.categoryName,type:ChannelType.GuildCategory,reason:'Confirmed Project Constellation AutoSetup'});}catch(err){console.error('AutoSetup category:',err.code||err.message);failed=missing.length;}}
        if(category)for(const item of missing){
          try{
            const creator=i.user.id,permissionOverwrites=item.private?[{id:guild.id,deny:[P.ViewChannel]},{id:me.id,allow:[P.ViewChannel,P.SendMessages,P.EmbedLinks,P.ReadMessageHistory]},{id:creator,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory]}]:[{id:guild.id,allow:[P.ViewChannel,P.ReadMessageHistory],deny:[P.SendMessages]},{id:me.id,allow:[P.ViewChannel,P.SendMessages,P.EmbedLinks,P.ReadMessageHistory,...(item.key==='celestialChannel'?[P.ManageWebhooks]:[])]},{id:creator,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory]}];
            const ch=await guild.channels.create({name:item.name,type:ChannelType.GuildText,parent:category.id,permissionOverwrites,reason:'Confirmed Project Constellation AutoSetup'});
            item.channelId=ch.id;created++;if(item.key==='celestialChannel')createdCelestialId=ch.id;
          }catch(err){failed++;console.error('AutoSetup channel:',item.key,err.code||err.message);}
        }
      }
      const draft={};
      for(const item of s.plan.items){
        if(!item.channelId)continue;
        // A channel may have been removed while the confirmation panel was open.
        const c=await guild.channels.fetch(item.channelId).catch(()=>null);
        if(c?.type===ChannelType.GuildText&&c.guildId===guild.id)draft[item.key]=c.id;
      }
      if(draft.celestialChannel){draft.mode='existing';}
      if(draft.welcomeChannel&&s.prior?.welcome_enabled!==false)draft.welcome=true;
      // New servers get a welcome message draft, existing disabled settings remain disabled.
      if(draft.welcomeChannel&&!s.prior)draft.welcome=true;
      sessions.delete(id);
      const reuse=s.plan.items.filter(x=>x.channelId).length-created;
      await wizard.start(i,{draft,autoCreatedCelestialId:createdCelestialId,notice:'AutoSetup: '+reuse+' existing channel(s), '+created+' new channel(s). '+(failed?failed+' could not be created. Select other channels or configure them later. ':'')+'Review the suggested settings; Finish setup saves them.'});
    }catch(err){
      console.error('AutoSetup:',err.code||err.message);
      sessions.delete(id);
      if(i.deferred||i.replied)await i.editReply({content:'AutoSetup could not finish. '+created+' channel(s) may have been created. Run /autosetup again to rescan; existing channels will not be moved.',embeds:[],components:[],allowedMentions:plainMentions});
      else await denied(i,'AutoSetup could not start. Try again.');
    }finally{s.busy=false;busyGuilds.delete(s.guildId);}
    return true;
  }
  return {start,handle};
}
