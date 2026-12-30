import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planLayout,inferLayoutStyle,AUTO_TARGETS} from '../src/auto-layout.js';
const c=(id,name,type=0)=>({id,name,type});
test('layout scanner reuses obvious channels and styles new channels like the server',()=>{
  const channels=[c('1','\u{1F44B}\u30fbwelcome'),c('2','\u{1F4E2}\u30fbannouncements'),c('3','\u{1F4AC}\u30fbgeneral'),c('4','\u{1F3AE}\u30fbminecraft'),c('5','\u2726 COMMUNITY \u2726',4)];
  const plan=planLayout(channels,null,()=>true);
  assert.equal(plan.items.find(x=>x.key==='welcomeChannel').channelId,'1');
  assert.equal(plan.items.find(x=>x.key==='announcements').channelId,'2');
  assert.equal(plan.items.find(x=>x.key==='celestialChannel').channelId,null);
  assert.match(plan.items.find(x=>x.key==='celestialChannel').name,/\u30fbcelestial-chat$/);
  assert.match(plan.categoryName,/PROJECT CONSTELLATION/);
  assert.equal(plan.items.length,7);
});
test('existing category is reused, private reports cannot use ineligible public channels, prior settings prioritized',()=>{
  const channels=[c('1','welcome'),c('2','greetings'),c('3','analytics'),c('4','Project Constellation',4),c('5','general')];
  const plan=planLayout(channels,{welcome_channel:'2'},(ch,t)=>!t.private);
  assert.equal(plan.categoryId,'4');
  assert.equal(plan.items.find(x=>x.key==='welcomeChannel').channelId,'2');
  assert.equal(plan.items.find(x=>x.key==='reports').channelId,null);
  assert.equal(plan.items.find(x=>x.key==='reports').private,true);
  assert.equal(plan.items.find(x=>x.key==='celestialChannel').channelId,null);
});
test('plain and bracketed style names remain bounded and meaningful',()=>{
  const plain=inferLayoutStyle([c('a','general'),c('b','news')]);assert.equal(plain.nameFor(AUTO_TARGETS[0]),'welcome');assert.equal(plain.categoryName,'Project Constellation');
  const patterned=inferLayoutStyle([c('a','\u300c\u{1F4AC}\u300dgeneral'),c('b','\u300c\u{1F4E2}\u300dnews')]);assert.match(patterned.nameFor(AUTO_TARGETS[0]),/\u300c.*\u300dwelcome/);assert.ok(patterned.nameFor(AUTO_TARGETS[0]).length<=100);
});
test('small-cap channel styles are recognized and reproduced',()=>{
  const channels=[c('1','🖐・ᴡᴇʟᴄᴏᴍᴇ'),c('2','📢・ᴀɴɴᴏᴜɴᴄᴇᴍᴇɴᴛꜱ'),c('3','💬・ɢᴇɴᴇʀᴀʟ')];
  const p=planLayout(channels,null,()=>true);assert.equal(p.items.find(i=>i.key==='welcomeChannel').channelId,'1');assert.match(p.items.find(i=>i.key==='celestialChannel').name,/ᴄᴇʟᴇꜱᴛɪᴀʟ/);
});
