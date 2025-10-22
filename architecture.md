# Zoomチャット スクレイピング DDD設計

## アーキテクチャ概要

Domain-Driven Design（DDD）の原則に従い、以下の4層構造でスクリプトを設計します。

```mermaid
graph TB
    subgraph "Presentation Layer"
        UI[UserInterface]
    end
    
    subgraph "Application Layer"
        Orchestrator[ScrapingOrchestrator]
        DateFilter[DateRangeFilter]
        Exporter[DataExporter]
    end
    
    subgraph "Domain Layer"
        Message[Message Entity]
        Reply[Reply Entity]
        Image[Image ValueObject]
        Reaction[Reaction ValueObject]
        Mention[Mention ValueObject]
        TimeStamp[TimeStamp ValueObject]
        ChatThread[ChatThread Aggregate]
    end
    
    subgraph "Infrastructure Layer"
        DOMScraper[MessageScraper]
        ScrollCtrl[ScrollController]
        ImgDownloader[ImageDownloader]
        MDExporter[MarkdownExporter]
        FileDownloader[FileDownloader]
    end
    
    UI --> Orchestrator
    Orchestrator --> DateFilter
    Orchestrator --> Exporter
    Orchestrator --> DOMScraper
    Orchestrator --> ScrollCtrl
    
    DOMScraper --> Message
    DOMScraper --> Reply
    
    Message --> Image
    Message --> Reaction
    Message --> Mention
    Message --> TimeStamp
    
    Reply --> Image
    Reply --> Reaction
    Reply --> Mention
    Reply --> TimeStamp
    
    ChatThread --> Message
    ChatThread --> Reply
    
    Exporter --> ImgDownloader
    Exporter --> MDExporter
    Exporter --> FileDownloader
```

---

## レイヤー構成

### 1. Domain Layer（ドメイン層）

ビジネスロジックとドメインモデルを定義。Zoomチャットの概念をモデル化。

#### Entities（エンティティ）
- **Message**: メインメッセージエンティティ
  - 一意のID（messageId）を持つ
  - 複数の返信を持つことができる
  - 状態: 送信者、タイムスタンプ、本文、メンション、リアクション、画像、リンク

- **Reply**: 返信メッセージエンティティ
  - 親メッセージIDを持つ
  - Messageと同様の属性を持つ

#### Value Objects（値オブジェクト）
- **Image**: 画像情報
  - fileId, blobUrl, width, height
  - ダウンロードファイル名の生成ロジック

- **Reaction**: リアクション情報
  - emoji, count
  - 表示フォーマット

- **Mention**: メンション情報
  - userName
  - マークダウン変換ロジック

- **TimeStamp**: タイムスタンプ
  - 日付文字列のパース
  - 比較ロジック

#### Aggregates（集約）
- **ChatThread**: メッセージスレッド集約
  - メインメッセージと返信をまとめて管理
  - 日付範囲でのフィルタリング
  - マークダウン変換

---

### 2. Application Layer（アプリケーション層）

ユースケースを実装。ドメインオブジェクトを組み合わせて業務フローを実現。

#### Use Cases
- **ScrapingOrchestrator**: スクレイピング全体の制御
  - 処理フローの統括
  - エラーハンドリング
  - 進捗通知

- **DateRangeFilter**: 日付フィルタ
  - 開始日時のパース
  - メッセージのフィルタリング

- **DataExporter**: データエクスポート
  - マークダウン生成
  - 画像ダウンロード
  - ファイルのZIP化とダウンロード

---

### 3. Infrastructure Layer（インフラストラクチャ層）

技術的な実装詳細。DOM操作、ファイルI/O、外部リソースとのやり取り。

#### DOM Operations
- **MessageScraper**: メッセージDOM要素のスクレイピング
  - セレクターによる要素取得
  - DOMからドメインモデルへの変換

- **ReplyScraper**: 返信DOM要素のスクレイピング
  - 返信展開ボタンのクリック
  - 「もっと見る」ボタンの処理

- **ScrollController**: スクロール制御
  - 自動スクロール
  - 遅延読み込み待機
  - 読み込み完了検出

#### Export Operations
- **ImageDownloader**: 画像ダウンロード
  - blob URLからのfetch
  - Base64変換

- **MarkdownExporter**: Markdown生成
  - ドメインモデルからMarkdown形式への変換
  - 画像埋め込み
  - 階層構造の保持

- **FileDownloader**: ファイルダウンロード
  - ブラウザダウンロード機能の利用
  - ZIP生成

---

### 4. Presentation Layer（プレゼンテーション層）

ユーザーとのインタラクション。入力受付と進捗表示。

#### User Interface
- **UserInterface**: ユーザー入力とフィードバック
  - 開始日時の入力ダイアログ
  - 進捗状況の表示
  - エラーメッセージの表示
  - 完了通知

---

## ファイル構成

```
zoom-chat/
├── src/
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── Message.js
│   │   │   └── Reply.js
│   │   ├── value-objects/
│   │   │   ├── Image.js
│   │   │   ├── Reaction.js
│   │   │   ├── Mention.js
│   │   │   └── TimeStamp.js
│   │   └── aggregates/
│   │       └── ChatThread.js
│   ├── application/
│   │   ├── ScrapingOrchestrator.js
│   │   ├── DateRangeFilter.js
│   │   └── DataExporter.js
│   ├── infrastructure/
│   │   ├── dom/
│   │   │   ├── MessageScraper.js
│   │   │   ├── ReplyScraper.js
│   │   │   └── ScrollController.js
│   │   └── export/
│   │       ├── ImageDownloader.js
│   │       ├── MarkdownExporter.js
│   │       └── FileDownloader.js
│   └── presentation/
│       └── UserInterface.js
├── main.js (エントリーポイント)
└── zoom-chat-scraper.js (統合版・1ファイル)
```

