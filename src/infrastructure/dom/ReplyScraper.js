/**
 * ReplyScraper
 * 
 * 返信の展開とスクレイピングを担当
 * インフラストラクチャ層：Zoom特有のDOM操作
 */
class ReplyScraper {
  /**
   * @param {number} [waitTime=1000] - DOM更新待機時間（ミリ秒）
   */
  constructor(waitTime = 1000) {
    this._waitTime = waitTime;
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
   * メッセージグループ内の返信展開ボタンをクリック
   * 既に展開済みの場合はスキップ
   * @param {Element} messageGroupElement - [data-main-msg-id]要素
   * @returns {Promise<boolean>} - 返信が展開されたか（または既に展開済み）
   */
  async expandReplies(messageGroupElement) {
    try {
      // 既に返信が表示されているかチェック
      const existingReplies = messageGroupElement.querySelectorAll('[data-is-reply="true"]');
      
      // 返信展開ボタンを探す
      const replyButton = messageGroupElement.querySelector('[data-testid="toggle_reply_btn"]');
      
      if (!replyButton) {
        // ボタンがない場合
        if (existingReplies.length > 0) {
          // 既に展開済み
          return true;
        }
        // 返信がない
        return false;
      }
      
      // ボタンのテキストから判断（折りたたむボタンなら既に展開済み）
      const buttonText = replyButton.textContent.trim();
      const isCollapsed = buttonText.includes('返信') || buttonText.includes('reply') || buttonText.includes('replies');
      
      if (!isCollapsed && existingReplies.length > 0) {
        // 既に展開済み（返信が表示されている）
        return true;
      }
      
      // 展開が必要な場合のみクリック
      if (isCollapsed) {
        replyButton.click();
        // DOM更新を待機
        await this._wait(this._waitTime);
      }
      
      return true;
    } catch (error) {
      console.error('Failed to expand replies:', error);
      return false;
    }
  }
  
  /**
   * 「View X more...」ボタンをクリックして追加の返信を読み込む
   * @param {Element} messageGroupElement - [data-main-msg-id]要素
   * @returns {Promise<number>} - 読み込まれた追加返信数
   */
  async loadMoreReplies(messageGroupElement) {
    let loadedCount = 0;
    const maxIterations = 20; // 無限ループ防止
    
    for (let i = 0; i < maxIterations; i++) {
      try {
        // 「View X more...」ボタンを探す
        const buttons = Array.from(messageGroupElement.querySelectorAll('button'));
        const moreButton = buttons.find(btn => 
          btn.textContent.includes('View') && btn.textContent.includes('more')
        );
        
        if (!moreButton) {
          // もうボタンがない = 全て読み込み完了
          break;
        }
        
        // 現在の返信数
        const beforeCount = messageGroupElement.querySelectorAll('[data-is-reply="true"]').length;
        
        // ボタンをクリック
        moreButton.click();
        
        // DOM更新を待機
        await this._wait(this._waitTime);
        
        // 追加された返信数を確認
        const afterCount = messageGroupElement.querySelectorAll('[data-is-reply="true"]').length;
        const added = afterCount - beforeCount;
        
        if (added > 0) {
          loadedCount += added;
        } else {
          // 追加されなかった場合は終了
          break;
        }
      } catch (error) {
        console.error('Failed to load more replies:', error);
        break;
      }
    }
    
    return loadedCount;
  }
  
  /**
   * メッセージグループの返信を完全に展開・読み込み
   * @param {Element} messageGroupElement - [data-main-msg-id]要素
   * @returns {Promise<{expanded: boolean, totalReplies: number}>}
   */
  async fullyExpandReplies(messageGroupElement) {
    // まず返信を展開
    const expanded = await this.expandReplies(messageGroupElement);
    
    if (!expanded) {
      return { expanded: false, totalReplies: 0 };
    }
    
    // 追加の返信を全て読み込み
    await this.loadMoreReplies(messageGroupElement);
    
    // 最終的な返信数を取得
    const totalReplies = messageGroupElement.querySelectorAll('[data-is-reply="true"]').length;
    
    return { expanded: true, totalReplies };
  }
  
  /**
   * 全てのメッセージグループの返信を展開
   * @param {Function} [onProgress] - 進捗コールバック(current, total)
   * @returns {Promise<{totalExpanded: number, totalReplies: number}>}
   */
  async expandAllReplies(onProgress = null) {
    const messageGroups = document.querySelectorAll('[data-main-msg-id]');
    let totalExpanded = 0;
    let totalReplies = 0;
    
    for (let i = 0; i < messageGroups.length; i++) {
      const group = messageGroups[i];
      
      try {
        const result = await this.fullyExpandReplies(group);
        
        if (result.expanded) {
          totalExpanded++;
          totalReplies += result.totalReplies;
        }
        
        // 進捗通知
        if (onProgress) {
          onProgress(i + 1, messageGroups.length);
        }
      } catch (error) {
        console.error('Failed to expand message group:', error);
      }
    }
    
    return { totalExpanded, totalReplies };
  }
  
  /**
   * 指定されたメッセージIDの返信を展開
   * @param {string} messageId
   * @returns {Promise<boolean>}
   */
  async expandRepliesByMessageId(messageId) {
    const messageGroup = document.querySelector(`[data-main-msg-id="${messageId}"]`);
    
    if (!messageGroup) {
      return false;
    }
    
    const result = await this.fullyExpandReplies(messageGroup);
    return result.expanded;
  }
}

