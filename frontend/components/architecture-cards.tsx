const cards = [
  {
    title: "前端",
    points: [
      "Next.js + wagmi 处理钱包连接和 Like 支付",
      "Irys SDK 上传公开资料与聊天消息指针",
      "Tailwind UI 展示匹配状态、奖励余额"
    ]
  },
  {
    title: "合约",
    points: [
      "20% 平台费 + 80% 待领取余额记账",
      "每日前 50 次最低 0.1 IRYS，之后自动翻倍",
      "Like 互换触发 Matched 事件，消息指针写链"
    ]
  },
  {
    title: "监听与部署",
    points: [
      "Vercel 承载前端与 `/api/profiles` 事件聚合",
      "Chain RPC + viem 获取 ProfileUpdated / Matched",
      "未来扩展统计、奖励看板与治理模块"
    ]
  }
];

export function ArchitectureCards() {
  return (
    <section className="grid gap-6 md:grid-cols-3">
      {cards.map((card) => (
        <article
          key={card.title}
          className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-gradient-to-br from-black/40 to-black/10 p-6"
        >
          <h3 className="text-lg font-semibold text-white">{card.title}</h3>
          <ul className="space-y-2 text-sm text-white/70">
            {card.points.map((point) => (
              <li key={point}>· {point}</li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}
