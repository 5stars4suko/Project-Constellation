import {staffosSetup} from './staffos-setup.js';
import {ChannelType,PermissionFlagsBits,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle} from 'discord.js';
import {config} from './config.js';
import {BRAND,clean,safe,plainMentions,level,titleFor,validInvite,snowflake,publicProfile} from './core.js';
import {q,one,guildRow,profile,registerGuild,sanctioned,enabled} from './db.js';
import {verifyChannel,getWebhook,reportRelay} from './relay.js';
import {rivalCommand} from './rivalry.js';
import {rank,season,softReset} from './rival-core.js';
import {eclipseCommand} from './eclipse.js';
import {ITEMS} from './eclipse-core.js';
import {pulseCommand} from './pulse.js';
import {nexusCommand,distributePromotion} from './nexus.js';
import {oauthConfig} from './dashboard-core.js';
import {resolveSetupInvite} from './setup-invite.js';
import {createSetupWizard,SETUP_PREFIX} from './setup-wizard.js';
import {validateWelcomeTemplate} from './welcome-core.js';
import {createAutoSetup,AUTO_PREFIX} from './auto-setup.js';
import {infoCommand,postInfoPanel,handleInfoButton} from './info.js';
const P=PermissionFlagsBits;
const reply=(i,value)=>i.editReply(typeof value==='string'?{content:value,allowedMentions:plainMentions}:{...value,allowedMentions:plainMentions});
const embed=(title,description)=>{const e=new EmbedBuilder().setColor(BRAND).setTitle(title).setFooter({text:'✦ PROJECT CONSTELLATION · Alpha'});if(description)e.setDescription(description);return e;};
const idText=id=>id?`<#${id}>`:'Not set';
const admin=i=>{if(!i.memberPermissions?.has(P.ManageGuild))throw new Error('You need the Manage Server permission.');};
const developer=i=>{if(!config.developers.has(i.user.id))throw new Error('This command is reserved for authorized Constellation developers.');};
const registered=async i=>{const g=await guildRow(i.guildId);if(!g)throw new Error('This server is not registered. Ask an administrator to run /setup.');return g;};
const setting=(i,key,method='getString')=>i.options[method](key);
const textChannel=async(guild,name,parent=null,overwrites=null)=>{
  const found=guild.channels.cache.find(c=>c.type===ChannelType.GuildText&&c.name===name&&(parent?c.parentId===parent.id:true));
  if(found)return found;
  return guild.channels.create({name,type:ChannelType.GuildText,...(parent?{parent:parent.id}:{}),...(overwrites?{permissionOverwrites:overwrites}:{})});
};
function overwrites(guild,role,readonly=false){
  return [{id:guild.id,allow:[P.ViewChannel,P.ReadMessageHistory],deny:[P.SendMessages,P.CreatePublicThreads,P.CreatePrivateThreads,P.SendMessagesInThreads]}, {id:guild.members.me.id,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory,P.ManageWebhooks,P.ManageMessages]},...(role&&!readonly?[{id:role.id,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory]}]:[])];
}
async function connect(i,mode,provided,role){
  if(mode==='disabled')return {celestial_enabled:false};
  let channel;
  const prior=await guildRow(i.guildId);
  if(role?.id===i.guildId||role?.managed)throw new Error('Choose a normal staff role, not @everyone or an integration role.');
  if(mode==='existing'){if(!provided)throw new Error('Choose the existing channel.');channel=provided;}
  else if(mode==='create'){
    if(!i.guild.members.me.permissions.has(P.ManageChannels))throw new Error('I need Manage Channels to create Celestial Chat.');
    if(prior?.celestial_channel)channel=await i.guild.channels.fetch(prior.celestial_channel).catch(()=>null);
    if(!channel)channel=await i.guild.channels.create({name:'celestial-chat',type:ChannelType.GuildText,topic:'Connected to Project Constellation. Authorized staff messages are shared with participating servers and the official hub.',permissionOverwrites:overwrites(i.guild,role)});
  }
  if(await one('SELECT 1 FROM nexus_chat_links WHERE channel_id=$1 AND active',[channel.id]))throw new Error('Choose a different channel from Nexus Chat.');
  await verifyChannel(i.guild,channel);await getWebhook(i.client,channel);
  return {celestial_channel:channel.id,staff_role:role?.id||prior?.staff_role||null,celestial_enabled:true};
}
function configEmbed(g){return embed('✦ Community configuration',`**${safe(g.name)}** · CON-${g.network_id}\n${safe(g.description)||'No description'}`).addFields(
  {name:'Category',value:g.category,inline:true},{name:'Visibility',value:g.visibility,inline:true},{name:'Discovery',value:g.discovery?'Enabled':'Disabled',inline:true},
  {name:'Activity tracking',value:g.tracking?'Enabled':'Disabled',inline:true},{name:'Celestial Chat',value:g.celestial_enabled?idText(g.celestial_channel):'Disconnected',inline:true},{name:'Authorized staff',value:g.staff_role?`<@&${g.staff_role}> and Manage Server`:'Manage Server only',inline:true},
  {name:'Announcement channel',value:idText(g.announcement_channel),inline:true},{name:'Event channel',value:idText(g.event_channel),inline:true},{name:'Community invite',value:g.invite||'Not configured',inline:false},{name:'Welcome',value:g.welcome_enabled?idText(g.welcome_channel):'Disabled',inline:true});}
