import {createHash,randomBytes} from 'node:crypto';
import {quizPuzzle} from './trivia.js';
export const GLOBAL_TYPES=['supernova','meteor','hunt','starfall','boss','convergence'];
export const LOCAL_TYPES=['trivia','guess','treasure','challenge','minecraft','custom','tournament'];
export const TITLES={supernova:'Solar Flare',meteor:'Meteor Hunter',hunt:'Codebreaker',starfall:'Star Collector',boss:'Void Slayer',convergence:'Celestial Champion',trivia:'Cosmic Scholar',guess:'Fortune Teller',treasure:'Treasure Hunter',challenge:'Starlight Hero',minecraft:'World Champion',custom:'Event Champion',tournament:'Tournament Champion'};
export const LABELS={supernova:'Supernova',meteor:'Meteor Shower',hunt:'Cosmic Hunt',starfall:'Starfall',boss:'Black Hole',convergence:'Convergence',trivia:'Community Trivia',guess:'Guessing Game',treasure:'Treasure Hunt',challenge:'Community Challenge',minecraft:'Minecraft Event',custom:'Custom Event',tournament:'Tournament'};
export const ITEMS={};for(const [kind,title] of Object.entries(TITLES)){ITEMS[`title:${kind}`]={label:title,type:'title'};ITEMS[`badge:${kind}`]={label:`${LABELS[kind]} Badge`,type:'badge'};ITEMS[`constellation:${kind}`]={label:`${LABELS[kind]} Constellation`,type:'constellation'};}
for(const [key,label] of [['common','Common Meteor'],['rare','Rare Meteor'],['legendary','Legendary Meteor'],['star','Fallen Star']])ITEMS[`collectible:${key}`]={label,type:'collectible'};
export const newSeed=()=>randomBytes(16).toString('hex');
export function number(seed,max){return createHash('sha256').update(String(seed)).digest().readUInt32BE(0)%max;}
export const minute=60000;
export function slot(event,now=Date.now(),minutes=5){return Math.floor((now-new Date(event.starts_at).getTime())/(minute*minutes));}
export function normalizeAnswer(a){return String(a??'').trim().toLowerCase().replace(/^(?:a|an|the)\s+/,'').replace(/[^a-z0-9-]/g,'');}
const riddles=[['I have keys but no locks, space but no room, and you can enter but not go inside.','keyboard'],['What gets wetter as it dries?','towel'],['What has hands but cannot clap?','clock'],['What has a bank but no money?','river'],['What has a neck but no head?','bottle'],['What can travel around the world while staying in a corner?','stamp'],['What has many teeth but cannot bite?','comb'],['What gets bigger the more you take away?','hole'],['What can fill a room but takes no space?','light'],['What has one eye but cannot see?','needle'],['What belongs to you but others use it more?','name'],['What comes down but never goes up?','rain'],['What is full of holes but holds water?','sponge'],['What runs but never walks?','water'],['What has an endless path around its center?','circle'],['What has branches but no leaves?','bank']];
export function puzzle(kind,seed){
  if(kind==='trivia')return quizPuzzle(seed);
  if(['hunt','treasure'].includes(kind)){const [prompt,answer]=riddles[number(seed,riddles.length)];return {prompt,answer};}
  if(kind==='guess'){const a=number(seed,40)+10,b=number(seed+'b',10)+2;return {prompt:`The hidden number is between ${a} and ${a+b*2}. It is exactly halfway between those two numbers. What is it?`,answer:String(a+b)};}
  const a=number(seed,28)+3,b=number(seed+'b',12)+2,c=number(seed+'c',7)+1;
  const n=number(seed+'mode',3);if(n===0)return {prompt:`Decode the star sequence: ${a}, ${a+b}, ${a+2*b}, ${a+3*b}, ?`,answer:String(a+4*b)};
  if(n===1)return {prompt:`Calculate the cosmic coordinates: ${a} × ${b} + ${c}`,answer:String(a*b+c)};
  return {prompt:`Decode the energy signal: (${a} + ${b}) × ${c}`,answer:String((a+b)*c)};
}
export function meteorWindow(event,now=Date.now()){const n=slot(event,now,15);const offset=number(`${event.seed}:${n}`,9);const start=new Date(event.starts_at).getTime()+n*15*minute+offset*minute;return {n,open:n>=0&&now>=start&&now<start+5*minute,next:now<start?start:start+15*minute};}
export function meteorReward(seed){const n=number(seed,100);return n<5?{key:'legendary',points:25}:n<30?{key:'rare',points:10}:{key:'common',points:5};}
export function actionPoints(kind){return {hunt:10,starfall:5,boss:50,trivia:10,guess:10,treasure:10,challenge:5,convergence:20}[kind]||0;}
export function bracketPairs(ids){const size=2**Math.ceil(Math.log2(Math.max(2,ids.length)));const byes=size-ids.length;const out=[];let n=0;for(let i=0;i<size/2;i++){const a=ids[n++]||null,b=i<byes?null:ids[n++]||null;out.push({a,b});}return out;}
export function matchWinner(a,b,aa,bb){if(!a)return b;if(!b)return a;const x=aa?.correct,y=bb?.correct;if(!x&&!y)return null;if(x&&!y)return a;if(!x&&y)return b;return Number(aa.at)<=Number(bb.at)?a:b;}
export function rewardXP(points,rank=0){return points>0?25+Math.min(150,Math.floor(points))+(rank===1?50:rank<=3&&rank>0?25:0):0;}
export function periodKey(kind,now=Date.now()){const d=new Date(now);if(kind==='daily')return d.toISOString().slice(0,10);d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);}
export const QUESTS=[{key:'daily_join',period:'daily',title:'Join an Eclipse event',metric:'joins',target:1,xp:25},{key:'daily_solve',period:'daily',title:'Complete three successful event actions',metric:'actions',target:3,xp:40},{key:'daily_points',period:'daily',title:'Earn 30 event points',metric:'points',target:30,xp:50},{key:'weekly_events',period:'weekly',title:'Participate in three different events',metric:'events',target:3,xp:100},{key:'weekly_solve',period:'weekly',title:'Complete ten successful actions',metric:'actions',target:10,xp:120},{key:'weekly_quests',period:'weekly',title:'Claim five daily quests',metric:'claims',target:5,xp:150},{key:'community_points',period:'community',title:'Earn 100 community event points',metric:'points',target:100,xp:150},{key:'community_members',period:'community',title:'Ten different members participate',metric:'people',target:10,xp:200},{key:'community_war',period:'community',title:'Win a community rivalry',metric:'warwins',target:1,xp:250}];
