/**
 * ScrollController
 * 
 * スクロール制御を担当
 * インフラストラクチャ層：Zoomチャットのスクロール挙動制御
 */
class ScrollController {
  /**
   * @param {number} [waitTime=1000] - スクロール後の待機時間（ミリ秒）
   * @param {number} [scrollStep=3000] - 1回のスクロール量（ピクセル）
   */
  constructor(waitTime = 1000, scrollStep = 3000) {
    this._waitTime = waitTime;
    this._scrollStep = scrollStep;
    this._scrollContainer = null;
  }
  
  /**
   * スクロールコンテナを取得
   * @returns {Element|null}
   */
  getScrollContainer() {
    if (!this._scrollContainer) {
      this._scrollContainer = document.querySelector('[class*="messages_"]');
    }
    return this._scrollContainer;
  }
  
  /**
   * 待機処理
   * @private
   * @param {number} ms
   * @returns {Promise<void>}
   */
  async _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * 現在のスクロール状態を取得
   * @returns {Object|null}
   */
  getScrollState() {
    const container = this.getScrollContainer();
    
    if (!container) {
      return null;
    }
    
    return {
      scrollTop: container.scrollTop,
      scrollHeight: container.scrollHeight,
      clientHeight: container.clientHeight,
      canScrollUp: container.scrollTop > 0,
      canScrollDown: container.scrollTop + container.clientHeight < container.scrollHeight,
      isAtTop: container.scrollTop === 0,
      isAtBottom: container.scrollTop + container.clientHeight >= container.scrollHeight - 10
    };
  }
  
  /**
   * 最上部までスクロール（古いメッセージを全て読み込む）
   * @param {Function} [onProgress] - 進捗コールバック(currentScroll, totalHeight)
   * @returns {Promise<{success: boolean, messagesLoaded: number}>}
   */
  async scrollToTop(onProgress = null) {
    const container = this.getScrollContainer();
    
    if (!container) {
      return { success: false, messagesLoaded: 0 };
    }
    
    let previousMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
    let totalMessagesLoaded = 0;
    const maxIterations = 100; // 無限ループ防止
    
    for (let i = 0; i < maxIterations; i++) {
      const state = this.getScrollState();
      
      if (state.isAtTop) {
        // 最上部に到達
        break;
      }
      
      // 上にスクロール
      container.scrollTop = Math.max(0, container.scrollTop - this._scrollStep);
      
      // 待機（DOMの更新を待つ）
      await this._wait(this._waitTime);
      
      // 新しいメッセージが読み込まれたか確認
      const currentMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
      const loaded = currentMessageCount - previousMessageCount;
      
      if (loaded > 0) {
        totalMessagesLoaded += loaded;
        previousMessageCount = currentMessageCount;
      }
      
      // 進捗通知
      if (onProgress) {
        const newState = this.getScrollState();
        onProgress(newState.scrollTop, newState.scrollHeight);
      }
      
      // スクロールが動かない場合は終了
      if (i > 0 && state.scrollTop === this.getScrollState().scrollTop) {
        break;
      }
    }
    
    return { success: true, messagesLoaded: totalMessagesLoaded };
  }
  
  /**
   * 最下部までスクロール（最新メッセージまで読み込む）
   * @param {Function} [onProgress] - 進捗コールバック
   * @returns {Promise<{success: boolean, messagesLoaded: number}>}
   */
  async scrollToBottom(onProgress = null) {
    const container = this.getScrollContainer();
    
    if (!container) {
      return { success: false, messagesLoaded: 0 };
    }
    
    let previousMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
    let totalMessagesLoaded = 0;
    const maxIterations = 100;
    
    for (let i = 0; i < maxIterations; i++) {
      const state = this.getScrollState();
      
      if (state.isAtBottom) {
        break;
      }
      
      // 下にスクロール
      container.scrollTop = Math.min(
        state.scrollHeight, 
        container.scrollTop + this._scrollStep
      );
      
      // 待機
      await this._wait(this._waitTime);
      
      // 新しいメッセージが読み込まれたか確認
      const currentMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
      const loaded = currentMessageCount - previousMessageCount;
      
      if (loaded > 0) {
        totalMessagesLoaded += loaded;
        previousMessageCount = currentMessageCount;
      }
      
      // 進捗通知
      if (onProgress) {
        const newState = this.getScrollState();
        onProgress(newState.scrollTop, newState.scrollHeight);
      }
      
      // スクロールが動かない場合は終了
      if (i > 0 && state.scrollTop === this.getScrollState().scrollTop) {
        break;
      }
    }
    
    return { success: true, messagesLoaded: totalMessagesLoaded };
  }
  
  /**
   * 指定位置までスクロール
   * @param {number} targetScrollTop
   * @returns {Promise<void>}
   */
  async scrollTo(targetScrollTop) {
    const container = this.getScrollContainer();
    
    if (!container) {
      return;
    }
    
    container.scrollTop = targetScrollTop;
    await this._wait(this._waitTime);
  }
  
  /**
   * 現在の表示範囲内のメッセージ数を取得
   * @returns {number}
   */
  getVisibleMessageCount() {
    return document.querySelectorAll('[data-testid="message_main"]').length;
  }
  
  /**
   * スクロール位置を保存
   * @returns {number}
   */
  saveScrollPosition() {
    const container = this.getScrollContainer();
    return container ? container.scrollTop : 0;
  }
  
  /**
   * スクロール位置を復元
   * @param {number} scrollTop
   */
  async restoreScrollPosition(scrollTop) {
    await this.scrollTo(scrollTop);
  }
}

