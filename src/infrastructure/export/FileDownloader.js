/**
 * FileDownloader
 * 
 * ブラウザでのファイルダウンロードを担当
 * インフラストラクチャ層：ブラウザAPIを使用
 */
class FileDownloader {
  static _jszipLoaded = false;
  static _jszipLoadPromise = null;
  
  /**
   * JSZipライブラリを動的に読み込む
   * @private
   * @returns {Promise<void>}
   */
  static async _loadJSZip() {
    if (this._jszipLoaded) {
      return;
    }
    
    if (this._jszipLoadPromise) {
      return this._jszipLoadPromise;
    }
    
    this._jszipLoadPromise = new Promise((resolve, reject) => {
      // 既にJSZipが読み込まれている場合
      if (typeof JSZip !== 'undefined') {
        this._jszipLoaded = true;
        resolve();
        return;
      }
      
      // CDNから読み込む
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      script.onload = () => {
        this._jszipLoaded = true;
        console.log('✅ JSZip library loaded');
        resolve();
      };
      script.onerror = () => {
        reject(new Error('Failed to load JSZip library'));
      };
      
      document.head.appendChild(script);
    });
    
    return this._jszipLoadPromise;
  }
  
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
   * 
   * @param {Object} files - { 'path/to/file.txt': content (string or Blob), ... }
   * @param {string} zipFilename
   * @param {Function} [onProgress] - 進捗コールバック(current, total)
   * @returns {Promise<void>}
   */
  static async downloadZip(files, zipFilename, onProgress = null) {
    try {
      // JSZipを読み込む
      await this._loadJSZip();
      
      if (typeof JSZip === 'undefined') {
        throw new Error('JSZip library is not available');
      }
      
      // ZIPファイルを作成
      const zip = new JSZip();
      const fileEntries = Object.entries(files);
      
      for (let i = 0; i < fileEntries.length; i++) {
        const [path, content] = fileEntries[i];
        
        if (content instanceof Blob) {
          // Blobの場合
          zip.file(path, content);
        } else if (typeof content === 'string') {
          // 文字列の場合
          zip.file(path, content);
        } else {
          console.warn(`Unsupported content type for ${path}`);
        }
        
        // 進捗通知
        if (onProgress) {
          onProgress(i + 1, fileEntries.length);
        }
      }
      
      // ZIPファイルを生成
      console.log('📦 ZIPファイルを生成中...');
      const zipBlob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      }, (metadata) => {
        // 生成の進捗
        const percent = Math.round(metadata.percent);
        if (percent % 10 === 0) {
          console.log(`   ${percent}%`);
        }
      });
      
      // ZIPファイルをダウンロード
      this.downloadBlob(zipBlob, zipFilename);
      
      console.log('✅ ZIPファイルのダウンロード完了');
      
    } catch (error) {
      console.error('ZIP download failed:', error);
      console.warn('⚠️  ZIP作成に失敗しました。個別ダウンロードにフォールバックします。');
      
      // フォールバック: 個別ダウンロード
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
  }
  
  /**
   * ChatThreadとその画像をZIPファイルとしてダウンロード
   * @param {ChatThread} chatThread
   * @param {string} baseFilename - ベースファイル名（拡張子なし）
   * @returns {Promise<void>}
   */
  static async downloadChatThreadAsZip(chatThread, baseFilename) {
    const imageDirName = `${baseFilename}_images`;
    const markdownFilename = `${baseFilename}.md`;
    const zipFilename = `${baseFilename}.zip`;
    
    // Markdownを生成
    const markdown = MarkdownExporter.export(chatThread, `./${imageDirName}`);
    
    // ZIPに含めるファイルを準備
    const files = {};
    
    // Markdownファイルを追加
    files[markdownFilename] = markdown;
    
    // 画像ファイルを追加
    const allImages = chatThread.getAllImages();
    
    for (const { image } of allImages) {
      if (image.blob) {
        const imagePath = `${imageDirName}/${image.getFileName()}`;
        files[imagePath] = image.blob;
      }
    }
    
    console.log(`📦 ZIPファイルを作成中... (Markdown: 1, 画像: ${allImages.length})`);
    
    // ZIPファイルとしてダウンロード
    await this.downloadZip(files, zipFilename, (current, total) => {
      console.log(`   ファイル追加中: ${current}/${total}`);
    });
  }
  
  /**
   * ChatThreadとその画像をダウンロード（個別ファイル）
   * @deprecated ZIPダウンロードを推奨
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

