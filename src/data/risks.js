// Sample risk register for the fictional company. l: likelihood 1-5, i: impact 1-5, by: promises that hold it back.
export const RISKS = [
  { id: "R1", l: 4, i: 4, by: ["5.11", "5.16", "5.18", "6.5"], en: "Someone who left can still sign in", ja: "辞めた人が、まだログインできる" },
  { id: "R2", l: 3, i: 4, by: ["5.9", "7.9", "8.1"], en: "A laptop is lost and nobody can say what was on it", ja: "なくしたパソコンの中身を、だれも答えられない" },
  { id: "R3", l: 3, i: 5, by: ["8.13", "8.14", "5.30"], en: "The backup exists, but it does not restore", ja: "バックアップはあるのに、元に戻せない" },
  { id: "R4", l: 4, i: 4, by: ["6.3", "6.8", "8.5", "8.23"], en: "A convincing email leads to a stolen account", ja: "本物そっくりのメールで、アカウントを奪われる" },
  { id: "R5", l: 3, i: 4, by: ["8.8", "8.9", "8.16"], en: "A known hole stays open too long", ja: "分かっている弱点が、長く開いたままになる" },
  { id: "R6", l: 3, i: 4, by: ["5.19", "5.20", "5.22"], en: "A supplier leaks our information", ja: "取引先から、情報が漏れる" },
  { id: "R7", l: 4, i: 3, by: ["5.23", "8.36", "5.38"], en: "Teams use cloud services nobody approved", ja: "許可のないクラウドが、いつのまにか使われる" },
  { id: "R8", l: 2, i: 5, by: ["8.35", "8.3", "8.29"], en: "One customer sees another customer's data", ja: "あるお客様に、別のお客様の情報が見える" },
  { id: "R9", l: 2, i: 4, by: ["8.2", "5.3", "8.15"], en: "One administrator can do anything, unseen", ja: "一人の管理者が、だれにも知られず何でもできる" },
  { id: "R10", l: 3, i: 3, by: ["8.24"], en: "A certificate expires and the service stops", ja: "証明書の期限が切れて、サービスが止まる" },
];
