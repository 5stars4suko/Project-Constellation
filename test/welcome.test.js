import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_WELCOME,validateWelcomeTemplate,renderWelcome,welcomePayload} from '../src/welcome-core.js';
const id='123456789012345678';
test('welcome placeholders render with multiline custom content',()=>{
  const msg=validateWelcomeTemplate('Hello {member} ({username})!\nWelcome to {server}; member #{member_count}.');
  assert.equal(renderWelcome(msg,{id,username:'Alex',server:'Test SMP',memberCount:12}),'Hello <@'+id+'> (Alex)!\nWelcome to Test SMP; member #12.');
  assert.ok(DEFAULT_WELCOME.includes('{member}'));
});
test('welcome mentions are restricted to newly joining user and mass mention tokens neutralized',()=>{
  const payload=welcomePayload('@everyone @here <@&123> <@222> {member}',{id,user:{username:'Alex'},guild:{name:'Test',memberCount:3}});
  assert.deepEqual(payload.allowedMentions,{parse:[],users:[id],roles:[],repliedUser:false});
  assert.ok(!payload.content.includes('@everyone'));assert.ok(!payload.content.includes('@here'));
  assert.throws(()=>validateWelcomeTemplate('   '));assert.throws(()=>validateWelcomeTemplate('x'.repeat(1501)));
  assert.ok(renderWelcome('{server}'.repeat(500),{server:'x'.repeat(100)}).length<=2000);
});
