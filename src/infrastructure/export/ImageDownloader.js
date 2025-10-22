/**
 * ImageDownloader
 * 
 * 画像のダウンロードを担当
 * インフラストラクチャ層：blob URLからの画像取得
 */
class ImageDownloader {
  /**
   * 画像をダウンロード（blob URLからBlobオブジェクトを取得）
   * @param {Image} image - Image値オブジェクト
   * @returns {Promise<Blob|null>}
   */
  static async downloadImage(image) {
    try {
      const response = await fetch(image.blobUrl);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const blob = await response.blob();
      return blob;
    } catch (error) {
      console.error(`Failed to download image ${image.fileId}:`, error);
      return null;
    }
  }
  
  /**
   * 画像をBase64文字列に変換
   * @param {Blob} blob
   * @returns {Promise<string>}
   */
  static async blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  
  /**
   * 画像を Data URL として取得
   * @param {Image} image
   * @returns {Promise<string|null>}
   */
  static async getImageDataUrl(image) {
    const blob = await this.downloadImage(image);
    
    if (!blob) {
      return null;
    }
    
    return await this.blobToBase64(blob);
  }
  
  /**
   * 複数の画像を一括ダウンロード
   * @param {Array<Image>} images
   * @param {Function} [onProgress] - 進捗コールバック(current, total)
   * @returns {Promise<Array<{image: Image, blob: Blob|null}>>}
   */
  static async downloadImages(images, onProgress = null) {
    const results = [];
    
    for (let i = 0; i < images.length; i++) {
      const image = images[i];
      const blob = await this.downloadImage(image);
      
      results.push({ image, blob });
      
      if (onProgress) {
        onProgress(i + 1, images.length);
      }
      
      // サーバーへの負荷を考慮して少し待機
      if (i < images.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    return results;
  }
  
  /**
   * ChatThread内の全画像をダウンロードしてImage値オブジェクトを更新
   * @param {ChatThread} chatThread
   * @param {Function} [onProgress]
   * @returns {Promise<number>} - ダウンロード成功数
   */
  static async downloadAllImagesInThread(chatThread, onProgress = null) {
    const allImages = chatThread.getAllImages();
    let successCount = 0;
    
    for (let i = 0; i < allImages.length; i++) {
      const { message, imageIndex, image } = allImages[i];
      
      try {
        const blob = await this.downloadImage(image);
        
        if (blob) {
          // メッセージまたは返信の画像を更新
          message.updateImage(imageIndex, blob);
          successCount++;
        }
        
        if (onProgress) {
          onProgress(i + 1, allImages.length);
        }
        
        // 待機
        if (i < allImages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      } catch (error) {
        console.error(`Failed to download image:`, error);
      }
    }
    
    return successCount;
  }
}

