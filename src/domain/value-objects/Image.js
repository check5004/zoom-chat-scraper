/**
 * Image Value Object
 * 
 * 画像情報を表す値オブジェクト
 * 不変オブジェクトとして実装
 */
class Image {
  /**
   * @param {Object} params
   * @param {string} params.fileId - Zoomの画像ファイルID
   * @param {string} params.blobUrl - ブラウザ内のblob URL
   * @param {number} params.width - 画像の幅
   * @param {number} params.height - 画像の高さ
   * @param {Blob} [params.blob] - 画像データ（ダウンロード後に設定）
   */
  constructor({ fileId, blobUrl, width, height, blob = null }) {
    this._fileId = fileId;
    this._blobUrl = blobUrl;
    this._width = width;
    this._height = height;
    this._blob = blob;
    
    Object.freeze(this);
  }
  
  get fileId() { return this._fileId; }
  get blobUrl() { return this._blobUrl; }
  get width() { return this._width; }
  get height() { return this._height; }
  get blob() { return this._blob; }
  
  /**
   * ダウンロード用のファイル名を生成
   * @returns {string}
   */
  getFileName() {
    // blobのMIMEタイプから拡張子を推測
    if (this._blob) {
      const mimeType = this._blob.type;
      const ext = this._getExtensionFromMimeType(mimeType);
      return `${this._fileId}${ext}`;
    }
    // blobがない場合はデフォルト
    return `${this._fileId}.png`;
  }
  
  /**
   * MIMEタイプから拡張子を取得
   * @private
   */
  _getExtensionFromMimeType(mimeType) {
    const map = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/gif': '.gif',
      'image/webp': '.webp',
      'image/svg+xml': '.svg'
    };
    return map[mimeType] || '.png';
  }
  
  /**
   * Markdown形式での画像参照文字列を生成
   * @param {string} imageDir - 画像ディレクトリ名
   * @returns {string}
   */
  toMarkdown(imageDir) {
    const fileName = this.getFileName();
    return `![](${imageDir}/${fileName})`;
  }
  
  /**
   * 画像データを設定した新しいインスタンスを返す
   * @param {Blob} blob
   * @returns {Image}
   */
  withBlob(blob) {
    return new Image({
      fileId: this._fileId,
      blobUrl: this._blobUrl,
      width: this._width,
      height: this._height,
      blob: blob
    });
  }
  
  /**
   * 画像サイズの情報文字列
   * @returns {string}
   */
  getSizeInfo() {
    return `${this._width}x${this._height}`;
  }
}

