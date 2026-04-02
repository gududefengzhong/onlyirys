const steps = [
  {
    title: "连接钱包，创建资料",
    description: "上传公开头像与简介到 Irys，设置你的最低心动赏金（至少 0.1 IRYS）。"
  },
  {
    title: "滑动并打赏",
    description: "浏览心动广场，Like 时支付赏金：当日第 51 次起最低金额自动翻倍，20% 平台费即刻结算。"
  },
  {
    title: "匹配与聊天",
    description: "双方互相 Like 后链上触发匹配事件，立即开启聊天室，消息指针同样写入 Irys。"
  }
];

export function FlowSteps() {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-8">
      <h2 className="text-xl font-semibold text-white">MVP 用户流程</h2>
      <ol className="mt-6 grid gap-6 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="rounded-2xl border border-white/10 bg-black/20 p-6">
            <span className="text-sm font-medium text-primary-300">步骤 {index + 1}</span>
            <h3 className="mt-3 text-lg font-semibold text-white">{step.title}</h3>
            <p className="mt-2 text-sm text-white/70">{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
