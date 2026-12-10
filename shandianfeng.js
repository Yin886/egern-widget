// 闪电蜂换电 Egern 小组件（原型，待接入小程序接口）
// 数据来源优先级：ctx.env.API_URL+TOKEN 实时请求 > ctx.storage 缓存（抓包脚本写入）
// env: API_URL, TOKEN, METHOD(GET/POST), BODY(JSON字符串), POLICY(可选，默认 DIRECT)
function pick(obj, keys) {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  for (const v of Object.values(obj)) {
    if (v && typeof v === 'object') { const r = pick(v, keys); if (r !== undefined) return r; }
  }
  return undefined;
}
function normalize(raw) {
  if (!raw) return null;
  let soc = pick(raw, ['soc','SOC','battery','batteryLevel','electricity','power','percent','percentage','remainingPower','batteryPercent','charge','capacity']);
  if (typeof soc === 'string') soc = parseFloat(soc);
  if (typeof soc === 'number' && soc > 0 && soc <= 1) soc = Math.round(soc * 100);
  const remain = pick(raw, ['remainDays','remainingDays','expireDays','leftDays','remainTime','remainingTime','expireTime','endTime','validDays']);
  const status = pick(raw, ['statusText','batteryStatus','stateText','status','state']);
  const updated = pick(raw, ['updateTime','updatedAt','reportTime','time','timestamp']);
  if (soc === undefined || isNaN(soc)) return null;
  return { soc: Math.max(0, Math.min(100, Math.round(soc))), remain, status, updated };
}
export default async function (ctx) {
  let data = null, source = '';
  const url = (ctx.env.API_URL || '').trim();
  if (url) {
    try {
      const method = (ctx.env.METHOD || 'GET').toUpperCase();
      const headers = { 'Content-Type': 'application/json' };
      if (ctx.env.TOKEN) headers['Authorization'] = ctx.env.TOKEN.startsWith('Bearer ') ? ctx.env.TOKEN : 'Bearer ' + ctx.env.TOKEN;
      const opts = { headers, timeout: 10000, policy: ctx.env.POLICY || 'DIRECT' };
      if (method === 'POST' && ctx.env.BODY) opts.body = ctx.env.BODY;
      const resp = method === 'POST' ? await ctx.http.post(url, opts) : await ctx.http.get(url, opts);
      data = normalize(await resp.json());
      if (data) { source = '实时'; ctx.storage.setJSON('shandianfeng_cache', { ...data, cachedAt: Date.now() }); }
    } catch (e) { /* fall through to cache */ }
  }
  if (!data) {
    const cache = ctx.storage.getJSON('shandianfeng_cache');
    if (cache && cache.soc !== undefined) { data = cache; source = '缓存'; }
  }
  const refreshAfter = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  if (!data) {
    return { type: 'widget', refreshAfter, padding: 14, gap: 6, backgroundColor: '#14342B', children: [
      { type: 'text', text: '⚡ 闪电蜂换电', font: { size: 13, weight: 'semibold' }, textColor: '#FFFFFF' },
      { type: 'text', text: '待接入', font: { size: 28, weight: 'bold' }, textColor: '#FFB020' },
      { type: 'text', text: '打开一次小程序完成抓包后\n这里显示实时电量', font: { size: 11 }, textColor: '#FFFFFFAA' },
    ]};
  }
  const color = data.soc <= 20 ? '#FF453A' : data.soc <= 40 ? '#FFB020' : '#30D158';
  const barW = Math.round(120 * data.soc / 100);
  const bar = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 10'><rect width='120' height='10' rx='5' fill='%23FFFFFF33'/><rect width='${barW}' height='10' rx='5' fill='${encodeURIComponent(color)}'/></svg>`;
  const children = [
    { type: 'stack', direction: 'row', alignItems: 'center', children: [
      { type: 'text', text: '⚡ 闪电蜂', font: { size: 13, weight: 'semibold' }, textColor: '#FFFFFF' },
      { type: 'spacer' },
      { type: 'text', text: source, font: { size: 10 }, textColor: '#FFFFFF88' },
    ]},
    { type: 'text', text: data.soc + '%', font: { size: 40, weight: 'bold' }, textColor: color },
    { type: 'image', src: bar, width: 120, height: 10 },
  ];
  if (data.remain !== undefined) children.push({ type: 'text', text: '剩余 ' + data.remain, font: { size: 12 }, textColor: '#FFFFFFCC' });
  if (data.status !== undefined && typeof data.status !== 'object') children.push({ type: 'text', text: String(data.status), font: { size: 11 }, textColor: '#FFFFFF99' });
  if (data.updated) children.push({ type: 'text', text: String(data.updated), font: { size: 10 }, textColor: '#FFFFFF77' });
  return { type: 'widget', refreshAfter, padding: 14, gap: 6, backgroundColor: '#14342B', children };
}