async function persistSetup(i,prior,values,{mode=null,role=null,channel=null,refresh=false,clearStaff=false}={}){
  if(mode)Object.assign(values,await connect(i,mode,channel,role));
  if(clearStaff&&['create','existing'].includes(mode))values.staff_role=null;
  const autoInvite=await resolveSetupInvite(i.guild,prior||{},values,{refresh,preferredId:i.channelId,excludedIds:[prior?.celestial_channel,values.celestial_channel]});
  values.invite=autoInvite.invite;
  const inviteNote=autoInvite.status==='created'?'\nPermanent community invite created in <#'+autoInvite.channelId+'>. It will be used for promotion, discovery and the star map.':autoInvite.status==='custom'?'\nCustom community invite saved.':autoInvite.status==='reused'?'\nExisting community invite retained.':autoInvite.status==='unavailable'?'\nCould not automatically create an invite. Give me Create Invite permission in a public text channel and run /setup again'+(autoInvite.invite?' (your previous invite was kept).':'.'):'\nAutomatic invite creation skipped because the community is not publicly listed.';
  const g=await registerGuild(i.guild,values);if(mode==='create'||mode==='existing'){const c=await i.guild.channels.fetch(g.celestial_channel).catch(()=>null);if(c)await c.send({content:'✦ **Celestial Chat is connected.** Messages from authorized staff here are forwarded to other participating servers and the official hub, with your username and Discord ID. Do not post private information.',allowedMentions:plainMentions}).catch(()=>{});}return {embeds:[configEmbed(g)],content:(g.celestial_enabled?'Registered. Authorized staff messages in Celestial Chat are now shared across the network.':'Registered. Use /celestial setup whenever you are ready to connect.')+inviteNote,components:[]};
}
async function setup(i){
  admin(i); if(!i.options.data.length)return setupWizard.start(i); const values={},prior=await guildRow(i.guildId);
  for(const key of ['name','description','category','invite','visibility']){const value=setting(i,key);if(value!==null)values[key]=clean(value,key==='description'?400:key==='invite'?200:80);}
  if(values.name==='')throw new Error('Community name cannot be empty.');
  if(values.invite!==undefined&&!validInvite(values.invite))throw new Error('Use a valid https://discord.gg/… or https://discord.com/invite/… link.');
  for(const key of ['discovery','tracking']){const v=setting(i,key,'getBoolean');if(v!==null)values[key]=v;}
  for(const [name,col] of [['announcements','announcement_channel'],['events','event_channel']]){const c=setting(i,name,'getChannel');if(c)values[col]=c.id;}
  const mode=setting(i,'celestial'),role=setting(i,'staff_role','getRole');
  if(role&&(role.id===i.guildId||role.managed))throw new Error('Select a regular staff role.');
  if(role)values.staff_role=role.id;
  return reply(i,await persistSetup(i,prior,values,{mode,role,channel:setting(i,'channel','getChannel'),refresh:setting(i,'refresh_invite','getBoolean')===true}));
}

