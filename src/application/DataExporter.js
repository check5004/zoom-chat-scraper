/**
 * DataExporter
 * 
 * データエクスポートのユースケース
 * アプリケーション層：エクスポート処理の調整
 */
class DataExporter {
  /**
   * @param {Function} [onProgress] - 進捗コールバック({step, message, current, total})
   */
  constructor(onProgress = null) {
    this._onProgress = onProgress;
  }
  
  /**
   * 進捗を通知
   * @private
   */
  _notifyProgress(step, message, current = 0, total = 0) {
    if (this._onProgress) {
      this._onProgress({ step, message, current, total });
    }
  }
  
  /**
   * ChatThreadをエクスポート
   * @param {ChatThread} chatThread
   * @returns {Promise<{success: boolean, error: string|null}>}
   */
  async export(chatThread) {
    try {
      // ステップ1: 画像のダウンロード
      this._notifyProgress('download_images', '画像をダウンロード中...');
      
      const totalImages = chatThread.getTotalImageCount();
      
      const downloadedCount = await ImageDownloader.downloadAllImagesInThread(
        chatThread,
        (current, total) => {
          this._notifyProgress('download_images', `画像をダウンロード中... (${current}/${total})`, current, total);
        }
      );
      
      this._notifyProgress('download_images', `画像ダウンロード完了 (${downloadedCount}/${totalImages}件)`);
      
      // ステップ2: Markdown生成
      this._notifyProgress('generate_markdown', 'Markdownファイルを生成中...');
      
      const markdownFilename = MarkdownExporter.generateFileName();
      const imageDirName = MarkdownExporter.generateImageDirName();
      
      // ステップ3: ファイルダウンロード
      this._notifyProgress('download_files', 'ファイルをダウンロード中...');
      
      await FileDownloader.downloadChatThread(chatThread, markdownFilename, imageDirName);
      
      this._notifyProgress('complete', 'エクスポート完了！');
      
      return {
        success: true,
        error: null
      };
    } catch (error) {
      console.error('Export failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  /**
   * Markdownプレビューを生成（ダウンロードしない）
   * @param {ChatThread} chatThread
   * @returns {string}
   */
  generatePreview(chatThread) {
    const imageDirName = MarkdownExporter.generateImageDirName();
    return MarkdownExporter.export(chatThread, `./${imageDirName}`);
  }
  
  /**
   * エクスポートの推定所要時間を計算
   * @param {ChatThread} chatThread
   * @returns {number} - 秒数
   */
  estimateTime(chatThread) {
    const imageCount = chatThread.getTotalImageCount();
    const messageCount = chatThread.getTotalMessageCount();
    
    // 概算: 画像1枚あたり0.5秒、メッセージ処理1件あたり0.1秒
    return Math.ceil((imageCount * 0.5) + (messageCount * 0.1));
  }
}

