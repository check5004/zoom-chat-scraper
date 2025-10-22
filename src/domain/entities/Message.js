/**
 * Message Entity
 * 
 * メインメッセージエンティティ
 * 一意のIDを持つ可変オブジェクト
 */
class Message {
  /**
   * @param {Object} params
   * @param {string} params.messageId - 一意のメッセージID
   * @param {string} params.sender - 送信者名
   * @param {TimeStamp} params.timestamp - タイムスタンプ
   * @param {string} params.content - メッセージ本文
   * @param {boolean} params.isEdited - 編集済みフラグ
   * @param {Array<Mention>} [params.mentions=[]] - メンション一覧
   * @param {Array<Reaction>} [params.reactions=[]] - リアクション一覧
   * @param {Array<Image>} [params.images=[]] - 画像一覧
   * @param {Array<string>} [params.links=[]] - リンク一覧
   * @param {Array<Reply>} [params.replies=[]] - 返信一覧
   */
  constructor({ 
    messageId, 
    sender, 
    timestamp, 
    content, 
    isEdited = false,
    mentions = [], 
    reactions = [], 
    images = [], 
    links = [],
    replies = []
  }) {
    if (!messageId) throw new Error('MessageId is required');
    if (!sender) throw new Error('Sender is required');
    if (!(timestamp instanceof TimeStamp)) throw new Error('TimeStamp must be a TimeStamp instance');
    
    this._messageId = messageId;
    this._sender = sender;
    this._timestamp = timestamp;
    this._content = content || '';
    this._isEdited = isEdited;
    this._mentions = [...mentions];
    this._reactions = [...reactions];
    this._images = [...images];
    this._links = [...links];
    this._replies = [...replies];
  }
  
  // Getters
  get messageId() { return this._messageId; }
  get sender() { return this._sender; }
  get timestamp() { return this._timestamp; }
  get content() { return this._content; }
  get isEdited() { return this._isEdited; }
  get mentions() { return [...this._mentions]; }
  get reactions() { return [...this._reactions]; }
  get images() { return [...this._images]; }
  get links() { return [...this._links]; }
  get replies() { return [...this._replies]; }
  
  /**
   * 返信を追加
   * @param {Reply} reply
   */
  addReply(reply) {
    this._replies.push(reply);
  }
  
  /**
   * 複数の返信を追加
   * @param {Array<Reply>} replies
   */
  addReplies(replies) {
    this._replies.push(...replies);
  }
  
  /**
   * 返信数を取得
   * @returns {number}
   */
  getReplyCount() {
    return this._replies.length;
  }
  
  /**
   * 画像を更新（blobデータを設定）
   * @param {number} index - 画像のインデックス
   * @param {Blob} blob - 画像データ
   */
  updateImage(index, blob) {
    if (index >= 0 && index < this._images.length) {
      this._images[index] = this._images[index].withBlob(blob);
    }
  }
  
  /**
   * 指定された日時以降のメッセージかどうか判定
   * @param {Date} targetDate
   * @returns {boolean}
   */
  isAfterDate(targetDate) {
    return this._timestamp.isAfter(targetDate);
  }
  
  /**
   * Markdown形式に変換
   * @param {string} imageDir - 画像ディレクトリ名
   * @param {number} [level=3] - 見出しレベル
   * @returns {string}
   */
  toMarkdown(imageDir, level = 3) {
    const heading = '#'.repeat(level);
    const lines = [];
    
    // ヘッダー: 送信者名と時刻
    const editedMark = this._isEdited ? ' *(編集済み)*' : '';
    lines.push(`${heading} ${this._sender} (${this._timestamp.toMarkdown()})${editedMark}`);
    lines.push('');
    
    // メッセージ本文
    if (this._content) {
      lines.push(this._content);
      lines.push('');
    }
    
    // 画像
    if (this._images.length > 0) {
      this._images.forEach(image => {
        lines.push(image.toMarkdown(imageDir));
      });
      lines.push('');
    }
    
    // リアクション
    if (this._reactions.length > 0) {
      const reactionsStr = this._reactions.map(r => r.toMarkdown()).join(' ');
      lines.push(`**リアクション:** ${reactionsStr}`);
      lines.push('');
    }
    
    // 返信
    if (this._replies.length > 0) {
      lines.push(`**返信 (${this._replies.length}件):**`);
      lines.push('');
      this._replies.forEach(reply => {
        lines.push(reply.toMarkdown(imageDir, level + 1));
      });
    }
    
    return lines.join('\n');
  }
  
  /**
   * メッセージの概要文字列
   * @returns {string}
   */
  getSummary() {
    const preview = this._content.substring(0, 50);
    const contentPreview = this._content.length > 50 ? `${preview}...` : preview;
    return `[${this._sender}] ${this._timestamp.toMarkdown()}: ${contentPreview}`;
  }
  
  /**
   * エンティティの同一性判定
   * @param {Message} other
   * @returns {boolean}
   */
  equals(other) {
    if (!(other instanceof Message)) {
      return false;
    }
    return this._messageId === other._messageId;
  }
}

