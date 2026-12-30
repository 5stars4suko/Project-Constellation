import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitCamera,zoomCamera} from '../web/map.js';
test('camera centers a single distant star at a useful scale',()=>{
  const c=fitCamera([{x:1200,y:1000,size:82}],600,400);
  assert.ok(c.scale>.8);
  assert.ok(Math.abs(c.tx+1200*c.scale-300)<1);
  assert.ok(Math.abs(c.ty+1000*c.scale-200)<8);
});
test('camera fits widely separated stars and labels',()=>{
  const stars=[{x:100,y:80,size:50},{x:900,y:1400,size:82},{x:2500,y:350,size:50}];
  const c=fitCamera(stars,700,500);
  for(const n of stars){
    assert.ok(c.tx+(n.x-70)*c.scale>=0);
    assert.ok(c.tx+(n.x+70)*c.scale<=700);
    assert.ok(c.ty+(n.y-n.size/2-40)*c.scale>=0);
    assert.ok(c.ty+(n.y+n.size/2+45)*c.scale<=500);
  }
});
test('cursor-centered zoom preserves the world coordinate and clamps zoom',()=>{
  const c={scale:.7,tx:10,ty:-90},x=100,y=200,d=zoomCamera(c,100,x,y);
  assert.equal(d.scale,3.5);
  assert.ok(Math.abs((x-d.tx)/d.scale-(x-c.tx)/c.scale)<1e-8);
  assert.ok(Math.abs((y-d.ty)/d.scale-(y-c.ty)/c.scale)<1e-8);
  assert.equal(zoomCamera(c,.0001,x,y).scale,.04);
});
test('empty map has a valid centered camera',()=>assert.deepEqual(fitCamera([],400,300),{scale:1,tx:200,ty:150}));
