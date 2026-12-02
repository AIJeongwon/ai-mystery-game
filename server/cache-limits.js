// 한도 확인과 증가를 한 스크립트에서 실행해 여러 API 연결의 동시 요청도 같은 상한을 지킨다.
const TAKE_SLOT = `
if tonumber(redis.call('HGET', KEYS[1], 'usd') or '0') >= tonumber(ARGV[1]) then
  return 'budget'
end
if tonumber(redis.call('GET', KEYS[2]) or '0') >= tonumber(ARGV[2]) then
  return 'quota'
end
if tonumber(redis.call('GET', KEYS[3]) or '0') >= tonumber(ARGV[3]) then
  return 'rate_limit'
end
redis.call('INCR', KEYS[3])
redis.call('EXPIRE', KEYS[3], 120)
redis.call('INCR', KEYS[2])
redis.call('EXPIRE', KEYS[2], ARGV[4])
redis.call('SADD', KEYS[4], ARGV[5])
redis.call('EXPIRE', KEYS[4], ARGV[4])
return ''
`;

export async function reserveCacheSlot(cache, { usageKey, callsKey, minuteKey, clientsKey, ip, limits, dayTtl }) {
  const reason = await cache.eval(TAKE_SLOT, {
    keys: [usageKey, callsKey, minuteKey, clientsKey],
    arguments: [limits.dailyBudgetUsd, limits.perClientDaily, limits.perClientMinute, dayTtl, ip].map(String),
  });
  return reason || null;
}

// 이미 조회한 코드는 반복 허용하고, 만료된 기록을 뺀 새 코드 수만 제한한다.
const NOTE_CHECK = `
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', tonumber(ARGV[1]) - tonumber(ARGV[2]))
if redis.call('ZSCORE', KEYS[1], ARGV[4]) then
  return 1
end
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[3]) then
  return 0
end
redis.call('ZADD', KEYS[1], ARGV[1], ARGV[4])
redis.call('PEXPIRE', KEYS[1], ARGV[2])
return 1
`;

export async function noteCacheCheck(cache, { key, hash, now, windowMs, maxChecks }) {
  return (await cache.eval(NOTE_CHECK, {
    keys: [key],
    arguments: [now, windowMs, maxChecks, hash].map(String),
  })) === 1;
}
