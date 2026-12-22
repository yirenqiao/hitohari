// The 93 controls of ISO/IEC 27001:2022 Annex A, plus the 4 cloud-only controls of ISO/IEC 27017:2026,
// each rewritten in plain words as a promise. These sentences are my own paraphrase, not the text of the
// standard. For the exact requirements, buy the standard.
//
// id | owner | cadence | promise (en) | promise (ja) | evidence that keeps it (en) | (ja)
// cadence: M monthly, Q quarterly, H every six months, Y yearly
const RAW = `
5.1|mgt|Y|Our security rules are written down, approved, and people know where they are.|セキュリティの決まりを文書にし、承認し、だれもが見られる場所に置きます。|Approved policy with date and version|承認済みの方針（日付と版数）
5.2|mgt|Y|Everyone can name who is responsible for what in security.|セキュリティの担当がだれなのか、だれに聞いても答えられます。|Role and responsibility chart|役割と責任の一覧
5.3|mgt|H|No one can both request and approve the same sensitive change.|重要な申請を、本人が自分で承認することはできません。|Conflict check of approver roles|申請者と承認者の重なり確認
5.4|mgt|Y|Managers ask for security in their own teams, not only the security team.|管理職は、自分のチームに安全な行動を求めます。|Manager acknowledgement record|管理職の確認記録
5.5|leg|Y|We know which authority to call, and the number works.|届け出先の役所と連絡先を、いつでも使える状態にします。|Reviewed list of authority contacts|見直し済みの当局連絡先
5.6|sec|Y|We stay in touch with people who face the same threats.|同じ脅威に向き合う社外の仲間と、情報を交わします。|Membership and meeting notes|参加団体と会合の記録
5.7|sec|M|We read what attackers are doing now, and decide what it means for us.|いまの攻撃の動きを調べ、自社への影響を判断します。|Monthly threat note with decisions|月次の脅威メモと判断
5.8|dev|Q|New projects talk about security before they start, not after.|新しい企画は、始める前に安全を話し合います。|Security checklist of new projects|新規案件の確認票
5.9|it|Q|We know every device and every set of data we own, and who looks after it.|持っている機器とデータを、担当者まで含めて把握しています。|Reconciled asset register|照合済みの資産台帳
5.10|it|Y|People know what they may and may not do with company information.|会社の情報でしてよいこと、いけないことを、皆が知っています。|Acceptable-use acknowledgements|利用ルールの同意記録
5.11|ppl|M|People who leave hand everything back.|退職する人から、貸した物をすべて返してもらいます。|Return checklist of leavers|退職者の返却確認票
5.12|sec|Y|We sort information by how much harm a leak would cause.|漏れたときの影響の大きさで、情報を分けています。|Reviewed classification table|見直し済みの分類表
5.13|sec|H|Important files look important when you open them.|重要な文書は、開けば重要だと分かります。|Sample check of labels|表示の抜き取り確認
5.14|it|H|We send information only by routes we have agreed on.|情報は、決めた方法だけで送ります。|Review of transfer methods|送付方法の点検
5.15|sec|Y|Access follows a rule, not a favour.|アクセスは、お願いではなく、決まりにもとづいて渡します。|Approved access-control rules|承認済みのアクセス制御の決まり
5.16|it|M|Every account belongs to one living, current person or a named system.|どのアカウントにも、いま在籍する持ち主がいます。|Account list matched with HR|人事名簿と照合したアカウント一覧
5.17|it|Q|Passwords and keys are handed over safely and never shared.|パスワードや鍵は、安全に渡し、使い回しません。|Password manager coverage report|パスワード管理ツールの利用状況
5.18|it|M|People have only the access their current job needs.|いまの仕事に必要な権限だけを持っています。|Access review with removals|権限の棚卸しと削除の記録
5.19|leg|Y|We check a supplier before we trust it with our information.|情報を預ける前に、取引先を確かめます。|Supplier assessment list|取引先の評価一覧
5.20|leg|Y|What we expect from suppliers is written in the contract.|取引先への約束ごとは、契約書に書いてあります。|Contract clause review|契約条項の確認記録
5.21|plt|H|We know what our own suppliers depend on.|取引先が何に頼っているかまで、確かめます。|Dependency and sub-processor list|依存先と再委託先の一覧
5.22|leg|H|We keep looking at suppliers after signing.|契約したあとも、取引先を見続けます。|Supplier review notes|取引先の定期確認
5.23|it|H|We know which cloud services we use, and how we would leave them.|使っているクラウドと、やめるときの手順を把握しています。|Cloud service register and exit notes|クラウドの台帳と解約時の手順
5.24|sec|H|When something goes wrong, no one has to invent a plan.|問題が起きたとき、その場で手順を考えなくて済みます。|Tested incident plan|訓練済みの対応手順
5.25|sec|M|Someone looks at every alert and decides whether it matters.|どの知らせも、だれかが見て、重要かどうかを決めます。|Triage log|知らせの判定記録
5.26|sec|M|We respond in the way we said we would.|決めたとおりに対応します。|Incident records with timeline|時系列つきの対応記録
5.27|sec|Q|The same incident does not happen twice for the same reason.|同じ原因の事故を、二度起こしません。|Post-incident reviews and actions|振り返りと改善の記録
5.28|sec|H|We save the facts before we fix the problem.|直す前に、証拠を残します。|Evidence handling record|証拠の保全記録
5.29|mgt|Y|Security still works on our worst day.|いちばん大変な日にも、安全を保ちます。|Continuity exercise result|継続訓練の結果
5.30|plt|Y|We have practised bringing our systems back.|システムを元に戻す練習をしています。|Recovery test with measured time|復旧試験と実測時間
5.31|leg|H|We know which laws and contracts apply to us.|自社にかかわる法律と契約を把握しています。|Legal register review|法令・契約一覧の見直し
5.32|leg|Y|We use only software and content we have the right to use.|使う権利のあるものだけを使います。|Licence reconciliation|ライセンスの照合
5.33|leg|Y|Records we must keep cannot quietly disappear or change.|残すべき記録は、消えたり書き換わったりしません。|Retention and integrity check|保存期間と改ざんの確認
5.34|leg|H|Personal data is used only for what we told people.|個人の情報は、伝えた目的だけに使います。|Record of processing, reviewed|取り扱い台帳の見直し
5.35|mgt|Y|Someone independent checks our work.|関わっていない人が、仕事ぶりを確かめます。|Internal audit report|内部監査の報告書
5.36|sec|Q|We check that we really follow our own rules.|自分たちの決まりを守れているか、確かめます。|Compliance spot checks|順守状況の抜き取り確認
5.37|it|H|If the expert is on holiday, the work still gets done.|詳しい人が休みでも、仕事が止まりません。|Reviewed operating procedures|見直し済みの手順書
6.1|ppl|Q|We check who people are before we give them access.|権限を渡す前に、本人と経歴を確かめます。|Screening records of new hires|入社時の確認記録
6.2|ppl|Q|Security duties are part of the employment contract.|安全を守る義務は、雇用契約に入っています。|Signed agreements of new hires|新入社員の署名済み契約
6.3|ppl|Q|Everyone learns how to notice trouble, and we check that it worked.|だれもが異変に気づけるように学び、身についたかを確かめます。|Training completion and quiz results|受講率と確認テストの結果
6.4|ppl|Y|People know what happens if they break the rules, and it is fair.|決まりを破ったときの扱いが、公平に決まっています。|Published disciplinary process|公開済みの懲戒の手順
6.5|ppl|M|Duties that continue after someone leaves are explained on the way out.|退職後も続く義務を、辞める前に伝えます。|Exit interview record|退職時の説明記録
6.6|leg|Q|Anyone who sees our secrets has signed to protect them.|秘密を見る人は、守る約束に署名しています。|Signed NDA list|秘密保持契約の一覧
6.7|it|H|Working from home is as safe as working in the office.|在宅でも、会社と同じ安全さで働けます。|Remote-work check of devices|在宅端末の点検
6.8|sec|M|Anyone can report something odd in one minute.|おかしいと思ったら、だれでも一分で知らせられます。|Report channel log|通報窓口の記録
7.1|off|Y|We know where our walls are, and what is inside them.|守る場所の境界を決めています。|Floor plan with zones|区画を示した見取り図
7.2|off|M|Only the right people get through the door, and we can say who.|入れる人を限り、だれが入ったかを答えられます。|Door access review|入退室の権限と記録の確認
7.3|off|Y|Rooms that matter do not advertise what they hold.|重要な部屋は、中身が外から分かりません。|Room inspection|部屋の点検記録
7.4|off|M|If someone gets in at night, we find out that night.|夜に人が入れば、その夜のうちに気づきます。|Camera and alarm test|カメラと警報の動作確認
7.5|off|Y|We have thought about fire, water and earthquakes.|火事、水害、地震に備えています。|Hazard check and drill|災害対策の点検と訓練
7.6|off|H|In secure areas, people work by special rules.|重要な区画では、特別な決まりで働きます。|Secure-area rule check|区画内ルールの確認
7.7|off|Q|Nothing secret is left on a desk or a screen.|机にも画面にも、秘密を残しません。|Clear-desk walk-round|机上と画面の見回り記録
7.8|off|Y|Equipment sits where spills, heat and strangers cannot reach it.|機器は、水や熱、他人の手が届かない場所に置きます。|Equipment siting check|設置場所の点検
7.9|it|Q|A laptop outside the office is still ours to protect.|社外にあるパソコンも、守り続けます。|Off-site device list with encryption|社外端末の一覧と暗号化の状況
7.10|it|H|Every USB stick and disk has a beginning and an end.|USBやディスクは、使い始めから捨てるまで記録します。|Storage media log|記憶媒体の管理簿
7.11|off|Y|If the power goes out, nothing important is lost.|停電しても、大切なものを失いません。|UPS and power test|電源の動作試験
7.12|off|Y|Cables are protected from hands and accidents.|配線を、人の手と事故から守ります。|Cabling inspection|配線の点検
7.13|it|H|Machines are maintained before they fail.|機器は、壊れる前に手入れします。|Maintenance log|保守の記録
7.14|it|Q|Nothing we throw away can still be read.|捨てたものから、情報が読めることはありません。|Erasure or destruction certificates|消去・廃棄の証明書
8.1|it|M|Every laptop is encrypted, updated and locked.|すべてのパソコンを、暗号化し、更新し、ロックします。|Device compliance report|端末の準拠状況
8.2|plt|M|Few people hold the master keys, and we count them.|強い権限を持つ人を絞り、数を数えています。|Admin account review|管理者権限の棚卸し
8.3|it|Q|Files open only for people who should see them.|見てよい人にだけ、ファイルが開きます。|Sharing-settings review|共有設定の点検
8.4|dev|Q|Not everyone can change our source code.|ソースコードを変えられる人を限っています。|Repository permission export|リポジトリの権限一覧
8.5|it|M|A stolen password alone opens nothing.|パスワードを盗まれただけでは、何も開きません。|Multi-factor coverage report|多要素認証の設定率
8.6|plt|Q|We see that we are running out before we do.|足りなくなる前に、気づきます。|Capacity trend|容量の推移
8.7|it|M|Malware is stopped, and we check that the guard is awake.|ウイルスを止め、見張りが動いているかも確かめます。|Protection status report|対策ソフトの稼働状況
8.8|plt|M|Known holes are closed within the time we promised.|見つかった弱点を、約束した期限までにふさぎます。|Vulnerability list with fix dates|脆弱性の一覧と対応日
8.9|plt|Q|Systems are set up the way we decided, and drift is noticed.|決めた設定を保ち、ずれに気づきます。|Configuration drift report|設定のずれの報告
8.10|dev|H|We delete what we no longer need.|いらなくなった情報を消します。|Deletion job log|削除処理の記録
8.11|dev|H|Real personal data does not appear where it is not needed.|必要のない画面に、本物の個人情報を出しません。|Masking check|伏せ字処理の確認
8.12|it|M|We notice when information leaves in the wrong way.|情報が違う道から出ていけば、気づきます。|Leak-prevention alerts reviewed|漏えい検知の確認記録
8.13|plt|M|We have restored a backup, not only made one.|バックアップは、取るだけでなく、戻して確かめます。|Restore test record|復元試験の記録
8.14|plt|H|One failure does not stop the service.|一つ壊れても、サービスは止まりません。|Failover test|切り替え試験
8.15|plt|M|We can answer who did what, and when.|だれが、いつ、何をしたかに答えられます。|Log collection check|ログ収集の確認
8.16|sec|M|Someone, or something, is watching for the unusual.|いつもと違う動きを、見張っています。|Monitoring review|監視結果の確認
8.17|plt|Y|All our clocks agree.|すべての時計が、合っています。|Time-sync check|時刻同期の確認
8.18|plt|H|Tools that can bypass our controls are locked away.|守りを飛びこえられる道具は、限られた人だけが使います。|Privileged tool list|特権ツールの一覧
8.19|plt|Q|Only approved software reaches production.|承認したものだけを、本番に入れます。|Release approval log|本番導入の承認記録
8.20|plt|Q|The network lets in only what we expect.|ネットワークは、決めた通信だけを通します。|Firewall rule review|通信ルールの見直し
8.21|plt|Y|We know what our network providers promise us.|回線やサービスの提供元の約束を把握しています。|Network service agreements|ネットワーク契約の確認
8.22|plt|H|A guest on the Wi-Fi cannot see our servers.|来客用の回線から、社内のサーバーは見えません。|Segmentation test|区画分けの試験
8.23|it|Q|Dangerous websites are blocked before anyone clicks.|危ないサイトは、押す前に止まります。|Web filter report|閲覧制限の状況
8.24|plt|H|We know which keys protect what, and when they expire.|どの鍵が何を守り、いつ切れるかを把握しています。|Key and certificate inventory|鍵と証明書の一覧
8.25|dev|H|Security is a step in how we build, every time.|安全の確認が、開発の手順に入っています。|Development process record|開発工程の記録
8.26|dev|Q|Each application has written security requirements.|アプリごとに、安全の条件を書き出しています。|Requirements review|要件の確認記録
8.27|dev|Y|We design systems so that one mistake is not a disaster.|一つの失敗が大事故にならないように設計します。|Architecture review|設計の確認記録
8.28|dev|M|Code is written, and reviewed, with attackers in mind.|攻撃する人の目で、コードを書き、見直します。|Code review and scan results|コードの確認と検査の結果
8.29|dev|Q|We test for weaknesses before customers can find them.|お客様より先に、弱点を探します。|Security test report|脆弱性試験の報告
8.30|dev|Y|Code written for us by others meets our rules.|外の会社が書いたコードにも、同じ決まりを求めます。|Outsourced work review|委託開発の確認
8.31|dev|H|Trying something out never touches real customers.|試しの作業が、本番に触れることはありません。|Environment separation check|環境の分離の確認
8.32|plt|M|Every change has a reason, a reviewer and a way back.|どの変更にも、理由と、確認した人と、戻す方法があります。|Change records sample|変更記録の抜き取り
8.33|dev|H|Test data is not real people.|試験用のデータに、本物の人は入っていません。|Test data check|試験データの確認
8.34|sec|Y|Being audited does not break anything.|監査を受けても、業務を止めません。|Audit test plan|監査作業の計画
5.38|sec|H|For every cloud service, it is written down which side does what.|クラウドごとに、自社と提供元の分担を書き出しています。|Shared-responsibility table|責任分担表
5.39|leg|Y|Partners who help us run cloud services know their part.|クラウドの運用を手伝う会社とも、役割を取り決めています。|Partner agreement check|協力会社との取り決めの確認
8.35|plt|H|One customer can never see into another.|お客様どうしの環境は、決して混ざりません。|Tenant separation test|環境の分離の試験
8.36|it|M|We notice cloud services being used without permission.|許可のないクラウドの利用に、気づきます。|Unapproved SaaS review|無許可クラウドの確認
`;

