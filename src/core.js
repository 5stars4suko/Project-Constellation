export const BRAND = 0x8b5cf6;
export const ID_RE = /^\d{17,20}$/;
export const clean = (value, max=100) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max);
export const safe = (value) => String(value ?? '').replace(/@everyone/gi,'@\u200beveryone').replace(/@here/gi,'@\u200bhere');
export const plainMentions = { parse: [], repliedUser: false };
export const level = xp => 1 + Math.floor(Math.sqrt(Math.max(0, Number(xp))/100));
export const titleFor = xp => level(xp)>=25?'Celestial':level(xp)>=10?'Star Voyager':level(xp)>=5?'Astral Wanderer':'Stargazer';
export const snowflake = id => ID_RE.test(String(id));
export function validInvite(value) {
  if (!value) return true;
  try {const u=new URL(value); return u.protocol==='https:' && ((u.hostname==='discord.gg' && /^\/[\w-]+\/?$/.test(u.pathname)) || (['discord.com','www.discord.com'].includes(u.hostname) && /^\/invite\/[\w-]+\/?$/.test(u.pathname))) && !u.username && !u.password && !u.port; } catch {return false;}
}
export function relayBody({userTag, userId, content, attachments=[], replyTo}) {
  const header=`**${safe(clean(userTag,80)).replace(/[*_`~\\]/g,'')}** · ${userId}`;
  const lines=[header, replyTo?`↪ Reply to ${safe(clean(replyTo,80))}`:'', safe(String(content||'')).slice(0,1500), ...attachments.slice(0,3).map(a=>String(a.url||'').slice(0,350))].filter(Boolean);
  return lines.join('\n').slice(0,1950);
}
export function elapsedCooldown(map,key,now,ms) {const last=map.get(key); if(last!==undefined && now-last<ms)return false; map.set(key,now); if(map.size>5000)for(const [k,v] of map)if(now-v>ms*5)map.delete(k); return true;}
export const publicProfile = (p, viewer) => p && (p.visibility==='public' || p.user_id===viewer);
