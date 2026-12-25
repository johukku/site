# 引き継ぎ書

初めてこのサイトを触る AI と人のための 1 枚。2026-12-25 時点。
決まりの全部は [CLAUDE.md](CLAUDE.md) にある。作業の前に、そちらも読む。

## これは何か

- https://johukku.com/ 。johukku の個人サイト。ゲーム 3 本、研究の紹介、掲示板、歩ける地図、隠し要素がある。小説のページはまだ白紙。
- 静的な HTML・CSS・JS だけ。ビルドもフレームワークも無い。Cloudflare Pages で配信し、API だけ Pages Functions と D1（SQLite）で動く。
- **`master` に push すると、30 秒ほどで本番に出る。** 確認用の環境は無い。

## どこに何があるか

| 変えたいもの | ファイル |
|---|---|
| ページの文章 | `public/<ページ>/index.html`（トップは `public/index.html`） |
| 見た目 | `public/assets/style.css` の 1 本だけ。`<body class="t-…">` でページごとに世界が変わる |
| 動く背景 | `public/assets/scene.js`（`<canvas data-scene="…">`） |
| 時刻と季節 | `public/assets/when.js`。URL に `?at=2027-07-07T20:00` を付けるとその時刻で見られる |
| 地図 | `public/map/`・`public/assets/map.js` |
| 掲示板・カウンター・管理 | `functions/api/*.js`、表は `schema.sql` |
| 隠し要素 | `secret.js`・`console.js`・`castle.js`・`b1.js`（ネタばれは [docs/HIDDEN.md](docs/HIDDEN.md)） |
| ゲーム本体 | `public/games/*/play/index.html`。**別の場所で作った物の写し。ここで直さない** |

## 直して出すまで

```
git pull
（直す）
python tools/check_html.py --fix     # HTML の検査。CSS・JS の ?v= も合わせる
npx wrangler pages dev public        # 手元で見る
git add <直したファイル> && git commit && git push
python tools/verify_live.py          # 30 秒待ってから。本番とリポジトリが同じかを見る
```

## やってはいけないこと（上から大事な順）

1. secret（`ADMIN_TOKEN`・`IP_SALT`）を聞かない、書かない。知っているのは johukku だけ。
2. 保存する物や外へ送る物を変えたら、同じ commit で `public/privacy/index.html` も直す。
3. D1 の表を足すときは、push の**前に** `npx wrangler d1 execute johukku-site --remote --file=schema.sql`。
4. force push と、履歴の書き換えをしない。`git add -A` を使わない。
5. AdSense のタグ、`ads.txt`、`_redirects`、トップの `google-site-verification` を勝手に消さない。
6. 本番の掲示板に試しの書き込みをしない。本番を開いて確かめるときは URL に `?nocount` を付ける（訪問者数が増えるため）。

## johukku の好み

- クールな見た目。ページごとに雰囲気を変える。「AI っぽい」明朝体・字間の広い見出し・気取った文は嫌い。
- 重いサイトは嫌い。背景は 1 秒 30 回までで、見えていないときは止める。
- 隠し要素の場所は、聞かれるまで本人に言わない。

## 残っていること

- **掲示板の返信とリアクション**：コードは出ているが、本番の D1 に表がまだ無いので、ボタンは隠れている。
  johukku がデスクトップで `npx wrangler login` をした後、
  `npx wrangler d1 execute johukku-site --remote --file=schema.sql` を流すと、push しなくてもボタンが出る。
  出たのを見たら、トップの更新履歴に 1 行足して、この項目を消す。
- 小説：どれを載せるかを johukku が決めていない。置き方は CLAUDE.md の「見た目の決まり」の終わりにある。
- 原状回復：4 本目が出たら差し替える。`public/games/genjo/index.html` の版と日付も直す。
- フラクトライト：研究が進んだら、https://github.com/johukku/fluctlight-lab に合わせて数字を直す。
- 旧アドレス johukku.pages.dev からの引っ越しは、2027-03 ごろまで見守る。
- まだ確かめていないこと：実物のスマホでの動き、管理画面にログインした後の表示。
