# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [2.0.1] - 2025-10-22

### 🔧 Fixed
- **日付判定ロジックの最適化**: Zoomチャットの「アクティビティの時系列」仕様に対応
  - 親メッセージ個別の日付ではなく、日付区切り要素（`dateIndicator`）で判定するように変更
  - 日付区切りが指定開始日より古い場合、即座にスクロールを停止（不要な連続5回チェックを削除）
  - これにより、返信で更新されたメッセージが最新に移動する仕様に正しく対応

- **日付グルーピングの改善**: Markdownセクション名と統計情報の日付範囲を統一
  - `parsedDate`から統一された日付形式（"10月 15"）を生成
  - "9:50 午前" や "11:00 午前" などの時刻のみの表記が混入しないように修正
  - 統計情報の日付範囲が正確で読みやすい形式になった

### ✨ Improved
- **タイムスタンプのパース機能を強化**
  - "9:50 午前" のような日付部分がないフォーマットに対応（今日の時刻として扱う）
  - 日付区切り要素のパース機能を追加（"Today", "Yesterday", "10月 15", "月" などに対応）
  - 日付判定結果をログに出力してデバッグを容易に

### 📝 Technical Details
- `ScrollController._checkOldestMessageDate()`: メッセージ個別チェックから日付区切りチェックに変更
- `ScrollController._parseDateIndicator()`: 日付区切り専用のパース関数を追加
- `TimeStamp._parseDate()`: 時刻のみのフォーマット（"HH:MM 午前/午後"）に対応
- `ChatThread.groupByDate()`: `parsedDate`を優先して統一された日付形式を生成
- `ChatThread.getStatistics()`: `parsedDate`を優先して統一された日付形式を生成
- スクロール停止判定を簡素化（連続カウント削除、即座に判定）

## [2.0.0] - 2025-10-22

### 🚀 Major Rewrite
- **親メッセージ単位の逐次処理**: 仮想スクロール問題を根本的に解決
  - Phase 1: 全メッセージIDを収集（上下スクロールしながら）
  - Phase 2: 各親メッセージを順次処理（スクロール→返信展開→データ収集）
  - Phase 3: 日付フィルタ適用
  - これにより、歯抜けなく**全メッセージを確実に取得**

### ✨ New Features
- **開始日付までスクロール制限**: 不要な古いメッセージの読み込みを回避
  - 開始日付より古いメッセージが連続5回検出されたら停止
  - スクレイピング時間の大幅短縮
  - メモリ効率の向上

### 🔧 Technical Details
- `ScrollController.collectAllMessageIds()`: ID収集専用メソッドを追加
- `ScrollController.scrollToMessageId()`: 特定メッセージへのスクロール（二分探索）
- `ScrollController.getVisibleMessageIds()`: DOM上のメッセージID取得
- `ScrollController.scrollToTop()`: 開始日付チェック機能を追加
- `ScrapingOrchestrator.scrape()`: 完全に書き換え（逐次処理方式）

### 📝 Improved
- 処理進捗の可視性向上（成功/スキップ件数の表示）
- より信頼性の高いスクレイピング
- 確実に全範囲をカバー

### ⚠️ Breaking Changes
- スクレイピングフローが大きく変更されました
- 処理時間が長くなる可能性があります（確実性とのトレードオフ）

## [1.2.0] - 2025-10-22

### 🚀 Major Fix
- **仮想スクロール対策**: Zoomの仮想スクロールによりDOM外に破棄されたメッセージが取得できない問題を修正
  - データ収集を段階的に3回実行（中間地点・最上部・最下部）
  - 全範囲をスクロールして全メッセージをDOM上に復元
  - 重複チェックで同一メッセージの複数収集を防止
  - これにより、古いメッセージ（8月など）から最新メッセージ（10月）まで完全に取得可能に

