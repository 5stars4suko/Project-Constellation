/** Pulse read queries. Explicit AS aliases avoid PostgreSQL keyword ambiguity. */
export const PULSE_STATS_SQL=Object.freeze({
  daily:`SELECT d.day::text AS day,d.messages,d.joins,d.leaves,d.voice_minutes,d.samples,d.members,
    coalesce(u.active,0)::int AS active
    FROM pulse_daily d LEFT JOIN
      (SELECT day,count(*) FILTER (WHERE messages>0 OR voice>0) AS active
       FROM pulse_users WHERE guild_id=$1 AND day BETWEEN $2::date AND $3::date GROUP BY day) u
      ON u.day=d.day
    WHERE d.guild_id=$1 AND d.day BETWEEN $2::date AND $3::date ORDER BY d.day`,
  unique:`SELECT count(DISTINCT user_key)::int AS n FROM pulse_users
    WHERE guild_id=$1 AND day BETWEEN $2::date AND $3::date AND (messages>0 OR voice>0)`,
  retention:`SELECT count(*)::int AS eligible,
    count(*) FILTER (WHERE left_at IS NULL OR left_at>=joined_at+interval '7 days')::int AS retained
    FROM pulse_cohorts WHERE guild_id=$1 AND valid
    AND joined_at+interval '7 days'>=$2::timestamptz AND joined_at+interval '7 days'<$3::timestamptz
    AND joined_at+interval '7 days'<=now()`,
  hourly:`SELECT extract(hour FROM utc_hour AT TIME ZONE 'UTC')::int AS "hour",
    sum(messages)::bigint AS messages,sum(voice)::bigint AS voice
    FROM pulse_hours WHERE guild_id=$1 AND utc_hour>=$2::timestamptz AND utc_hour<$3::timestamptz
    GROUP BY 1 ORDER BY 1`,
  channels:`SELECT channel_id,
    coalesce(sum(messages) FILTER (WHERE day BETWEEN $2::date AND $3::date),0)::bigint AS messages,
    coalesce(sum(messages) FILTER (WHERE day BETWEEN $4::date AND $5::date),0)::bigint AS previous,
    coalesce(sum(voice) FILTER (WHERE day BETWEEN $2::date AND $3::date),0)::bigint AS voice
    FROM pulse_channels WHERE guild_id=$1 AND day BETWEEN $4::date AND $3::date
    GROUP BY channel_id ORDER BY messages DESC,voice DESC`,
  participation:`SELECT
    (SELECT count(DISTINCT event_id)::int FROM eclipse_players WHERE guild_id=$1 AND joined_at>=$2::timestamptz AND joined_at<$3::timestamptz) AS events,
    (SELECT count(DISTINCT user_id)::int FROM eclipse_players WHERE guild_id=$1 AND joined_at>=$2::timestamptz AND joined_at<$3::timestamptz) AS event_members,
    (SELECT count(DISTINCT w.id)::int FROM wars w JOIN war_guilds g ON g.war_id=w.id WHERE g.guild_id=$1 AND w.status='complete' AND w.finalized_at>=$2::timestamptz AND w.finalized_at<$3::timestamptz) AS wars,
    (SELECT count(DISTINCT w.id)::int FROM wars w JOIN war_guilds g ON g.war_id=w.id WHERE g.guild_id=$1 AND w.status='complete' AND w.winner=g.side AND w.finalized_at>=$2::timestamptz AND w.finalized_at<$3::timestamptz) AS wins`,
  invites:`SELECT label,sum(joins)::int AS joins FROM pulse_invite_daily
    WHERE guild_id=$1 AND day BETWEEN $2::date AND $3::date GROUP BY label ORDER BY joins DESC LIMIT 15`
});
export async function runPulseQuery(query,name,params,single=false){
  if(!Object.hasOwn(PULSE_STATS_SQL,name))throw new Error('Unknown Pulse query.');
  try{const result=await query(PULSE_STATS_SQL[name],params);return single?result.rows[0]||null:result;}
  catch(error){
    // Name the failing statement without logging user data or query parameters.
    error.pulseQuery=name;
    if(error.code)console.error('Pulse SQL ['+name+']',String(error.code),error.message);
    throw error;
  }
}
