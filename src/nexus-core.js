import {createHash} from 'node:crypto';
import {validInvite,clean} from './core.js';
export const CATEGORIES=['Minecraft SMP','Gaming','Content Creation','Social','Development','Other'];
export const RECRUIT_TYPES=['SMP Members','Content Creators','Staff / Moderation','Developers','Event Organizers','Builders / Designers','Other'];
export const CHAT_TYPES=['alliance','rivalry','event','recruitment'];
export const RANKS=['Bronze','Silver','Gold','Platinum','Diamond','Nebula','Celestial'];
export const CATEGORY_COLORS={'Minecraft SMP':'#a78bfa',Gaming:'#38bdf8','Content Creation':'#f472b6',Social:'#34d399',Development:'#fbbf24',Other:'#8b9bb8'};
export const RANK_COLORS={Bronze:'#b87b53',Silver:'#aeb9ca',Gold:'#f8d65d',Platinum:'#36d3bd',Diamond:'#68bfff',Nebula:'#b084fc',Celestial:'#f472b6'};
export function safeIcon(value){if(!value)return null;try{const u=new URL(value);return u.protocol==='https:'&&['cdn.discordapp.com','media.discordapp.net'].includes(u.hostname)&&!u.username&&!u.password&&!u.port&&/^\/icons\/\d+\/[\w-]+\.(png|webp|jpg|jpeg|gif)$/i.test(u.pathname)?u.href:null;}catch{return null;}}
export function safeInvite(value){return value&&validInvite(value)?value:null;}
export function publicURL(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash?u.origin:null;}catch{return null;}}
export function normalizeTags(value){return [...new Set(String(value||'').split(',').map(t=>clean(t,30).toLowerCase()).filter(Boolean))].slice(0,8);}
export function similarity(base,target){const tags=new Set(base.tags||[]);const shared=(target.tags||[]).filter(t=>tags.has(t)).length;const size=Math.max(1,Number(base.members||1)),other=Math.max(1,Number(target.members||1));return (base.category===target.category?40:0)+(base.language&&base.language!=='Unspecified'&&base.language===target.language?20:0)+shared*8+Math.max(0,20-10*Math.abs(Math.log2(other/size)))+(base.activity===target.activity&&base.activity!=='unspecified'?8:0)+(target.recruiting?3:0);}
export function stableFraction(value){return createHash('sha256').update(String(value)).digest().readUInt32BE(0)/4294967296;}
export function placeNodes(nodes){const out=[];const groups=CATEGORIES.map(category=>nodes.filter(n=>!n.hub&&(CATEGORIES.includes(n.category)?n.category:'Other')===category).sort((a,b)=>String(a.id).localeCompare(String(b.id),undefined,{numeric:true})));const radius=Math.max(100,51*Math.sqrt(Math.max(1,...groups.map(g=>g.length))));const orbit=Math.max(390,radius*2.15+90),center=orbit+radius+100;for(const h of nodes.filter(n=>n.hub))out.push({...h,x:center,y:center,size:82});for(const [index,items] of groups.entries()){const angle=index*Math.PI/3-Math.PI/2;const cx=center+Math.cos(angle)*orbit,cy=center+Math.sin(angle)*orbit;for(let j=0;j<items.length;j++){const n=items[j],r=items.length===1?0:51*Math.sqrt(j)+(stableFraction(n.id)*4),theta=j*2.3999632297+index;out.push({...n,x:Math.round(cx+Math.cos(theta)*r),y:Math.round(cy+Math.sin(theta)*r),size:Math.round(Math.min(62,Math.max(30,24+5*Math.log10(Math.max(1,n.members)))))});}}return out;}
export function edgeKey(a,b,type){return `${[String(a),String(b)].sort().join(':')}:${type}`;}
export function scopeValue(type,value){if(type==='recruitment')return 'global';return /^\d{1,18}$/.test(String(value||''))?String(value):null;}
export function channelName(type,scope){return type==='recruitment'?'recruitment-chat':type==='alliance'?`alliance-${scope}-chat`:`${type}-${scope}-chat`;}
