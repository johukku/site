# johukku

https://johukku.com/ のソースです。johukku の個人サイトで、ブラウザで遊べるゲームと小説、研究「フラクトライト」の紹介を置いています。歩いて回れるドット絵の地図と、掲示板もあります。

2026年9月から11月までは、Windows 用ツールの紹介ページを置いていました。ツールは各リポジトリで公開を続けています
（旧ページの URL は `_redirects` で各リポジトリへ転送しています）。

- [whisper-subtitle-tool](https://github.com/johukku/whisper-subtitle-tool) … Whisper 字幕作成ツール
- [media-downloader](https://github.com/johukku/media-downloader) … メディアダウンローダー
- [media-converter](https://github.com/johukku/media-converter) … メディアコンバーター
- [subtitle-editor](https://github.com/johukku/subtitle-editor) … 字幕エディター

初めて触る AI と人は、まず [HANDOVER.md](HANDOVER.md)（引き継ぎ書）を読んでください。細かい決まりは [CLAUDE.md](CLAUDE.md) にあります。

## 構成

静的な HTML を Cloudflare Pages で配信し、掲示板とアクセスカウンターだけ Pages Functions と D1 で動かしています。

```
public/              配信されるファイル（この中身だけが公開される）
  index.html         トップ
  games/             ゲームの一覧
    0500/  genjo/  mizeni/   〇五〇〇・原状回復・身銭の紹介。play/ が本体（別の場所で作った 1 ファイルをそのまま写したもの）
  novels/            小説（作品を置くときは style.css の .novel と .chapter-nav を使う）
  fluctlight/        研究「フラクトライト」の紹介（元は johukku/fluctlight-lab）
  map/               地図（ドット絵の町を歩いて各ページへ入る）
  bbs/               掲示板（書き込むとすぐに出る。返信とリアクションが付けられる。運営者は管理ページで非表示・削除できる）
  admin/             管理ページ（掲示板の非表示・削除と、承認制のころの保留分の公開、訪問者数の内訳、運営者の除外）
  about/  privacy/   このサイトについて・プライバシーポリシー
  castle/  b1/       隠しページ（ネタばれは docs/HIDDEN.md）
  assets/            CSS・JS・フォントと画像（screenshot.png・downloader.png・editor.png は各ツールの README が表示しているので残す）
  404.html  _headers  _redirects  robots.txt  sitemap.xml  favicon.ico  ads.txt
functions/api/       counter.js（カウンター）・comments.js（掲示板と返信）・react.js（リアクション）・admin.js（承認・非表示・削除、訪問者数の内訳、運営者の除外）
schema.sql           D1 のテーブル定義
wrangler.toml        Pages と D1 の設定
```

## デプロイ

`master` に push すると Cloudflare Pages が自動でデプロイします（ビルド処理はありません）。

新しく環境を作るときは、D1 のテーブル作成と secret の登録が必要です。
`schema.sql` にテーブルを足したときも、**push する前に**同じコマンドを流し直します（すべて `IF NOT EXISTS` なので何度流しても安全。流し忘れると `/api/counter` が 500 になり、トップのカウンターが消えます）。

```
npx wrangler d1 execute johukku-site --remote --file=schema.sql
npx wrangler pages secret put ADMIN_TOKEN --project-name johukku
npx wrangler pages secret put IP_SALT --project-name johukku
```

| secret | 用途 |
|---|---|
| `ADMIN_TOKEN` | `/admin/` の合言葉 |
| `IP_SALT` | 掲示板の連投判定と、カウンター・リアクションの「同じ回線は 1 日 1 回」の判定で、IP をハッシュ化するときに混ぜる値（生の IP は保存しない）。未設定だと掲示板は投稿を受け付けず、カウンターは表示されるだけで増えない |

## 手元での確認

```
npx wrangler d1 execute johukku-site --local --file=schema.sql
npx wrangler pages dev
```

`.dev.vars` に `ADMIN_TOKEN` と `IP_SALT` を書いておくと、掲示板と管理ページも動き、カウンターも数えるようになります（`IP_SALT` が無いと数字は出ますが増えません。`.dev.vars` はコミットしません）。

## 確認の道具（`tools/`）

| コマンド | いつ | 何を見るか |
|---|---|---|
| `python tools/check_html.py` | push の前 | タグの閉じ忘れ、id の重複、日本語の文の途中の改行、`<head>` の読み込み。`--fix` を付けると改行を詰める |
| `python tools/verify_live.py` | push の後 | 本番の配信ファイルを全部取ってきて、リポジトリと同じか。sitemap・転送・管理画面のヘッダ・API も見る。カウンターは増やさない |

## 2 台の PC で作業する

デスクトップ PC とノート PC の両方で触ります。決まりの全文は [CLAUDE.md](CLAUDE.md) の「2 台の PC で作業するときの決まり」。

- 始める前に `git pull`、区切りがついたら commit して push（push すると本番に出ます）
- 同じファイルを 2 台で同時に変えない
- 本番の Cloudflare を直接変える作業（`--remote`・secret・設定）はデスクトップで

ノート PC で初めて使うとき：

```
gh auth login
gh repo clone johukku/site
cd site
```

確認の道具には Python、手元でサイトを動かすには Node.js が要ります（無くても編集と push はできます）。

