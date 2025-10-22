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
   * 待機
   * @private
   * @param {number} ms - 待機時間（ミリ秒）
   * @returns {Promise<void>}
   */
  async _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * 現在表示されているメッセージを収集
   * @private
   * @param {ChatThread} chatThread - 収集先のChatThread
   * @param {Set<string>} collectedIds - 既に収集済みのメッセージIDのSet
   */
  async _collectVisibleMessages(chatThread, collectedIds) {
    const messageGroups = document.querySelectorAll('[data-main-msg-id]');
    let newCount = 0;
    
    for (let i = 0; i < messageGroups.length; i++) {
      const group = messageGroups[i];
      
      try {
        // メインメッセージをスクレイピング
        const mainMessageElement = group.querySelector('[data-testid="message_main"]');
        const message = MessageScraper.scrapeMessage(mainMessageElement);
        
        if (!message) {
          continue;
        }
        
        // 重複チェック
        if (collectedIds.has(message.messageId)) {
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
        collectedIds.add(message.messageId);
        newCount++;
      } catch (error) {
        console.error(`Failed to scrape message group ${i}:`, error);
      }
    }
    
    console.log(`   収集完了: ${newCount}件の新規メッセージ（合計: ${chatThread.messages.length}件）`);
  }
  
  /**
   * スクレイピングを実行（親メッセージ単位の逐次処理）
   * @param {Date|null} startDate - 開始日時（nullの場合は全件）
   * @returns {Promise<{success: boolean, chatThread: ChatThread|null, error: string|null}>}
   */
  async scrape(startDate = null) {
    try {
      // Phase 1: 初期化
      this._notifyProgress('initialize', '初期化中...');
      const channelName = MessageScraper.getChannelName();
      const chatThread = new ChatThread(channelName);
      
      // Phase 2: 全メッセージIDを収集
      this._notifyProgress('collect_ids', 'メッセージID一覧を収集中...');
      
      const idResult = await this._scrollController.collectAllMessageIds((phase, count, current, total) => {
        if (phase === 'scroll_up') {
          this._notifyProgress('collect_ids', `ID収集中（上方向）: ${count}件`, current, total);
        } else {
          this._notifyProgress('collect_ids', `ID収集中（下方向）: ${count}件`, current, total);
        }
      }, startDate);
      
      const messageIds = idResult.messageIds;
      this._notifyProgress('collect_ids', `ID収集完了: ${messageIds.length}件の親メッセージ`);
      
      if (messageIds.length === 0) {
        throw new Error('メッセージが見つかりませんでした');
      }
      
      // Phase 3: 各親メッセージを順次処理
      this._notifyProgress('process_messages', '各メッセージを順次処理中...');
      
      let successCount = 0;
      let skipCount = 0;
      
      for (let i = 0; i < messageIds.length; i++) {
        const messageId = messageIds[i];
        
        try {
          // 3-1: メッセージをDOM上に復元
          const scrollResult = await this._scrollController.scrollToMessageId(messageId, 5);
          
          if (!scrollResult.success) {
            console.warn(`⚠️ メッセージ ${messageId} をスキップ (DOM復元失敗)`);
            skipCount++;
            continue;
          }
          
          // 3-2: メッセージグループを取得
          const messageGroup = scrollResult.element.closest('[data-main-msg-id]');
          if (!messageGroup) {
            console.warn(`⚠️ メッセージ ${messageId} のグループが見つかりません`);
            skipCount++;
            continue;
          }
          
          // 3-3: 返信を展開
          await this._replyScraper.expandReplies(messageGroup);
          
          // 3-4: データ収集
          const message = MessageScraper.scrapeMessage(scrollResult.element);
          
          if (!message) {
            console.warn(`⚠️ メッセージ ${messageId} のスクレイピング失敗`);
            skipCount++;
            continue;
          }
          
          // 返信をスクレイピング
          const replyElements = MessageScraper.getReplyElements(messageGroup);
          for (const replyElement of replyElements) {
            const reply = MessageScraper.scrapeReply(replyElement, message.messageId);
            if (reply) {
              message.addReply(reply);
            }
          }
          
          // ChatThreadに追加
          chatThread.addMessage(message);
          successCount++;
          
          // 進捗通知
          if ((i + 1) % 5 === 0 || i === messageIds.length - 1) {
            this._notifyProgress('process_messages', 
              `処理中: ${i + 1}/${messageIds.length} (成功: ${successCount}, スキップ: ${skipCount})`,
              i + 1, messageIds.length);
          }
          
        } catch (error) {
          console.error(`メッセージ ${messageId} の処理中にエラー:`, error);
          skipCount++;
        }
      }
      
      this._notifyProgress('process_messages', 
        `処理完了: ${successCount}件成功, ${skipCount}件スキップ`);
      
      // Phase 4: 日付フィルタ
      let filteredThread = chatThread;
      
      if (startDate) {
        this._notifyProgress('filter_date', '日付フィルタを適用中...');
        filteredThread = DateRangeFilter.filterChatThread(chatThread, startDate);
        
        const originalCount = chatThread.getTotalMessageCount();
        const filteredCount = filteredThread.getTotalMessageCount();
        
        this._notifyProgress('filter_date', `フィルタ完了 (${filteredCount}/${originalCount}件のメッセージ)`);
      }
      
      // Phase 5: 統計情報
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

