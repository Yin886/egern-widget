export default async function(ctx) {
  const auth = ctx.request && ctx.request.headers && ctx.request.headers.get("authorization");
  if (auth) {
    const old = ctx.storage.get("huandian_token");
    if (old !== auth) {
      ctx.storage.set("huandian_token", auth);
      ctx.notify({
        title: "⚡ 闪电蜂换电",
        body: "Token 已自动更新，桌面小组件已同步"
      });
    }
  }
  return {};
}
