export default async function(ctx) {
  const token = ctx.storage.get("huandian_token") || (ctx.env && ctx.env.AUTHORIZATION) || "YOUR_TOKEN_HERE";
  const tapUrl = (ctx.env && ctx.env.TAP_URL && String(ctx.env.TAP_URL).trim()) || "weixin://scanqrcode";
  const lowThresholdRaw = ctx.env && ctx.env.LOW_BATTERY_ALERT != null ? Number(ctx.env.LOW_BATTERY_ALERT) : 20;
  const lowThreshold = Number.isFinite(lowThresholdRaw) ? lowThresholdRaw : 20;
  const refreshAfter = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  if (!token || token === "YOUR_TOKEN_HERE") {
    return {
      type: "widget",
      url: tapUrl,
      padding: 14,
      backgroundGradient: {
        type: "linear",
        colors: ["#374151", "#1F2937"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", text: "⚡ 闪电蜂换电", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
        { type: "spacer" },
        { type: "text", text: "等待获取 Token", font: { size: "headline", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", text: "打开一次闪电蜂小程序即可自动同步", font: { size: "caption2" }, textColor: "#FFFFFFCC" }
      ]
    };
  }

  let cache = null;
  try {
    const rawCache = ctx.storage.get("huandian_cache");
    if (rawCache) cache = JSON.parse(rawCache);
  } catch (_) {}

  let d = null;
  let isCached = false;
  let res = null;
  let fetchError = false;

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
  } catch (_) {
    fetchError = true;
  }

  if (!fetchError && res && String(res.code) === "200") {
    if (res.data && res.data.dumpEnergy != null) {
      d = res.data;
      try {
        ctx.storage.set("huandian_cache", JSON.stringify({ data: d, fetchedAt: Date.now() }));
      } catch (_) {}
    } else {
      return {
        type: "widget",
        url: tapUrl,
        padding: 14,
        refreshAfter,
        backgroundGradient: {
          type: "linear",
          colors: ["#2563EB", "#1E3A8A"],
          startPoint: { x: 0, y: 0 },
          endPoint: { x: 1, y: 1 }
        },
        children: [
          { type: "text", text: "⚡ 闪电蜂换电", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
          { type: "spacer" },
          { type: "text", text: "未绑定电池", font: { size: "headline", weight: "bold" }, textColor: "#FFFFFF" },
          { type: "text", text: "当前未租用电池或正在换电中", font: { size: "caption2" }, textColor: "#FFFFFFDD" }
        ]
      };
    }
  } else if (fetchError && cache && cache.data && cache.data.dumpEnergy != null) {
    d = cache.data;
    isCached = true;
  } else if (fetchError) {
    return {
      type: "widget",
      url: tapUrl,
      padding: 14,
      refreshAfter,
      backgroundGradient: {
        type: "linear",
        colors: ["#4B5563", "#1F2937"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", text: "⚡ 闪电蜂换电", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
        { type: "spacer" },
        { type: "text", text: "获取失败", font: { size: "title3", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", text: "网络异常，稍后自动重试", font: { size: "caption2" }, textColor: "#FFFFFFBB" }
      ]
    };
  } else {
    return {
      type: "widget",
      url: tapUrl,
      padding: 14,
      refreshAfter,
      backgroundGradient: {
        type: "linear",
        colors: ["#D97706", "#92400E"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", text: "⚡ 闪电蜂换电", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
        { type: "spacer" },
        { type: "text", text: "Token 已过期", font: { size: "headline", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", text: "打开一次小程序自动更新", font: { size: "caption2" }, textColor: "#FFFFFFDD" }
      ]
    };
  }

  const soc = Math.max(0, Math.min(100, Math.round(Number(d.dumpEnergy))));
  const voltage = d.voltage != null ? `${Number(d.voltage).toFixed(2)}V` : "-";
  const rawCellNum = (d.cellInfo && d.cellInfo.cellNum) ? String(d.cellInfo.cellNum) : "";
  const cellNum = rawCellNum.includes("-")
    ? rawCellNum.split("-").pop()
    : (rawCellNum.length > 7 ? rawCellNum.slice(-7) : (rawCellNum || "-"));
  const vSpec = String((d.cellInfo && (d.cellInfo.voltageType || d.cellInfo.cellSpecifications)) || "72V").toUpperCase();
  const isOnline = Number(d.cellLineState) === 1;
  const onlineText = isOnline ? `${vSpec} 在线` : `${vSpec} 离线`;
  const onlineDotColor = isOnline ? "#4ADE80" : "#9CA3AF";

  const rawReport = String(d.reportTime || "");
  const reportTime = rawReport.length >= 16 ? rawReport.slice(11, 16) : (rawReport || "-");

  let expiryText = "-";
  let expiryColor = "#FFFFFF";
  const vipMatch = String(d.byVip || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (vipMatch) {
    const y = Number(vipMatch[1]);
    const m = Number(vipMatch[2]);
    const day = Number(vipMatch[3]);
    const nowUtc8 = new Date(Date.now() + 8 * 3600 * 1000);
    const todayUtc8 = Date.UTC(nowUtc8.getUTCFullYear(), nowUtc8.getUTCMonth(), nowUtc8.getUTCDate());
    const targetUtc8 = Date.UTC(y, m - 1, day);
    const daysLeft = Math.round((targetUtc8 - todayUtc8) / 86400000);
    if (daysLeft <= 0) {
      expiryText = "套餐已到期";
      expiryColor = "#FCA5A5";
    } else if (daysLeft <= 5) {
      expiryText = `剩 ${daysLeft} 天到期`;
      expiryColor = "#FDE047";
    } else {
      expiryText = `${y}年${m}月${day}日`;
    }
  }

  if (!isCached && lowThreshold > 0) {
    try {
      const alerted = ctx.storage.get("huandian_low_alerted") === "1";
      if (soc <= lowThreshold && !alerted) {
        ctx.storage.set("huandian_low_alerted", "1");
        if (typeof ctx.notify === "function") {
          ctx.notify({
            title: "⚡ 闪电蜂低电量提醒",
            body: `当前电量仅剩 ${soc}%（${voltage}），建议尽快换电`
          });
        }
      } else if (soc >= lowThreshold + 10 && alerted) {
        ctx.storage.set("huandian_low_alerted", "");
      }
    } catch (_) {}
  }

  const tier = soc >= 75
    ? { status: "电量充足", filled: 4, bg: ["#10B968", "#0A8A53", "#065239"], seg: ["#0EA55E", "#22C55E"] }
    : soc >= 50
      ? { status: "电量良好", filled: 3, bg: ["#0D9488", "#0F766E", "#11474D"], seg: ["#0D9488", "#14B8A6"] }
      : soc >= 25
        ? { status: "电量偏低", filled: 2, bg: ["#D97706", "#B45309", "#6C2D0B"], seg: ["#D97706", "#F59E0B"] }
        : { status: "该换电了", filled: 1, bg: ["#DC2626", "#B91C1C", "#6B1116"], seg: ["#DC2626", "#EF4444"] };

  const statusLabel = isCached ? `${tier.status} · 缓存` : tier.status;

  if (ctx.widgetFamily === "accessoryCircular") {
    return {
      type: "widget",
      url: tapUrl,
      refreshAfter,
      children: [
        { type: "text", text: `${soc}%`, font: { size: "headline", weight: "bold" }, maxLines: 1, minScale: 0.7 }
      ]
    };
  }
  if (ctx.widgetFamily === "accessoryRectangular" || ctx.widgetFamily === "accessoryInline") {
    return {
      type: "widget",
      url: tapUrl,
      refreshAfter,
      children: [
        { type: "text", text: `⚡ ${soc}% · ${statusLabel} · ${voltage}`, font: { size: "headline", weight: "semibold" }, maxLines: 1, minScale: 0.7 }
      ]
    };
  }

  const segNode = (level) => tier.filled >= level
    ? {
        type: "stack",
        width: 38,
        height: 16,
        borderRadius: 4,
        backgroundColor: tier.seg[1],
        children: []
      }
    : {
        type: "stack",
        width: 38,
        height: 16,
        borderRadius: 4,
        backgroundColor: "#FFFFFF18",
        borderWidth: 0.6,
        borderColor: "#FFFFFF2E",
        children: []
      };

  const dividerNode = {
    type: "stack",
    width: 38,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: "#FFFFFF48",
    children: []
  };

  const verticalBattery = {
    type: "stack",
    direction: "column",
    alignItems: "center",
    gap: 2,
    children: [
      {
        type: "stack",
        width: 22,
        height: 4,
        borderRadius: 2,
        backgroundColor: "#FFFFFF88",
        children: []
      },
      {
        type: "stack",
        direction: "column",
        alignItems: "center",
        justifyContent: "center",
        width: 48,
        height: 92,
        padding: 4,
        gap: 2,
        borderRadius: 10,
        borderWidth: 1.8,
        borderColor: "#FFFFFF88",
        backgroundColor: "#00000075",
        children: [
          segNode(4),
          dividerNode,
          segNode(3),
          dividerNode,
          segNode(2),
          dividerNode,
          segNode(1)
        ]
      }
    ]
  };

  const infoCard = (label, value, valueSize = 13, valueColor = "#FFFFFF") => ({
    type: "stack",
    direction: "column",
    width: 82,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    padding: [0, 4],
    gap: 3,
    borderRadius: 11,
    backgroundColor: "#00000038",
    borderWidth: 0.8,
    borderColor: "#FFFFFF2E",
    children: [
      {
        type: "text",
        text: label,
        font: { size: 9.5, weight: "medium" },
        textColor: "#FFFFFFBC",
        maxLines: 1,
        textAlign: "center"
      },
      {
        type: "text",
        text: value,
        font: { size: valueSize, weight: "bold" },
        textColor: valueColor,
        maxLines: 1,
        minScale: 0.65,
        textAlign: "center"
      }
    ]
  });

  if (ctx.widgetFamily === "systemSmall") {
    return {
      type: "widget",
      url: tapUrl,
      padding: 13,
      refreshAfter,
      backgroundGradient: {
        type: "linear",
        colors: tier.bg,
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        {
          type: "stack",
          direction: "row",
          alignItems: "center",
          children: [
            { type: "image", src: "sf-symbol:bolt.fill", width: 12, height: 12, color: "#FDE047" },
            { type: "text", text: " 闪电蜂", font: { size: 11, weight: "bold" }, textColor: "#FFFFFFEE" },
            { type: "spacer" },
            { type: "text", text: statusLabel, font: { size: 10, weight: "semibold" }, textColor: "#FFFFFFDD", maxLines: 1, minScale: 0.75 }
          ]
        },
        { type: "spacer" },
        {
          type: "stack",
          direction: "row",
          alignItems: "center",
          children: [
            { type: "text", text: `${soc}%`, font: { size: 36, weight: "heavy" }, textColor: "#FFFFFF", maxLines: 1, minScale: 0.7 },
            { type: "spacer" },
            verticalBattery
          ]
        },
        { type: "spacer" },
        {
          type: "text",
          text: `${voltage} · ${reportTime}`,
          font: { size: 10, weight: "medium" },
          textColor: "#FFFFFFCC",
          maxLines: 1,
          minScale: 0.8
        }
      ]
    };
  }

  return {
    type: "widget",
    url: tapUrl,
    padding: [12, 14, 12, 14],
    gap: 8,
    refreshAfter,
    backgroundGradient: {
      type: "linear",
      colors: tier.bg,
      startPoint: { x: 0, y: 0 },
      endPoint: { x: 1, y: 1 }
    },
    children: [
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        children: [
          {
            type: "stack",
            direction: "row",
            alignItems: "center",
            gap: 4,
            children: [
              { type: "image", src: "sf-symbol:bolt.fill", width: 12, height: 12, color: "#FDE047" },
              { type: "text", text: "闪电蜂换电", font: { size: 12.5, weight: "bold" }, textColor: "#FFFFFF", maxLines: 1 }
            ]
          },
          { type: "spacer" },
          {
            type: "stack",
            padding: [2.5, 9],
            borderRadius: 99,
            backgroundColor: "#FFFFFF2A",
            children: [
              { type: "text", text: statusLabel, font: { size: 10.5, weight: "bold" }, textColor: "#FFFFFF", maxLines: 1, minScale: 0.8 }
            ]
          },
          { type: "spacer" },
          {
            type: "stack",
            direction: "row",
            alignItems: "center",
            gap: 4,
            padding: [2.5, 8],
            borderRadius: 99,
            backgroundColor: "#FFFFFF2A",
            children: [
              { type: "stack", width: 6, height: 6, borderRadius: 3, backgroundColor: onlineDotColor, children: [] },
              { type: "text", text: onlineText, font: { size: 10, weight: "semibold" }, textColor: "#FFFFFF", maxLines: 1 }
            ]
          }
        ]
      },
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        flex: 1,
        children: [
          {
            type: "stack",
            direction: "row",
            alignItems: "end",
            children: [
              {
                type: "text",
                text: `${soc}`,
                font: { size: 42, weight: "heavy" },
                textColor: "#FFFFFF",
                maxLines: 1,
                minScale: 0.7
              },
              {
                type: "text",
                text: "%",
                font: { size: 18, weight: "bold" },
                textColor: "#FFFFFFEB",
                padding: [0, 0, 5, 1],
                maxLines: 1
              }
            ]
          },
          { type: "spacer" },
          verticalBattery,
          { type: "spacer" },
          {
            type: "stack",
            direction: "column",
            width: 170,
            height: 98,
            gap: 6,
            children: [
              {
                type: "stack",
                direction: "row",
                width: 170,
                height: 46,
                gap: 6,
                children: [
                  infoCard("实时电压", voltage, 13),
                  infoCard("到期日期", expiryText, 11.5, expiryColor)
                ]
              },
              {
                type: "stack",
                direction: "row",
                width: 170,
                height: 46,
                gap: 6,
                children: [
                  infoCard("电池编号", cellNum, 12.5),
                  infoCard("上报时间", reportTime, 13)
                ]
              }
            ]
          }
        ]
      }
    ]
  };
}
