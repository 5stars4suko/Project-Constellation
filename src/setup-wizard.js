import {randomBytes} from 'node:crypto';
import {BRAND,clean,safe,snowflake,validInvite,plainMentions} from './core.js';
import {CATEGORIES} from './nexus-core.js';
import {DEFAULT_WELCOME,WELCOME_MAX,renderWelcome,validateWelcomeTemplate} from './welcome-core.js';

export const SETUP_PREFIX='constellation:setup:';
export const STEPS=['Community profile','Discovery & invite','Celestial Chat','Features & channels','Network channels','Welcome messages','Review & finish'];
const TTL=15*60*1000,MAX_SESSIONS=300;
const text=v=>safe(String(v??'')).slice(0,1000)||'Not set';
const yes=v=>v?'Enabled':'Disabled';
const mention=id=>id?'<#'+id+'>':'Not selected';
const roleMention=id=>id?'<@&'+id+'>':'Manage Server only';
const fields=['name','description','category','visibility','discovery','nexus_map','invite','nexus_hidden','celestial_enabled','celestial_channel','staff_role','tracking','pulse_ai','eclipse_enabled','announcement_channel','event_channel','rival_channel','nexus_promo_channel','pulse_report_channel','welcome_enabled','welcome_channel','welcome_message'];
export const setupSnapshot=prior=>prior?JSON.stringify(fields.map(k=>prior[k]??null)):'new';
export function makeDraft(guild,prior=null){
  const p=prior||{};
  return {name:clean(p.name||guild.name,80),description:clean(p.description,400),category:CATEGORIES.includes(p.category)?p.category:'Other',
    visibility:!prior?'public':p.visibility==='public'?(p.discovery?'public':'unlisted'):'private',
    map:p.nexus_map??true,existingInvite:p.invite||null,customInvite:null,refreshInvite:false,hidden:!!p.nexus_hidden,
    mode:p.celestial_enabled&&p.celestial_channel?'keep':'disabled',existingCelestial:!!(p.celestial_enabled&&p.celestial_channel),originalCelestial:p.celestial_channel||null,originalStaff:p.staff_role||null,celestialChannel:p.celestial_channel||null,staffRole:p.staff_role||null,
    tracking:!!p.tracking,ai:!!p.pulse_ai,eclipse:!!p.eclipse_enabled,announcements:p.announcement_channel||null,events:p.event_channel||null,rival:p.rival_channel||null,promotions:p.nexus_promo_channel||null,reports:p.pulse_report_channel||null,
    welcome:!!p.welcome_enabled,welcomeChannel:p.welcome_channel||null,welcomeMessage:p.welcome_message||DEFAULT_WELCOME};
}
const id=(s,a)=>SETUP_PREFIX+s.id+':'+s.rev+':'+a;
const row=(...components)=>({type:1,components});
const button=(s,a,label,style=2,disabled=false)=>({type:2,style,label,custom_id:id(s,a),disabled});
const opt=(label,value,description,selected)=>({label,value,...(description?{description}:{}),...(selected?{default:true}:{})});
const select=(s,a,placeholder,options)=>row({type:3,custom_id:id(s,a),placeholder,min_values:1,max_values:1,options});
const native=(s,a,placeholder,kind,selected)=>row({type:kind,custom_id:id(s,a),placeholder,min_values:0,max_values:1,...(kind===8?{channel_types:[0]}:{}),...(selected&&snowflake(selected)?{default_values:[{id:selected,type:kind===8?'channel':'role'}]}:{})});
const field=(name,value,inline=false)=>({name,value:String(value||'Not set').slice(0,1024),inline});
const toggle=(s,action,name,on,disabled=false)=>button(s,action,name+': '+(on?'On':'Off'),on?3:2,disabled);
const nameOfMode=d=>({keep:'Keep current connection',create:'Create / reuse Celestial channel',existing:'Use an existing channel',disabled:'Disabled'})[d.mode];
const visibilityLabel=d=>({public:'Public & discoverable',unlisted:'Public, unlisted',private:'Private'})[d.visibility];
const inviteLabel=d=>d.customInvite?'Custom link':d.refreshInvite?'Generate new invite':d.existingInvite?'Reuse saved invite':'Automatically generate';
function draftNav(s){return row(button(s,'back','Back',2,s.step===0),button(s,s.step===STEPS.length-1?'finish':'next',s.step===STEPS.length-1?'Finish setup':'Continue',s.step===STEPS.length-1?3:1),button(s,'cancel','Cancel',4));}
function selectedValue(s,kind,key){
  // Avoid sending obsolete component defaults for deleted roles/channels.
  const val=s.draft[key],cache=kind==='role'?s.guild?.roles?.cache:s.guild?.channels?.cache;
  return val&&(!cache||cache.has(val))?val:null;
}
export function renderWizard(s,message=''){
  const d=s.draft,step=s.step,rows=[],f=[];
  let description='';
  if(step===0){
    description='Give your server a name, category and optional description. The server name is prefilled. You can edit it without changing your Discord server name.';
    f.push(field('Community name',text(d.name),true),field('Category',d.category,true),field('Description',d.description?text(d.description):'No description yet.'));
    rows.push(row(button(s,'edit-profile','Edit name & description',1)),select(s,'category','Choose your community category',CATEGORIES.map(x=>opt(x,x,null,x===d.category))));
  }else if(step===1){
    description='Choose who can discover your community. Public discovery shares your profile and uses a permanent invite; you can opt out at any time.';
    f.push(field('Visibility',visibilityLabel(d),true),field('Star map',d.visibility==='public'?yes(d.map):'Hidden',true),field('Invite',d.visibility==='public'?inviteLabel(d):'Not publicly shared'));
    if(d.hidden)f.push(field('Network moderation','This community is currently hidden by network moderation.'));
    rows.push(select(s,'visibility','Choose visibility',[opt('Public & discoverable','public','Appear in discovery and optionally the star map',d.visibility==='public'),opt('Public, unlisted','unlisted','Use eligible network features without a public listing',d.visibility==='unlisted'),opt('Private','private','Do not publish a community listing',d.visibility==='private')]),row(toggle(s,'map','Star map',d.map,d.visibility!=='public'),button(s,'edit-invite','Custom invite',2,d.visibility!=='public'),button(s,'refresh-invite',d.refreshInvite?'Keep / reuse invite':'Generate new invite',d.refreshInvite?3:2,d.visibility!=='public')));
  }else if(step===2){
    description='Celestial Chat connects authorized staff to other participating communities and the official hub. Messages, attachments, username and Discord ID are shared across servers. Existing channel permissions are not changed.';
    f.push(field('Connection',nameOfMode(d)),field('Staff allowed to relay',roleMention(d.staffRole),true));
    if(d.mode==='existing'||d.mode==='keep')f.push(field('Chat channel',mention(d.celestialChannel),true));
    const modes=[...(d.existingCelestial?[opt('Keep current connection','keep','Leave your existing configuration unchanged',d.mode==='keep')]:[]),opt('Create a channel','create','Create celestial-chat or reuse the saved channel',d.mode==='create'),opt('Choose an existing channel','existing','Connect a text channel you already have',d.mode==='existing'),opt('Disabled','disabled','Do not connect Celestial Chat',d.mode==='disabled')];
    rows.push(select(s,'celestial-mode','Choose a connection option',modes));
    if(d.mode==='existing')rows.push(native(s,'celestial-channel','Select a text channel (required)',8,selectedValue(s,'channel','celestialChannel')));
    if(d.mode==='create'||d.mode==='existing')rows.push(native(s,'staff-role','Select an optional staff role',6,selectedValue(s,'role','staffRole')),row(button(s,'clear-staff','Managers only',2,!d.staffRole)));
  }else if(step===3){
    description='Choose optional modules. Pulse collects aggregated activity and awards XP; Pulse AI shares aggregate statistics with your configured provider. Eclipse enables global events for public communities. Rival and Nexus core commands are already available.';
    f.push(field('Pulse activity',yes(d.tracking),true),field('Pulse AI',d.tracking?yes(d.ai):'Requires Pulse',true),field('Eclipse events',yes(d.eclipse),true),field('Announcements',mention(d.announcements),true),field('Event announcements',mention(d.events),true));
    rows.push(row(toggle(s,'tracking','Pulse',d.tracking),toggle(s,'ai','Pulse AI',d.ai,!d.tracking),toggle(s,'eclipse','Eclipse',d.eclipse)),native(s,'announcements','Optional announcements channel',8,selectedValue(s,'channel','announcements')),native(s,'events','Optional event channel',8,selectedValue(s,'channel','events')));
  }else if(step===4){
    description='Optional destinations for Rival announcements, incoming Nexus promotions, and private Pulse reports. Reports must use a channel hidden from @everyone. Leave any selector blank to skip it.';
    f.push(field('Rival announcements',mention(d.rival),true),field('Nexus promotions',mention(d.promotions),true),field('Private Pulse reports',mention(d.reports),true));
    rows.push(native(s,'rival','Optional Rival channel',8,selectedValue(s,'channel','rival')),native(s,'promotions','Optional Nexus promo channel',8,selectedValue(s,'channel','promotions')),native(s,'reports','Optional private Pulse report channel',8,selectedValue(s,'channel','reports')));
  }else if(step===5){
    description='Send a welcome message when a new human member joins. Choose a channel and customize the message. The preview uses your server and your member mention. Only the joining member can be pinged.';
    const preview=renderWelcome(d.welcomeMessage,{id:s.owner,username:'New member',server:s.guild?.name||d.name,memberCount:(s.guild?.memberCount||0)+1});
    f.push(field('Welcome messages',yes(d.welcome),true),field('Destination',mention(d.welcomeChannel),true),field('Message preview',preview.slice(0,700)+(preview.length>700?'...':'')),field('Placeholders','{member} = mention  |  {username} = username\n{server} = Discord server name  |  {member_count} = current member count'));
    rows.push(row(toggle(s,'welcome','Welcome',d.welcome),button(s,'edit-welcome','Edit welcome message',1),button(s,'reset-welcome','Reset message',2)),native(s,'welcome-channel','Select a welcome text channel',8,selectedValue(s,'channel','welcomeChannel')));
  }else{
    description='Review your choices. Select Finish setup to save your choices and create the public invite or optional chat channel. Cancel discards unsaved settings; channels already created by AutoSetup remain.';
    f.push(field('Community',text(d.name)+' | '+d.category),field('Visibility',visibilityLabel(d),true),field('Star map',d.visibility==='public'?yes(d.map):'Hidden',true),field('Invite',d.visibility==='public'?inviteLabel(d):'Not shared',true),field('Celestial Chat',nameOfMode(d)+(d.mode==='existing'?'\n'+mention(d.celestialChannel):''),true),field('Authorized staff',roleMention(d.staffRole),true),field('Pulse',yes(d.tracking)+' | AI: '+yes(d.tracking&&d.ai),true),field('Eclipse',yes(d.eclipse),true),field('Welcome messages',d.welcome?'Enabled in '+mention(d.welcomeChannel):'Disabled',true),field('Announcements',mention(d.announcements),true),field('Events',mention(d.events),true),field('Rival',mention(d.rival),true),field('Promotions',mention(d.promotions),true),field('Private Pulse reports',mention(d.reports),true),field('Welcome preview',d.welcome?renderWelcome(d.welcomeMessage,{id:s.owner,username:'New member',server:s.guild?.name||d.name,memberCount:(s.guild?.memberCount||0)+1}).slice(0,700):'Not enabled'));
  }
  if(message)f.unshift(field('Action needed',text(message)));
  rows.push(draftNav(s));
  return {content:'',embeds:[{title:'Constellation setup  |  '+STEPS[step],description,color:BRAND,fields:f,footer:{text:'Step '+(step+1)+' of '+STEPS.length+'  |  Draft expires after 15 minutes of inactivity'}}],components:rows,allowedMentions:plainMentions};
}
const input=(key,label,style,value,max,required,placeholder)=>row({type:4,custom_id:key,label,style,max_length:max,required,...(value?{value}:{}),...(placeholder?{placeholder}:{})});
export function wizardModal(s,action){
  const d=s.draft;
  if(action==='edit-profile')return {custom_id:id(s,'profile-submit'),title:'Community profile',components:[input('name','Community name',1,d.name,80,true),input('description','Description (optional)',2,d.description,400,false)]};
  if(action==='edit-invite')return {custom_id:id(s,'invite-submit'),title:'Custom community invite',components:[input('invite','Discord invite (blank = automatic)',1,d.customInvite||'',200,false,'https://discord.gg/...')]};
  if(action==='edit-welcome')return {custom_id:id(s,'welcome-submit'),title:'Welcome message',components:[input('message','Message text',2,d.welcomeMessage,WELCOME_MAX,true)]};
  return null;
}
const actions=[
  ['edit-profile','profile-submit','category'],['visibility','map','edit-invite','invite-submit','refresh-invite'],
  ['celestial-mode','celestial-channel','staff-role','clear-staff'],['tracking','ai','eclipse','announcements','events'],
  ['rival','promotions','reports'],['welcome','edit-welcome','welcome-submit','reset-welcome','welcome-channel'],[]
];
export function validateStep(s,step=s.step){
  const d=s.draft;
  if(step===0&&(!d.name.trim()||!CATEGORIES.includes(d.category)))throw new Error('Enter a community name and select a category.');
  if(step===2&&d.mode==='existing'&&!d.celestialChannel)throw new Error('Select a Celestial Chat channel, or choose a different connection option.');
  if(step===5&&d.welcome){if(!d.welcomeChannel)throw new Error('Select a welcome channel before continuing, or turn Welcome off.');validateWelcomeTemplate(d.welcomeMessage);}
}
const checkedId=value=>{if(value&&!snowflake(value))throw new Error('Select a valid channel or role.');return value||null;};
export function mutateDraft(s,action,value){
  const d=s.draft;
  if(action==='back'){s.step=Math.max(0,s.step-1);return;}
  if(action==='next'){validateStep(s);s.step=Math.min(STEPS.length-1,s.step+1);return;}
  if(!actions[s.step].includes(action))throw new Error('Use the controls on the current step.');
  switch(action){
    case 'profile-submit':{const name=clean(value.name,80);if(!name)throw new Error('Community name cannot be empty.');d.name=name;d.description=clean(value.description,400);break;}
    case 'category':if(!CATEGORIES.includes(value))throw new Error('Choose a valid category.');d.category=value;break;
    case 'visibility':if(!['public','unlisted','private'].includes(value))throw new Error('Choose a visibility option.');d.visibility=value;break;
    case 'map':if(d.visibility==='public')d.map=!d.map;break;
    case 'invite-submit':{if(d.visibility!=='public')throw new Error('Choose public discovery for a public invite.');const v=clean(value.invite,200);if(v&&!validInvite(v))throw new Error('Enter a valid Discord invite URL.');d.customInvite=v||null;d.refreshInvite=false;break;}
    case 'refresh-invite':if(d.visibility==='public'){d.refreshInvite=!d.refreshInvite;d.customInvite=null;}break;
    case 'celestial-mode':if(!['create','existing','disabled',...(d.existingCelestial?['keep']:[])].includes(value))throw new Error('Choose a Celestial Chat option.');d.mode=value;if(value==='keep'){d.celestialChannel=d.originalCelestial;d.staffRole=d.originalStaff;}break;
    case 'celestial-channel':if(d.mode!=='existing')throw new Error('Choose the existing-channel option first.');d.celestialChannel=checkedId(value);break;
    case 'staff-role':if(!['create','existing'].includes(d.mode))throw new Error('Choose a connection option first.');d.staffRole=checkedId(value);break;
    case 'clear-staff':if(['create','existing'].includes(d.mode))d.staffRole=null;break;
    case 'tracking':d.tracking=!d.tracking;if(!d.tracking)d.ai=false;break;
    case 'ai':if(!d.tracking)throw new Error('Enable Pulse tracking first.');d.ai=!d.ai;break;
    case 'eclipse':d.eclipse=!d.eclipse;break;
    case 'announcements':d.announcements=checkedId(value);break;
    case 'events':d.events=checkedId(value);break;
    case 'rival':d.rival=checkedId(value);break;
    case 'promotions':d.promotions=checkedId(value);break;
    case 'reports':d.reports=checkedId(value);break;
    case 'welcome':d.welcome=!d.welcome;break;
    case 'welcome-channel':d.welcomeChannel=checkedId(value);break;
    case 'welcome-submit':d.welcomeMessage=validateWelcomeTemplate(value.message);break;
    case 'reset-welcome':d.welcomeMessage=DEFAULT_WELCOME;break;
    default:throw new Error('Unknown setup action.');
  }
}

