/**
 * ScrollController
 * 
 * スクロール制御を担当
 * インフラストラクチャ層：Zoomチャットのスクロール挙動制御
 */
class ScrollController {
  /**
   * @param {number} [waitTime=1500] - スクロール後の待機時間（ミリ秒）
   * @param {number} [scrollStep=3000] - 1回のスクロール量（ピクセル）
   */
  constructor(waitTime = 1500, scrollStep = 3000) {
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
   * 最上部までスクロール（古いメッセージを読み込む）
   * 開始日付が指定されている場合、その日付より古いメッセージが連続して見つかったら停止
   * @param {Function} [onProgress] - 進捗コールバック(currentScroll, totalHeight)
   * @param {Date} [stopDate] - この日付より古いメッセージで停止（null = 制限なし）
   * @returns {Promise<{success: boolean, messagesLoaded: number, stoppedEarly: boolean}>}
   */
  async scrollToTop(onProgress = null, stopDate = null) {
    const container = this.getScrollContainer();
    
    if (!container) {
      return { success: false, messagesLoaded: 0, stoppedEarly: false };
    }
    
    if (stopDate) {
      console.log('📜 最上部までスクロールを開始します（開始日付: ' + stopDate.toLocaleDateString('ja-JP') + 'まで）...');
    } else {
      console.log('📜 最上部までスクロールを開始します...');
    }
    
    let previousMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
    let totalMessagesLoaded = 0;
    const maxIterations = 200; // 無限ループ防止
    let noNewMessagesCount = 0; // 新しいメッセージが読み込まれなかった回数
    const maxNoNewMessages = 3; // これ以上連続で読み込まれなかったら終了
    
    // まず一番上までスクロール
    container.scrollTop = 0;
    await this._wait(2000); // 最初は長めに待機
    
    console.log(`   初期メッセージ数: ${previousMessageCount}`);
    
    for (let i = 0; i < maxIterations; i++) {
      const beforeScrollTop = container.scrollTop;
      const beforeScrollHeight = container.scrollHeight;
      const beforeMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
      
      // 一番上に強制的にスクロール
      container.scrollTop = 0;
      
      // 待機（遅延読み込みを待つ）- 長めに設定
      await this._wait(1500);
      
      // 変化をチェック
      const afterScrollTop = container.scrollTop;
      const afterScrollHeight = container.scrollHeight;
      const currentMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
      const loaded = currentMessageCount - beforeMessageCount;
      
      if (loaded > 0) {
        // 新しいメッセージが読み込まれた
        totalMessagesLoaded += loaded;
        previousMessageCount = currentMessageCount;
        noNewMessagesCount = 0; // カウンターをリセット
        
        console.log(`   📥 ${loaded}件の古いメッセージを読み込みました (合計: ${currentMessageCount}件)`);
        
        // 日付チェック（stopDateが指定されている場合）
        // アクティビティの時系列で日付区切りが古くなったら即座に停止
        if (stopDate) {
          const oldestIsBeforeTarget = this._checkOldestMessageDate(stopDate);
          if (oldestIsBeforeTarget) {
            console.log(`   ⏹️  開始日付より古い日付区切りを検出したため停止します`);
            return { success: true, messagesLoaded: totalMessagesLoaded, stoppedEarly: true };
          }
        }
      } else {
        // 新しいメッセージが読み込まれなかった
        noNewMessagesCount++;
        
        console.log(`   ⏳ 新しいメッセージなし (${noNewMessagesCount}/${maxNoNewMessages})`);
      }
      
      // scrollHeightが変化していれば、まだ読み込める可能性がある
      if (afterScrollHeight > beforeScrollHeight) {
        noNewMessagesCount = 0;
        console.log(`   📏 スクロール高さが増加: ${beforeScrollHeight}px → ${afterScrollHeight}px`);
      }
      
      // 進捗通知
      if (onProgress) {
        onProgress(afterScrollTop, afterScrollHeight);
      }
      
      // 連続で新しいメッセージが読み込まれなかったら終了
      if (noNewMessagesCount >= maxNoNewMessages) {
        console.log(`   ✅ これ以上古いメッセージはありません`);
        break;
      }
      
      // scrollTopが0で、scrollHeightも変わらず、メッセージも増えていなければ完了
      if (afterScrollTop === 0 && 
          afterScrollHeight === beforeScrollHeight && 
          loaded === 0 && 
          i > 3) {
        // 念のためもう一度だけ待機して確認
        await this._wait(2000);
        const finalMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
        if (finalMessageCount === currentMessageCount) {
          console.log(`   ✅ 最上部到達を確認しました`);
          break;
        }
      }
    }
    
    const finalMessageCount = document.querySelectorAll('[data-testid="message_main"]').length;
    console.log(`📜 スクロール完了: 合計 ${finalMessageCount}件のメッセージ (新規読み込み: ${totalMessagesLoaded}件)`);
    
    return { success: true, messagesLoaded: totalMessagesLoaded, stoppedEarly: false };
  }
  
  /**
   * 現在表示されている日付区切りの中に、指定日付より古いものがあるかチェック
   * Zoomチャットは「アクティビティの時系列」で並ぶため、日付区切り要素で判定する
   * @private
   * @param {Date} targetDate
   * @returns {boolean}
   */
  _checkOldestMessageDate(targetDate) {
    // 日付区切り要素を取得
    const dateIndicators = document.querySelectorAll('[class*="dateIndicator"]');
    if (dateIndicators.length === 0) return false;
    
    // 最初の日付区切り（最も古い）をチェック
    const oldestIndicator = dateIndicators[0];
    const dateText = oldestIndicator.textContent.trim();
    
    // 日付をパース
    const parsed = this._parseDateIndicator(dateText);
    if (!parsed) {
      console.log(`   📅 日付区切り "${dateText}" をパースできませんでした`);
      return false;
    }
    
    // 指定日付より古いかチェック
    const isOlder = parsed < targetDate;
    console.log(`   📅 日付区切り確認: "${dateText}" (${parsed.toLocaleDateString('ja-JP')}) ${isOlder ? '< 停止基準' : '>= 継続'}`);
    
    return isOlder;
  }
  
  /**
   * 日付区切り要素のテキストをパース
   * @private
   * @param {string} text - "10月 15"、"Yesterday"、"Today"、"月"などの文字列
   * @returns {Date|null}
   */
  _parseDateIndicator(text) {
    try {
      const now = new Date();
      const currentYear = now.getFullYear();
      const cleanText = text.trim();
      
      // "Today" パターン
      if (cleanText === 'Today') {
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      }
      
      // "Yesterday" パターン
      if (cleanText === 'Yesterday') {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        return new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 0, 0, 0, 0);
      }
      
      // "10月 15" パターン
      const dateMatch = cleanText.match(/(\d{1,2})月\s*(\d{1,2})/);
      if (dateMatch) {
        const month = parseInt(dateMatch[1]) - 1;
        const day = parseInt(dateMatch[2]);
        
        let year = currentYear;
        const tempDate = new Date(year, month, day, 0, 0, 0, 0);
        
        // 推定した日付が未来の場合は前年に修正
        if (tempDate > now) {
          year = currentYear - 1;
        }
        
        return new Date(year, month, day, 0, 0, 0, 0);
      }
      
      // "月" のみ（英語で "Mon", "Tue" など）
      // これは曜日なので、現在週または前週の該当曜日を推定
      const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
      const weekdayIndex = weekdays.indexOf(cleanText);
      if (weekdayIndex !== -1) {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const todayWeekday = today.getDay();
        const diff = todayWeekday - weekdayIndex;
        
        // 今日から遡って該当曜日を探す
        const targetDate = new Date(today);
        if (diff >= 0) {
          targetDate.setDate(today.getDate() - diff);
        } else {
          targetDate.setDate(today.getDate() - (7 + diff));
        }
        
        return targetDate;
      }
      
      return null;
    } catch (error) {
      return null;
    }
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
   * 全範囲をスクロールして、すべてのメッセージをDOM上に復元
   * 最後に中間地点に停止して、上下両方のメッセージを最大限保持
   * @param {Function} [onProgress] - 進捗通知コールバック
   * @returns {Promise<{success: boolean, finalCount: number}>}
   */
  async scrollToBottom(onProgress = null) {
    const container = this.getScrollContainer();
    if (!container) {
      return { success: false, finalCount: 0 };
    }
    
    console.log('📜 全範囲をスクロールして全メッセージをDOM上に復元します...');
    
    const totalHeight = container.scrollHeight;
    const viewportHeight = container.clientHeight;
    const step = Math.min(viewportHeight * 2, 2000); // 2画面分または2000px
    
    console.log(`   総スクロール高さ: ${totalHeight}px, ビューポート: ${viewportHeight}px`);
    
    // 上から下へゆっくりスクロール
    console.log('   ⬇️  上から下へスクロール中...');
    let currentPos = 0;
    let stepCount = 0;
    
    while (currentPos < totalHeight) {
      container.scrollTop = currentPos;
      await this._wait(700);
      
      currentPos += step;
      stepCount++;
      
      if (onProgress && stepCount % 2 === 0) {
        onProgress(Math.min(currentPos, totalHeight), totalHeight);
      }
    }
    
    // 一番下まで確実にスクロール
    container.scrollTop = container.scrollHeight;
    await this._wait(1500);
    console.log(`   ✅ 一番下到達`);
    
    // 中間地点（中央）へ移動
    const middlePosition = Math.floor(container.scrollHeight / 2);
    console.log(`   ⬆️  中間地点へ移動 (${middlePosition}px)...`);
    
    container.scrollTop = middlePosition;
    await this._wait(2000); // 長めに待機してDOMを安定化
    
    const finalCount = document.querySelectorAll('[data-testid="message_main"]').length;
    
    console.log(`📜 全範囲スクロール完了: DOM上のメッセージ数 ${finalCount}件（中間地点で停止）`);
    
    return { success: true, finalCount };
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
   * 現在DOM上にある全親メッセージのIDを取得
   * @returns {Array<string>}
   */
  getVisibleMessageIds() {
    const messages = document.querySelectorAll('[data-testid="message_main"]');
    const ids = [];
    
    messages.forEach(msg => {
      const id = msg.getAttribute('data-message-id');
      if (id) {
        ids.push(id);
      }
    });
    
    return ids;
  }
  
  /**
   * スクロールしながら全メッセージIDを収集
   * @param {Function} [onProgress] - 進捗コールバック
   * @param {Date} [stopDate] - この日付より古いメッセージで停止
   * @returns {Promise<{success: boolean, messageIds: Array<string>}>}
   */
  async collectAllMessageIds(onProgress = null, stopDate = null) {
    console.log('📋 全メッセージIDを収集中...');
    
    const allIds = new Set(); // 重複を避けるためSet使用
    
    // Phase 1: 最上部までスクロールしながらID収集
    const scrollResult = await this.scrollToTop((current, total) => {
      // 現在表示されているIDを収集
      const visibleIds = this.getVisibleMessageIds();
      visibleIds.forEach(id => allIds.add(id));
      
      if (onProgress) {
        onProgress('scroll_up', allIds.size, current, total);
      }
    }, stopDate);
    
    // 最上部での最終収集
    const topIds = this.getVisibleMessageIds();
    topIds.forEach(id => allIds.add(id));
    
    // Phase 2: 下までスクロールしながらID収集
    console.log('📋 下方向もスキャン中...');
    const container = this.getScrollContainer();
    if (container) {
      let previousScrollTop = -1;
      
      for (let i = 0; i < 100; i++) {
        const currentScrollTop = container.scrollTop;
        
        // スクロールが動かなくなったら終了
        if (currentScrollTop === previousScrollTop) {
          break;
        }
        
        previousScrollTop = currentScrollTop;
        
        // 下にスクロール
        container.scrollTop = Math.min(
          container.scrollHeight,
          container.scrollTop + 2000
        );
        
        await this._wait(800);
        
        // ID収集
        const visibleIds = this.getVisibleMessageIds();
        const beforeSize = allIds.size;
        visibleIds.forEach(id => allIds.add(id));
        const added = allIds.size - beforeSize;
        
        if (added > 0 && onProgress) {
          onProgress('scroll_down', allIds.size, container.scrollTop, container.scrollHeight);
        }
        
        // 一番下に到達したら終了
        if (container.scrollTop + container.clientHeight >= container.scrollHeight - 10) {
          break;
        }
      }
    }
    
    const messageIds = Array.from(allIds);
    console.log(`📋 ID収集完了: ${messageIds.length}件の親メッセージ`);
    
    return {
      success: true,
      messageIds
    };
  }
  
  /**
   * 特定のメッセージIDをDOM上に復元（スクロール）
   * @param {string} messageId
   * @param {number} [maxAttempts=10] - 最大試行回数
   * @returns {Promise<{success: boolean, element: Element|null}>}
   */
  async scrollToMessageId(messageId, maxAttempts = 10) {
    const container = this.getScrollContainer();
    if (!container) {
      return { success: false, element: null };
    }
    
    // まず現在DOM上にあるかチェック
    let element = document.querySelector(`[data-message-id="${messageId}"]`);
    if (element) {
      // 要素をビューポート内に表示
      element.scrollIntoView({ behavior: 'auto', block: 'center' });
      await this._wait(500);
      return { success: true, element };
    }
    
    // DOM上にない場合、二分探索的にスクロール
    const totalHeight = container.scrollHeight;
    let searchMin = 0;
    let searchMax = totalHeight;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const targetPos = Math.floor((searchMin + searchMax) / 2);
      container.scrollTop = targetPos;
      await this._wait(1000);
      
      // DOM上の要素を再チェック
      element = document.querySelector(`[data-message-id="${messageId}"]`);
      if (element) {
        element.scrollIntoView({ behavior: 'auto', block: 'center' });
        await this._wait(500);
        return { success: true, element };
      }
      
      // 現在表示されているメッセージIDを確認して探索範囲を絞る
      const visibleIds = this.getVisibleMessageIds();
      if (visibleIds.length === 0) continue;
      
      const firstId = visibleIds[0];
      const lastId = visibleIds[visibleIds.length - 1];
      
      // ID比較（文字列として）で探索範囲を調整
      if (messageId < firstId) {
        // もっと上
        searchMax = targetPos;
      } else if (messageId > lastId) {
        // もっと下
        searchMin = targetPos;
      } else {
        // 範囲内だが見つからない - もう少し待つ
        await this._wait(1000);
        element = document.querySelector(`[data-message-id="${messageId}"]`);
        if (element) {
          return { success: true, element };
        }
      }
    }
    
    console.warn(`⚠️ メッセージID ${messageId} をDOM上に復元できませんでした`);
    return { success: false, element: null };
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

