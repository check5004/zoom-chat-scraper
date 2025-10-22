/**
 * Reply Entity
 * 
 * 返信メッセージエンティティ
 * 親メッセージへの返信を表す
 */
class Reply {
  /**
   * @param {Object} params
   * @param {string} params.messageId - 一意のメッセージID
   * @param {string} params.parentMessageId - 親メッセージのID
   * @param {string} params.sender - 送信者名
   * @param {TimeStamp} params.timestamp - タイムスタンプ
   * @param {string} params.content - メッセージ本文
   * @param {boolean} params.isEdited - 編集済みフラグ
   * @param {Array<Mention>} [params.mentions=[]] - メンション一覧
   * @param {Array<Reaction>} [params.reactions=[]] - リアクション一覧
   * @param {Array<Image>} [params.images=[]] - 画像一覧
   * @param {Array<string>} [params.links=[]] - リンク一覧
   */
  constructor({ 
    messageId, 
    parentMessageId,
    sender, 
    timestamp, 
    content, 
    isEdited = false,
    mentions = [], 
    reactions = [], 
    images = [], 
    links = []
  }) {
    if (!messageId) throw new Error('MessageId is required');
    if (!parentMessageId) throw new Error('ParentMessageId is required');
    if (!sender) throw new Error('Sender is required');
    if (!(timestamp instanceof TimeStamp)) throw new Error('TimeStamp must be a TimeStamp instance');
    
    this._messageId = messageId;
    this._parentMessageId = parentMessageId;
    this._sender = sender;
    this._timestamp = timestamp;
    this._content = content || '';
    this._isEdited = isEdited;
    this._mentions = [...mentions];
    this._reactions = [...reactions];
    this._images = [...images];
    this._links = [...links];
  }
  
  // Getters
  get messageId() { return this._messageId; }
  get parentMessageId() { return this._parentMessageId; }
  get sender() { return this._sender; }
  get timestamp() { return this._timestamp; }
  get content() { return this._content; }
  get isEdited() { return this._isEdited; }
  get mentions() { return [...this._mentions]; }
  get reactions() { return [...this._reactions]; }
  get images() { return [...this._images]; }
  get links() { return [...this._links]; }
  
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
   * Markdown形式に変換
   * @param {string} imageDir - 画像ディレクトリ名
   * @param {number} [level=4] - 見出しレベル
   * @returns {string}
   */
  toMarkdown(imageDir, level = 4) {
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
    
    return lines.join('\n');
  }
  
  /**
   * メッセージの概要文字列
   * @returns {string}
   */
  getSummary() {
    const preview = this._content.substring(0, 50);
    const contentPreview = this._content.length > 50 ? `${preview}...` : preview;
    return `  ↳ [${this._sender}] ${this._timestamp.toMarkdown()}: ${contentPreview}`;
  }
  
  /**
   * エンティティの同一性判定
   * @param {Reply} other
   * @returns {boolean}
   */
  equals(other) {
    if (!(other instanceof Reply)) {
      return false;
    }
    return this._messageId === other._messageId;
  }
}

