// StaffOS official community template. Role hierarchy is highest to lowest.
export const ROLES=[
 {name:'Founder',color:0x7467F0,permissions:['Administrator'],hoist:true},
 {name:'Administrator',color:0x4285F4,permissions:['Administrator'],hoist:true},
 {name:'Moderator',color:0xEF4444,permissions:['ViewAuditLog','KickMembers','BanMembers','ModerateMembers','ManageMessages','ManageThreads'],hoist:true},
 {name:'Support Team',color:0x14B8A6,permissions:[],hoist:true},
 {name:'Server Owner',color:0xF5C451,permissions:[],hoist:false},
 {name:'StaffOS User',color:0xA5B4FC,permissions:[],hoist:false},
 {name:'Member',color:0x94A3B8,permissions:[],hoist:false}
];
const c=(name,access,topic,kind='text')=>({name,access,topic,kind});
export const CATEGORIES=[
 {name:'INFORMATION',access:'read',channels:[
  c('welcome','read','Welcome to the official StaffOS community.'),
  c('rules','read','Community rules and guidelines.'),
  c('announcements','read','Official StaffOS announcements.','announcement'),
  c('get-staffos','read','Find the official StaffOS bot installation link.'),
  c('changelogs','read','StaffOS releases, fixes and improvements.')
 ]},
 {name:'COMMUNITY',access:'public',channels:[
  c('general','public','Discuss StaffOS and connect with the community.'),
  c('owner-discussion','owners','Discuss staff management with other server owners.'),
  c('suggestions','public','Suggest improvements for StaffOS.','forum')
 ]},
 {name:'SUPPORT',access:'public',channels:[
  c('setup-guide','guide','StaffOS onboarding, setup steps and frequently asked questions.'),
  c('community-help','support','Ask questions about using StaffOS. Do not share secrets or personal information.','forum'),
  c('bug-reports','support','Report reproducible bugs. Never post bot tokens or passwords.','forum'),
  c('contact-support','guide','Information about contacting the StaffOS support team.')
 ]},
 {name:'STAFF ONLY',access:'staff',channels:[
  c('staff-chat','staff','Private conversation for StaffOS staff.'),
  c('development','development','Private development coordination for Founder and Administrator.'),
  c('support-logs','staff','Private support operations and logs.')
 ]}
];
export const POST=['SendMessages','SendMessagesInThreads','CreatePublicThreads','CreatePrivateThreads','AddReactions'];
const READ=['ViewChannel','ReadMessageHistory','UseApplicationCommands'];
const WRITE=[...READ,'SendMessages','SendMessagesInThreads','CreatePublicThreads','AddReactions','EmbedLinks','AttachFiles'];
const MOD=['ManageMessages','ManageThreads'];
const STAFF=['Founder','Administrator','Moderator','Support Team'];
// Each overwrite has explicit visibility and posting permissions. Admins naturally bypass overwrites.
export function permissionPlan(access,ids){
 const privateChannel=['owners','staff','development'].includes(access);
 const readonly=['read','guide'].includes(access);
 const result=[{id:ids.everyone,allow:privateChannel?[]:readonly?READ:WRITE,deny:privateChannel?['ViewChannel',...POST]:readonly?POST:['CreatePrivateThreads']}];
 const add=(name,allow,deny=[])=>{if(!ids[name])throw new Error('Missing role '+name);result.push({id:ids[name],allow:[...new Set(allow)],deny});};
 const editors=access==='development'?['Founder','Administrator']:access==='staff'||access==='owners'||access==='guide'||access==='support'?STAFF:['Founder','Administrator','Moderator'];
 for(const name of editors)add(name,[...WRITE,...(name==='Moderator'||name==='Support Team'&&['guide','support','staff'].includes(access)?MOD:[])],['CreatePrivateThreads']);
 if(access==='owners')add('Server Owner',WRITE,['CreatePrivateThreads']);
 if(privateChannel){
  for(const name of ROLES.map(r=>r.name).filter(n=>!editors.includes(n)&&!(access==='owners'&&n==='Server Owner')))add(name,[],['ViewChannel',...POST]);
 }
 result.push({id:ids.bot,allow:[...WRITE,...MOD,'ManageChannels','ManageRoles'],deny:[]});
 return result;
}
export const SUMMARY=CATEGORIES.map(cat=>cat.name+'\n'+cat.channels.map(ch=>'  #'+ch.name+(ch.kind==='forum'?' (forum)':'')).join('\n')).join('\n\n');
