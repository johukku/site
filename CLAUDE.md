# このリポジトリの決まり（AI 向け）

このリポジトリで作業する AI（Claude Code など）が守る決まり。初めてなら、先に 1 枚の `HANDOVER.md` を読む。人向けの説明は `README.md`。
johukku はこのリポジトリを、自宅のデスクトップ PC と、外で使うノート PC の両方で触る。
どちらの PC の AI も、この文書の決まりに従う。

## このサイト

- https://johukku.com/ のソース。johukku の個人サイトで、ゲームと小説、研究「フラクトライト」の紹介を置く。掲示板とアクセスカウンターがある。
  2026-11-04 に作り直した（それまでは Windows 用ツールの配布サイトだった）。
- Cloudflare Pages（プロジェクト名 `johukku`）で配信する。ビルドの処理は無い。
  **`master` に push すると、30 秒ほどで本番に出る。**
- 配信されるのは `public/` の中だけ。`functions/api/` は Pages Functions（掲示板・カウンター・管理画面の API）。
  データは D1 のデータベース `johukku-site`（バインド名 `DB`、表の定義は `schema.sql`）。
- secret の `ADMIN_TOKEN`（管理画面の合言葉）と `IP_SALT` は Cloudflare にだけある。johukku 本人だけが知っている。
  聞かない、扱わない、リポジトリに書かない。
- ツール 4 本（字幕作成・ダウンローダー・コンバーター・字幕エディター）は別のリポジトリ。このリポジトリからは直さない。

## 2 台の PC で作業するときの決まり

1. 作業を始める前に `git pull` する。
2. 区切りがついたら commit して push する。push すると本番に出るので、途中の状態では push しない。
   その日の作業を終えるときは、push まで済ませる（もう片方の PC で続きができるように）。
3. 同じファイルを 2 台で同時に変えない。`git status` に前の作業の変更が残っていたら、手を付ける前に johukku に聞く。
4. `git add -A` や `git add .` は使わない。ファイルを指定して足す。commit の前に `git diff --cached --stat` で中身を見る。
5. ブランチは `master` だけ。force push、履歴の書き換え（rebase・reset --hard・amend して push）はしない。
   pull でぶつかったら、自分で解決せずに johukku に知らせる。
6. ノート PC で変えたことは、johukku がデスクトップの統合セッションに伝える（全体の台帳を直すため）。
   作業を終えるとき、何を変えたかを短くまとめて johukku に渡す。
7. `C:\字幕`・`C:\自由` などのパスと、ほかの Claude のセッションとのやり取りは、デスクトップ PC だけのもの。
   ノート PC には無い。
8. 本番の Cloudflare を直接変える作業（`wrangler ... --remote`、secret、Cloudflare の設定）は、デスクトップ PC で行う。
   ノート PC からはしない。

## 触る前に知っておくこと

- **ゲーム本体 `public/games/0500/play/`・`genjo/play/`・`mizeni/play/` の `index.html`** は、デスクトップ PC の
  `C:\自由\〇五〇〇`・`C:\自由\genjo`・`C:\自由\身銭`（元のコードは `C:\自由\mizeni`）で作っている物の写し。
  手で直さない。差し替えはデスクトップで行い、紹介ページ（`public/games/<名前>/index.html`）の版と日付も一緒に直す。
- **プライバシーポリシー `public/privacy/index.html`** は、サイトが実際にすることと一字一句合わせてある
  （何を保存するか、どのくらい残すか、Cookie、外へ何を送るか）。外部のサービス（フォント・解析・広告など）を足す・外す、
  保存の仕方を変える、といった変更をしたら、同じ commit でポリシーも直す。
- **Cloudflare が配信のときに HTML へ手を入れる。** リポジトリには無い物なので、消そうとしない。
  - Web Analytics：全ページの `</body>` の前に計測の script（`<!-- Cloudflare Pages Analytics -->` で挟まれた部分）
  - メールアドレスの難読化：about ページの連絡先のアドレスを書き換える
