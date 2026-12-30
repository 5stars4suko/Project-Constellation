import {safe,snowflake} from './core.js';
export const DEFAULT_WELCOME='Welcome {member} to **{server}**! You are member #{member_count}.';
export const WELCOME_MAX=1500;

export function validateWelcomeTemplate(raw){
  if(typeof raw!=='string')throw new Error('Enter a welcome message.');
  const value=raw.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').trim();
  if(!value||value.length>WELCOME_MAX)throw new Error('Welcome messages must contain 1 to '+WELCOME_MAX+' characters.');
  return value;
}
export function renderWelcome(template,{id,username,server,memberCount}){
  const data={member:snowflake(id)?'<@'+id+'>':String(username||'New member'),username:String(username||'New member'),server:String(server||'the server'),member_count:String(Math.max(0,Number(memberCount)||0))};
  return safe(String(template||DEFAULT_WELCOME).replace(/\{(member|username|server|member_count)\}/g,(_,key)=>data[key])).slice(0,2000);
}
export function welcomePayload(template,member){
  const id=member.id||member.user?.id;
  return {content:renderWelcome(template,{id,username:member.user?.username||member.displayName,server:member.guild?.name,memberCount:member.guild?.memberCount}),allowedMentions:{parse:[],users:snowflake(id)?[id]:[],roles:[],repliedUser:false}};
}
