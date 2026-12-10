// 闪电蜂换电 Scriptable 桌面小组件（半自动版，不依赖 Egern）
// - 套餐剩余：按到期时间实时倒计时（到期后改 EXPIRY 这一行）
// - 电量：上次查看值。更新方法二选一：
//   1) 长按桌面小组件 → 编辑小组件 → 参数里填当前电量数字（如 85）
//   2) 打开 Scriptable 点运行本脚本，弹窗里填电量
// - 点小组件直达闪电蜂小程序电量页
// 以后若确认到接口，填 API_URL/TOKEN 即可切实时版。
const API_URL = "";
const TOKEN = "";
const METHOD = "GET";
const BODY = "";
const EXPIRY = "2026-12-30T09:07:49+08:00"; // 套餐到期，续费后改这里
const OPEN_URL = "weixin://app/wx5aa333606550dfd5/jumpWxa/?userName=gh_c09aa9e4240b";
const DEFAULT_SOC = 99;
const DEFAULT_AT = "2026-12-10T18:25:03+08:00";
const KEY = "shandianfeng_semi";

function load() {
  if (Keychain.contains(KEY)) {
    try { return JSON.parse(Keychain.get(KEY)); } catch (e) {}
  }
  return { soc: DEFAULT_SOC, at: Date.parse(DEFAULT_AT) };
}
function save(soc) {
  const data = { soc: Math.max(0, Math.min(100, Math.round(soc))), at: Date.now() };
  Keychain.set(KEY, JSON.stringify(data));
  return data;
}
function pick(obj, keys) {
  if (!obj || typeof obj !== "object") return undefined;
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null && obj[k] !== "") return obj[k];
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object") { const r = pick(v, keys); if (r !== undefined) return r; }
  }
  return undefined;
}
async function fetchSoc() {
  if (!API_URL) return null;
  const req = new Request(API_URL);
  req.method = METHOD;
  req.headers = { "Content-Type": "application/json" };
  if (TOKEN) req.headers["Authorization"] = TOKEN.startsWith("Bearer ") ? TOKEN : "Bearer " + TOKEN;
  if (METHOD === "POST" && BODY) req.body = BODY;
  req.timeoutInterval = 10;
  const raw = await req.loadJSON();
  let soc = pick(raw, ["soc","SOC","battery","batteryLevel","electricity","power","percent","percentage","remainingPower","batteryPercent"]);
  if (typeof soc === "string") soc = parseFloat(soc);
  if (typeof soc === "number" && soc > 0 && soc <= 1) soc = soc * 100;
  return (soc === undefined || isNaN(soc)) ? null : soc;
}
function fmtAt(ts) {
  const d = new Date(ts), now = new Date();
  const hm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay ? "今天 " + hm : (d.getMonth() + 1) + "月" + d.getDate() + "日 " + hm;
}
function countdown() {
  const ms = Date.parse(EXPIRY) - Date.now();
  if (ms <= 0) return { text: "套餐已到期", urgent: true };
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  return { text: "套餐剩余 " + days + "天" + hours + "小时", urgent: days < 3 };
}

let data = load();
let live = false;
// 小组件参数填了电量数字且与已存不同 → 更新
const param = (args.widgetParameter || "").trim();
if (param && !isNaN(parseFloat(param)) && Math.round(parseFloat(param)) !== data.soc) {
  data = save(parseFloat(param));
}
try {
  const soc = await fetchSoc();
  if (soc !== null) { data = save(soc); live = true; }
} catch (e) {}
// 在 Scriptable 里手动运行 → 弹窗更新电量
if (!config.runsInWidget) {
  const alert = new Alert();
  alert.title = "闪电蜂换电";
  alert.message = "填当前电量（%），留空不改";
  alert.addTextField("如 85", "");
  alert.addAction("保存");
  alert.addCancelAction("取消");
  const idx = await alert.presentAlert();
  const val = alert.textFieldValue(0).trim();
  if (idx === 0 && val && !isNaN(parseFloat(val))) data = save(parseFloat(val));
}

const w = new ListWidget();
const grad = new LinearGradient();
grad.colors = [new Color("#14342B"), new Color("#0B1F19")];
grad.locations = [0, 1];
w.backgroundGradient = grad;
w.setPadding(14, 14, 14, 14);
w.url = OPEN_URL;
w.refreshAfterDate = new Date(Date.now() + 60 * 60 * 1000);

const title = w.addText("⚡ 闪电蜂换电");
title.font = Font.semiboldSystemFont(13);
title.textColor = Color.white();
w.addSpacer(4);

const color = data.soc <= 20 ? "#FF453A" : data.soc <= 40 ? "#FFB020" : "#30D158";
const big = w.addText(data.soc + "%");
big.font = Font.boldSystemFont(40);
big.textColor = new Color(color);
const filled = Math.round(data.soc / 10);
const bar = w.addText("█".repeat(filled) + "░".repeat(10 - filled));
bar.font = Font.systemFont(12);
bar.textColor = new Color(color);
w.addSpacer(4);

const cd = countdown();
const remain = w.addText(cd.text);
remain.font = Font.semiboldSystemFont(12);
remain.textColor = new Color(cd.urgent ? "#FF453A" : "#FFFFFFCC");
const sub = w.addText(live ? "实时电量" : "上次查看 " + fmtAt(data.at) + " · 点我直达");
sub.font = Font.systemFont(10);
sub.textColor = new Color("#FFFFFF88");

if (config.runsInWidget) Script.setWidget(w);
else await w.presentSmall();
Script.complete();
