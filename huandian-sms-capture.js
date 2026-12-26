function redactObj(val, key = "") {
  if (val == null) return val;
  if (Array.isArray(val)) return val.map((v) => redactObj(v, key));
  if (typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = redactObj(v, k);
    }
    return out;
  }
  const k = String(key).toLowerCase();
  const s = String(val);
  if (/token|jwt|auth|secret|session|openid|unionid|password|pwd/.test(k)) {
    return `<REDACTED_${k.toUpperCase()}_LEN_${s.length}>`;
  }
  if (/phone|mobile|tel/.test(k) || /^1[3-9]\d{9}$/.test(s)) {
    return s.length >= 7 ? `${s.slice(0, 3)}****${s.slice(-4)}` : "<REDACTED_PHONE>";
  }
  if (/code|captcha|verify|sms/.test(k) && /^\d{4,8}$/.test(s)) {
    return "<REDACTED_CODE>";
  }
  return val;
}

function redactText(raw) {
  if (!raw) return "";
  try {
    return JSON.stringify(redactObj(JSON.parse(raw)), null, 2);
  } catch (_) {
    return raw
      .replace(/(1[3-9]\d)\d{4}(\d{4})/g, "$1****$2")
      .replace(/((?:code|smsCode|verifyCode|token|authorization)=)[^&\s]+/gi, "$1<REDACTED>");
  }
}

function redactUrl(urlStr) {
  if (!urlStr) return "";
  return urlStr
    .replace(/(1[3-9]\d)\d{4}(\d{4})/g, "$1****$2")
    .replace(/((?:code|smsCode|verifyCode|token|phone|mobile|tel)=)[^&]+/gi, "$1<REDACTED>");
}

export default async function(ctx) {
  const safeUrl = redactUrl(ctx.request && ctx.request.url);
  const method = (ctx.request && ctx.request.method) || "GET";

  if (ctx.response) {
    let resBody = "";
    try {
      resBody = await ctx.response.text();
    } catch (_) {}
    const safeRes = redactText(resBody);
    console.log(`\n========== [闪电蜂抓包 · 响应] ==========\n${method} ${safeUrl}\nStatus: ${ctx.response.status}\nResponse Body:\n${safeRes}\n=========================================`);
    try {
      ctx.notify({
        title: "⚡ 闪电蜂抓包已记录(响应)",
        body: `${method} ${safeUrl.replace("https://syzzz01.huandian.cloud", "")} (${ctx.response.status})`
      });
    } catch (_) {}
    return resBody ? { body: resBody } : {};
  } else {
    let reqBody = "";
    try {
      reqBody = await ctx.request.text();
    } catch (_) {}
    const ct = (ctx.request && ctx.request.headers && ctx.request.headers.get("content-type")) || "";
    const safeReq = redactText(reqBody);
    console.log(`\n========== [闪电蜂抓包 · 请求] ==========\n${method} ${safeUrl}\nContent-Type: ${ct}\nRequest Body:\n${safeReq}\n=========================================`);
    try {
      ctx.notify({
        title: "⚡ 闪电蜂抓包已记录(请求)",
        body: `${method} ${safeUrl.replace("https://syzzz01.huandian.cloud", "")}`
      });
    } catch (_) {}
    return reqBody ? { body: reqBody } : {};
  }
}
