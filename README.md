# Zoom Chat Scraper

**Webブラウザ版のZoomチャット専用**のスクレイピングツール。DDD (Domain-Driven Design) アーキテクチャで設計。

## 📁 プロジェクト構成

```
zoom-chat/
├── src/                    # ソースコード
│   ├── domain/              # ドメイン層
│   │   ├── value-objects/   # 値オブジェクト
│   │   ├── entities/        # エンティティ
│   │   └── aggregates/      # 集約
│   ├── infrastructure/      # インフラ層
│   │   ├── dom/            # DOM操作
│   │   └── export/         # エクスポート
│   ├── application/        # アプリケーション層
│   └── presentation/       # プレゼンテーション層
├── build-script.py         # ビルドスクリプト
├── setup.sh               # セットアップスクリプト（macOS/Linux）
├── requirements.txt       # Python依存関係
├── .gitignore            # Git除外設定
├── architecture.md       # アーキテクチャ設計書
├── zoom-chat-scraping-spec.md  # スクレイピング仕様書
├── QUICKSTART.md         # クイックスタートガイド
└── README.md            # このファイル
```

## 🎯 機能

- ✅ Zoomチャットの完全スクレイピング
- ✅ 日付範囲指定によるフィルタリング
- ✅ 返信の自動展開と取得
- ✅ 画像の自動ダウンロード
- ✅ Markdown形式でのエクスポート
- ✅ **ZIPファイルでまとめてダウンロード**（画像フォルダ含む）
- ✅ 親子関係の維持（スレッド構造）
- ✅ リアクション・メンションの取得
- ✅ JSZipライブラリを自動読み込み

## 🚀 使い方

### セットアップ（初回のみ）

#### 方法1: 自動セットアップ（macOS/Linux）

```bash
# セットアップスクリプトを実行
./setup.sh
```

#### 方法2: 手動セットアップ（全OS対応）

```bash
# 仮想環境の作成
python -m venv venv

# 仮想環境の有効化
# macOS/Linux:
source venv/bin/activate
# Windows:
# venv\Scripts\activate

# 依存ライブラリのインストール
pip install -r requirements.txt
```

### スクリプトのビルドと実行

#### ステップ1: ビルドスクリプトの実行

```bash
# 仮想環境を有効化（毎回必要）
source venv/bin/activate  # Windows: venv\Scripts\activate

# Pythonスクリプトを実行してクリップボードにコピー
python build-script.py
```

実行すると：
- ✅ 全てのJSファイルが1つに結合される
- 💾 `zoom-chat-scraper-bundle.js` として保存される
- 📋 自動的にクリップボードにコピーされる

#### ステップ2: Webブラウザ版ZoomチャットのChromeコンソールで実行

