# ISV – Image Slide Viewer

Webページ上に縦並びで表示されている複数の画像を検出し、  
フルスクリーンのスライドビューでページ単位に快適に閲覧するための Chrome 拡張機能。

- 縦スクロールで画像を眺めているのが面倒
- キーボードで素早くめくりたい
- ページを汚さず、オーバーレイとして一時利用したい

といった場面を解決することを目的としています。

本拡張はコンテンツの取得・保存は行わず、DOM 上に存在する画像要素を再利用して表示する  
「閲覧体験の改善」ツールです。

## ● 配布先

[ISV – Image Slide Viewer（Chrome ウェブストア）](https://chromewebstore.google.com/detail/dhgiepjgaekmidpnckopbgmihigeiiea)

## ● ディレクトリ構成

```text
.
├── background
│   └── serviceWorker.js
├── content
│   ├── app
│   │   ├── detector
│   │   │   └── index.js          # 画像検出ロジック
│   │   └── viewer
│   │       └── index.js          # ビューア DOM 生成・操作
│   ├── entry-content.js
│   ├── shared
│   │   ├── messages.js           # ビューア操作のメッセージ種別
│   │   ├── settings.js           # デフォルト設定値
│   │   ├── state.js              # ランタイム設定ステート
│   │   └── storage.js            # chrome.storage.sync ラッパー
│   └── styles
│       └── content.css
├── icons
│   ├── icon.svg                  # アイコン マスターソース
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
├── popup
│   ├── entry-popup.js
│   ├── popup.css
│   └── popup.html
├── scripts
│   └── generate-icons.mjs        # icon.svg から PNG を一括生成
├── manifest.json
├── package.json
├── PRIVACY_POLICY.md
├── README.md
└── vite.config.mjs
```

## ● 機能

### ビューアの起動

拡張アイコンをクリックしてポップアップを開き、「ビューアを開く」ボタンを押すことで起動します。  
ページ上の `<img>` 要素を自動検出し、フルスクリーンのスライドビューを展開します。

- 現在のスクロール位置に最も近い画像から表示を開始します
- ビューアを閉じると元のスクロール位置に自動復元されます
- リンク付き画像（`<a>` でラップされた `<img>`）はクリックで別タブを開けます

### ビューアの UI レイアウト

```
[ ALT / ファイル名 ]    [ 12 / 30 ]    [ ✕ ]
                  ‹  [  画像  ]  ›
```

- **左上**：ALT テキスト・ファイル名（設定で表示 ON にした場合のみ）
- **中央上**：現在の枚数インジケータ（例：`12 / 30`）
- **右上**：閉じるボタン
- **左右端**：前後ナビゲーションボタン

### キーボード操作

「進行方向を反転」がデフォルト（OFF）の場合：

| 入力                         | 動作             |
| ---------------------------- | ---------------- |
| `←` / `Space` / 上スクロール | 次の画像         |
| `→` / 下スクロール           | 前の画像         |
| `Esc`                        | ビューアを閉じる |
| `Home` / `End`               | 最初 / 最後の画像 |

「進行方向を反転」を ON にすると `←` / `→` およびマウスホイールの割り当てが逆になります。  
`Space` は次の画像に進みます。ボタンにフォーカスがあるときは、そのボタンを実行します。

ビューア表示中はマウスホイールによるページスクロールを抑制します。
トラックパッドなどの連続したスクロール入力は、ひとまとまりにつき1枚だけ画像を送ります。

### 画像検出条件

- `<img>` 要素が対象
- 表示サイズ：幅・高さともに最小画像サイズ（デフォルト 300px）以上
- アスペクト比：0.5 〜 3.0（縦長・横長すぎる画像は除外）
- `display: none` / `visibility: hidden` / `opacity: 0` の要素は除外
- 遅延読み込み画像に対応し、`data:` の仮画像を使う場合は `data-src` などの本画像候補も確認
- `data:` URI・`blob:` URL の画像はスキップ

### Popup 設定項目

| 設定               | 種類       | デフォルト | 説明                                                  |
| ------------------ | ---------- | ---------- | ----------------------------------------------------- |
| 進行方向を反転     | トグル     | OFF        | `←` / `→` キーの次・前割り当てを逆にします            |
| ALT テキストを表示 | トグル     | OFF        | 画像の `alt` 属性をビューア左上に表示します           |
| ファイル名を表示   | トグル     | OFF        | 画像の URL からファイル名を取得して左上に表示します   |
| 最小画像サイズ     | スライダー | 300px      | 検出対象とする画像の最小サイズ（50〜800px、10px刻み） |

設定はすべて `chrome.storage.sync` に保存され、デバイス間で同期されます。  
フッターの「設定をリセット」ですべて初期値に戻せます。

## ● ビルド方法

```bash
npm install
npm run build
```

`dist/` に `content.js`、`content.css`、`popup.js` が出力されます。

Chrome の `chrome://extensions/` でデベロッパーモードを有効にし、  
このディレクトリをそのまま「パッケージ化されていない拡張機能」として読み込んでください。

アイコンを変更した場合は `icons/icon.svg` を編集してから以下を実行します。

```bash
npm run generate:icons
```

Chrome ウェブストアへの提出用 zip を作成する場合は以下を実行します。  
ビルドが自動的に行われ、`image-slide-viewer.zip` が生成されます。

```bash
npm run package
```

## ● 既知の仕様・制限

- ページの動的な画像追加（無限スクロール等）には非対応です。ビューアを一度閉じて再起動することで最新の状態を取得できます。
- サイトの CSP（Content Security Policy）によっては、画像が正しく表示されない場合があります。
- 本拡張はページを跨いだ画像の自動取得は行いません。

---

## About this repository

This repository is primarily provided for:

- Bug reports and feature requests
- Portfolio and reference purposes
- Privacy policy and documentation hosting

The original project code is All Rights Reserved. See [LICENSE](./LICENSE).
Earlier releases distributed under the MIT License retain those terms.

---

This README is written in Japanese.  
Policies and license are provided in English for review and legal clarity.  
Please translate if necessary.