export const OWNERS = {
  mgt: { en: "Management", ja: "経営", who: "Haruka" },
  sec: { en: "Security", ja: "セキュリティ", who: "Tomas" },
  it: { en: "Internal IT", ja: "社内IT", who: "Mika" },
  ppl: { en: "People", ja: "人事", who: "Yuto" },
  leg: { en: "Legal", ja: "法務", who: "Ayaka" },
  plt: { en: "Platform", ja: "基盤", who: "Daniel" },
  dev: { en: "Product development", ja: "開発", who: "Priya" },
  off: { en: "Office", ja: "総務", who: "Ren" },
};

export const CADENCE = {
  M: { days: 31, en: "Monthly", ja: "毎月" },
  Q: { days: 92, en: "Quarterly", ja: "3か月ごと" },
  H: { days: 183, en: "Every six months", ja: "半年ごと" },
  Y: { days: 365, en: "Yearly", ja: "毎年" },
};

export const THEMES = {
  5: { en: "Organizational", ja: "組織", n: 37 },
  6: { en: "People", ja: "人", n: 8 },
  7: { en: "Physical", ja: "物理", n: 14 },
  8: { en: "Technological", ja: "技術", n: 34 },
};

const CLOUD = new Set(["5.38", "5.39", "8.35", "8.36"]);

export const PROMISES = RAW.trim().split("\n").map((line) => {
  const [id, owner, cadence, en, ja, evEn, evJa] = line.split("|");
  return { id, owner, cadence, theme: id[0], std: CLOUD.has(id) ? "27017" : "27001", en, ja, evidence: { en: evEn, ja: evJa } };
});

export const ANNEX_A = PROMISES.filter((p) => p.std === "27001");
export const byId = new Map(PROMISES.map((p) => [p.id, p]));
