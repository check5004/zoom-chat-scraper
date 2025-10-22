# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [1.1.2] - 2025-10-22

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

### 🔍 Technical Details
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