---

## データフロー

```mermaid
sequenceDiagram
    participant User
    participant UI as UserInterface
    participant Orch as ScrapingOrchestrator
    participant Scroll as ScrollController
    participant Scraper as MessageScraper
    participant Domain as Domain Objects
    participant Exporter as DataExporter
    
    User->>UI: スクリプト実行
    UI->>User: 開始日時入力ダイアログ
    User->>UI: 日付入力
    
    UI->>Orch: スクレイピング開始
    
    Orch->>Scroll: 最上部までスクロール
    Scroll-->>Orch: スクロール完了
    
    loop 全メッセージを処理
        Orch->>Scraper: メッセージ要素取得
        Scraper->>Domain: Message/Reply作成
        Domain-->>Orch: ドメインオブジェクト
        
        Orch->>Scraper: 返信展開
        Scraper-->>Orch: 返信データ
        
        Orch->>Scroll: 下にスクロール
    end
    
    Orch->>Exporter: エクスポート開始
    Exporter->>Exporter: 画像ダウンロード
    Exporter->>Exporter: Markdown生成
    Exporter->>Exporter: ZIP作成
    Exporter->>User: ダウンロード
    
    Exporter-->>UI: 完了通知
    UI->>User: 完了メッセージ表示
```

---

## 設計原則

### 1. 単一責任の原則（SRP）
各クラス/モジュールは1つの責務のみを持つ

### 2. 依存性逆転の原則（DIP）
上位層は下位層に依存しない。インターフェースに依存する

### 3. 開放閉鎖の原則（OCP）
拡張に対して開いており、修正に対して閉じている

### 4. ドメインの独立性
ドメイン層は外部技術（DOM、ブラウザAPI）に依存しない

### 5. 疎結合
各層間の依存を最小限にし、置き換え可能にする

---

## 重要な設計判断

### 1. アクティビティの時系列に基づく日付判定

#### 背景
Zoomチャットは、親メッセージの表示順序が「アクティビティの時系列」に基づいている：
- 返信があると、その親メッセージが最新（一番下）に移動する
- 親メッセージ自体の投稿日時順ではない

#### 判明までの経緯
- 当初は個々のメッセージの日付で判定していた
- しかし、古い親メッセージが最新に表示されるため、正確に判定できなかった
- ログで「最新が取れていない」という問題が発生

#### 設計決定
日付区切り要素（`[class*="dateIndicator"]`）を使って判定する：
- 日付区切りは「アクティビティの日付」を表す
- 最も古い日付区切りが開始日より古い場合、スクロールを停止
- これにより、アクティビティの時系列を正確に反映

#### 実装
```javascript
// ScrollController._checkOldestMessageDate()
_checkOldestMessageDate(targetDate) {
  const dateIndicators = document.querySelectorAll('[class*="dateIndicator"]');
  const oldestIndicator = dateIndicators[0];
  const parsed = this._parseDateIndicator(oldestIndicator.textContent);
  return parsed < targetDate;
}
```

#### メリット
1. **正確性**: アクティビティの時系列に基づいた正確な判定
2. **効率性**: 不要な連続5回チェックを削除（即座に判定）
3. **保守性**: Zoom仕様に忠実な実装で、将来の変更に強い

### 2. 親メッセージ単位の逐次処理

#### 背景
Zoomチャットは仮想スクロールを採用しており、DOM外のメッセージは破棄される。

#### 設計決定
Phase方式を採用：
1. Phase 1: 全メッセージIDを収集
2. Phase 2: 各親メッセージを順次処理（スクロール→返信展開→データ収集）
3. Phase 3: 日付フィルタ適用

#### メリット
- 歯抜けなく全メッセージを確実に取得
- 仮想スクロールに対応
- 処理の進捗が明確

---

## 拡張ポイント

### 将来の拡張例

1. **別の出力形式**
   - JSONExporter を追加
   - HTMLExporter を追加

2. **別のチャットプラットフォーム対応**
   - SlackScraper を追加
   - ドメインモデルは再利用

3. **リアルタイム監視**
   - MessageWatcher を追加
   - 新規メッセージの検知

4. **データベース保存**
   - DatabaseRepository を追加
   - ドメインモデルはそのまま利用

---

## 実装順序

1. ✅ **アーキテクチャ設計** (完了)
2. ⬜ **Domain層の実装**
   - Value Objects → Entities → Aggregates
3. ⬜ **Infrastructure層の実装**
   - DOM操作 → Export機能
4. ⬜ **Application層の実装**
   - Orchestrator → Filter → Exporter
5. ⬜ **Presentation層の実装**
   - UserInterface
6. ⬜ **統合とテスト**
   - main.js作成
   - 1ファイル版（zoom-chat-scraper.js）作成

---

## 技術スタック

- **言語**: JavaScript (ES6+)
- **実行環境**: Chromeデベロッパーツール コンソール
- **デザインパターン**: 
  - Repository Pattern
  - Factory Pattern
  - Strategy Pattern
  - Observer Pattern（進捗通知）

---

## 注意事項

### Chromeコンソール実行時の制約

1. **モジュールシステム**
   - ES6 modulesは使えない
   - すべてを1ファイルに統合する必要がある
   - クラス定義の順序に注意

2. **非同期処理**
   - async/awaitは使用可能
   - setTimeout/Promiseを活用

3. **ファイルダウンロード**
   - blob URLとa要素を使用
   - JSZipライブラリをインライン化

4. **メモリ制限**
   - 大量の画像データを扱う際は注意
   - 順次処理でメモリを節約

