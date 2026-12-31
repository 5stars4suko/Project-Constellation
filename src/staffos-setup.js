import {ChannelType,PermissionFlagsBits as P,PermissionsBitField} from 'discord.js';
import {ROLES,CATEGORIES,permissionPlan,SUMMARY} from './staffos-layout.js';
import {BRAND,plainMentions} from './core.js';
const running=new Set();
const reason='Confirmed StaffOS official server setup';
const bits=names=>names.map(name=>P[name]);
const rolePerms=definition=>new PermissionsBitField(bits(definition.permissions)).bitfield;
const isAdmin=i=>i.inGuild()&&i.memberPermissions?.has(P.Administrator);
const response=(i,content)=>i.editReply({content,allowedMentions:plainMentions});
const roleByName=(roles,name)=>roles.filter(r=>r.name===name);
function actualOverwrites(overwrites){return overwrites.map(o=>({id:o.id,allow:bits(o.allow),deny:bits(o.deny)}));}
function desiredType(ch,community){if(ch.kind==='forum'&&community)return ChannelType.GuildForum;if(ch.kind==='announcement'&&community)return ChannelType.GuildAnnouncement;return ChannelType.GuildText;}
function compatible(ch,spec){return ch.type===ChannelType.GuildText||spec.kind==='forum'&&ch.type===ChannelType.GuildForum||spec.kind==='announcement'&&ch.type===ChannelType.GuildAnnouncement;}
async function preflight(guild,me){
 const roles=[...(await guild.roles.fetch()).values()],channels=[...(await guild.channels.fetch()).values()].filter(Boolean),foundRoles=new Map(),foundCats=new Map(),foundChannels=new Map();
 for(const def of ROLES){
  const matches=roleByName(roles,def.name);
  if(matches.length>1)throw new Error('Multiple roles named '+def.name+'. Rename duplicates before setup.');
  if(!matches.length)continue;
  const r=matches[0];
  if(r.managed||r.id===guild.id||me.roles.highest.comparePositionTo(r)<=0)throw new Error('Move the bot role above '+def.name+' or rename the unmanageable role.');
  // Never turn an existing ordinary role into a full-access role.
  if(def.permissions.includes('Administrator')&&!r.permissions.has(P.Administrator,false))throw new Error('Existing '+def.name+' role is not Administrator. Rename it first to avoid automatically elevating its members.');
  foundRoles.set(def.name,r);
 }
 for(const cat of CATEGORIES){
  const copies=channels.filter(ch=>ch.type===ChannelType.GuildCategory&&ch.name===cat.name);
  if(copies.length>1)throw new Error('Duplicate category '+cat.name+'. Rename one before setup.');
  const existing=copies[0];if(!existing)continue;
  foundCats.set(cat.name,existing);
  const children=channels.filter(ch=>ch.parentId===existing.id);
  const extras=children.filter(ch=>!cat.channels.some(spec=>spec.name===ch.name));
  if(extras.length)throw new Error('Category '+cat.name+' contains unrelated channels. Rename the category before setup so they are not affected.');
  for(const spec of cat.channels){
   const matches=children.filter(ch=>ch.name===spec.name);
   if(matches.length>1)throw new Error('Duplicate #'+spec.name+' in '+cat.name+'. Rename one first.');
   if(matches.length&&!compatible(matches[0],spec))throw new Error('Unexpected channel type for #'+spec.name+'. Rename that channel before setup.');
   if(matches.length)foundChannels.set(spec.name,matches[0]);
  }
 }
 return {foundRoles,foundCats,foundChannels};
}
export async function staffosSetup(i){
 if(!isAdmin(i))throw new Error('Administrator permission is required for StaffOS server setup.');
 if(process.env.STAFFOS_SETUP_GUILD_ID&&i.guildId!==process.env.STAFFOS_SETUP_GUILD_ID)throw new Error('StaffOS setup is restricted to the configured server.');
 if(!i.options.getBoolean('confirm'))return i.editReply({embeds:[{title:'StaffOS | Official server setup',color:BRAND,description:'Create four categories, 15 channels and seven roles. No channels will be deleted. This command changes permissions on matching template channels and roles. Existing unrelated channels are untouched.\n\n'+SUMMARY,fields:[{name:'Role order',value:ROLES.map(r=>r.name).join(' > ')},{name:'Permissions',value:'Founder and Administrator: full access. Moderator: moderation only. Support Team: support and staff channels. Server Owner: owner discussion. Member and StaffOS User: public channels.'},{name:'Run the setup',value:'Use /staffos setup confirm:True. Give Project Constellation Administrator temporarily and move its role above all template roles.'}]}],allowedMentions:plainMentions});
 const guild=i.guild;
 if(running.has(guild.id))throw new Error('StaffOS setup is already running.');
 running.add(guild.id);
 const receipt={newRoles:0,existingRoles:0,newCategories:0,existingCategories:0,newChannels:0,existingChannels:0};
 let stage='preflight';
 try{
  const me=guild.members.me||await guild.members.fetchMe();
  if(!me.permissions.has(P.Administrator))throw new Error('Give Project Constellation Administrator temporarily, then retry.');
  if(me.roles.highest.id===guild.id)throw new Error('The bot needs a role above the StaffOS roles.');
  const planned=await preflight(guild,me),ids={everyone:guild.id,bot:me.id},roles=[];
  stage='roles';
  // Create roles lowest first, then enforce the relative hierarchy.
  for(const def of [...ROLES].reverse()){
   let role=planned.foundRoles.get(def.name);
   const settings={name:def.name,color:def.color,permissions:rolePerms(def),hoist:def.hoist,mentionable:false,reason};
   if(role){role=await role.edit(settings);receipt.existingRoles++;}
   else{role=await guild.roles.create(settings);receipt.newRoles++;}
   ids[def.name]=role.id;roles.push(role);
  }
  await guild.roles.setPositions(roles.map((role,j)=>({role:role.id,position:j+1})));
  await guild.roles.fetch();
  const refreshed=roles.map(r=>guild.roles.cache.get(r.id));
  if(refreshed.some((r,j)=>!r||j>0&&r.comparePositionTo(refreshed[j-1])<=0)||refreshed.some(r=>me.roles.highest.comparePositionTo(r)<=0))throw new Error('Role hierarchy could not be verified. Move the bot above all seven template roles and rerun.');
  for(const def of ROLES){const r=guild.roles.cache.get(ids[def.name]);if(!r||r.permissions.bitfield!==rolePerms(def))throw new Error('Role permission verification failed for '+def.name+'.');}
  const founder=guild.roles.cache.get(ids.Founder);
  let founderAssigned=false;
  try{const owner=await guild.fetchOwner();if(!owner.roles.cache.has(founder.id))await owner.roles.add(founder,reason);founderAssigned=true;}catch(e){console.error('StaffOS Founder assignment:',e.code||e.message);}

  // The bot role itself is never reordered or changed; unrelated roles and channels stay intact.
  const community=guild.features.includes('COMMUNITY');
  for(const categorySpec of CATEGORIES){
   stage='category '+categorySpec.name;
   const categoryOW=actualOverwrites(permissionPlan(categorySpec.access,ids));
   let category=planned.foundCats.get(categorySpec.name);
   if(!category){category=await guild.channels.create({name:categorySpec.name,type:ChannelType.GuildCategory,permissionOverwrites:categoryOW,reason});receipt.newCategories++;}
   else{
    // Lock all existing private child channels before changing the category; no unrelated children permitted.
    for(const child of categorySpec.channels.filter(c=>['owners','staff','development'].includes(c.access))){const ch=planned.foundChannels.get(child.name);if(ch)await ch.permissionOverwrites.set(actualOverwrites(permissionPlan(child.access,ids)),reason);}
    await category.permissionOverwrites.set(categoryOW,reason);receipt.existingCategories++;
   }
   for(const spec of categorySpec.channels){
    stage='#'+spec.name;
    const desired=actualOverwrites(permissionPlan(spec.access,ids));
    let channel=planned.foundChannels.get(spec.name);
    if(channel){await channel.permissionOverwrites.set(desired,reason);if(channel.topic!==spec.topic)await channel.edit({topic:spec.topic,reason});receipt.existingChannels++;}
    else{channel=await guild.channels.create({name:spec.name,type:desiredType(spec,community),parent:category.id,topic:spec.topic,permissionOverwrites:desired,reason});receipt.newChannels++;}
    // Confirm the effective permission sets for @everyone and the role-based access plan.
    const refreshedChannel=await guild.channels.fetch(channel.id,{force:true});
    const observed=refreshedChannel.permissionOverwrites.cache;
    if(observed.size!==desired.length||desired.some(o=>{const actual=observed.get(o.id);return !actual||actual.allow.bitfield!==new PermissionsBitField(o.allow).bitfield||actual.deny.bitfield!==new PermissionsBitField(o.deny).bitfield;}))throw new Error('Permission overwrites did not match the StaffOS template.');
   }
  }
  return i.editReply({embeds:[{title:'StaffOS server is ready',color:BRAND,description:'All template channel permissions were written and verified. '+(founderAssigned?'The server owner received Founder.':'Assign Founder to the server owner manually; automatic assignment was not permitted.')+' No other members were automatically assigned roles.',fields:[{name:'Roles',value:receipt.newRoles+' created | '+receipt.existingRoles+' reused',inline:true},{name:'Categories',value:receipt.newCategories+' created | '+receipt.existingCategories+' reused',inline:true},{name:'Channels',value:receipt.newChannels+' created | '+receipt.existingChannels+' reused',inline:true},{name:'Support channels',value:community?'Forums and announcements are available. Existing compatible text channels were retained.':'Created text channels instead of forums and announcement channels because Community is disabled.'},{name:'Next steps',value:'Add your StaffOS bot, publish its invite in #get-staffos, add your official rules, and assign staff roles manually. You may remove Project Constellation or its temporary Administrator permission now.'}]}],allowedMentions:plainMentions});
 }catch(error){
  console.error('StaffOS template setup:',stage,error.code||error.message);
  return response(i,'Stopped during '+stage+': '+(error.code?'Discord rejected the operation; check the bot role hierarchy and permissions.':error.message)+' Existing progress was preserved ('+receipt.newRoles+' roles, '+receipt.newCategories+' categories, '+receipt.newChannels+' channels created). Correct the issue and rerun /staffos setup confirm:True.');
 }finally{running.delete(guild.id);}
}
