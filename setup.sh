#!/bin/bash
# Zoom Chat Scraper セットアップスクリプト

set -e

echo "============================================================"
echo "Zoom Chat Scraper - セットアップ"
echo "============================================================"
echo ""

# Pythonバージョンチェック
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 が見つかりません"
    echo "   Python3 をインストールしてください: https://www.python.org/"
    exit 1
fi

PYTHON_VERSION=$(python3 --version)
echo "✅ ${PYTHON_VERSION} が見つかりました"
echo ""

# 仮想環境の作成
if [ -d "venv" ]; then
    echo "⚠️  仮想環境が既に存在します"
    read -p "   再作成しますか？ (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🗑️  既存の仮想環境を削除中..."
        rm -rf venv
    else
        echo "⏭️  既存の仮想環境を使用します"
        source venv/bin/activate
        pip install -r requirements.txt
        echo ""
        echo "✅ セットアップ完了！"
        echo ""
        echo "次のステップ:"
        echo "  python build-script.py"
        exit 0
    fi
fi

echo "📦 仮想環境を作成中..."
python3 -m venv venv

echo "🔧 仮想環境を有効化中..."
source venv/bin/activate

echo "📥 依存ライブラリをインストール中..."
pip install --upgrade pip
pip install -r requirements.txt

echo ""
echo "============================================================"
echo "✅ セットアップ完了！"
echo "============================================================"
echo ""
echo "次のステップ:"
echo "  1. 仮想環境を有効化:"
echo "     source venv/bin/activate"
echo ""
echo "  2. ビルドスクリプトを実行:"
echo "     python build-script.py"
echo ""
echo "  3. Zoomチャット + Chromeコンソールで実行"
echo "============================================================"

