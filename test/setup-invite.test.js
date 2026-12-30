import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inviteCandidates,resolveSetupInvite,publicDiscovery} from '../src/setup-invite.js';
import {INSTALL_PERMISSIONS} from '../src/info-content.js';
import {commands} from '../src/commands.js';
const existing='https://discord.gg/existing',generated='https://discord.gg/generated',custom='https://discord.gg/custom';
function fixture(specs=[],fetchInvite=async()=>({})){
  const everyone={id:'everyone'},me={id:'bot'},calls=[],channels=new Map();
  const guild={id:'guild',systemChannelId:'system',roles:{everyone},members:{me},client:{fetchInvite},channels:{fetch:async()=>channels,cache:channels}};
  for(const spec of specs){
    const c={id:spec.id||spec.name,name:spec.name,guildId:spec.guildId||guild.id,type:spec.type??0,nsfw:spec.nsfw??false,rawPosition:spec.position??0,
      permissionsFor(target){return {has(bits){return target===everyone?spec.public!==false:spec.bot!==false;}};},
      async createInvite(opts){calls.push({id:c.id,opts});if(spec.error)throw Object.assign(new Error('Discord error'),{code:spec.error});return {url:generated};}};
    channels.set(c.id,c);
  }
  return {guild,channels,calls};
}
test('new public setup automatically makes a permanent non-temporary unlimited invite',async()=>{
  const {guild,calls}=fixture([{name:'general'},{name:'welcome'}]);
  const result=await resolveSetupInvite(guild);
  assert.equal(result.invite,generated);assert.equal(result.status,'created');assert.equal(result.channelId,'welcome');
  assert.equal(calls.length,1);assert.equal(calls[0].opts.maxAge,0);assert.equal(calls[0].opts.maxUses,0);assert.equal(calls[0].opts.temporary,false);
});
test('invite destinations must be eligible public text channels with bot permission',()=>{
  const {guild,channels}=fixture([{name:'welcome',public:false},{name:'staff'},{name:'voice',type:2},{name:'adult',nsfw:true},{name:'general',bot:false},{name:'foreign',guildId:'another'},{name:'celestial-chat'},{name:'system',id:'system'},{name:'chat'},{name:'other'}]);
  assert.deepEqual(inviteCandidates(guild,channels.values(),null,['system']).map(c=>c.id),['chat','other']);
});
test('private, undiscoverable, and moderation hidden servers never generate invites',async()=>{
  for(const values of [{visibility:'private'},{discovery:false},{nexus_hidden:true}]){
    const {guild,calls}=fixture([{name:'welcome'}]);
    const result=await resolveSetupInvite(guild,{},values,{refresh:true});assert.equal(result.status,'private');assert.equal(result.invite,null);assert.equal(calls.length,0);
  }
  assert.equal(publicDiscovery({visibility:'public',discovery:true}),true);
});
test('explicit custom and existing invite are preserved without creating duplicates',async()=>{
  const {guild,calls}=fixture([{name:'welcome'}]);
  assert.deepEqual(await resolveSetupInvite(guild,{invite:existing},{invite:custom}),{invite:custom,status:'custom'});
  assert.deepEqual(await resolveSetupInvite(guild,{invite:existing}),{invite:existing,status:'reused'});assert.equal(calls.length,0);
});
test('unknown invite is automatically regenerated, transient lookup errors keep existing links',async()=>{
  const revoked=fixture([{name:'welcome'}],async()=>{throw Object.assign(new Error('Unknown invite'),{code:10006});});
  assert.equal((await resolveSetupInvite(revoked.guild,{invite:existing})).invite,generated);assert.equal(revoked.calls[0].opts.unique,true);
  const transient=fixture([{name:'welcome'}],async()=>{throw new Error('Unavailable');});
  assert.equal((await resolveSetupInvite(transient.guild,{invite:existing})).invite,existing);assert.equal(transient.calls.length,0);
});
test('explicit refresh creates a unique new link while failed refresh preserves existing',async()=>{
  const {guild,calls}=fixture([{name:'welcome'}]);
  assert.equal((await resolveSetupInvite(guild,{invite:existing},{},{refresh:true})).invite,generated);assert.equal(calls[0].opts.unique,true);
  const failed=fixture([{name:'welcome',bot:false}]);
  assert.deepEqual(await resolveSetupInvite(failed.guild,{invite:existing},{},{refresh:true}),{invite:existing,status:'unavailable'});
});
test('setup can finish with no invite if permissions are absent; channel-specific failures fall back',async()=>{
  const failure=fixture([{name:'welcome',public:false}]);
  assert.deepEqual(await resolveSetupInvite(failure.guild),{invite:null,status:'unavailable'});
  const fallback=fixture([{name:'welcome',error:50013},{name:'general'}]);
  assert.equal((await resolveSetupInvite(fallback.guild)).channelId,'general');assert.equal(fallback.calls.length,2);
});
test('new install requests Create Invite and setup exposes optional refresh',()=>{
  assert.equal(BigInt(INSTALL_PERMISSIONS)&1n,1n);
  const cmd=commands.find(c=>c.name==='setup');
  assert.ok(cmd.options.find(o=>o.name==='refresh_invite'&&o.type===5&&!o.required));
  assert.ok(cmd.options.find(o=>o.name==='invite'&&!o.required));
});
