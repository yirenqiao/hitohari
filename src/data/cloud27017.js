// ISO/IEC 27017: from the 2015 edition to the 2026 edition.
// The titles are my own short descriptions. The correspondence follows a published comparison by a Japanese ISO
// consultancy (see SOURCES). Confirm it with Annex A of ISO/IEC 27017:2026 before you use it in an audit.
export const OLD = [
  { id: "CLD.6.3.1", to: ["5.2", "5.38"], en: "Who does what between customer and provider", ja: "利用者と提供者の役割分担" },
  { id: "CLD.8.1.5", to: ["5.11", "8.10"], en: "Getting assets back or deleted at the end", ja: "利用をやめるときの返却と削除" },
  { id: "CLD.9.5.1", to: ["8.35"], en: "Keeping virtual environments apart", ja: "仮想環境どうしの分離" },
  { id: "CLD.9.5.2", to: ["8.9"], en: "Hardening virtual machines", ja: "仮想マシンの要塞化" },
  { id: "CLD.12.1.5", to: ["5.37"], en: "Procedures for administrators", ja: "管理者の操作手順" },
  { id: "CLD.12.4.5", to: ["8.16", "8.20"], en: "Monitoring the cloud service", ja: "クラウドサービスの監視" },
  { id: "CLD.13.1.4", to: ["8.20"], en: "Same rules for virtual and physical networks", ja: "仮想と物理のネットワークの整合" },
];
export const NEW = ["5.38", "5.39", "8.35", "8.36"]; // cloud-only controls in 2026
export const BRAND_NEW = ["5.39", "8.36"]; // no predecessor among the seven
export const TRANSITION = { published: "2026-07-27", scheme: "JIP-ISMS517-2.0", schemeDate: "2026-10-14", from: "2026-10-31", years: 3 };
export const STEPS = [
  { id: "read", en: "Get the 2026 edition and the certification criteria JIP-ISMS517-2.0", ja: "2026年版の規格と、認証基準 JIP-ISMS517-2.0 を入手する" },
  { id: "body", en: "Ask the certification body when it accepts transition audits", ja: "移行審査の受付時期を、認証機関に確認する" },
  { id: "gap", en: "Move the evidence of the seven old controls to where they live now", ja: "旧七つの管理策の証跡を、新しい場所へ移す" },
  { id: "shared", en: "Write a shared-responsibility table for each cloud service (5.38)", ja: "クラウドごとに責任分担表を作る（5.38）" },
  { id: "partner", en: "List partners who help run the service, and check their agreements (5.39)", ja: "運用を手伝う会社を洗い出し、取り決めを確認する（5.39）" },
  { id: "shadow", en: "Start a monthly check for unapproved cloud services (8.36)", ja: "無許可クラウドの月次確認を始める（8.36）" },
  { id: "soa", en: "Reissue the Statement of Applicability with the four cloud controls", ja: "四つのクラウド管理策を入れて、適用宣言書を改訂する" },
  { id: "audit", en: "Run an internal audit against the new edition, then a management review", ja: "新しい版で内部監査とマネジメントレビューを行う" },
];
export const SOURCES = [
  { t: "ISMS-AC: revised certification criteria and transition period (Japanese)", u: "https://isms.jp/topics/news/20261019.html" },
  { t: "ISO: ISO/IEC 27017:2026 preview (contents and foreword)", u: "https://webstore.ansi.org/preview-pages/ISO/preview_ISO+IEC+27017-2026.pdf" },
  { t: "BSI: ISO/IEC 27017:2026 and ISO/IEC 27018:2025", u: "https://www.bsigroup.com/zh-TW/insights-and-media/insights/blogs/iso-27017-2026-iso-27018-2025-cloud-security-personal-data-protection/" },
  { t: "R&E: comparison of the 2015 and 2026 editions (Japanese)", u: "https://www.ha-lo.jp/column/iso27017-2026-revision-comparison/" },
  { t: "BSI: ISO/IEC 27001:2022 changes (37, 8, 14 and 34 controls)", u: "https://www.bsigroup.com/globalassets/localfiles/pl-pl/ISO%2027001/bsi-isoiec-27001-changes-infographic.pdf" },
];
