#!/usr/bin/env python3
"""
Zoom Chat Scraper - ビルドスクリプト

全てのJSファイルを1つに結合してクリップボードにコピーします。
"""

import os
import pyperclip
from pathlib import Path

# スクリプトのディレクトリ
BASE_DIR = Path(__file__).parent

# 読み込むファイルの順序（依存関係順）
FILE_ORDER = [
    # Domain Layer - Value Objects
    'src/domain/value-objects/Image.js',
    'src/domain/value-objects/Reaction.js',
    'src/domain/value-objects/Mention.js',
    'src/domain/value-objects/TimeStamp.js',
    
    # Domain Layer - Entities
    'src/domain/entities/Reply.js',
    'src/domain/entities/Message.js',
    
    # Domain Layer - Aggregates
    'src/domain/aggregates/ChatThread.js',
    
    # Infrastructure Layer - DOM
    'src/infrastructure/dom/MessageScraper.js',
    'src/infrastructure/dom/ReplyScraper.js',
    'src/infrastructure/dom/ScrollController.js',
    
    # Infrastructure Layer - Export
    'src/infrastructure/export/ImageDownloader.js',
    'src/infrastructure/export/MarkdownExporter.js',
    'src/infrastructure/export/FileDownloader.js',
    
    # Application Layer
    'src/application/DateRangeFilter.js',
    'src/application/DataExporter.js',
    'src/application/ScrapingOrchestrator.js',
    
    # Presentation Layer
    'src/presentation/UserInterface.js',
]

def read_file(file_path):
    """ファイルを読み込む"""
    full_path = BASE_DIR / file_path
    try:
        with open(full_path, 'r', encoding='utf-8') as f:
            return f.read()
    except FileNotFoundError:
        print(f"⚠️  ファイルが見つかりません: {file_path}")
        return None
    except Exception as e:
        print(f"❌ エラー: {file_path} - {e}")
        return None

