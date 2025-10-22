# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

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

