/**
 * FileDownloader
 * 
 * ブラウザでのファイルダウンロードを担当
 * インフラストラクチャ層：ブラウザAPIを使用
 */
class FileDownloader {
  /**
   * Blobをダウンロード
   * @param {Blob} blob
   * @param {string} filename
   */
  static downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    
    document.body.appendChild(a);
    a.click();
    
    // クリーンアップ
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }
  
  /**
   * テキストをファイルとしてダウンロード
   * @param {string} text
   * @param {string} filename
   * @param {string} [mimeType='text/plain']
   */
  static downloadText(text, filename, mimeType = 'text/plain') {
    const blob = new Blob([text], { type: `${mimeType};charset=utf-8` });
    this.downloadBlob(blob, filename);
  }
  
  /**
   * Markdownファイルをダウンロード
   * @param {string} markdown
   * @param {string} filename
   */
  static downloadMarkdown(markdown, filename) {
    this.downloadText(markdown, filename, 'text/markdown');
  }
  
  /**
   * ZIPファイルを作成してダウンロード
   * JSZipライブラリが必要（インライン化される予定）
   * 
   * @param {Object} files - { 'path/to/file.txt': 'content', ... }
   * @param {string} zipFilename
   * @returns {Promise<void>}
   */
  static async downloadZip(files, zipFilename) {
    // この実装は、JSZipライブラリをインラインで含める必要がある
    // 簡易実装として、個別ダウンロードにフォールバック
    console.warn('ZIP download requires JSZip library. Falling back to individual downloads.');
    
    // 個別ダウンロードの実装
    for (const [path, content] of Object.entries(files)) {
      if (content instanceof Blob) {
        this.downloadBlob(content, path);
      } else {
        this.downloadText(content, path);
      }
      
      // ブラウザのダウンロード制限を考慮して待機
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  /**
   * ChatThreadとその画像をダウンロード
   * @param {ChatThread} chatThread
   * @param {string} markdownFilename
   * @param {string} imageDirName
   * @returns {Promise<void>}
   */
  static async downloadChatThread(chatThread, markdownFilename, imageDirName) {
    // Markdownをダウンロード
    const markdown = MarkdownExporter.export(chatThread, `./${imageDirName}`);
    this.downloadMarkdown(markdown, markdownFilename);
    
    // 少し待機
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // 画像をダウンロード
    const allImages = chatThread.getAllImages();
    
    for (let i = 0; i < allImages.length; i++) {
      const { image } = allImages[i];
      
      if (image.blob) {
        const filename = `${imageDirName}/${image.getFileName()}`;
        this.downloadBlob(image.blob, filename);
        
        // 待機
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }
  }
  
  /**
   * データURLをダウンロード
   * @param {string} dataUrl - Data URL (data:image/png;base64,...)
   * @param {string} filename
   */
  static downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.style.display = 'none';
    
    document.body.appendChild(a);
    a.click();
    
    setTimeout(() => {
      document.body.removeChild(a);
    }, 100);
  }
}