def build_script():
    """全てのファイルを結合してスクリプトを生成"""
    
    print("🔨 Zoom Chat Scraper をビルド中...")
    print()
    
    # ヘッダー
    script_parts = [
        "/**",
        " * Zoom Chat Scraper",
        " * ",
        " * Zoomチャットをスクレイピングし、Markdownファイルと画像をダウンロードするスクリプト",
        " * DDD (Domain-Driven Design) アーキテクチャで設計",
        " * ",
        " * 使い方:",
        " * 1. Zoomチャットを開く",
        " * 2. Chromeデベロッパーツールのコンソールでこのスクリプトを実行",
        " * 3. ダイアログで開始日時を入力",
        " * 4. スクレイピング完了後、自動的にダウンロード開始",
        " * ",
        " * @version 1.0.0",
        " * @license MIT",
        " */",
        "",
        "(async function() {",
        "  'use strict';",
        "",
    ]
    
    # 各ファイルを読み込んで追加
    for file_path in FILE_ORDER:
        content = read_file(file_path)
        
        if content is None:
            return None
        
        # セクションコメント
        layer_name = file_path.split('/')[1]
        file_name = os.path.basename(file_path)
        
        script_parts.append(f"  // ========================================")
        script_parts.append(f"  // {file_name}")
        script_parts.append(f"  // ========================================")
        script_parts.append("")
        
        # インデント調整（2スペース追加）
        indented_content = '\n'.join('  ' + line if line.strip() else '' 
                                     for line in content.split('\n'))
        script_parts.append(indented_content)
        script_parts.append("")
        
        print(f"✅ {file_path}")
    
    # メイン実行部分
    script_parts.extend([
        "  // ========================================",
        "  // Main Execution",
        "  // ========================================",
        "",
        "  /**",
        "   * メインエントリーポイント",
        "   */",
        "  async function main() {",
        "    try {",
        "      // ウェルカムメッセージ",
        "      UserInterface.showWelcome();",
        "      ",
        "      // 開始日時の入力",
        "      const startDate = UserInterface.promptStartDate();",
        "      ",
        "      if (startDate) {",
        "        const dateStr = DateRangeFilter.getDateRangeDescription(startDate);",
        "        console.log(`📅 対象期間: ${dateStr}`);",
        "      } else {",
        "        console.log('📅 対象期間: 全期間');",
        "      }",
        "      ",
        "      // 推定時間の表示",
        "      const orchestrator = new ScrapingOrchestrator((progress) => {",
        "        UserInterface.showProgress(progress);",
        "      });",
        "      ",
        "      const estimatedTime = orchestrator.estimateScrapingTime();",
        "      ",
        "      // 開始確認",
        "      if (!UserInterface.confirmStart(estimatedTime)) {",
        "        console.log('❌ キャンセルされました');",
        "        return;",
        "      }",
        "      ",
        "      // スクレイピング開始",
        "      console.log('🚀 スクレイピング開始...');",
        "      console.log('');",
        "      ",
        "      const scrapeResult = await orchestrator.scrape(startDate);",
        "      ",
        "      if (!scrapeResult.success) {",
        "        UserInterface.showError(scrapeResult.error);",
        "        return;",
        "      }",
        "      ",
        "      const chatThread = scrapeResult.chatThread;",
        "      ",
        "      // 統計情報の表示",
        "      UserInterface.showStatistics(chatThread);",
        "      ",
        "      // 完了メッセージ",
        "      UserInterface.showCompletionMessage(chatThread);",
        "      ",
        "      // データのエクスポート",
        "      console.log('');",
        "      console.log('💾 エクスポート開始...');",
        "      ",
        "      const exporter = new DataExporter((progress) => {",
        "        UserInterface.showProgress(progress);",
        "      });",
        "      ",
        "      const exportResult = await exporter.export(chatThread);",
        "      ",
        "      if (!exportResult.success) {",
        "        UserInterface.showError(exportResult.error);",
        "        return;",
        "      }",
        "      ",
        "      console.log('');",
        "      console.log('✅ 完了！ファイルのダウンロードが開始されました。');",
        "      console.log('');",
        "      ",
        "    } catch (error) {",
        "      console.error('❌ エラーが発生しました:', error);",
        "      UserInterface.showError(error.message);",
        "    }",
        "  }",
        "  ",
        "  // 実行",
        "  await main();",
        "  ",
        "})();",
    ])
    
    return '\n'.join(script_parts)

def main():
    """メイン処理"""
    print("=" * 60)
    print("Zoom Chat Scraper - Build Script")
    print("=" * 60)
    print()
    
    # スクリプトをビルド
    script = build_script()
    
    if script is None:
        print()
        print("❌ ビルド失敗")
        return 1
    
    print()
    print("=" * 60)
    
    # ファイルに保存
    output_file = BASE_DIR / 'zoom-chat-scraper-bundle.js'
    try:
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(script)
        print(f"💾 ファイルに保存: {output_file.name}")
    except Exception as e:
        print(f"⚠️  ファイル保存エラー: {e}")
    
    # クリップボードにコピー
    try:
        pyperclip.copy(script)
        print("📋 クリップボードにコピーしました！")
        print()
        print("✅ 準備完了！")
        print()
        print("次のステップ:")
        print("1. Zoomチャットを開く")
        print("2. Chromeデベロッパーツール (F12) を開く")
        print("3. コンソールタブに移動")
        print("4. Ctrl+V (macOS: Cmd+V) でペースト")
        print("5. Enterキーで実行")
        print()
        print(f"スクリプトサイズ: {len(script):,} 文字")
    except Exception as e:
        print(f"❌ クリップボードコピーエラー: {e}")
        print()
        print("pyperclip モジュールをインストールしてください:")
        print("  pip install pyperclip")
        return 1
    
    print("=" * 60)
    return 0

if __name__ == '__main__':
    import sys
    sys.exit(main())