- **トップの `google-site-verification` の meta** は Google Search Console の確認用。消さない
  （旧アドレス johukku.pages.dev からの引っ越しの見守り期間が、2027-03 ごろまで続く）。
- **AdSense のタグと `ads.txt`**：johukku は 2026-11-04 に「AdSense はもう気にしない」と決めた。
  でも外すとは言っていない。外す・残すは本人に聞く。勝手に外さない。タグは管理画面とゲーム本体以外の全ページの `<head>` にある。
- **`public/assets/screenshot.png`・`downloader.png`・`editor.png`** は、ツールの GitHub の README が表示している。
  サイトでは使っていないが消さない。
- **`public/_redirects`** は、閉じたツールのページ（`/subtitle/` など）を各ツールの GitHub へ転送している。消さない。
- **アクセスカウンター `functions/api/counter.js`**：bump の文は `changes()` を使うので、mark の文の直後・同じ batch に置く。
  順番を変えると黙って数え漏れる。動作を確かめるときは、ページの URL に `?nocount` を付ける（API は `?peek=1`）。
  そうしないと訪問者数が増える。
- **リアクション `functions/api/react.js`** も同じ決まり。「印を付ける（消す）」文と「数を変える」文を続けて置く。
- **掲示板の返信**は comments の 1 行で、返信先は replies の表にある。書き込みを消すと、付いている返信とリアクションも消える。
- **隠し要素**は `secret.js`・`console.js`・`castle.js`・`b1.js`。一覧と足し方は `docs/HIDDEN.md`。
  johukku は自分で探して遊ぶので、聞かれるまで、どこに何があるかを報告や commit のメッセージに書かない。
- **D1 の表を足す・変える**ときは、push の前に `npx wrangler d1 execute johukku-site --remote --file=schema.sql` を流す
  （先にコードが出ると、カウンターが 500 になる）。これはデスクトップ PC で行う。

## 見た目の決まり（2026-12-24 johukku の決定）

- クールに。ページごとに雰囲気を変える。骨組み（ヘッダー・フッター・見出し・字）は共通で、`<body>` の class で世界が変わる。

  | class | ページ | 世界 |
  |---|---|---|
  | `t-top` | トップ | 点でできた題字と、行き先の色をした入口。空の色と降ってくる物が、時刻と季節で変わる（`when.js`） |
  | `t-games` | ゲームの一覧 | 黒に近い灰色。作品を画面幅いっぱいに並べる |
  | `t-0500` | 〇五〇〇 | 夜の等高線と探照灯 |
  | `t-genjo` | 原状回復 | 黄色い壁紙と、立ち会いの用紙 |
  | `t-mizeni` | 身銭 | 地下の取引場の値動きと、売却同意書 |
  | `t-map` | 地図 | ドット絵の町（`map.js`）。時刻と季節で変わる |
  | `t-novels` | 小説 | 縦書きの原稿用紙 |
  | `t-lab` | フラクトライト | 暗い藍と、二つの光 |
  | `t-bbs` | 掲示板 | 駅の電光掲示板 |
  | `t-about` | このサイトについて | 青焼きの図面 |
  | `t-plain` | プライバシーポリシー・管理画面 | 白。読みやすさだけ |
  | `t-404` | 404 | カラーバー |
  | `t-castle`・`t-b1` | 隠しページ | `docs/HIDDEN.md` |

- 新しい作品のページは、その作品の中にある物から世界を作る（色を変えただけの同じページにしない）。
  トップとゲームの一覧にも、その世界の色の入口を足す。`<meta name="theme-color">` も合わせる。
- 字は LINE Seed JP（CSS の名前は "Seed"。太さ 400・800 の 2 つだけ）。日付や機械の表示はドット文字の DotGothic16（"Dot"）。
  2026-12-25 から Google Fonts をやめ、`public/assets/fonts/` に置いた物を使う（外へ何も送らない）。
  サイトで使う字だけの `*-core` を先に読み、それに無い漢字が出たときだけ `*-rest` を読む。だから文章を足しても字は欠けない。
  `check_html.py` が「core に無い漢字」を教える。数十字に増えたら `tools/build_fonts.py` で作り直す（やり方はその中に書いてある）。