1. **Webブラウザ版のZoomチャットを開く** (https://app.zoom.us)
2. **Chromeデベロッパーツールを開く** (F12 または Cmd+Option+I)
3. **コンソールタブに移動**
4. **ペーストして実行**
   - `Ctrl+V` (macOS: `Cmd+V`) でペースト
   - `Enter` キーで実行

#### ステップ3: スクレイピング開始

1. **Webブラウザ版Zoomチャット上で**ダイアログが表示されるので、開始日時を入力
   - 例: `2025-10-15`, `10/15`, `10月15日`
   - 空欄の場合は全期間
2. 確認ダイアログで「OK」
3. 自動的にスクレイピング開始
4. 完了後、Markdownファイルと画像が自動ダウンロード

### トラブルシューティング

#### pyperclip エラーが出る場合

macOSの場合:
```bash
pip install pyperclip
```

Linux (X11) の場合:
```bash
sudo apt-get install xclip
pip install pyperclip
```

Windows の場合:
```bash
pip install pyperclip
```

#### 手動でファイルを使う場合

Pythonが使えない環境では、生成された `zoom-chat-scraper-bundle.js` をテキストエディタで開いて、全てコピー&ペーストしてください。

## 📚 ドキュメント

### アーキテクチャ

詳細は [architecture.md](./architecture.md) を参照。

- **Domain層**: ビジネスロジックとドメインモデル
- **Infrastructure層**: 技術的詳細（DOM操作、ファイルI/O）
- **Application層**: ユースケース（オーケストレーション）
- **Presentation層**: ユーザーインターフェース

### スクレイピング仕様

詳細は [zoom-chat-scraping-spec.md](./zoom-chat-scraping-spec.md) を参照。

## 🔧 開発

### テストの実行

Webブラウザ版のZoomチャット画面で以下を実行して各レイヤーをテスト：

```javascript
// 現在表示されているメッセージの取得テスト
const channelName = MessageScraper.getChannelName();
console.log('Channel:', channelName);

const messages = MessageScraper.getAllMessageElements();
console.log('Messages:', messages.length);

// スクロールコントローラーのテスト
const scrollCtrl = new ScrollController();
const state = scrollCtrl.getScrollState();
console.log('Scroll State:', state);

// 返信展開のテスト
const replyScraper = new ReplyScraper();
// ... など
```

### 拡張

新しい機能を追加する際は、DDD の原則に従ってください：

1. **Domain層**: ビジネスロジックを追加
2. **Infrastructure層**: 技術的実装を追加
3. **Application層**: ユースケースを追加
4. **Presentation層**: UIを追加

## 📝 ライセンス

MIT

## 🤝 コントリビューション

プルリクエスト歓迎！

## 🔧 技術的詳細

### ZIPファイル生成

- **JSZipライブラリ**: CDNから自動読み込み（https://cdnjs.cloudflare.com）
- **圧縮レベル**: DEFLATE レベル6（標準）
- **フォールバック**: ライブラリ読み込み失敗時は個別ダウンロードに自動切替

### ファイル構造

ZIPファイル内:
```
zoom-chat-2025-10-22_14-30-25.zip
├── zoom-chat-2025-10-22_14-30-25.md
└── zoom-chat-2025-10-22_14-30-25_images/
    ├── {fileId1}.png
    ├── {fileId2}.jpg
    └── ...
```

Markdown内の画像パス: `./zoom-chat-{timestamp}_images/{filename}`

## ⚠️ 注意事項

### 一般的な注意事項
- **Webブラウザ版のZoomチャット専用** - Chromeのコンソールで実行することを前提としています
- Zoomの利用規約を遵守してください
- 大量のデータをスクレイピングする場合、処理に時間がかかります
- 画像は blob URL からダウンロードするため、Zoomセッションが有効な間のみアクセス可能です
- JSZipライブラリは外部CDNから読み込まれるため、ネットワーク接続が必要です

### 🔔 重要: Zoomチャットの時系列仕様について

Zoomチャットは **「アクティビティの時系列」** で並びます：

- **返信があると、親メッセージが最新（一番下）に移動します**
- つまり、古い日付の親メッセージが、最新の位置に表示されることがあります
- 例: 10月5日の親メッセージに10月20日に返信があった場合、その親メッセージは10月20日付近に表示されます

このため、以下の点にご注意ください：

1. **開始日付の指定**
   - 指定した開始日より前に投稿された親メッセージも、返信が新しければ取得されます
   - これは仕様通りの動作です（むしろ望ましい挙動）

2. **日付範囲の解釈**
   - 「10月15日以降」と指定した場合、「10月15日以降にアクティビティがあったスレッド」が取得されます
   - 親メッセージ自体の日付ではなく、最終アクティビティの日付で判定されます

3. **スクロール停止判定**
   - チャット背景の日付区切り（「10月 15」「Yesterday」など）で判定します
   - 個々のメッセージの日付ではなく、アクティビティの日付で判定します

詳細は [zoom-chat-scraping-spec.md](./zoom-chat-scraping-spec.md) の「0.4 技術的制約と注意点」を参照してください。

