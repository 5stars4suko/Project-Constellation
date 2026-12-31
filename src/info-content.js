import {BRAND,snowflake} from './core.js';
import {publicURL,safeInvite} from './nexus-core.js';
const VERSION='0.6.6 Alpha';
const footer={text:'PROJECT CONSTELLATION • '+VERSION};
const card=(title,description,fields=[])=>({title,description,color:BRAND,footer,...(fields.length?{fields}: {})});
const field=(name,value,inline=false)=>({name,value,inline});
const link=(label,url)=>({type:2,style:5,label,url});
const action=(label,id)=>({type:2,style:2,label,custom_id:'constellation:info:'+id});
const row=components=>({type:1,components});
export const INFO_PREFIX='constellation:info:';
// These permissions match the full optional channel and relay functionality, not Administrator.
export const INSTALL_PERMISSIONS=(1n|1024n|2048n|65536n|16n|536870912n|8192n|16384n|64n).toString();
export function installURL(clientId){return snowflake(clientId)?'https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:clientId,scope:'bot applications.commands',permissions:INSTALL_PERMISSIONS,integration_type:'0'}):null;}
function httpsLink(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=512?u.href:null;}catch{return null;}}
export function infoComponents(clientId,env=process.env){const urls=[];const invite=installURL(clientId);if(invite)urls.push(link('Add to your server',invite));const hub=safeInvite(env.HUB_INVITE);if(hub)urls.push(link('Official hub',hub));const dashboard=publicURL(env.DASHBOARD_PUBLIC_URL||env.NEXUS_PUBLIC_URL),map=publicURL(env.NEXUS_PUBLIC_URL||env.DASHBOARD_PUBLIC_URL);if(dashboard)urls.push(link('Dashboard',dashboard+'/dashboard'));if(map)urls.push(link('Star map',map+'/map'));const legal=[];if(httpsLink(env.TERMS_URL))legal.push(link('Terms of Service',httpsLink(env.TERMS_URL)));if(httpsLink(env.PRIVACY_URL))legal.push(link('Privacy Policy',httpsLink(env.PRIVACY_URL)));return [row([action('Setup guide','setup'),action('All features','features'),action('Command guide','commands')]),...(urls.length?[row(urls)]:[]),...(legal.length?[row(legal)]:[])];}
export function infoOverview(clientId,env){return {
  embeds:[
    card('✦ Project Constellation','**Every server is a star. Together, they form a universe.**\n\nA Discord community network for Minecraft SMPs, gaming communities, creators and server owners. Discover new servers, connect with staff across communities, compete, participate in events and understand your server’s growth.'),
    card('Explore the network','Choose the modules that suit your community.',[
      field('✧ Celestial Chat','Opt-in cross-server chat for authorized owners and staff, including the official hub.'),
      field('⚔ Rival','Compete in growth, activity, trivia, Minecraft, event, custom and Constellation wars; form alliances and earn competitive ranks.'),
      field('◐ Eclipse','Enjoy global and local events, quests, tournaments, collectibles and rewards.'),
      field('∿ Pulse','Private server analytics, growth, engagement and optional AI-powered suggestions.'),
      field('✦ Nexus','Discover communities, explore the interactive star map, recruit members and connect through specialized chats.'),
      field('👥 Global community','Public profiles, XP, global friendships, leaderboards and server promotion.'),
      field('⚙ Web dashboard','Sign in with Discord to manage your server settings, view activity and manage recruitment.'),
    ]),
    card('Start your own constellation','**1.** Click **Add to your server**. You need Manage Server permission.\n**2.** In your own Discord server, run `/setup` for a guided wizard or `/autosetup` to scan your server layout.\n**3.** Enable optional Celestial Chat, Pulse tracking and Eclipse events if you want them.\n**4.** Use `/community`, `/network map` and `/dashboard` to explore your new community profile.\n\nSelect a button below for the complete setup guide, features, and commands.')
  ],components:infoComponents(clientId,env)};}
