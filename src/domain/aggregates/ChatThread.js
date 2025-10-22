/**
 * ChatThread Aggregate
 * 
 * チャットスレッド集約
 * メッセージとその返信をまとめて管理する集約ルート
 */
class ChatThread {
  /**
   * @param {string} channelName - チャンネル名
   */
  constructor(channelName) {
    this._channelName = channelName || 'Unknown Channel';
    this._messages = [];
    this._createdAt = new Date();
  }
  
  get channelName() { return this._channelName; }
  get messages() { return [...this._messages]; }
  get createdAt() { return this._createdAt; }
  
  /**
   * メッセージを追加
   * @param {Message} message
   */
  addMessage(message) {
    if (!(message instanceof Message)) {
      throw new Error('Must be a Message instance');
    }
    this._messages.push(message);
  }
  
  /**
   * 複数のメッセージを追加
   * @param {Array<Message>} messages
   */
  addMessages(messages) {
    messages.forEach(msg => this.addMessage(msg));
  }
  
  /**
   * メッセージIDでメッセージを検索
   * @param {string} messageId
   * @returns {Message|null}
   */
  findMessageById(messageId) {
    return this._messages.find(msg => msg.messageId === messageId) || null;
  }
  
  /**
   * 指定された日時以降のメッセージをフィルタ
   * @param {Date} startDate
   * @returns {ChatThread}
   */
  filterByDate(startDate) {
    const filtered = new ChatThread(this._channelName);
    
    this._messages.forEach(message => {
      if (message.isAfterDate(startDate)) {
        // メッセージ自体が条件を満たす場合、そのまま追加
        filtered.addMessage(message);
      } else {
        // メッセージ自体は条件外だが、返信が条件を満たす可能性がある
        const filteredReplies = message.replies.filter(reply => 
          reply.timestamp.isAfter(startDate)
        );
        
        if (filteredReplies.length > 0) {
          // 返信だけが条件を満たす場合、メッセージも含めて追加
          const clonedMessage = new Message({
            messageId: message.messageId,
            sender: message.sender,
            timestamp: message.timestamp,
            content: message.content,
            isEdited: message.isEdited,
            mentions: message.mentions,
            reactions: message.reactions,
            images: message.images,
            links: message.links,
            replies: filteredReplies
          });
          filtered.addMessage(clonedMessage);
        }
      }
    });
    
    return filtered;
  }
  
  /**
   * 総メッセージ数（返信含む）を取得
   * @returns {number}
   */
  getTotalMessageCount() {
    let count = this._messages.length;
    this._messages.forEach(msg => {
      count += msg.getReplyCount();
    });
    return count;
  }
  
  /**
   * 総画像数を取得
   * @returns {number}
   */
  getTotalImageCount() {
    let count = 0;
    this._messages.forEach(msg => {
      count += msg.images.length;
      msg.replies.forEach(reply => {
        count += reply.images.length;
      });
    });
    return count;
  }
  
  /**
   * 全ての画像を取得（メッセージと返信の両方）
   * @returns {Array<{message: Message|Reply, imageIndex: number, image: Image}>}
   */
  getAllImages() {
    const images = [];
    
    this._messages.forEach(message => {
      message.images.forEach((image, index) => {
        images.push({ message, imageIndex: index, image });
      });
      
      message.replies.forEach(reply => {
        reply.images.forEach((image, index) => {
          images.push({ message: reply, imageIndex: index, image });
        });
      });
    });
    
    return images;
  }
  
  /**
   * 日付別にメッセージをグループ化
   * parsedDateがある場合はそれを使用し、ない場合はrawTextから日付部分を抽出
   * @returns {Map<string, Array<Message>>}
   */
  groupByDate() {
    const groups = new Map();
    
    this._messages.forEach(message => {
      let dateKey;
      
      // parsedDateがある場合は日付部分のみを抽出
      if (message.timestamp.parsedDate) {
        const date = message.timestamp.parsedDate;
        const month = date.getMonth() + 1;
        const day = date.getDate();
        dateKey = `${month}月 ${day}`;
      } else {
        // パースできない場合はrawTextから日付部分を抽出
        // "10月 15, 3:11 午後" → "10月 15"
        // "Yesterday, 9:24 午前" → "Yesterday"
        // "9:50 午前" → "9:50 午前" (日付部分なし)
        const parts = message.timestamp.rawText.split(',');
        dateKey = parts[0].trim();
      }
      
      if (!groups.has(dateKey)) {
        groups.set(dateKey, []);
      }
      groups.get(dateKey).push(message);
    });
    
    return groups;
  }
  
  /**
   * Markdown形式に変換
   * @param {string} imageDir - 画像ディレクトリ名
   * @returns {string}
   */
  toMarkdown(imageDir) {
    const lines = [];
    
    // タイトル
    lines.push(`# ${this._channelName}`);
    lines.push('');
    lines.push(`**エクスポート日時:** ${this._createdAt.toLocaleString('ja-JP')}`);
    lines.push(`**総メッセージ数:** ${this.getTotalMessageCount()}件`);
    lines.push(`**画像数:** ${this.getTotalImageCount()}件`);
    lines.push('');
    lines.push('---');
    lines.push('');
    
    // 日付別にグループ化
    const groupedMessages = this.groupByDate();
    
    for (const [dateKey, messages] of groupedMessages) {
      // 日付セクション
      lines.push(`## ${dateKey}`);
      lines.push('');
      
      // メッセージ
      messages.forEach(message => {
        lines.push(message.toMarkdown(imageDir));
        lines.push('---');
        lines.push('');
      });
    }
    
    return lines.join('\n');
  }
  
  /**
   * 統計情報を取得
   * @returns {Object}
   */
  getStatistics() {
    const senders = new Set();
    const dates = new Set();
    
    this._messages.forEach(msg => {
      senders.add(msg.sender);
      
      // parsedDateがある場合は日付形式を統一
      let dateKey;
      if (msg.timestamp.parsedDate) {
        const date = msg.timestamp.parsedDate;
        const month = date.getMonth() + 1;
        const day = date.getDate();
        dateKey = `${month}月 ${day}`;
      } else {
        // パースできない場合はrawTextから日付部分を抽出
        dateKey = msg.timestamp.rawText.split(',')[0].trim();
      }
      dates.add(dateKey);
      
      msg.replies.forEach(reply => {
        senders.add(reply.sender);
      });
    });
    
    return {
      totalMessages: this._messages.length,
      totalReplies: this._messages.reduce((sum, msg) => sum + msg.getReplyCount(), 0),
      totalImages: this.getTotalImageCount(),
      uniqueSenders: senders.size,
      dateRange: Array.from(dates).sort()
    };
  }
}

