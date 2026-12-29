import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PULSE_STATS_SQL,runPulseQuery} from '../src/pulse-queries.js';
test('hourly query uses explicit quoted AS alias instead of PostgreSQL HOUR bare alias',()=>{
  assert.match(PULSE_STATS_SQL.hourly,/extract\(hour FROM utc_hour AT TIME ZONE 'UTC'\)::int AS "hour"/);
  assert.match(PULSE_STATS_SQL.hourly,/GROUP BY 1 ORDER BY 1/);
  assert.doesNotMatch(PULSE_STATS_SQL.hourly,/::int\s+hour(?:\s|,)/i);
});
test('all analytics queries have bounded date parameters and preserve expected result aliases',()=>{
  for(const sql of Object.values(PULSE_STATS_SQL)){assert.match(sql,/\$1/);assert.match(sql,/\$2::(?:date|timestamptz)/);assert.match(sql,/\$3::(?:date|timestamptz)/);}
  assert.match(PULSE_STATS_SQL.daily,/AS day/);assert.match(PULSE_STATS_SQL.channels,/AS previous/);
});
test('named query runner passes bound parameters without modifying them',async()=>{
  const params=['guild','start','end'];
  const result=await runPulseQuery(async(sql,args)=>{assert.equal(sql,PULSE_STATS_SQL.unique);assert.equal(args,params);return {rows:[{n:4}]}},'unique',params,true);
  assert.deepEqual(result,{n:4});
});
test('query errors retain SQLSTATE and name of failing statement',async()=>{
  const err=Object.assign(new Error('syntax error'),{code:'42601'});const original=console.error;console.error=()=>{};
  try{await assert.rejects(runPulseQuery(async()=>{throw err},'hourly',[]),e=>e.code==='42601'&&e.pulseQuery==='hourly');}finally{console.error=original;}
});
