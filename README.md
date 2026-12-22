# Hitohari ひと針

An evidence desk for ISO/IEC 27001. It shows who to ask today, writes the message, and keeps a record nobody can quietly change.

ISO/IEC 27001の証跡を集める作業机です。今日だれに声をかけるかを示し、文面を用意し、こっそり書き換えられない記録を残します。

![A dark blue cloth with 93 white patterns, some of them torn and patched](cover.jpg)

*Hitohari* means "one stitch". Each of the 93 controls in Annex A is a pattern sewn into a cloth. When its evidence expires, the stitches let go. When someone files new evidence, the tear is patched, and the patch stays visible.

## What it does

| Tab | Work it takes over |
|---|---|
| Today | Groups everything that is late or due soon by person, and writes one message each, in English or Japanese |
| Promises | The 93 controls and the four cloud controls in plain words. Also the Statement of Applicability, as CSV or print |
| Access review | Compares an HR list with an account export: leavers, unknown owners, missing multi-factor sign-in, shared and unused accounts. The finished review is filed as evidence for four controls |
| Risks | Ten sample risks. A risk climbs when the evidence behind it expires |
| ISO 27017:2026 | Where evidence filed under the seven controls of 2015 belongs in the 2026 edition, and what is still open |
| Evidence | A hash-chained list. Change one letter in the past and the check finds it |
| Audit day | Draws five controls the way an auditor would, and exports the audit pack |

The audit pack contains `verify.mjs`, so an auditor can check the evidence list without trusting this page.

## Run it

```
npm start        # http://localhost:8093
npm test         # 18 tests
```

Node.js 20 or newer. There is nothing to install: the project has no dependencies.

## How it is built

- **Nothing leaves the browser.** The Content-Security-Policy sets `connect-src 'none'`, so the page cannot send data even if someone adds code that tries. Evidence files are never stored; only their name, size and SHA-256 are.
- **`src/core`** is plain logic with no page code in it, and `test/` covers it: dates, freshness, the hash chain, CSV (including spreadsheet formula injection), the access review, risk scores, ZIP and calendar files.
- **`src/stage`** draws the cloth: a position-based cloth simulation on the CPU, and WebGL2 for the weave, about 4,000 separate stitches, the tears and the stones. No library.
- **`src/desk.js`** is the tool itself, usable without the cloth and with a keyboard.

## Limits

- The company, people, accounts and evidence are fictional.
- The 97 sentences are my own wording. They are not the text of the standards and do not replace them.
- The review rhythm is an example. Each company chooses its own.
- A hash chain shows that one entry was not edited on its own. Someone who rebuilds the whole chain can still fool it, so the newest fingerprint should also be kept somewhere else.
- It does not decide whether a company complies.
- The old-to-new table for ISO/IEC 27017 follows a published comparison. Check it against Annex A of the standard.

I used generative AI to write the code and to check the text. I decided what to build, for whom, and what to leave out.

## 日本語

93の管理策を、布に縫った模様として表しています。証跡の期限が切れると糸がほどけ、新しい証跡を登録すると、つぎはぎで直ります。直した跡は、あえて残します。

- **今日**：期限切れと、まもなく期限のものを人ごとにまとめ、一人一通の文面を日本語か英語で用意します。
- **約束**：93の管理策と、クラウドの管理策四つを、やさしい言葉に直した一覧です。適用宣言書としてCSVや印刷で出せます。
- **アカウント確認**：人事の名簿とアカウントの一覧を照合し、退職者のアカウントや多要素認証の漏れを見つけます。確認の結果は、四つの管理策の証跡になります。
- **ISO 27017:2026**：2015年版で集めた証跡が、2026年版のどこへ移るかを示します。
- **証跡**：記録どうしが指紋（SHA-256）でつながっていて、過去の書き換えを見つけられます。
- **審査の日**：審査員のように五つの管理策を引いて練習し、審査に渡す一式を書き出します。

データはブラウザーの外へ出ません。会社、人、証跡はすべて架空のものです。約束の文は規格の本文ではなく、自分の言葉で書きました。コードの作成と文章の確認に、生成AIを使っています。

## Sources

- [ISMS-AC: revised certification criteria JIP-ISMS517-2.0 and the transition period](https://isms.jp/topics/news/20261019.html)
- [ISO/IEC 27017:2026, preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+IEC+27017-2026.pdf)
- [Comparison of the 2015 and 2026 editions (Japanese)](https://www.ha-lo.jp/column/iso27017-2026-revision-comparison/)

MIT License. Fonts: Murecho and Klee One, SIL Open Font License 1.1.