const setupWizard=createSetupWizard({load:guildRow,save:saveWizard});
const autoSetup=createAutoSetup(setupWizard);
async function saveWizard(i,session,prior){
  admin(i);
  const d=session.draft,guild=i.guild,me=guild.members.me||await guild.members.fetchMe(),actor=await guild.members.fetch(i.user.id);
  const resolveChannel=async(id,label,permissions)=>{
    if(!id)return null;
    const channel=await guild.channels.fetch(id).catch(()=>null);
    if(!channel||channel.guildId!==guild.id||channel.type!==ChannelType.GuildText||!channel.permissionsFor(actor)?.has(P.ViewChannel)||!channel.permissionsFor(me)?.has(permissions))throw new Error('Choose an accessible '+label+' text channel with the required bot permissions.');
    return channel;
  };
  const values={name:d.name,description:d.description,category:d.category,visibility:d.visibility==='private'?'private':'public',discovery:d.visibility==='public',nexus_map:d.map,tracking:d.tracking,pulse_ai:d.ai&&d.tracking,eclipse_enabled:d.eclipse,announcement_channel:d.announcements,event_channel:d.events,welcome_enabled:d.welcome,welcome_channel:d.welcomeChannel,welcome_message:validateWelcomeTemplate(d.welcomeMessage),rival_channel:d.rival,nexus_promo_channel:d.promotions,pulse_report_channel:d.reports};
  if(d.customInvite&&d.visibility==='public')values.invite=d.customInvite;
  if(d.announcements&&d.announcements!==prior?.announcement_channel)await resolveChannel(d.announcements,'announcement',[P.ViewChannel,P.SendMessages,P.EmbedLinks]);
  if(d.events&&d.events!==prior?.event_channel)await resolveChannel(d.events,'event announcement',[P.ViewChannel,P.SendMessages,P.EmbedLinks]);
  if(d.rival&&d.rival!==prior?.rival_channel)await resolveChannel(d.rival,'Rival announcement',[P.ViewChannel,P.SendMessages,P.EmbedLinks]);
  if(d.promotions){const promo=await resolveChannel(d.promotions,'Nexus promotion',[P.ViewChannel,P.SendMessages,P.EmbedLinks]);if(d.promotions===d.celestialChannel&&d.mode!=='disabled'||await one('SELECT 1 FROM nexus_chat_links WHERE channel_id=$1 AND active',[promo.id]))throw new Error('Use a dedicated Nexus promotion channel, not a relay channel.');}
  if(d.reports){const reports=await resolveChannel(d.reports,'Pulse report',[P.ViewChannel,P.SendMessages,P.EmbedLinks]);if(reports.permissionsFor(guild.roles.everyone)?.has(P.ViewChannel))throw new Error('Pulse reports must use a private channel hidden from @everyone.');}
  if(d.welcome){if(!d.welcomeChannel)throw new Error('Select a welcome channel.');await resolveChannel(d.welcomeChannel,'welcome',[P.ViewChannel,P.SendMessages]);}
  let role=null,channel=null;
  const mode=d.mode==='keep'?null:d.mode;
  if(mode==='create'||mode==='existing'){
    if(d.staffRole){role=await guild.roles.fetch(d.staffRole).catch(()=>null);if(!role||role.id===guild.id||role.managed)throw new Error('Select a regular staff role, or choose Managers only.');}
    if(mode==='existing'){channel=await resolveChannel(d.celestialChannel,'Celestial Chat',[P.ViewChannel,P.SendMessages,P.ManageWebhooks,P.ReadMessageHistory]);if(!channel)throw new Error('Select a Celestial Chat channel.');if(role&&session.autoCreatedCelestialId===channel.id&&!channel.permissionsFor(role)?.has([P.ViewChannel,P.SendMessages,P.ReadMessageHistory])){try{await channel.permissionOverwrites.edit(role,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true},{reason:'Approved AutoSetup staff role'});}catch{throw new Error('Allow the chosen staff role to view, send and read messages in the new Celestial channel, or grant the bot Manage Roles, then retry.');}}}
  }
  const receipt=await persistSetup(i,prior,values,{mode,role,channel,refresh:d.refreshInvite,clearStaff:!d.staffRole});
  receipt.content='Setup complete! '+receipt.content+'\nWelcome messages: '+(d.welcome?'Enabled in <#'+d.welcomeChannel+'>.':'Disabled.')+'\nUse /setup again to make changes or /dashboard to manage your community.';
  return receipt;
}
async function hubSetup(i){
  admin(i);if(!config.hubGuild||i.guildId!==config.hubGuild)throw new Error('This is only available in the configured official hub.');
  if(i.guild.ownerId!==i.user.id&&!config.developers.has(i.user.id))throw new Error('Only the hub owner or a configured developer can set up the hub.');
  if(!i.guild.members.me.permissions.has(P.ManageChannels))throw new Error('The bot requires Manage Channels for hub setup.');
  const role=setting(i,'staff_role','getRole');if(role?.id===i.guildId||role?.managed)throw new Error('Choose a normal staff role.');
  const category=async name=>i.guild.channels.cache.find(c=>c.type===ChannelType.GuildCategory&&c.name===name)||i.guild.channels.create({name,type:ChannelType.GuildCategory});
  const info=await category('✦ INFORMATION'),community=await category('✦ COMMUNITY'),support=await category('✦ SUPPORT');
  for(const name of ['welcome','rules','announcements','get-the-bot'])await textChannel(i.guild,name,info,overwrites(i.guild,null,true));
  await textChannel(i.guild,'general',community);
  let celestial=setting(i,'celestial','getChannel');
  if(!celestial)celestial=await textChannel(i.guild,'celestial-chat',community,overwrites(i.guild,role));
  const promotion=setting(i,'promotion','getChannel')||await textChannel(i.guild,'server-promotion',community,overwrites(i.guild,null,true));
  const rivalries=await textChannel(i.guild,'rivalries',community,overwrites(i.guild,null,true));
  const cosmicEvents=await textChannel(i.guild,'cosmic-events',community,overwrites(i.guild,null,true));
  if(!i.guild.channels.cache.some(c=>c.type===ChannelType.GuildVoice&&c.name==='General VC'))await i.guild.channels.create({name:'General VC',type:ChannelType.GuildVoice,parent:community.id});
  for(const name of ['help','bug-reports','suggestions'])await textChannel(i.guild,name,support);
  const previous=await guildRow(i.guildId);
  let logs=setting(i,'logs','getChannel')||(previous?.logs_channel?await i.guild.channels.fetch(previous.logs_channel).catch(()=>null):null);
  if(!logs){logs=await i.guild.channels.create({name:'constellation-mod-logs',type:ChannelType.GuildText,permissionOverwrites:[{id:i.guildId,deny:[P.ViewChannel]},{id:i.guild.members.me.id,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory]}]});}
  if(logs.permissionsFor(i.guild.roles.everyone)?.has(P.ViewChannel))throw new Error('The moderation log channel must be private (hidden from @everyone).');
  if(await one('SELECT 1 FROM nexus_chat_links WHERE channel_id=$1 AND active',[celestial.id]))throw new Error('Choose a different channel from Nexus Chat.');
  await verifyChannel(i.guild,celestial);await getWebhook(i.client,celestial);
  const g=await registerGuild(i.guild,{celestial_channel:celestial.id,celestial_enabled:true,staff_role:role?.id||previous?.staff_role||null,promo_channel:promotion.id,logs_channel:logs.id,name:i.guild.name});
  await q('UPDATE guilds SET rival_channel=$2,event_channel=coalesce(event_channel,$3) WHERE guild_id=$1',[i.guildId,rivalries.id,cosmicEvents.id]);
  if(!previous?.celestial_enabled)await celestial.send({content:'✦ **Official Celestial Chat:** This channel receives cross-server messages. Authorized staff posts here are shared with the network.',allowedMentions:plainMentions}).catch(()=>{});
  const getBot=i.guild.channels.cache.find(c=>c.name==='get-the-bot'&&c.parentId===info.id);
  let infoStatus='Use /info panel to publish the information guide.';
  if(getBot?.isTextBased()){try{await postInfoPanel(i.client,getBot,i.guildId);infoStatus='Information panel: '+idText(getBot.id);}catch(e){console.error('Hub information panel:',e.message);}}
  await reply(i,{embeds:[configEmbed(g)],content:`Official hub ready. Promotion: ${idText(promotion.id)} · Private reports: ${idText(logs.id)}
${infoStatus}`});
}
async function showProfile(i,u){
  if(u.bot)throw new Error('Bots do not have profiles.');
  const p=await profile(u);if(!publicProfile(p,i.user.id))throw new Error('This profile is private.');
  const count=await one('SELECT count(*)::int AS n FROM members WHERE user_id=$1',[u.id]);
  const friends=await one('SELECT count(*)::int AS n FROM friendships WHERE accepted=true AND (requester=$1 OR recipient=$1)',[u.id]);
  const collection=await one('SELECT count(*)::int n FROM eclipse_inventory WHERE user_id=$1',[u.id]);const e=embed(`✦ ${u.username}`,safe(p.bio)||'A new star in the network.').setThumbnail(u.displayAvatarURL()).addFields({name:'Level',value:String(level(p.xp)),inline:true},{name:'XP',value:String(p.xp),inline:true},{name:'Title',value:ITEMS[p.eclipse_title]?.label||titleFor(p.xp),inline:true},{name:'Active communities',value:String(count.n),inline:true},{name:'Friends',value:String(friends.n),inline:true},{name:'Collection',value:String(collection.n),inline:true},{name:'Constellation',value:ITEMS[p.eclipse_constellation]?.label||'None equipped',inline:true});
  await reply(i,{embeds:[e]});
}
async function friends(i,sub){
  const myself=i.user.id;await profile(i.user);
  if(sub==='list'){const {rows}=await q(`SELECT f.*,p.username FROM friendships f LEFT JOIN profiles p ON p.user_id=CASE WHEN f.requester=$1 THEN f.recipient ELSE f.requester END WHERE f.requester=$1 OR f.recipient=$1 ORDER BY accepted DESC,created_at DESC LIMIT 30`,[myself]);return reply(i,{embeds:[embed('✦ Global friends',rows.map(r=>`${r.accepted?'✓':r.recipient===myself?'Incoming':'Outgoing'} · ${safe(r.username||'User')} (${r.requester===myself?r.recipient:r.requester})`).join('\n')||'No friends or pending requests.')]});}
  const u=setting(i,'member','getUser');if(u.bot||u.id===myself)throw new Error('Choose another human member.');await profile(u);
  if(sub==='request'){const v=await one('INSERT INTO friendships(requester,recipient) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING requester',[myself,u.id]);return reply(i,v?'Friend request sent. They can accept using `/friends accept`.':'A friendship or request already exists.');}
  if(sub==='accept'){const v=await one('UPDATE friendships SET accepted=true WHERE requester=$1 AND recipient=$2 AND accepted=false RETURNING requester',[u.id,myself]);return reply(i,v?'Friend request accepted.':'No incoming request from that user.');}
  await q('DELETE FROM friendships WHERE (requester=$1 AND recipient=$2) OR (requester=$2 AND recipient=$1)',[myself,u.id]);return reply(i,'Friendship or request removed.');
}
async function stats(i){const s=await one(`SELECT (SELECT count(*) FROM guilds) AS guilds,(SELECT count(*) FROM guilds WHERE celestial_enabled) AS celestial,(SELECT count(*) FROM profiles) AS users,(SELECT count(*) FROM relays) AS relays,(SELECT count(*) FROM reports WHERE status='open') AS reports,(SELECT count(*) FROM wars WHERE status IN ('active','settling','lobby')) AS wars,(SELECT count(*) FROM alliances) AS alliances,(SELECT count(*) FROM eclipse_events WHERE status='active') AS events`);return reply(i,{embeds:[embed('✦ Network statistics','Project Constellation v0.6.6 Alpha').addFields(...Object.entries(s).map(([name,value])=>({name,value:String(value),inline:true})))]});}
async function dev(i,sub){developer(i);if(sub==='stats')return stats(i);
  if(sub==='maintenance'){const on=setting(i,'enabled','getBoolean');await q("INSERT INTO settings(key,value) VALUES('maintenance',$1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[String(on)]);return reply(i,`Maintenance ${on?'enabled':'disabled'}.`);}
  if(sub==='suspend'||sub==='unsuspend'){const kind=setting(i,'kind'),id=setting(i,'id');if(!snowflake(id))throw new Error('Invalid Discord ID.');if(sub==='unsuspend'){await q('DELETE FROM sanctions WHERE kind=$1 AND target_id=$2',[kind,id]);return reply(i,'Suspension removed.');}const hours=setting(i,'hours','getInteger');await q('INSERT INTO sanctions(kind,target_id,reason,until_at,actor) VALUES($1,$2,$3,$4,$5) ON CONFLICT(kind,target_id) DO UPDATE SET reason=excluded.reason,until_at=excluded.until_at,actor=excluded.actor',[kind,id,setting(i,'reason'),hours?new Date(Date.now()+hours*3600000):null,i.user.id]);return reply(i,'Network suspension applied.');}
  if(sub==='reports'){const {rows}=await q("SELECT * FROM reports WHERE status='open' ORDER BY id DESC LIMIT 10");return reply(i,{embeds:[embed('Open reports',rows.map(r=>`#${r.id} · Message ${r.source_id}\n${safe(clean(r.reason,120))}`).join('\n')||'No open reports.')]});}
  if(sub==='resolve'){const id=setting(i,'id');if(!/^\d{1,18}$/.test(id))throw new Error('Invalid report ID.');await q("UPDATE reports SET status='resolved' WHERE id=$1",[id]);return reply(i,'Report marked resolved.');}
  if(sub==='xp'){const u=setting(i,'member','getUser');if(u.bot)throw new Error('Bots do not have XP.');await profile(u);const p=await one('UPDATE profiles SET xp=greatest(0,xp+$2) WHERE user_id=$1 RETURNING xp',[u.id,setting(i,'amount','getInteger')]);return reply(i,`New XP total: ${p.xp}`);}
}
async function promote(i){admin(i);const g=await registered(i);if(!await enabled()||await sanctioned(i.user.id,i.guildId))throw new Error('Promotion is currently unavailable.');if(g.visibility!=='public'||!g.discovery||g.nexus_hidden||!g.invite)throw new Error('Enable public discovery and run /setup to automatically create your community invite first.');const hub=await guildRow(config.hubGuild);if(!hub?.promo_channel)throw new Error('The official promotion channel has not been configured.');const ch=await i.client.channels.fetch(hub.promo_channel);if(!ch?.isTextBased()||ch.guildId!==config.hubGuild)throw new Error('Official promotion channel is unavailable.');
  const claim=await one(`INSERT INTO promotions(guild_id) VALUES($1) ON CONFLICT(guild_id) DO UPDATE SET last_sent=now() WHERE promotions.last_sent<now()-interval '24 hours' RETURNING guild_id`,[g.guild_id]);if(!claim)throw new Error('This community can promote once every 24 hours.');
  try{const e=embed(safe(g.name),safe(g.description)||'A community in the Constellation network.').addFields({name:'Category',value:g.category,inline:true},{name:'Members',value:String(g.member_count),inline:true},{name:'Invite',value:g.invite});if(g.icon)e.setThumbnail(g.icon);await ch.send({embeds:[e],allowedMentions:plainMentions});const count=await distributePromotion(i.client,g,e).catch(()=>0);return reply(i,'Your community was promoted in the official hub and '+count+' opt-in promotion feeds!');}catch(e){await q('DELETE FROM promotions WHERE guild_id=$1',[g.guild_id]);throw e;}return reply(i,'Your community was promoted in the official hub!');}
export async function handle(i){
  if(i.customId?.startsWith(SETUP_PREFIX)){await setupWizard.handle(i);return;}
  if(i.customId?.startsWith(AUTO_PREFIX)){await autoSetup.handle(i);return;}
  if(i.isButton()){await handleInfoButton(i);return;}
  if(!i.isChatInputCommand()||!i.inGuild())return;
  await i.deferReply({flags:64});
  try {
    const cmd=i.commandName,sub=i.options.getSubcommand(false);
    if(cmd==='staffos')return await staffosSetup(i);
    if(['rival','alliance','waradmin'].includes(cmd))return await rivalCommand(i);
    if(['eclipse','eclipseadmin','quest','collection'].includes(cmd))return await eclipseCommand(i);
    if(['pulse','pulseadmin'].includes(cmd))return await pulseCommand(i);
    if(cmd==='dashboard'){const cfg=oauthConfig(process.env);if(!cfg.enabled)return await reply(i,'Dashboard login is not configured. Ask the bot owner to configure the Discord client secret and HTTPS domain.');return await reply(i,{embeds:[embed('Project Constellation Dashboard','Manage your community, view Pulse analytics and Nexus connections.')],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Open dashboard').setURL(cfg.origin+'/dashboard'))]});}
    if(cmd==='info')return await infoCommand(i,sub);
    if(cmd==='setup')return await setup(i);
    if(cmd==='autosetup')return await autoSetup.start(i);
    if(cmd==='settings'){admin(i);return await reply(i,{embeds:[configEmbed(await registered(i))]});}
    if(cmd==='profile'){if(sub==='view')return await showProfile(i,setting(i,'member','getUser')||i.user);await profile(i.user);await q('UPDATE profiles SET bio=$2 WHERE user_id=$1',[i.user.id,setting(i,'bio')]);return await reply(i,'Profile updated.');}
    if(cmd==='privacy'){await profile(i.user);await q('UPDATE profiles SET visibility=$2 WHERE user_id=$1',[i.user.id,setting(i,'visibility')]);return await reply(i,'Profile privacy updated.');}
    if(['network','recruitment','networkadmin'].includes(cmd)||cmd==='friends'&&['leaderboard','communities','notifications','invite'].includes(sub))return await nexusCommand(i);
    if(cmd==='friends')return await friends(i,sub);
    if(cmd==='community'){const g=await registered(i);const rp=softReset(g.rival_rp,g.rival_season,season());const e=embed(`✦ ${safe(g.name)}`,safe(g.description)||'A community in the Constellation network.').addFields({name:'Constellation ID',value:`CON-${g.network_id}`,inline:true},{name:'Members',value:String(g.member_count),inline:true},{name:'Community XP',value:String(g.xp),inline:true},{name:'Level',value:String(level(g.xp)),inline:true},{name:'Category',value:g.category,inline:true},{name:'Competitive rank',value:`${rank(rp)} · ${rp} RP`,inline:true});if(g.icon)e.setThumbnail(g.icon);return await reply(i,{embeds:[e]});}
    if(cmd==='leaderboard'){const type=setting(i,'type')||'communities';const {rows}=type==='users'?await q("SELECT username AS name,xp FROM profiles WHERE visibility='public' ORDER BY xp DESC LIMIT 10"):await q("SELECT name,xp FROM guilds WHERE visibility='public' AND discovery=true AND NOT nexus_hidden ORDER BY xp DESC LIMIT 10");return await reply(i,{embeds:[embed(`✦ ${type} leaderboard`,rows.map((r,n)=>`**${n+1}.** ${safe(r.name)} — ${r.xp} XP`).join('\n')||'No entries yet.')]});}
    if(cmd==='discover'){const category=setting(i,'category');const {rows}=await q("SELECT * FROM guilds WHERE visibility='public' AND discovery=true AND NOT nexus_hidden AND ($1::text IS NULL OR category=$1) ORDER BY xp DESC LIMIT 10",[category]);return await reply(i,{embeds:[embed('✦ Discover communities',rows.map(r=>`**${safe(r.name)}** · ${r.category} · ${r.member_count} members\n${safe(clean(r.description,90))}${r.invite?` · ${r.invite}`:''}`).join('\n\n').slice(0,3900)||'No communities found.')]});}
    if(cmd==='hub'){if(sub==='setup')return await hubSetup(i);return await reply(i,config.hubInvite||'The official invite has not been configured.');}
    if(cmd==='promote')return await promote(i);
    if(cmd==='botinfo')return await stats(i);
    if(cmd==='dev')return await dev(i,sub);
    if(cmd==='help')return await reply(i,{embeds:[embed('✦ Project Constellation','**Setup:** `/info view`, `/setup`, `/autosetup`, `/settings`, `/hub`\n**Celestial Chat:** `/celestial setup`, `/celestial status`, `/celestial report`\n**Network:** `/community`, `/discover`, `/promote`, `/leaderboard`\n**Personal:** `/profile`, `/privacy`, `/friends`, `/collection`\n**Rivalry:** `/rival challenge`, `/rival inbox`, `/rival status`, `/rival season`, `/rival leaderboard`\n**Alliances:** `/alliance create`, `/alliance invite`, `/alliance info`\n**Eclipse:** `/eclipse list`, `/eclipse join`, `/eclipse challenge`, `/eclipse play`, `/quest list`\n**Pulse:** `/pulse overview`, `/pulse settings`, `/pulse ai overview`, `/pulse report`\n**Developer:** `/waradmin`, `/eclipseadmin`, `/pulseadmin`\n**Web:** /dashboard\n**Nexus:** /network map, /network discover, /network recommend, /network settings, /network chat, /recruitment list')]});
    if(cmd==='celestial'){
      if(sub==='setup'){admin(i);const values=await connect(i,setting(i,'mode'),setting(i,'channel','getChannel'),setting(i,'staff_role','getRole'));const g=await registerGuild(i.guild,values);const c=await i.guild.channels.fetch(g.celestial_channel);await c.send({content:'✦ **Celestial Chat is connected.** Authorized staff posts are forwarded throughout the network with username and Discord ID. Do not post private information.',allowedMentions:plainMentions}).catch(()=>{});return await reply(i,{embeds:[configEmbed(g)],content:'Connected. Only allowed staff roles and members with Manage Server can relay messages. Existing channel permissions were not changed.'});}
      if(sub==='disconnect'){admin(i);await registered(i);await q('UPDATE guilds SET celestial_enabled=false WHERE guild_id=$1',[i.guildId]);return await reply(i,'Celestial Chat disconnected. Your local channel and historical messages remain.');}
      if(sub==='settings'){admin(i);return await reply(i,{embeds:[configEmbed(await registered(i))]});}
      if(sub==='status'){const g=await registered(i);return await reply(i,`Celestial Chat: ${g.celestial_enabled?'Connected':'Disconnected'} · Network: ${await enabled()?'Online':'Maintenance'}`);}
      if(sub==='report'){const id=setting(i,'message_id');if(!snowflake(id))throw new Error('Invalid message ID.');const data=await reportRelay(i.guildId,id,i.user.id,setting(i,'reason'));if(!data)throw new Error('This message is not recognized in this community.');if(!data.report)return await reply(i,'You already reported this message.');const hub=await guildRow(config.hubGuild);if(hub?.logs_channel){const ch=await i.client.channels.fetch(hub.logs_channel).catch(()=>null);if(ch?.isTextBased()&&ch.guildId===config.hubGuild&&!ch.permissionsFor(ch.guild.roles.everyone)?.has(P.ViewChannel))await ch.send({embeds:[embed(`Report #${data.report.id}`,`Source: ${data.source.message_id}\nServer: ${data.source.guild_id}\nSender: ${data.source.user_id}\nReason: ${safe(setting(i,'reason'))}`)],allowedMentions:plainMentions}).catch(()=>{});}return await reply(i,`Report #${data.report.id} submitted to network moderation.`);}
    }
    await reply(i,'Unknown command. Try /help.');
  }catch(e){console.error(`Command ${i.commandName}:`,e.message);const known=e.name==='Error'&&!e.code;await reply(i,known?safe(clean(e.message,350)):'Unable to complete this command. Check the bot permissions and try again.').catch(()=>{});}
}



