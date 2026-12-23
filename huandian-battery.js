export default async function(ctx) {
  const token = ctx.storage.get("huandian_token") || (ctx.env && ctx.env.AUTHORIZATION) || "YOUR_TOKEN_HERE";
  const refreshAfter = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  if (!token || token === "YOUR_TOKEN_HERE") {
    return {
      type: "widget",
      padding: 14,
      backgroundGradient: {
        type: "linear",
        colors: ["#374151", "#1F2937"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", text: "请填入 Authorization", font: { size: "headline", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", text: "替换脚本第 2 行或 Env", font: { size: "caption1" }, textColor: "#FFFFFFCC" }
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
      padding: 14,
      refreshAfter,
      backgroundGradient: {
        type: "linear",
        colors: ["#4B5563", "#1F2937"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", text: "⚡ 换电电量", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
        { type: "spacer" },
        { type: "text", text: "获取失败", font: { size: "title3", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", text: "稍后自动重试", font: { size: "caption2" }, textColor: "#FFFFFFBB" }
      ]
    };
  }

  if (!res || String(res.code) !== "200" || !res.data || res.data.dumpEnergy == null) {
    return {
      type: "widget",
      padding: 14,
      refreshAfter,
      backgroundGradient: {
        type: "linear",
        colors: ["#D97706", "#92400E"],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 }
      },
      children: [
        { type: "text", text: "⚡ 换电电量", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFCC" },
        { type: "spacer" },
        { type: "text", text: "Token 已过期", font: { size: "headline", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "text", text: "请重新抓包替换", font: { size: "caption2" }, textColor: "#FFFFFFDD" }
      ]
    };
  }

  const soc = Number(res.data.dumpEnergy);
  const voltage = res.data.voltage || "-";
  const reportTime = (res.data.reportTime || "").slice(5, 16);

  // 锁屏小组件适配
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

  // 主屏幕小组件：按电量自动切换绿 / 橙 / 红渐变背景
  const colors = soc <= 20
    ? ["#DC2626", "#991B1B"]
    : soc <= 40
      ? ["#F59E0B", "#B45309"]
      : ["#10B981", "#047857"];

  return {
    type: "widget",
    padding: 14,
    refreshAfter,
    backgroundGradient: {
      type: "linear",
      colors,
      startPoint: { x: 0, y: 0 },
      endPoint: { x: 1, y: 1 }
    },
    children: [
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        gap: 4,
        children: [
          { type: "image", src: "sf-symbol:bolt.fill", width: 13, height: 13, color: "#FFFFFFEE" },
          { type: "text", text: "换电电量", font: { size: "caption1", weight: "semibold" }, textColor: "#FFFFFFEE" }
        ]
      },
      { type: "spacer" },
      {
        type: "text",
        text: `${soc}%`,
        font: { size: 38, weight: "bold" },
        textColor: "#FFFFFF",
        maxLines: 1,
        minScale: 0.7
      },
      { type: "spacer" },
      {
        type: "text",
        text: `${voltage}V · ${reportTime}`,
        font: { size: "caption2", weight: "medium" },
        textColor: "#FFFFFFDD",
        maxLines: 1,
        minScale: 0.8
      }
    ]
  };
}
