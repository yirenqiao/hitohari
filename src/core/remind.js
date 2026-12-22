import { OWNERS } from "../data/promises.js";

// One person, one message. Nobody should get nine separate nudges on the same morning.
export function todo(rows) {
  const by = {};
  for (const r of rows) if (r.state === "loose" || r.state === "soon" || r.state === "never") (by[r.owner] ??= []).push(r);
  return Object.entries(by)
    .map(([owner, items]) => ({ owner, items: items.sort((a, b) => a.left - b.left), late: items.filter((i) => i.state !== "soon").length }))
    .sort((a, b) => b.late - a.late || a.items[0].left - b.items[0].left);
}

const when = {
  en: (r) => (r.state === "never" ? "not collected yet" : r.left < 0 ? `was due ${r.due}` : r.left === 0 ? "due today" : `due ${r.due}`),
  ja: (r) => (r.state === "never" ? "未提出" : r.left < 0 ? `期限 ${r.due}（過ぎています）` : r.left === 0 ? "本日が期限" : `期限 ${r.due}`),
};

export function message(group, lang, { from = "", audit = null } = {}) {
  const o = OWNERS[group.owner], n = group.items.length, first = group.items.slice(0, 3), more = n - first.length;
  if (lang === "ja") {
    const list = first.map((r) => `・${r.evidence.ja}（${r.id}、${when.ja(r)}）`).join("\n");
    return [
      `${o.who}さん`, "",
      group.late
        ? `お忙しいところ失礼します。ISMSの確認用に、次の${n}点をお借りできますか。${group.late === n ? "期限を過ぎているため" : "期限を過ぎたものがあるため"}、先にお声がけしました。`
        : `いつもありがとうございます。ISMSの確認用に、次の${n}点をお借りできますか。期限の前にお知らせします。`,
      "", list, more ? `・ほか${more}点（一覧をお送りします）` : null, "",
      "すでにある画面の書き出しや、スクリーンショットで十分です。新しく資料を作る必要はありません。",
      audit ? `次の審査は${audit}です。その場で探さなくて済むよう、いまのうちにそろえておきます。` : null,
      "難しいものがあれば、そのままお知らせください。やり方を一緒に考えます。",
      from ? `\n${from}` : null,
    ].filter((x) => x !== null).join("\n");
  }
  const list = first.map((r) => `- ${r.evidence.en} (${r.id}, ${when.en(r)})`).join("\n");
  return [
    `Hi ${o.who},`, "",
    group.late
      ? `Could you help me with ${n === 1 ? "one thing" : n + " things"} for our ISMS records? ${group.late === n ? (n === 1 ? "It is" : "They are") + " past the date we agreed on" : "Some are past the date we agreed on"}, so I'm asking you first.`
      : `Could you help me with ${n === 1 ? "one thing" : n + " things"} for our ISMS records? Nothing is late. I'm asking early so it fits around your work.`,
    "", list, more ? `- and ${more} more (I'll send the list)` : null, "",
    "An export or a screenshot you already have is enough. Please don't make anything new.",
    audit ? `The next audit is on ${audit}, and I'd like us not to be searching for this on the day.` : null,
    "If any of these is hard to get, tell me what is in the way and we'll find another route.",
    from ? `\n${from}` : null,
  ].filter((x) => x !== null).join("\n");
}
