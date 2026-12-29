export const TYPES=['growth','activity','trivia','minecraft','event','custom','constellation'];
export const ACTIVE=['starting','lobby','active','settling','review'];
export const needsGrowth=type=>['growth','constellation'].includes(type);
export const needsActivity=type=>['activity','constellation'].includes(type);
export const needsTrivia=type=>['trivia','constellation'].includes(type);
export const manual=type=>['minecraft','custom'].includes(type);
export const DAY=86400000;
const EPOCH=Date.UTC(2026,0,1);
export const season=(time=Date.now())=>Math.floor((Number(time)-EPOCH)/(30*DAY))+1;
export const seasonEnd=n=>new Date(EPOCH+n*30*DAY);
export const softReset=(rp,old,current)=>Math.floor(Math.max(0,Number(rp))*Math.pow(0.5,Math.max(0,Number(current)-Number(old))));
export function rank(rp){return [[20000,'Celestial'],[10000,'Nebula'],[6000,'Diamond'],[3000,'Platinum'],[1500,'Gold'],[500,'Silver'],[0,'Bronze']].find(([n])=>rp>=n)?.[1]||'Bronze';}
export function durationFor(type,requested){if(type==='constellation')return 168;if(type==='trivia')return 1;const defaults={growth:168,activity:72,event:168,minecraft:168,custom:168};const hours=Number(requested||defaults[type]);if(!Number.isInteger(hours)||hours<24||hours>(type==='activity'||type==='event'?168:336))throw new Error('Duration must be 24–'+(type==='activity'||type==='event'?168:336)+' hours.');return hours;}
export function growthScore(joins,leaves,baseline,mode){const net=Number(joins)-Number(leaves);return mode==='percentage'?Math.round(net/Math.max(1,Number(baseline))*10000)/100:net;}
export function activityScore(messages,minutes,active){return Math.min(60,Number(messages))+Math.floor(Math.min(120,Number(minutes))/10)*3+(active?5:0);}
export function comparison(a,b){return a===b?'draw':a>b?'a':'b';}
export function constellationScores(categories){let a=0,b=0;for(const [x,y] of categories){const result=comparison(x,y);a+=result==='draw'?12.5:result==='a'?25:0;b+=result==='draw'?12.5:result==='b'?25:0;}return [a,b];}
export function rewards(winner,type,ranked){if(!ranked||winner==='void')return [0,0];if(winner==='draw')return [25,25];const win=type==='constellation'?200:100;return winner==='a'?[win,-25]:[-25,win];}
export const roundDuration=120000;
export function roundAt(start,now,rounds){if(!start)return -1;const n=Math.floor((Number(now)-Number(new Date(start)))/roundDuration);return n>=0&&n<rounds?n:-1;}
export function eventPoints(place){return {first:25,second:15,third:10,complete:5}[place]||0;}