export function createSetupWizard({load,save,now=Date.now}){
  const sessions=new Map(),busyGuilds=new Set();
  const prune=()=>{for(const [key,s] of sessions)if(!s.busy&&s.expires<=now())sessions.delete(key);};
  const reject=(i,content)=>i.reply({content,flags:64,allowedMentions:plainMentions});
  const permitted=i=>i.inGuild()&&i.memberPermissions?.has(32n);
  async function start(i,options={}){
    if(!permitted(i))throw new Error('You need Manage Server to run setup.');
    prune();
    if(busyGuilds.has(i.guildId))throw new Error('A setup is being saved. Try again shortly.');
    for(const [key,s] of sessions)if(s.guildId===i.guildId&&s.owner===i.user.id&&!s.busy)sessions.delete(key);
    if(sessions.size>=MAX_SESSIONS)throw new Error('Setup is busy. Try again shortly.');
    const prior=await load(i.guildId),session={id:randomBytes(9).toString('hex'),owner:i.user.id,guildId:i.guildId,guild:i.guild,step:0,rev:0,expires:now()+TTL,draft:{...makeDraft(i.guild,prior),...options.draft},baseline:setupSnapshot(prior),busy:false,autoCreatedCelestialId:options.autoCreatedCelestialId||null};
    sessions.set(session.id,session);
    return i.editReply(renderWizard(session,options.notice||""));
  }
  async function handle(i){
    if(!i.customId?.startsWith(SETUP_PREFIX))return false;
    prune();
    const [token,revision,action]=i.customId.slice(SETUP_PREFIX.length).split(':');
    const s=sessions.get(token);
    if(!s||s.guildId!==i.guildId||s.owner!==i.user.id||!permitted(i)){await reject(i,'This setup panel is expired or belongs to another administrator. Run /setup to open your own.');return true;}
    if(s.rev!==Number(revision)||s.busy){await reject(i,'This panel has been updated or is saving. Use the latest setup message.');return true;}
    s.expires=now()+TTL;s.guild=i.guild;
    const next=async(message='')=>{s.rev++;await i.update(renderWizard(s,message));};
    try{
      if(action==='cancel'){sessions.delete(s.id);await i.update({content:'Setup cancelled. No draft settings were saved.',embeds:[],components:[],allowedMentions:plainMentions});return true;}
      if(action==='finish'){
        if(s.step!==STEPS.length-1)throw new Error('Review the setup before saving.');
        for(let step=0;step<STEPS.length-1;step++)validateStep(s,step);
        if(busyGuilds.has(s.guildId))throw new Error('Another administrator is saving setup. Try again shortly.');
        s.busy=true;busyGuilds.add(s.guildId);
        try{
          await i.deferUpdate();
          const prior=await load(s.guildId);
          if(setupSnapshot(prior)!==s.baseline)throw new Error('The configuration changed while this wizard was open. Cancel and run /setup again to avoid overwriting another change.');
          const receipt=await save(i,s,prior);
          sessions.delete(s.id);
          await i.editReply({...receipt,allowedMentions:plainMentions});
        }catch(error){
          console.error('Setup wizard save:',error?.code||error?.message);
          if(i.deferred||i.replied)s.rev++;s.expires=now()+TTL;
          if(i.deferred||i.replied)await i.editReply(renderWizard(s,error?.code?'Setup could not be completed. Check the bot permissions and try again.':error.message));else await reject(i,'Unable to save setup. Use the latest panel and try again.');
        }finally{s.busy=false;busyGuilds.delete(s.guildId);}
        return true;
      }
      if(action.startsWith('edit-')){
        if(!actions[s.step].includes(action))throw new Error('Use the current setup step.');
        const modal=wizardModal(s,action);if(!modal)throw new Error('Unknown editor.');
        await i.showModal(modal);return true;
      }
      let value=i.values?.[0]??null;
      if(action==='profile-submit')value={name:i.fields.getTextInputValue('name'),description:i.fields.getTextInputValue('description')};
      if(action==='invite-submit')value={invite:i.fields.getTextInputValue('invite')};
      if(action==='welcome-submit')value={message:i.fields.getTextInputValue('message')};
      mutateDraft(s,action,value);await next();
    }catch(error){
      if(!i.replied&&!i.deferred)await reject(i,error?.code?'Unable to update this panel. Run /setup if needed.':String(error.message||'Could not update setup.').slice(0,300));
    }
    return true;
  }
  return {start,handle};
}
