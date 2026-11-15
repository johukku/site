# このリポジトリの決まり（AI 向け）

このリポジトリで作業する AI（Claude Code など）が、最初に読む文書。人向けの説明は `README.md`。
johukku はこのリポジトリを、自宅のデスクトップ PC と、外で使うノート PC の両方で触る。
どちらの PC の AI も、この文書の決まりに従う。

## このサイト

- https://johukku.com/ のソース。johukku の個人サイトで、ゲームと小説を置く。掲示板とアクセスカウンターがある。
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

- **ゲーム本体 `public/games/0500/play/index.html`** は、デスクトップ PC の `C:\自由\〇五〇〇` で作っている物の写し。
  手で直さない。差し替えはデスクトップで行い、紹介ページ `public/games/0500/index.html` の版と日付も一緒に直す。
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
- **D1 の表を足す・変える**ときは、push の前に `npx wrangler d1 execute johukku-site --remote --file=schema.sql` を流す
  （先にコードが出ると、カウンターが 500 になる）。これはデスクトップ PC で行う。

## 見た目の決まり（2026-11-04 ポップ、2026-11-15 マイルーム。どちらも johukku の決定）

- 見立ては「johukku のへや」。クリーム色の縦じまの壁紙の部屋に、物を置いていく。
  天井の三角の旗、釘に下げた名札（ロゴ）、紙の札のメニュー、木の長押、テープで貼ったポスター（トップ）、
  棚に立てた箱（ゲーム）、空の本棚（小説）、メモ帳（更新履歴）、置き時計（カウンター）、
  コルクボードに留めた付箋（掲示板の書き込み）、木の額縁（ゲームの画面写真）、名刺（運営者の表）、木の床とラグ（フッター）。
- 色は明るい暖色を主役に：黄 `#ffd23f`・水色 `#4cc3ff`・桃 `#ff5c93`。そこへ壁紙・木・コルク・紙の色を足す（`style.css` の `:root` に一覧）。
  字は黒。太い黒の線と、ずらした影。箱は手描きのようにいびつな角（`--wob` など）。傾けるのは小さな札・見出し・ポスター・付箋だけ（1.3 度まで）。
- 字の役割は 3 つ。
  - ロゴ・見出し・メニュー・ボタンなど「最初に目に入る字」は落書き風：英字は Gochi Hand、日本語は Yusei Magic（どちらも太さ 400 だけ。太字にしない）。CSS の `--hand`
  - 本文・表・入力欄・小説の本文は読みやすさ優先で M PLUS Rounded 1c（500 と 800）。CSS の `--sans`
  - 数字と日付はドット文字の DotGothic16。CSS の `--dot`
  - 読み込みは 4 つまとめて 1 本の Google Fonts の URL で、各ページの `<head>` の `/assets/style.css` より前（ゲーム本体には入れない）。
    URL を変えたら `tools/check_html.py` の `FONTS` も同じにする。
- 明朝体と、字の間を広げた見出しは使わない。暗い背景にもしない。「AI っぽい」と言われてやめた見た目だから。
- CSS は `public/assets/style.css` の 1 本だけ。ページごとの `<style>` は作らない。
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
