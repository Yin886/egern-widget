export default async function(ctx) {
  const auth = ctx.request && ctx.request.headers && ctx.request.headers.get("authorization");
  if (auth && auth.startsWith("eyJ")) {
    const syncUrl = `shandianfeng://set-token?token=${encodeURIComponent(auth)}`;
    console.log(`\n[闪电蜂 Token]\n${auth}\n\n[一键同步到 App 链接]\n${syncUrl}\n`);
    try {
      ctx.notify({
        title: "⚡ 已获取闪电蜂 Token",
        body: "点击此通知可直接同步到「闪电蜂电量」App，或进脚本日志复制",
        url: syncUrl
      });
    } catch (_) {}
  }
  return {};
}
