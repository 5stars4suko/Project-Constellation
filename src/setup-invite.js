import {validInvite} from './core.js';

// Discord permission bitfields and channel type, kept dependency-free for testing.
const ViewChannel=1024n,CreateInstantInvite=1n,GuildText=0;
const valid=v=>typeof v==='string'&&v.length>0&&validInvite(v);
const restricted=/(^|[-_\s])(staff|admin|moderation|mod|logs?|private|tickets?|applications?|celestial|alliance|rivalry|recruitment|support)([-_\s]|$)/i;
const welcome=/(^|[-_\s])(welcome|rules|start|getting-started|arrivals|entrance|lobby)([-_\s]|$)/i;
const general=/(^|[-_\s])(general|chat|main)([-_\s]|$)/i;
export const publicDiscovery=({visibility='public',discovery=true,nexus_hidden=false}={})=>visibility==='public'&&discovery===true&&!nexus_hidden;

export function inviteCandidates(guild,channels,preferredId=null,excludedIds=[]){
  const everyone=guild.roles?.everyone,me=guild.members?.me;
  if(!everyone||!me)return [];
  const excluded=new Set(excludedIds.filter(Boolean));
  const eligible=c=>c&&c.guildId===guild.id&&c.type===GuildText&&!c.nsfw&&!excluded.has(c.id)&&!restricted.test(c.name||'')&&typeof c.createInvite==='function'&&c.permissionsFor(everyone)?.has(ViewChannel)&&c.permissionsFor(me)?.has([ViewChannel,CreateInstantInvite]);
  const priority=c=>welcome.test(c.name||'')?0:c.id===guild.systemChannelId?1:general.test(c.name||'')?2:c.id===preferredId?3:4;
  return Array.from(channels||[]).filter(eligible).sort((a,b)=>priority(a)-priority(b)||(a.rawPosition??a.position??0)-(b.rawPosition??b.position??0)||String(a.id).localeCompare(String(b.id)));
}

// Preserve an explicit custom or previously stored invite, unless it was definitively
// revoked/deleted or the administrator requested a refresh. Never auto-publish private servers.
export async function resolveSetupInvite(guild,prior={},values={},options={}){
  const {refresh=false,preferredId=null,excludedIds=[]}=options;
  const current=valid(prior?.invite)?prior.invite:null;
  if(valid(values.invite))return {invite:values.invite,status:'custom'};
  if(!publicDiscovery({...prior,...values}))return {invite:current,status:'private'};
  let revoked=false;
  if(current&&!refresh){
    if(typeof guild.client?.fetchInvite==='function'){
      try{await guild.client.fetchInvite(current);}
      catch(err){if(Number(err?.code)===10006)revoked=true;}
    }
    if(!revoked)return {invite:current,status:'reused'};
  }
  let channels;
  try{channels=await guild.channels.fetch();}
  catch{channels=guild.channels.cache;}
  const candidates=inviteCandidates(guild,channels?.values(),preferredId,excludedIds);
  for(const channel of candidates.slice(0,5)){
    try{
      const invite=await channel.createInvite({maxAge:0,maxUses:0,temporary:false,unique:refresh||revoked,reason:'Project Constellation public community setup'});
      if(valid(invite?.url))return {invite:invite.url,status:'created',channelId:channel.id};
    }catch(err){
      // Try another eligible channel for channel-specific access/race errors only.
      if(![10003,50001,50013].includes(Number(err?.code)))break;
    }
  }
  return {invite:revoked?null:current,status:'unavailable'};
}
