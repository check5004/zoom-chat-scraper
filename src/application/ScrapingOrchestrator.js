/**
 * ScrapingOrchestrator
 * 
 * スクレイピング全体を統括するオーケストレーター
 * アプリケーション層：ユースケースの中核
 */
class ScrapingOrchestrator {
  /**
   * @param {Function} [onProgress] - 進捗コールバック({phase, message, current, total})
   */
  constructor(onProgress = null) {
    this._onProgress = onProgress;
    this._scrollController = new ScrollController();
    this._replyScraper = new ReplyScraper();
  }
  
  /**
   * 進捗を通知
   * @private
   */
  _notifyProgress(phase, message, current = 0, total = 0) {
    if (this._onProgress) {
      this._onProgress({ phase, message, current, total });
    }
    console.log(`[${phase}] ${message}`);
  }
  
  /**
   * スクレイピングを実行
   * @param {Date|null} startDate - 開始日時（nullの場合は全件）
   * @returns {Promise<{success: boolean, chatThread: ChatThread|null, error: string|null}>}
   */
  async scrape(startDate = null) {
    try {
      // Phase 1: 初期化
      this._notifyProgress('initialize', '初期化中...');
      const channelName = MessageScraper.getChannelName();
      const chatThread = new ChatThread(channelName);
      
      // Phase 2: 最上部までスクロール
      this._notifyProgress('scroll_top', '最上部までスクロール中...');
      
      const scrollResult = await this._scrollController.scrollToTop((current, total) => {
        this._notifyProgress('scroll_top', `スクロール中... (${current}/${total}px)`, current, total);
      });
      
      this._notifyProgress('scroll_top', `スクロール完了 (${scrollResult.messagesLoaded}件の古いメッセージを読み込み)`);
      
      // Phase 3: 返信を展開
      this._notifyProgress('expand_replies', '返信を展開中...');
      
      const expandResult = await this._replyScraper.expandAllReplies((current, total) => {
        this._notifyProgress('expand_replies', `返信を展開中... (${current}/${total})`, current, total);
      });
      
      this._notifyProgress('expand_replies', `返信展開完了 (${expandResult.totalExpanded}個のスレッド、${expandResult.totalReplies}件の返信)`);
      
      // Phase 4: データ収集
      this._notifyProgress('scrape_data', 'メッセージデータを収集中...');
      
      const messageGroups = document.querySelectorAll('[data-main-msg-id]');
      
      for (let i = 0; i < messageGroups.length; i++) {
        const group = messageGroups[i];
        
        try {
          // メインメッセージをスクレイピング
          const mainMessageElement = group.querySelector('[data-testid="message_main"]');
          const message = MessageScraper.scrapeMessage(mainMessageElement);
          
          if (!message) {
            continue;
          }
          
          // 返信をスクレイピング
          const replyElements = MessageScraper.getReplyElements(group);
          
          for (const replyElement of replyElements) {
            const reply = MessageScraper.scrapeReply(replyElement, message.messageId);
            if (reply) {
              message.addReply(reply);
            }
          }
          
          // ChatThreadに追加
          chatThread.addMessage(message);
          
          // 進捗通知
          if ((i + 1) % 10 === 0 || i === messageGroups.length - 1) {
            this._notifyProgress('scrape_data', `メッセージを収集中... (${i + 1}/${messageGroups.length})`, i + 1, messageGroups.length);
          }
        } catch (error) {
          console.error(`Failed to scrape message group ${i}:`, error);
        }
      }
      
      this._notifyProgress('scrape_data', `データ収集完了 (${chatThread.messages.length}件のメッセージ)`);
      
      // Phase 5: 日付フィルタ
      let filteredThread = chatThread;
      
      if (startDate) {
        this._notifyProgress('filter_date', '日付フィルタを適用中...');
        filteredThread = DateRangeFilter.filterChatThread(chatThread, startDate);
        
        const originalCount = chatThread.getTotalMessageCount();
        const filteredCount = filteredThread.getTotalMessageCount();
        
        this._notifyProgress('filter_date', `フィルタ完了 (${filteredCount}/${originalCount}件のメッセージ)`);
      }
      
      // Phase 6: 統計情報
      const stats = filteredThread.getStatistics();
      this._notifyProgress('complete', 
        `スクレイピング完了！ メッセージ: ${stats.totalMessages}件, 返信: ${stats.totalReplies}件, 画像: ${stats.totalImages}件`
      );
      
      return {
        success: true,
        chatThread: filteredThread,
        error: null
      };
    } catch (error) {
      console.error('Scraping failed:', error);
      this._notifyProgress('error', `エラーが発生しました: ${error.message}`);
      
      return {
        success: false,
        chatThread: null,
        error: error.message
      };
    }
  }
  
  /**
   * 簡易スクレイピング（現在表示されているメッセージのみ）
   * @returns {ChatThread}
   */
  scrapeVisible() {
    this._notifyProgress('scrape_visible', '表示中のメッセージを収集中...');
    
    const channelName = MessageScraper.getChannelName();
    const chatThread = new ChatThread(channelName);
    
    const messageGroups = document.querySelectorAll('[data-main-msg-id]');
    
    messageGroups.forEach((group, index) => {
      try {
        const mainMessageElement = group.querySelector('[data-testid="message_main"]');
        const message = MessageScraper.scrapeMessage(mainMessageElement);
        
        if (message) {
          const replyElements = MessageScraper.getReplyElements(group);
          
          replyElements.forEach(replyElement => {
            const reply = MessageScraper.scrapeReply(replyElement, message.messageId);
            if (reply) {
              message.addReply(reply);
            }
          });
          
          chatThread.addMessage(message);
        }
      } catch (error) {
        console.error(`Failed to scrape visible message ${index}:`, error);
      }
    });
    
    this._notifyProgress('complete', `収集完了: ${chatThread.messages.length}件のメッセージ`);
    
    return chatThread;
  }
  
  /**
   * スクレイピングの推定所要時間を取得
   * @returns {number} - 秒数
   */
  estimateScrapingTime() {
    const visibleMessages = document.querySelectorAll('[data-testid="message_main"]').length;
    const replyButtons = document.querySelectorAll('[data-testid="toggle_reply_btn"]').length;
    
    // スクロール: 約10秒、返信展開: 1つあたり1秒、データ収集: 0.1秒/メッセージ
    return Math.ceil(10 + (replyButtons * 1) + (visibleMessages * 0.1));
  }
}

