// 闪电蜂换电 Scriptable 桌面小组件（独立版，不依赖 Egern 开关）
// 使用：Scriptable 新建脚本，粘贴本文件；抓包确认接口后填下面三项；
// 桌面长按添加 Scriptable 小组件，长按编辑选本脚本。
const API_URL = "";        // 待填：小程序电量接口地址
const TOKEN = "";          // 待填：登录凭证（抓包得到）
const METHOD = "GET";      // GET 或 POST
const BODY = "";           // POST 时的 JSON 字符串，没有就留空

function pick(obj, keys) {
  if (!obj || typeof obj !== "object") return undefined;
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null && obj[k] !== "") return obj[k];
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object") { const r = pick(v, keys); if (r !== undefined) return r; }
  }
  return undefined;
}
function normalize(raw) {
  if (!raw) return null;
  let soc = pick(raw, ["soc","SOC","battery","batteryLevel","electricity","power","percent","percentage","remainingPower","batteryPercent","charge","capacity"]);
  if (typeof soc === "string") soc = parseFloat(soc);
  if (typeof soc === "number" && soc > 0 && soc <= 1) soc = Math.round(soc * 100);
  if (soc === undefined || isNaN(soc)) return null;
  return {
    soc: Math.max(0, Math.min(100, Math.round(soc))),
    remain: pick(raw, ["remainDays","remainingDays","expireDays","leftDays","remainTime","remainingTime","expireTime","endTime","validDays"]),
    status: pick(raw, ["statusText","batteryStatus","stateText","status","state"]),
    updated: pick(raw, ["updateTime","updatedAt","reportTime","time","timestamp"]),
  };
}
async function fetchData() {
  if (!API_URL) return null;
  const req = new Request(API_URL);
  req.method = METHOD;
  req.headers = { "Content-Type": "application/json" };
  if (TOKEN) req.headers["Authorization"] = TOKEN.startsWith("Bearer ") ? TOKEN : "Bearer " + TOKEN;
  if (METHOD === "POST" && BODY) req.body = BODY;
  req.timeoutInterval = 10;
  return normalize(await req.loadJSON());
}
let data = null, source = "";
try {
  data = await fetchData();
  if (data) { source = "实时"; Keychain.set("shandianfeng_cache", JSON.stringify({ ...data, cachedAt: Date.now() })); }
} catch (e) {}
if (!data && Keychain.contains("shandianfeng_cache")) {
  try { data = JSON.parse(Keychain.get("shandianfeng_cache")); source = "缓存"; } catch (e) {}
}
const w = new ListWidget();
const grad = new LinearGradient();
grad.colors = [new Color("#14342B"), new Color("#0B1F19")];
grad.locations = [0, 1];
w.backgroundGradient = grad;
w.setPadding(14, 14, 14, 14);
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
const title = w.addText("⚡ 闪电蜂换电" + (source ? "  · " + source : ""));
title.font = Font.semiboldSystemFont(13);
title.textColor = Color.white();
w.addSpacer(6);
if (!data) {
  const t = w.addText("待接入");
  t.font = Font.boldSystemFont(28); t.textColor = new Color("#FFB020");
  w.addSpacer(4);
  const s = w.addText("抓包确认接口后\n这里显示实时电量");
  s.font = Font.systemFont(11); s.textColor = new Color("#FFFFFFAA");
} else {
  const color = data.soc <= 20 ? "#FF453A" : data.soc <= 40 ? "#FFB020" : "#30D158";
  const big = w.addText(data.soc + "%");
  big.font = Font.boldSystemFont(40); big.textColor = new Color(color);
  const filled = Math.round(data.soc / 10);
  const bar = w.addText("█".repeat(filled) + "░".repeat(10 - filled));
  bar.font = Font.systemFont(12); bar.textColor = new Color(color);
  if (data.remain !== undefined) {
    const r = w.addText("剩余 " + data.remain);
    r.font = Font.systemFont(12); r.textColor = new Color("#FFFFFFCC");
  }
  if (data.status !== undefined && typeof data.status !== "object") {
    const s = w.addText(String(data.status));
    s.font = Font.systemFont(11); s.textColor = new Color("#FFFFFF99");
  }
  if (data.updated) {
    const u = w.addText(String(data.updated));
    u.font = Font.systemFont(10); u.textColor = new Color("#FFFFFF77");
  }
}
if (config.runsInWidget) Script.setWidget(w);
else await w.presentSmall();
Script.complete();
