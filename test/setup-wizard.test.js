import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeDraft,renderWizard,mutateDraft,validateStep,createSetupWizard,STEPS,SETUP_PREFIX,wizardModal,setupSnapshot} from '../src/setup-wizard.js';
import {commands} from '../src/commands.js';
const owner='123456789012345678',other='223456789012345678',guildId='323456789012345678',channel='423456789012345678',role='523456789012345678';
const guild={id:guildId,name:'Test SMP',memberCount:42};
const newSession=()=>({id:'abc',rev:0,step:0,owner,guild,draft:makeDraft(guild)});
test('setup wizard provides complete bounded Discord component payloads across every step',()=>{
  const s=newSession();assert.equal(s.draft.name,'Test SMP');assert.equal(s.draft.visibility,'public');
  s.draft.mode='existing';s.draft.celestialChannel=channel;s.draft.staffRole=role;
  for(let n=0;n<STEPS.length;n++){s.step=n;const p=renderWizard(s);assert.equal(p.embeds.length,1);assert.ok(p.components.length<=5);assert.ok(p.embeds[0].fields.length<=25);for(const field of p.embeds[0].fields)assert.ok(field.value.length<=1024&&field.value.length>0);for(const r of p.components){assert.ok(r.components.length<=5);for(const c of r.components){assert.ok(c.custom_id.length<=100);if(c.type!==2)assert.equal(r.components.length,1);}}}
  assert.equal(wizardModal(s,'edit-welcome').components[0].components[0].max_length,1500);
});
test('profile, discovery, celestial and welcome inputs are validated in the draft',()=>{
  const s=newSession();mutateDraft(s,'profile-submit',{name:'Cool SMP',description:'Hello'});mutateDraft(s,'category','Minecraft SMP');mutateDraft(s,'next',null);
  mutateDraft(s,'visibility','private');assert.equal(s.draft.visibility,'private');assert.throws(()=>mutateDraft(s,'invite-submit',{invite:'https://discord.gg/test'}));
  mutateDraft(s,'next',null);mutateDraft(s,'celestial-mode','existing');assert.throws(()=>validateStep(s),/Select a Celestial/);mutateDraft(s,'celestial-channel',channel);mutateDraft(s,'staff-role',role);mutateDraft(s,'next',null);
  assert.throws(()=>mutateDraft(s,'ai',null),/Pulse tracking/);mutateDraft(s,'tracking',null);mutateDraft(s,'ai',null);assert.equal(s.draft.ai,true);mutateDraft(s,'tracking',null);assert.equal(s.draft.ai,false);mutateDraft(s,'next',null);
  mutateDraft(s,'reports',channel);mutateDraft(s,'next',null);mutateDraft(s,'welcome',null);assert.throws(()=>validateStep(s),/welcome channel/);mutateDraft(s,'welcome-channel',channel);mutateDraft(s,'welcome-submit',{message:'Welcome {member}!'});validateStep(s);
});
test('existing settings are preloaded and moderation visibility is not lost',()=>{
  const p={name:'Existing',category:'Gaming',visibility:'public',discovery:false,nexus_map:false,nexus_hidden:true,celestial_enabled:true,celestial_channel:channel,staff_role:role,welcome_enabled:true,welcome_channel:channel,welcome_message:'Hello'};
  const d=makeDraft(guild,p);assert.equal(d.visibility,'unlisted');assert.equal(d.mode,'keep');assert.equal(d.welcome,true);assert.equal(d.welcomeMessage,'Hello');assert.equal(d.hidden,true);assert.notEqual(setupSnapshot(p),setupSnapshot({...p,category:'Other'}));
});
const fake=(user=owner,customId=null)=>{
  const i={guild,guildId,user:{id:user},customId,memberPermissions:{has:()=>true},inGuild:()=>true,replied:false,deferred:false,
    async editReply(p){this.payload=p;this.replied=true;},async update(p){this.payload=p;this.replied=true;},async reply(p){this.payload=p;this.replied=true;},async deferUpdate(){this.deferred=true;},async showModal(p){this.payload=p;this.replied=true;}};
  return i;
};
const action=(p,name)=>p.components.flatMap(r=>r.components).find(c=>c.custom_id.endsWith(':'+name)).custom_id;
test('controller enforces owner, revision, review and single final save',async()=>{
  let count=0;const ctrl=createSetupWizard({load:async()=>null,save:async()=>{count++;return {content:'saved',components:[]};}});
  const init=fake();await ctrl.start(init);let p=init.payload;const nextId=action(p,'next');
  const intruder=fake(other,nextId);await ctrl.handle(intruder);assert.match(intruder.payload.content,/belongs/);
  const first=fake(owner,nextId);await ctrl.handle(first);p=first.payload;assert.equal(count,0);
  const stale=fake(owner,nextId);await ctrl.handle(stale);assert.match(stale.payload.content,/updated/);
  for(let n=1;n<STEPS.length-1;n++){const i=fake(owner,action(p,'next'));await ctrl.handle(i);p=i.payload;assert.equal(count,0);}
  const finishId=action(p,'finish'),finish=fake(owner,finishId);await ctrl.handle(finish);assert.equal(count,1);assert.equal(finish.payload.content,'saved');
  const duplicate=fake(owner,finishId);await ctrl.handle(duplicate);assert.equal(count,1);assert.match(duplicate.payload.content,/expired/);
});
test('cancel and inactivity expiration never save a draft',async()=>{
  let t=1,n=0;const ctrl=createSetupWizard({load:async()=>null,save:async()=>{n++;},now:()=>t});
  const init=fake();await ctrl.start(init);const cancel=fake(owner,action(init.payload,'cancel'));await ctrl.handle(cancel);assert.match(cancel.payload.content,/cancelled/);assert.equal(n,0);
  const fresh=fake();await ctrl.start(fresh);t+=16*60*1000;const expired=fake(owner,action(fresh.payload,'next'));await ctrl.handle(expired);assert.match(expired.payload.content,/expired/);assert.equal(n,0);
});
test('AutoSetup registration is limited to Manage Server',()=>{const cmd=commands.find(c=>c.name==='autosetup');assert.equal(cmd.default_member_permissions,'32');assert.deepEqual(cmd.options,[]);});
