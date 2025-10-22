/**
 * MarkdownExporter
 * 
 * Markdown形式でのエクスポートを担当
 * インフラストラクチャ層：ファイル出力の技術的詳細
 */
class MarkdownExporter {
  /**
   * ChatThreadをMarkdownファイルとしてエクスポート
   * @param {ChatThread} chatThread
   * @param {string} imageDir - 画像ディレクトリ名（相対パス用）
   * @returns {string} - Markdownテキスト
   */
  static export(chatThread, imageDir = './images') {
    return chatThread.toMarkdown(imageDir);
  }
  
  /**
   * Markdownファイル名を生成
   * @param {string} [prefix='zoom-chat'] - ファイル名のプレフィックス
   * @returns {string}
   */
  static generateFileName(prefix = 'zoom-chat') {
    const now = new Date();
    const timestamp = now.toISOString()
      .replace(/[:.]/g, '-')
      .replace('T', '_')
      .slice(0, 19);
    
    return `${prefix}_${timestamp}.md`;
  }
  
  /**
   * 画像ディレクトリ名を生成
   * @param {string} [prefix='zoom-chat'] - プレフィックス
   * @returns {string}
   */
  static generateImageDirName(prefix = 'zoom-chat') {
    const now = new Date();
    const timestamp = now.toISOString()
      .replace(/[:.]/g, '-')
      .replace('T', '_')
      .slice(0, 19);
    
    return `${prefix}_${timestamp}_images`;
  }
  
  /**
   * Markdown文字列をBlobに変換
   * @param {string} markdown
   * @returns {Blob}
   */
  static createMarkdownBlob(markdown) {
    return new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  }
  
  /**
   * 統計情報をMarkdown形式で生成
   * @param {ChatThread} chatThread
   * @returns {string}
   */
  static generateStatistics(chatThread) {
    const stats = chatThread.getStatistics();
    
    const lines = [];
    lines.push('## 統計情報');
    lines.push('');
    lines.push(`- **総メッセージ数:** ${stats.totalMessages}件`);
    lines.push(`- **総返信数:** ${stats.totalReplies}件`);
    lines.push(`- **総画像数:** ${stats.totalImages}件`);
    lines.push(`- **投稿者数:** ${stats.uniqueSenders}人`);
    lines.push(`- **日付範囲:** ${stats.dateRange.join(', ')}`);
    lines.push('');
    
    return lines.join('\n');
  }
}