### 🐛 Fixed
- **日付フィルタの修正**: ユーザーが指定した日付範囲が正しく適用されない問題を修正
  - タイムスタンプのパース処理を強化（カッコ付きフォーマットに対応）
  - 年の推定ロジックを改善（未来の月は前年として扱う）
  - 曜日パターン（「月, 1:18 午後」）のパース実装
  - 12時の扱いを修正（午前12時 = 0時、午後12時 = 12時）
  - パースできないタイムスタンプはフィルタで除外するように変更

### 📝 Improved
- パース失敗時に警告ログを出力してデバッグを容易に
- タイムスタンプのパース精度向上
- 日付フィルタの動作がより直感的に
- スクレイピングの進捗表示を改善（全範囲スクロール・段階的収集）

### 🔍 Technical Details
- `ScrollController.scrollToBottom()`: 全範囲スクロール→中間地点停止のロジックを実装
- `ScrapingOrchestrator._collectVisibleMessages()`: 段階的収集メソッドを追加
- `ScrapingOrchestrator.scrape()`: データ収集を3段階（中間・上・下）に分割
- `TimeStamp._parseDate()`: カッコ除去、年推定、曜日パースを追加
- `TimeStamp.isAfter()`: パース失敗時はfalseを返すように変更（以前はtrue）

## [1.1.1] - 2025-10-22

### 🐛 Fixed
- **スクロール制御の改善**: 古いメッセージの読み込みが不完全だった問題を修正
  - 待機時間を延長: 1000ms → 1500ms（ScrollController）、800ms → 1000ms（ReplyScraper）
  - 最上部到達後も新しいメッセージが読み込まれるまで待機するように改善
  - 連続3回新しいメッセージが読み込まれなかった場合に終了判定
  - scrollHeightの変化も監視して読み込み完了を正確に判定
  - 最大イテレーション数を100 → 200に増加

### 📝 Improved
- スクロール進捗のログをより詳細に表示
- 読み込み状況をリアルタイムで確認可能に

## [1.1.0] - 2025-10-22

### ✨ Added
- **ZIPファイルダウンロード機能**: Markdownと画像を1つのZIPファイルにまとめてダウンロード
- JSZipライブラリの動的読み込み（CDN経由）
- ZIPファイル生成時の進捗表示
- ZIPファイル生成失敗時の個別ダウンロードへの自動フォールバック

### 🔧 Changed
- `DataExporter.export()`: ZIPファイルとしてエクスポートするように変更
- `FileDownloader`: `downloadChatThreadAsZip()` メソッドを追加
- ファイル名形式を統一: `zoom-chat_{timestamp}.zip`

### 📝 Improved
- 画像が自動的にフォルダ内にまとめられるように改善
- ダウンロード後のファイル管理が容易に
- Markdownファイル内の画像パスが正しく機能するZIP構造

### 📚 Documentation
- README.md: ZIPダウンロード機能の追加を明記
- QUICKSTART.md: ZIPファイルの展開方法を追加
- トラブルシューティング: ZIP生成失敗時の対処法を追加

## [1.0.0] - 2025-10-22

### ✨ Initial Release
- Zoomチャットの完全スクレイピング機能
- 日付範囲指定によるフィルタリング
- 返信の自動展開と取得
- 画像の自動ダウンロード
- Markdown形式でのエクスポート
- 親子関係の維持（スレッド構造）
- リアクション・メンションの取得
- DDD (Domain-Driven Design) アーキテクチャ
- Python仮想環境サポート
- 自動セットアップスクリプト（macOS/Linux）

### 🏗️ Architecture
- Domain Layer: エンティティ、値オブジェクト、集約
- Infrastructure Layer: DOM操作、ファイルI/O
- Application Layer: ユースケース、オーケストレーション
- Presentation Layer: ユーザーインターフェース

### 📚 Documentation
- README.md: プロジェクト概要と使い方
- QUICKSTART.md: 5ステップクイックガイド
- architecture.md: DDD設計書
- zoom-chat-scraping-spec.md: スクレイピング仕様書