export function setupGuide(){return {embeds:[
  card('Get started • server owners','You do not need to host another bot or create a new database. Add the existing Project Constellation bot to your own server; your community is registered separately.',[
    field('1. Install the bot','Click **Add to your server**, select your server, then authorize the permissions. You need **Manage Server**. Make sure the bot can view and send messages in the setup channel.'),
    field('2. Register your community','Run `/setup` to open the guided panel with profile, discovery, Celestial Chat, feature, network channel, welcome and review steps. Use `/autosetup` to scan your existing channels and create missing channels in a styled Project Constellation category after confirmation. Public discovery automatically creates or reuses a permanent invite. You may select Private or Unlisted to avoid public listing.'),
    field('3. Connect Celestial Chat (optional)','Run `/celestial setup mode:create staff_role:@Staff` to create a dedicated channel, or choose mode:existing and specify a channel. Only authorized staff/Manage Server members may relay. Messages and attachments are shared with other connected servers; notify staff.'),
    field('4. Enable activity and events (optional)','`/pulse settings tracking:true` enables tracked activity and XP. Enable AI separately with `/pulse settings ai:true` when available.\n`/eclipse settings global:true` allows official global events for public communities.'),
    field('5. Welcome messages','Choose a welcome channel, customize the message and preview it inside setup. The bot sends the message to new human members after you finish setup.'),
    field('6. Manage and explore','`/settings` shows your community configuration. `/community` shows your CON-ID. `/dashboard` opens your management panel. `/network map` opens the public star map.'),
  ]),card('Troubleshooting and privacy','• Do not run `/hub setup` in a normal server; that command is for the official hub only.\n• If commands are missing, make sure the app is installed to the server, you have Manage Server, and the bot owner registered global commands.\n• The bot needs Create Invite in a public text channel for automatic invites, Manage Channels to create channels, and Manage Webhooks for relay. Administrator is not necessary.\n• Public discovery is optional. Tracking, specialized chats and AI can be enabled or disabled independently. Do not share private information in connected chats.\n• Use `/info view` at any time to reopen the overview.')]};}
export function featureGuide(){return {embeds:[
  card('The Constellation modules','All of these modules are part of Project Constellation. The features available depend on your configuration and network participation.',[
    field('Celestial Chat & Hub','Message other server staff via a connected channel; browse the official hub and promote your public community with `/promote` once per 24 hours.'),
    field('Rival','Challenge a server or alliance in seven war types. Ranked wars earn RP and seasonal competitive standing. Casual wars are available too.'),
    field('Eclipse','Participate in global or local events, trivia, hunts, boss challenges, tournaments and recurring quests. Unlock cosmetics and titles.'),
    field('Pulse','Track member growth, message counts, voice activity and retention. Compare opt-in communities anonymously, configure private reports and request AI advice from the configured provider.'),
    field('Nexus','Browse public communities by category, language, tags, size and rank. Explore real server icons and public rivalry/alliance links on the map. Publish recruitment listings, configure dedicated chat connections and promotion feeds.'),
    field('Global friends & profiles','Build a profile, earn XP where tracking is enabled, accept friends, compare public friend rankings and invite opted-in friends to global events.'),
    field('Dashboard','Sign in with Discord to view your community and update settings. Access requires Manage Server. War and event creation remain Discord commands.'),
  ]),card('Privacy and moderation','Server owners manage the optional features they enable. Public listings and connected chats have a wider audience than ordinary private channels. Pulse reports are authorized staff-only, AI requests are opt-in, and network messages can be reported through `/celestial report` or `/network report`.')]};}
export function commandGuide(){return {embeds:[card('Command guide','Use the slash menu in your Discord server. Manage Server is required for configuration commands.',[
  field('Getting started','`/autosetup` | `/setup` • `/settings` • `/community` • `/help` • `/botinfo` • `/dashboard`'),
  field('Celestial Chat & promotion','`/celestial setup` • `/celestial status` • `/celestial disconnect` • `/promote` • `/hub invite`'),
  field('Rival & alliances','`/rival challenge` • `/rival inbox` • `/rival status` • `/rival leaderboard` • `/alliance create` • `/alliance invite`'),
  field('Eclipse','`/eclipse list` • `/eclipse join` • `/eclipse challenge` • `/quest list` • `/collection view`'),
  field('Pulse','`/pulse settings` • `/pulse overview` • `/pulse growth` • `/pulse report` • `/pulse ai overview`'),
  field('Nexus','`/network discover` • `/network map` • `/network recommend` • `/network settings` • `/network chat` • `/recruitment list`'),
  field('Personal','`/profile view` • `/profile edit` • `/privacy` • `/friends request` • `/friends list` • `/leaderboard`'),
  field('Information panel','`/info view` opens a private overview. Administrators can use `/info panel` to publish or update the public panel in a selected text channel.'),
])]};}
export function getInfoGuide(id){switch(id){case 'setup':return setupGuide();case 'features':return featureGuide();case 'commands':return commandGuide();default:return null;}}
