export default async function(ctx) {
  const token = ctx.storage.get("huandian_token") || (ctx.env && ctx.env.AUTHORIZATION) || "YOUR_TOKEN_HERE";
  const refreshAfter = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  if (!token || token === "YOUR_TOKEN_HERE") {
    return {
      type: "widget",
      url: "weixin://dl/scan",
      padding: 14,
      backgroundGradient: {
        type: "linear",
        colors: ["#374151", "#1F2937"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", url: "weixin://dl/scan", text: "⚡ 闪电蜂换电", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
        { type: "spacer" },
        { type: "text", url: "weixin://dl/scan", text: "等待获取 Token", font: { size: "headline", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", url: "weixin://dl/scan", text: "打开一次闪电蜂小程序即可自动同步", font: { size: "caption2" }, textColor: "#FFFFFFCC" }
      ]
    };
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
    return {
      type: "widget",
      url: "weixin://dl/scan",
      padding: 14,
      refreshAfter,
      backgroundGradient: {
        type: "linear",
        colors: ["#4B5563", "#1F2937"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", url: "weixin://dl/scan", text: "⚡ 闪电蜂换电", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
        { type: "spacer" },
        { type: "text", url: "weixin://dl/scan", text: "获取失败", font: { size: "title3", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", url: "weixin://dl/scan", text: "稍后自动重试", font: { size: "caption2" }, textColor: "#FFFFFFBB" }
      ]
    };
  }

  if (!res || String(res.code) !== "200" || !res.data || res.data.dumpEnergy == null) {
    return {
      type: "widget",
      url: "weixin://dl/scan",
      padding: 14,
      refreshAfter,
      backgroundGradient: {
        type: "linear",
        colors: ["#D97706", "#92400E"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", url: "weixin://dl/scan", text: "⚡ 闪电蜂换电", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
        { type: "spacer" },
        { type: "text", url: "weixin://dl/scan", text: "Token 已过期", font: { size: "headline", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", url: "weixin://dl/scan", text: "打开一次小程序自动更新", font: { size: "caption2" }, textColor: "#FFFFFFDD" }
      ]
    };
  }

  const d = res.data;
  const soc = Math.max(0, Math.min(100, Math.round(Number(d.dumpEnergy))));
  const voltage = d.voltage != null ? `${Number(d.voltage).toFixed(2)}V` : "-";
  const rawCellNum = (d.cellInfo && d.cellInfo.cellNum) ? String(d.cellInfo.cellNum) : "";
  const cellNum = rawCellNum.includes("-")
    ? rawCellNum.split("-").pop()
    : (rawCellNum.length > 7 ? rawCellNum.slice(-7) : (rawCellNum || "-"));
  const vSpec = String((d.cellInfo && (d.cellInfo.voltageType || d.cellInfo.cellSpecifications)) || "72V").toUpperCase();
  const onlineText = Number(d.cellLineState) === 1 ? `${vSpec} 在线` : `${vSpec} 离线`;

  const rawReport = String(d.reportTime || "");
  const reportTime = rawReport.length >= 16 ? rawReport.slice(11, 16) : (rawReport || "-");

  let expiryText = "-";
  const vipMatch = String(d.byVip || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (vipMatch) {
    expiryText = `${vipMatch[1]}年${Number(vipMatch[2])}月${Number(vipMatch[3])}日`;
  }

  const tier = soc >= 75
    ? { status: "电量充足", filled: 4, bg: ["#10B968", "#0A8A53", "#065239"], seg: ["#0EA55E", "#22C55E"] }
    : soc >= 50
      ? { status: "电量良好", filled: 3, bg: ["#0D9488", "#0F766E", "#11474D"], seg: ["#0D9488", "#14B8A6"] }
      : soc >= 25
        ? { status: "电量偏低", filled: 2, bg: ["#D97706", "#B45309", "#6C2D0B"], seg: ["#D97706", "#F59E0B"] }
        : { status: "该换电了", filled: 1, bg: ["#DC2626", "#B91C1C", "#6B1116"], seg: ["#DC2626", "#EF4444"] };

  if (ctx.widgetFamily === "accessoryCircular") {
    return {
      type: "widget",
      url: "weixin://dl/scan",
      refreshAfter,
      children: [
        { type: "text", url: "weixin://dl/scan", text: `${soc}%`, font: { size: "headline", weight: "bold" }, maxLines: 1, minScale: 0.7 }
      ]
    };
  }
  if (ctx.widgetFamily === "accessoryRectangular" || ctx.widgetFamily === "accessoryInline") {
    return {
      type: "widget",
      url: "weixin://dl/scan",
      refreshAfter,
      children: [
        { type: "text", url: "weixin://dl/scan", text: `⚡ ${soc}% · ${tier.status} · ${voltage}`, font: { size: "headline", weight: "semibold" }, maxLines: 1, minScale: 0.7 }
      ]
    };
  }

  const segNode = (level) => tier.filled >= level
    ? {
        type: "stack", url: "weixin://dl/scan",
        width: 38,
        height: 16,
        borderRadius: 4,
        backgroundColor: tier.seg[1],
        children: []
      }
    : {
        type: "stack", url: "weixin://dl/scan",
        width: 38,
        height: 16,
        borderRadius: 4,
        backgroundColor: "#FFFFFF18",
        borderWidth: 0.6,
        borderColor: "#FFFFFF2E",
        children: []
      };

  const dividerNode = {
    type: "stack", url: "weixin://dl/scan",
    width: 38,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: "#FFFFFF48",
    children: []
  };

  const verticalBattery = {
    type: "stack", url: "weixin://dl/scan",
    direction: "column",
    alignItems: "center",
    gap: 2,
    children: [
      {
        type: "stack", url: "weixin://dl/scan",
        width: 22,
        height: 4,
        borderRadius: 2,
        backgroundColor: "#FFFFFF88",
        children: []
      },
      {
        type: "stack", url: "weixin://dl/scan",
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

  const infoCard = (label, value, valueSize = 13) => ({
    type: "stack", url: "weixin://dl/scan",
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
        type: "text", url: "weixin://dl/scan",
        text: label,
        font: { size: 9.5, weight: "medium" },
        textColor: "#FFFFFFBC",
        maxLines: 1,
        textAlign: "center"
      },
      {
        type: "text", url: "weixin://dl/scan",
        text: value,
        font: { size: valueSize, weight: "bold" },
        textColor: "#FFFFFF",
        maxLines: 1,
        minScale: 0.65,
        textAlign: "center"
      }
    ]
  });

  if (ctx.widgetFamily === "systemSmall") {
    return {
      type: "widget",
      url: "weixin://dl/scan",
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
          type: "stack", url: "weixin://dl/scan",
          direction: "row",
          alignItems: "center",
          children: [
            { type: "image", url: "weixin://dl/scan", src: "sf-symbol:bolt.fill", width: 12, height: 12, color: "#FDE047" },
            { type: "text", url: "weixin://dl/scan", text: " 闪电蜂", font: { size: 11, weight: "bold" }, textColor: "#FFFFFFEE" },
            { type: "spacer" },
            { type: "text", url: "weixin://dl/scan", text: tier.status, font: { size: 10, weight: "semibold" }, textColor: "#FFFFFFDD" }
          ]
        },
        { type: "spacer" },
        {
          type: "stack", url: "weixin://dl/scan",
          direction: "row",
          alignItems: "center",
          children: [
            { type: "text", url: "weixin://dl/scan", text: `${soc}%`, font: { size: 36, weight: "heavy" }, textColor: "#FFFFFF", maxLines: 1, minScale: 0.7 },
            { type: "spacer" },
            verticalBattery
          ]
        },
        { type: "spacer" },
        {
          type: "text", url: "weixin://dl/scan",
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
      url: "weixin://dl/scan",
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
        type: "stack", url: "weixin://dl/scan",
        direction: "row",
        alignItems: "center",
        children: [
          {
            type: "stack", url: "weixin://dl/scan",
            direction: "row",
            alignItems: "center",
            gap: 4,
            children: [
              { type: "image", url: "weixin://dl/scan", src: "sf-symbol:bolt.fill", width: 12, height: 12, color: "#FDE047" },
              { type: "text", url: "weixin://dl/scan", text: "闪电蜂换电", font: { size: 12.5, weight: "bold" }, textColor: "#FFFFFF", maxLines: 1 }
            ]
          },
          { type: "spacer" },
          {
            type: "stack", url: "weixin://dl/scan",
            padding: [2.5, 9],
            borderRadius: 99,
            backgroundColor: "#FFFFFF2A",
            children: [
              { type: "text", url: "weixin://dl/scan", text: tier.status, font: { size: 10.5, weight: "bold" }, textColor: "#FFFFFF", maxLines: 1 }
            ]
          },
          { type: "spacer" },
          {
            type: "stack", url: "weixin://dl/scan",
            padding: [2.5, 8],
            borderRadius: 99,
            backgroundColor: "#FFFFFF2A",
            children: [
              { type: "text", url: "weixin://dl/scan", text: onlineText, font: { size: 10, weight: "semibold" }, textColor: "#FFFFFF", maxLines: 1 }
            ]
          }
        ]
      },
      {
        type: "stack", url: "weixin://dl/scan",
        direction: "row",
        alignItems: "center",
        flex: 1,
        children: [
          {
            type: "stack", url: "weixin://dl/scan",
            direction: "row",
            alignItems: "end",
            children: [
              {
                type: "text", url: "weixin://dl/scan",
                text: `${soc}`,
                font: { size: 42, weight: "heavy" },
                textColor: "#FFFFFF",
                maxLines: 1,
                minScale: 0.7
              },
              {
                type: "text", url: "weixin://dl/scan",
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
            type: "stack", url: "weixin://dl/scan",
            direction: "column",
            width: 170,
            height: 98,
            gap: 6,
            children: [
              {
                type: "stack", url: "weixin://dl/scan",
                direction: "row",
                width: 170,
                height: 46,
                gap: 6,
                children: [
                  infoCard("实时电压", voltage, 13),
                  infoCard("到期日期", expiryText, 11.5)
                ]
              },
              {
                type: "stack", url: "weixin://dl/scan",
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
