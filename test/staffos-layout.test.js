import test from 'node:test';
import assert from 'node:assert/strict';
import {ROLES,CATEGORIES,permissionPlan} from '../src/staffos-layout.js';
import {commands} from '../src/commands.js';
const ids={everyone:'everyone',bot:'bot',...Object.fromEntries(ROLES.map(r=>[r.name,r.name]))};
const overwrites=access=>Object.fromEntries(permissionPlan(access,ids).map(o=>[o.id,o]));
test('StaffOS template contains requested names and order',()=>{
 assert.deepEqual(ROLES.map(x=>x.name),['Founder','Administrator','Moderator','Support Team','Server Owner','StaffOS User','Member']);
 assert.equal(CATEGORIES.length,4);
 assert.equal(CATEGORIES.flatMap(x=>x.channels).length,15);
 assert.equal(new Set(CATEGORIES.flatMap(x=>x.channels.map(c=>c.name))).size,15);
 assert.equal(ROLES[0].permissions.includes('Administrator'),true);
 assert.equal(ROLES[1].permissions.includes('Administrator'),true);
 for(const bad of ['Administrator','ManageRoles','ManageChannels'])assert.equal(ROLES[2].permissions.includes(bad),false);
});
test('private access is restricted to the intended roles',()=>{
 for(const access of ['owners','staff','development']){
  const m=overwrites(access);
  assert.ok(m.everyone.deny.includes('ViewChannel'));
  assert.ok(m.Member.deny.includes('ViewChannel'));
  assert.ok(m['StaffOS User'].deny.includes('ViewChannel'));
  assert.ok(m.bot.allow.includes('ViewChannel'));
 }
 assert.ok(overwrites('owners')['Server Owner'].allow.includes('ViewChannel'));
 assert.ok(overwrites('staff')['Server Owner'].deny.includes('ViewChannel'));
 assert.ok(overwrites('staff')['Support Team'].allow.includes('SendMessages'));
 assert.ok(overwrites('development').Moderator.deny.includes('ViewChannel'));
 assert.ok(overwrites('development')['Support Team'].deny.includes('ViewChannel'));
});
test('information is read-only, support is writable, role overrides are disjoint',()=>{
 assert.ok(overwrites('read').everyone.deny.includes('SendMessages'));
 assert.ok(overwrites('read').Moderator.allow.includes('SendMessages'));
 assert.ok(overwrites('guide')['Support Team'].allow.includes('SendMessages'));
 assert.ok(overwrites('support')['Support Team'].allow.includes('ManageMessages'));
 for(const cat of CATEGORIES)for(const a of [cat.access,...cat.channels.map(c=>c.access)])for(const o of permissionPlan(a,ids)){
  assert.ok(o.allow.every(p=>!o.deny.includes(p)));
 }
});
test('setup command requires Administrator and confirmation',()=>{
 const command=commands.find(c=>c.name==='staffos');
 assert.equal(command.default_member_permissions,'8');
 assert.equal(command.options[0].name,'setup');
 assert.equal(command.options[0].options[0].name,'confirm');
});
