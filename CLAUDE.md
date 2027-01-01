# このリポジトリの決まり（AI 向け）

このリポジトリで作業する AI（Claude Code など）が守る決まり。初めてなら、先に 1 枚の `HANDOVER.md` を読む。人向けの説明は `README.md`。
johukku はこのリポジトリを、自宅のデスクトップ PC と、外で使うノート PC の両方で触る。
どちらの PC の AI も、この文書の決まりに従う。

## このサイト

- https://johukku.com/ のソース。johukku の個人サイトで、ゲームと小説、研究「フラクトライト」の紹介を置く。掲示板とアクセスカウンターがある。
  2026-11-04 に作り直した（それまでは Windows 用ツールの配布サイトだった）。2027-01-01 に、昔ながらの素朴な個人サイトの形にした。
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
- **D1 の表を足す・変える**ときは、push の前に `npx wrangler d1 execute johukku-site --remote --file=schema.sql` を流す
  （先にコードが出ると、カウンターが 500 になる）。これはデスクトップ PC で行う。

## 見た目の決まり（2027-01-01 johukku の決定）

- **ネット黎明期の、ただの個人サイト。** johukku が手本に挙げたのは「竹箒」。白地に黒い字、題名は色の帯、リンクは青い下線、動く物は無い。
  johukku の言葉：「ギミックは無し。ただ単に、個人サイトにして」「ドットのマップや隠し要素もなし」。
- 足さないもの：動く背景、canvas、凝った題字、隠し要素、地図、時刻や季節で変わる仕掛け、外から読むフォント、ページごとに違う見た目。
  2026-12-24 から 2026-12-31 まではこれらがあった（commit ee60cb2 まで）。johukku が戻したいと言ったら、そこから取り出せる。
- CSS は `public/assets/style.css` の 1 本だけ。ページごとの `<style>` は作らない。色は先頭の変数（`--band` など）で決まる。
- 字は端末にある物を使う（Windows は MS Pゴシック）。明朝体と、字の間を広げた見出しは使わない。前に「AI っぽい」と言われてやめた見た目だから。
- JavaScript は、カウンター・掲示板・管理画面・フラクトライトの「個体になってみる」だけ。どれもそのページの中に書いてある。
- どのページも同じ骨組み：`<div class="page">` の中に、上のメニュー（トップには無い）、`<main>`（`<h1>` が帯、`<h2>` が ■ の見出し）、`<footer>`。
- ページに出す画像は WebP。`og:image`（SNS に貼ったときの絵）用に、元の JPG・PNG も残す。
- CSS を変えたら `python tools/check_html.py --fix` を流す。読み込みの `?v=` が中身に合わせて変わる
  （変えないと、前に来た人には最大 4 時間、古い版が出る）。
- フラクトライトのページ `public/fluctlight/index.html` は、https://github.com/johukku/fluctlight-lab の README と
  結果の文書から書いた 2026-12-24 時点の紹介。数字はそこから写し、言えないことも一緒に書く。研究が進んだら日付と一緒に直す。
- ページを足すときは、いまあるページから `<head>`・メニュー・フッターを写す
  （`<title>`・`description`・`canonical`・`og:url` を新しいページに合わせる。今いるページのメニューには `aria-current="page"`）。
  あわせて `public/sitemap.xml` に足し、トップの「もくじ」と更新履歴にも足す。
- HTML の中で、日本語の文の途中で改行しない。ブラウザは改行を空白として出すので、句点の後ろなどに空きができる。
  1 つの段落は 1 行に書く。`python tools/check_html.py --fix` で詰められる。
- 小説の本文は `<div class="novel">` の中に、段落ごとに `<p>`（横書き。字下げは CSS がする）。場面の切れ目の空行は `<p class="gap"></p>`、
  ルビは `<ruby>`。章の移動は `<nav class="chapter-nav">`。どの小説を載せるかは johukku が決める。

## 文章

- 平たく、一度読めば分かる文で書く。気取った言い回し、決まり文句、「〜ではない。〜だ」の型は避ける。
- サイトの文は「です・ます」。commit のメッセージは日本語で、1 行目に何をしたか、空けて次の行から理由。

## 確かめ方

- push の前：`python tools/check_html.py`（タグの閉じ忘れ、id の重複、日本語の途中の改行、`<head>` の読み込み、リンク切れ）
- 手元で動かす：`npx wrangler pages dev public`（Node.js が要る）。掲示板と管理画面も動かすときは、
  `.dev.vars` に `ADMIN_TOKEN=` と `IP_SALT=` を仮の値で書く（`.dev.vars` はコミットしない。本物の値は使わない）。
  手元のデータベースが空なら、先に `npx wrangler d1 execute johukku-site --local --file=schema.sql`。
- push の後：`python tools/verify_live.py`。本番の配信ファイルを全部取ってきて、リポジトリと同じかを見る。
  デプロイの直後は古い応答が返ることがあるので、NG が出たら 30 秒ほど待ってもう一度。

## Windows の Git Bash で気をつけること

- heredoc（`<<'EOF'`）で書くと、バックスラッシュ 2 本が 1 本に潰れる。`\n` などを含むファイルは、エディタやファイル書き込みで直接書く。
- `/` で始まる引数をプログラムに渡すと、Git のフォルダのパスに化ける。`MSYS_NO_PATHCONV=1` を付ける。
