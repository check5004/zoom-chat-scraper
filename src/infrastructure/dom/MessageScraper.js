/**
 * MessageScraper
 * 
 * ZoomチャットのDOM要素からメッセージデータを抽出
 * インフラストラクチャ層：技術的詳細を担当
 */
class MessageScraper {
  /**
   * メインメッセージ要素からMessageエンティティを生成
   * @param {Element} messageElement - [data-testid="message_main"]要素
   * @returns {Message|null}
   */
  static scrapeMessage(messageElement) {
    try {
      const messageId = messageElement.getAttribute('data-message-id');
      if (!messageId) return null;
      
      // 送信者名
      const senderElement = messageElement.querySelector('[class*="sender_"]');
      const sender = senderElement?.textContent?.trim() || 'Unknown';
      
      // タイムスタンプ
      const timestampElement = messageElement.querySelector('[class*="headerSubtext_"]');
      const timestampText = timestampElement?.textContent?.trim() || '';
      const timestamp = new TimeStamp(timestampText);
      
      // 編集済みフラグ
      const isEdited = messageElement.textContent.includes('編集済み') || 
                       messageElement.textContent.includes('(編集済み)');
      
      // メッセージ本文
      const contentElement = messageElement.querySelector('[class*="content_"]');
      const content = contentElement?.innerText?.trim() || '';
      
      // メンション
      const mentions = this._scrapeMentions(messageElement);
      
      // リアクション
      const reactions = this._scrapeReactions(messageElement);
      
      // 画像
      const images = this._scrapeImages(messageElement);
      
      // リンク
      const links = this._scrapeLinks(messageElement);
      
      return new Message({
        messageId,
        sender,
        timestamp,
        content,
        isEdited,
        mentions,
        reactions,
        images,
        links,
        replies: [] // 返信は別途追加
      });
    } catch (error) {
      console.error('Failed to scrape message:', error, messageElement);
      return null;
    }
  }
  
  /**
   * 返信メッセージ要素からReplyエンティティを生成
   * @param {Element} replyElement - [data-is-reply="true"]要素
   * @param {string} parentMessageId - 親メッセージID
   * @returns {Reply|null}
   */
  static scrapeReply(replyElement, parentMessageId) {
    try {
      const messageId = replyElement.getAttribute('data-message-id');
      if (!messageId) return null;
      
      // 送信者名
      const senderElement = replyElement.querySelector('[class*="sender_"]');
      const sender = senderElement?.textContent?.trim() || 'Unknown';
      
      // タイムスタンプ
      const timestampElement = replyElement.querySelector('[class*="headerSubtext_"]');
      const timestampText = timestampElement?.textContent?.trim() || '';
      const timestamp = new TimeStamp(timestampText);
      
      // 編集済みフラグ
      const isEdited = replyElement.textContent.includes('編集済み') || 
                       replyElement.textContent.includes('(編集済み)');
      
      // メッセージ本文
      const contentElement = replyElement.querySelector('[class*="content_"]');
      const content = contentElement?.innerText?.trim() || '';
      
      // メンション
      const mentions = this._scrapeMentions(replyElement);
      
      // リアクション
      const reactions = this._scrapeReactions(replyElement);
      
      // 画像
      const images = this._scrapeImages(replyElement);
      
      // リンク
      const links = this._scrapeLinks(replyElement);
      
      return new Reply({
        messageId,
        parentMessageId,
        sender,
        timestamp,
        content,
        isEdited,
        mentions,
        reactions,
        images,
        links
      });
    } catch (error) {
      console.error('Failed to scrape reply:', error, replyElement);
      return null;
    }
  }
  
  /**
   * メンションを抽出
   * @private
   */
  static _scrapeMentions(element) {
    const mentionElements = element.querySelectorAll('[class*="mention"]');
    const mentions = [];
    
    mentionElements.forEach(el => {
      try {
        const userName = el.textContent?.trim();
        if (userName) {
          mentions.push(new Mention(userName));
        }
      } catch (error) {
        console.warn('Failed to parse mention:', error);
      }
    });
    
    return mentions;
  }
  
  /**
   * リアクションを抽出
   * @private
   */
  static _scrapeReactions(element) {
    const reactionButtons = element.querySelectorAll('button:has([class*="emoji"])');
    const reactions = [];
    
    reactionButtons.forEach(btn => {
      try {
        const text = btn.textContent.trim();
        const match = text.match(/^(.+?)\s*(\d+)$/);
        
        if (match) {
          const emoji = match[1];
          const count = parseInt(match[2]);
          reactions.push(new Reaction({ emoji, count }));
        } else if (text) {
          reactions.push(new Reaction({ emoji: text, count: 1 }));
        }
      } catch (error) {
        console.warn('Failed to parse reaction:', error);
      }
    });
    
    return reactions;
  }
  
  /**
   * 画像を抽出
   * @private
   */
  static _scrapeImages(element) {
    const imageElements = element.querySelectorAll('img[data-file-id]');
    const images = [];
    
    imageElements.forEach(img => {
      try {
        const fileId = img.getAttribute('data-file-id');
        const blobUrl = img.src;
        const width = img.naturalWidth;
        const height = img.naturalHeight;
        
        if (fileId && blobUrl) {
          images.push(new Image({ fileId, blobUrl, width, height }));
        }
      } catch (error) {
        console.warn('Failed to parse image:', error);
      }
    });
    
    return images;
  }
  
  /**
   * リンクを抽出
   * @private
   */
  static _scrapeLinks(element) {
    const linkElements = element.querySelectorAll('a');
    const links = [];
    
    linkElements.forEach(a => {
      const href = a.href;
      if (href && !href.startsWith('blob:')) {
        links.push(href);
      }
    });
    
    return links;
  }
  
  /**
   * DOM上の全てのメインメッセージ要素を取得
   * @returns {Array<Element>}
   */
  static getAllMessageElements() {
    return Array.from(document.querySelectorAll('[data-testid="message_main"]'));
  }
  
  /**
   * 特定のメッセージグループ内の返信要素を取得
   * @param {Element} messageGroupElement - [data-main-msg-id]要素
   * @returns {Array<Element>}
   */
  static getReplyElements(messageGroupElement) {
    return Array.from(messageGroupElement.querySelectorAll('[data-is-reply="true"]'));
  }
  
  /**
   * 日付インジケーターの一覧を取得
   * @returns {Array<string>}
   */
  static getDateIndicators() {
    const indicators = document.querySelectorAll('[class*="dateIndicator"]');
    return Array.from(indicators).map(el => el.textContent.trim());
  }
  
  /**
   * チャンネル名を取得
   * @returns {string}
   */
  static getChannelName() {
    // チャンネル名の要素を探す
    const channelElement = document.querySelector('main [class*="title"], main h1, main h2');
    return channelElement?.textContent?.trim() || 'Zoom Chat';
  }
}

