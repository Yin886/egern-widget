// 闪电蜂换电电量小组件（深海绿电量环大版 v3）
// Token 优先读自动捕获存入的 storage，其次读 Env 的 AUTHORIZATION。
// Token 只保存在手机本地，不要把真实 Token 写进这个文件。

function gradient(colors) {
  return {
    type: "linear",
    colors,
    stops: colors.length === 3 ? [0, 0.55, 1] : undefined,
    startPoint: { x: 0, y: 0 },
    endPoint: { x: 1, y: 1 }
  };
}

function header(rightText) {
  return {
    type: "stack",
    direction: "row",
    alignItems: "center",
    gap: 5,
    children: [
      { type: "image", src: "sf-symbol:bolt.fill", width: 13, height: 13, color: "#FFFFFFEE" },
      { type: "text", text: "闪电蜂换电", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFEE" },
      { type: "spacer" },
      ...(rightText
        ? [{ type: "text", text: rightText, font: { size: "caption2", weight: "medium" }, textColor: "#FFFFFFAA", maxLines: 1 }]
        : [])
    ]
  };
}

function messageWidget(refreshAfter, colors, title, subtitle) {
  return {
    type: "widget",
    padding: 16,
    refreshAfter,
    backgroundGradient: gradient(colors),
    children: [
      header(),
      { type: "spacer" },
      { type: "text", text: title, font: { size: "title3", weight: "bold" }, textColor: "#FFFFFF", maxLines: 1, minScale: 0.8 },
      { type: "spacer", length: 4 },
      { type: "text", text: subtitle, font: { size: "caption1" }, textColor: "#FFFFFFCC", maxLines: 2, minScale: 0.8 },
      { type: "spacer" }
    ]
  };
}

// byVip 字段格式未完全确认，做防御式解析：日期字符串 / 时间戳 / 含到期字段的对象都认。
function packageText(byVip) {
  let raw = byVip;
  if (raw && typeof raw === "object") {
    raw = raw.endTime || raw.expireTime || raw.endDate || raw.expireDate || raw.validUntil || null;
  }
  if (raw == null || raw === "") return "";
  let t = typeof raw === "number" ? raw : Date.parse(String(raw).replace(/-/g, "/"));
  if (!isFinite(t)) return "";
  if (t < 1e12) t *= 1000; // 秒级时间戳转毫秒
  const days = Math.ceil((t - Date.now()) / 86400000);
  if (days > 0) return `套餐剩 ${days} 天`;
  if (days === 0) return "套餐今天到期";
  return "套餐已到期";
}

function ringSvg(soc, ringRgb, centerRgb) {
  const pct = Math.max(0, Math.min(100, soc));
  let arc = "";
  if (pct >= 100) {
    arc = `<circle cx='50' cy='50' r='42' fill='none' stroke='${ringRgb}' stroke-width='10'/>`;
  } else if (pct > 0) {
    const a = (-90 + 360 * pct / 100) * Math.PI / 180;
    const x = (50 + 42 * Math.cos(a)).toFixed(2);
    const y = (50 + 42 * Math.sin(a)).toFixed(2);
    arc = `<path d='M 50 8 A 42 42 0 ${pct > 50 ? 1 : 0} 1 ${x} ${y}' fill='none' stroke='${ringRgb}' stroke-width='10' stroke-linecap='round'/>`;
  }
  return "data:image/svg+xml," +
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>" +
    `<circle cx='50' cy='50' r='42' fill='${centerRgb}' stroke='rgba(255,255,255,0.25)' stroke-width='10'/>` +
    arc +
    `<text x='50' y='51' text-anchor='middle' dominant-baseline='central' font-family='sans-serif' font-size='23' font-weight='800' fill='rgb(255,255,255)'>${soc}%</text>` +
    "</svg>";
}

function chip(label, value, width) {
  return {
    type: "stack", direction: "row", alignItems: "center", gap: 6, width,
    padding: [6, 10], borderRadius: 12, backgroundColor: "#FFFFFF26",
    children: [
      { type: "text", text: label, font: { size: "caption2", weight: "semibold" }, textColor: "#FFFFFFAA" },
      { type: "spacer" },
      { type: "text", text: value, font: { size: "caption1", weight: "bold" }, textColor: "#FFFFFF", maxLines: 1, minScale: 0.8 }
    ]
  };
}

export default async function(ctx) {
  const token = ctx.storage.get("huandian_token") || (ctx.env && ctx.env.AUTHORIZATION) || "YOUR_TOKEN_HERE";
  const refreshAfter = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  if (!token || token === "YOUR_TOKEN_HERE") {
    return messageWidget(refreshAfter, ["#374151", "#1F2937"], "还没拿到 Token", "打开一次闪电蜂换电小程序，就会自动获取");
  }

  let res;
  try {
    const resp = await ctx.http.get("https://syzzz01.huandian.cloud/user/cell", {
      headers: {
        Authorization: token,
        "content-type": "application/json",
        Referer: "https://servicewechat.com/wx2d6597e61e65b935/12/page-frame.html"
      },
      timeout: 10000,
      policy: "DIRECT"
    });
    res = await resp.json();
  } catch (e) {
    return messageWidget(refreshAfter, ["#4B5563", "#1F2937"], "获取失败", "稍后自动重试");
  }

  if (!res || String(res.code) !== "200" || !res.data || res.data.dumpEnergy == null) {
    return messageWidget(refreshAfter, ["#D97706", "#92400E"], "Token 已过期", "打开一次小程序即可自动更新");
  }

  const soc = Number(res.data.dumpEnergy);
  const voltage = res.data.voltage || "-";
  const reportTime = (res.data.reportTime || "").slice(5, 16);
  const pkg = packageText(res.data.byVip);
  const status = soc <= 20 ? "该换电了" : soc <= 40 ? "电量偏低" : "电量充足";

  // 锁屏小组件
  if (ctx.widgetFamily === "accessoryCircular") {
    return {
      type: "widget",
      refreshAfter,
      children: [
        { type: "text", text: `${soc}%`, font: { size: "headline", weight: "bold" }, maxLines: 1, minScale: 0.7 }
      ]
    };
  }
  if (ctx.widgetFamily === "accessoryRectangular" || ctx.widgetFamily === "accessoryInline") {
    return {
      type: "widget",
      refreshAfter,
      children: [
        { type: "text", text: `⚡ 电量 ${soc}% · ${voltage}V`, font: { size: "headline", weight: "semibold" }, maxLines: 1, minScale: 0.7 }
      ]
    };
  }

  // 主屏幕：深海绿电量环，低电量自动变橙 / 红
  const theme = soc <= 20
    ? { bg: ["#450A0A", "#DC2626", "#F87171"], ring: "rgb(254,202,202)", center: "rgb(127,29,29)" }
    : soc <= 40
      ? { bg: ["#7C2D12", "#EA580C", "#FB923C"], ring: "rgb(254,215,170)", center: "rgb(154,52,18)" }
      : { bg: ["#064E3B", "#059669", "#34D399"], ring: "rgb(167,243,208)", center: "rgb(6,95,70)" };

  const isLarge = ["systemMedium", "systemLarge", "systemExtraLarge"].includes(ctx.widgetFamily);
  const ringSize = isLarge ? 108 : 76;
  const chipWidth = ["systemLarge", "systemExtraLarge"].includes(ctx.widgetFamily) ? 190 : 158;
  const chips = [
    chip("电压", `${voltage}V`, chipWidth),
    ...(pkg ? [chip("套餐", pkg.replace("套餐", ""), chipWidth)] : []),
    ...(reportTime ? [chip("上报", reportTime, chipWidth)] : [])
  ];
  const barColor = soc <= 20 ? "#FECACA" : soc <= 40 ? "#FED7AA" : "#A7F3D0";

  return {
    type: "widget",
    padding: 18,
    refreshAfter,
    backgroundGradient: gradient(theme.bg),
    children: [
      header(),
      { type: "spacer" },
      {
        type: "stack", direction: "row", alignItems: "center", gap: 18,
        children: [
          { type: "image", src: ringSvg(soc, theme.ring, theme.center), width: ringSize, height: ringSize },
          { type: "spacer" },
          {
            type: "stack", direction: "column", alignItems: "start", gap: 7,
            children: [
              { type: "text", text: status, font: { size: isLarge ? "title2" : "title3", weight: "bold" }, textColor: "#FFFFFF", maxLines: 1, minScale: 0.8 },
              ...chips
            ]
          }
        ]
      },
      { type: "spacer" },
      {
        type: "stack", direction: "row", alignItems: "center", gap: 0,
        children: [
          { type: "stack", direction: "row", height: 10, borderRadius: 5, backgroundColor: barColor, flex: Math.max(soc, 1), children: [] },
          { type: "stack", direction: "row", height: 10, borderRadius: 5, backgroundColor: "#FFFFFF33", flex: Math.max(100 - soc, 1), children: [] }
        ]
      }
    ]
  };
}
