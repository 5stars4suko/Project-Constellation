/* Infer server naming conventions from the visible guild layout only. */
const EMOJI=/\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu;
const lower='abcdefghijklmnopqrstuvwxyz';
const small=[...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'];
const fold=s=>[...String(s||'').normalize('NFKC')].map(c=>small.includes(c)&&c!=='x'?lower[small.indexOf(c)]:c).join('');
const smallCaps=s=>[...String(s)].map(c=>lower.includes(c.toLowerCase())?small[lower.indexOf(c.toLowerCase())]:c).join('');
const normalize=s=>fold(s).toLowerCase().replace(EMOJI,'').replace(/[^a-z0-9]+/g,'').trim();
export const AUTO_TARGETS=[
  {key:'welcomeChannel',column:'welcome_channel',label:'Welcome messages',base:'welcome',emoji:'\u{1F44B}',aliases:['welcome','welcomes','welcomechannel','newmembers','joins','arrivals','joinmessages']},
  {key:'announcements',column:'announcement_channel',label:'Announcements',base:'constellation-announcements',emoji:'\u{1F4E2}',aliases:['constellationannouncements','announcements','announcement','serverannouncements','news','updates']},
  {key:'events',column:'event_channel',label:'Eclipse events',base:'eclipse-events',emoji:'\u{1F31A}',aliases:['eclipseevents','events','eventannouncements','eventnews','tournaments']},
  {key:'celestialChannel',column:'celestial_channel',label:'Celestial Chat',base:'celestial-chat',emoji:'\u2728',aliases:['celestialchat','celestial','constellationchat','constellationrelay']},
  {key:'rival',column:'rival_channel',label:'Rival announcements',base:'rivalries',emoji:'\u2694\uFE0F',aliases:['rivalries','rivalry','rival','rivalwars','warannouncements','warupdates']},
  {key:'promotions',column:'nexus_promo_channel',label:'Nexus promotions',base:'network-promotions',emoji:'\u{1F4E3}',aliases:['networkpromotions','nexuspromotions','serverpromotions','serverpromotion','promotions','serverads','serveradvertisements']},
  {key:'reports',column:'pulse_report_channel',label:'Private Pulse reports',base:'pulse-reports',emoji:'\u{1F4CA}',private:true,aliases:['pulsereports','pulseanalytics','analytics','staffanalytics','serveranalytics','analyticsreports','serverstats']}
];
function pattern(name){
  // Normalize stylized Unicode letters for matching, retain original decorative punctuation.
  const original=String(name||'').normalize('NFKC'),n=fold(original),m=n.match(/^([^a-zA-Z0-9]*)([a-zA-Z0-9][\s\S]*?[a-zA-Z0-9]|[a-zA-Z0-9])([^a-zA-Z0-9]*)$/u);
  if(!m)return null;
  const prefix=m[1].replace(EMOJI,'{emoji}'),suffix=m[3].replace(EMOJI,'{emoji}');
  if(prefix.length>25||suffix.length>25)return null;
  const count=[...original].filter(c=>c!=='x'&&small.includes(c)).length;
  return {prefix,suffix,body:m[2],small:count>=2&&count>=m[2].replace(/[^a-zA-Z]/g,'').length*.6};
}
function majority(items,key){
  const counts=new Map();for(const it of items){const k=key(it);if(k!=null)counts.set(k,(counts.get(k)||0)+1);}
  return [...counts.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0];
}
const format=(p,name,emoji)=>((p?.prefix||'')+name+(p?.suffix||'')).replaceAll('{emoji}',emoji).slice(0,100);
export function inferLayoutStyle(channels){
  const texts=channels.filter(c=>c?.type===0).map(c=>pattern(c.name)).filter(Boolean);
  const cats=channels.filter(c=>c?.type===4).map(c=>pattern(c.name)).filter(Boolean);
  const common=items=>{const k=majority(items,p=>JSON.stringify([p.prefix,p.suffix]));const v=k?JSON.parse(k):['',''];return {prefix:v[0],suffix:v[1]};};
  const channelPattern=common(texts),categoryPattern=common(cats);
  const categoryCase=majority(cats,p=>{const b=p.body;return b===b.toUpperCase()?'upper':b===b.toLowerCase()?'lower':'title';})||'title';
  const categoryName=categoryCase==='upper'?'PROJECT CONSTELLATION':categoryCase==='lower'?'project constellation':'Project Constellation';
  const textSmall=majority(texts,p=>p.small)===true,categorySmall=majority(cats,p=>p.small)===true;
  return {channelPattern,categoryPattern,categoryName:format(categoryPattern,categorySmall?smallCaps(categoryName):categoryName,'\u2728'),nameFor:target=>format(channelPattern,textSmall?smallCaps(target.base):target.base,target.emoji)};
}
export function planLayout(channels,prior,eligible){
  const style=inferLayoutStyle(channels),used=new Set(),items=[];
  const configured=new Map(AUTO_TARGETS.filter(t=>prior?.[t.column]).map(t=>[prior[t.column],t.key]));
  for(const t of AUTO_TARGETS){
    const list=channels.filter(c=>c?.type===0&&!used.has(c.id)&&(!configured.has(c.id)||configured.get(c.id)===t.key)&&eligible(c,t));
    const exact=list.find(c=>c.id===prior?.[t.column]);
    const match=exact||list.find(c=>t.aliases.includes(normalize(c.name)));
    if(match)used.add(match.id);
    items.push({...t,channelId:match?.id||null,name:match?.name||style.nameFor(t)});
  }
  const category=channels.find(c=>c?.type===4&&normalize(c.name)==='projectconstellation');
  return {categoryId:category?.id||null,categoryName:category?.name||style.categoryName,items};
}