- ページに出す画像は WebP。`og:image`（SNS に貼ったときの絵）用に、元の JPG・PNG も残す。
- 明朝体と、字の間を広げた見出しは使わない。前に「AI っぽい」と言われてやめた見た目だから。
- CSS は `public/assets/style.css` の 1 本だけ。ページごとの `<style>` は作らない。
- 動く背景は `public/assets/scene.js`（`<canvas data-scene="…">`）。画面に見えている間だけ動き、
  「動きを減らす」設定では止まった絵になる。通信と保存はしない。
- **軽さを守る。** 2026-12-24 に「サイト自体が重い」と言われて直した。描くのは 1 秒 30 回まで（題字だけ 60 回）、
  題字は点が落ち着いたら止まる、トップの入口の絵はマウスが乗っている間だけ動く。
  CSS の動きは `transform` と `opacity` だけにする（`top` などを動かさない）。
- 新しいページを足したら、地図（`map.js` の `PLACES` と建物、`map/index.html` の一覧）にも場所を作る。
- `when.js` だけは `<head>` で `defer` なしで読む（色が決まる前に描かれると、ちらつくため）。
- `assets/` の CSS と JS を変えたら `python tools/check_html.py --fix` を流す。読み込みの `?v=` が中身に合わせて変わる
  （変えないと、前に来た人には最大 4 時間、古い版が出る）。
- フラクトライトのページ `public/fluctlight/index.html` は、https://github.com/johukku/fluctlight-lab の README と
  結果の文書から書いた 2026-12-24 時点の紹介。数字はそこから写し、言えないことも一緒に書く。研究が進んだら日付と一緒に直す。
- ページを足すときは、いまあるページから `<head>`・ヘッダー・フッターを写す
  （`<title>`・`description`・`canonical`・`og:url` を新しいページに合わせる。今いるページのメニューには `aria-current="page"`）。
  あわせて `public/sitemap.xml` に足し、トップの更新履歴にも 1 行足す。
- HTML の中で、日本語の文の途中で改行しない。ブラウザは改行を空白として出すので、句点の後ろなどに空きができる。
  1 つの段落は 1 行に書く。`python tools/check_html.py --fix` で詰められる。
- 小説の本文は `<div class="novel">` の中に、段落ごとに `<p>`。場面の切れ目の空行は `<p class="gap"></p>`、
  ルビは `<ruby>`。章の移動は `<nav class="chapter-nav">`。どの小説を載せるかは johukku が決める。

## 文章

- 平たく、一度読めば分かる文で書く。気取った言い回し、決まり文句、「〜ではない。〜だ」の型は避ける。
- サイトの文は「です・ます」。commit のメッセージは日本語で、1 行目に何をしたか、空けて次の行から理由。

## 確かめ方

- push の前：`python tools/check_html.py`（タグの閉じ忘れ、id の重複、日本語の途中の改行、`<head>` の読み込み）
- 手元で動かす：`npx wrangler pages dev public`（Node.js が要る）。掲示板と管理画面も動かすときは、
  `.dev.vars` に `ADMIN_TOKEN=` と `IP_SALT=` を仮の値で書く（`.dev.vars` はコミットしない。本物の値は使わない）。
  手元のデータベースが空なら、先に `npx wrangler d1 execute johukku-site --local --file=schema.sql`。
- push の後：`python tools/verify_live.py`。本番の配信ファイルを全部取ってきて、リポジトリと同じかを見る。
  デプロイの直後は古い応答が返ることがあるので、NG が出たら 30 秒ほど待ってもう一度。

## Windows の Git Bash で気をつけること

- heredoc（`<<'EOF'`）で書くと、バックスラッシュ 2 本が 1 本に潰れる。`\n` などを含むファイルは、エディタやファイル書き込みで直接書く。
- `/` で始まる引数をプログラムに渡すと、Git のフォルダのパスに化ける。`MSYS_NO_PATHCONV=1` を付ける。
