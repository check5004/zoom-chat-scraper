/**
 * Reaction Value Object
 * 
 * メッセージへのリアクション（絵文字）を表す値オブジェクト
 * 不変オブジェクトとして実装
 */
class Reaction {
  /**
   * @param {Object} params
   * @param {string} params.emoji - 絵文字
   * @param {number} params.count - リアクション数
   */
  constructor({ emoji, count }) {
    if (!emoji || typeof emoji !== 'string') {
      throw new Error('Emoji must be a non-empty string');
    }
    if (!Number.isInteger(count) || count < 1) {
      throw new Error('Count must be a positive integer');
    }
    
    this._emoji = emoji;
    this._count = count;
    
    Object.freeze(this);
  }
  
  get emoji() { return this._emoji; }
  get count() { return this._count; }
  
  /**
   * Markdown形式での表示文字列を生成
   * @returns {string}
   */
  toMarkdown() {
    if (this._count === 1) {
      return this._emoji;
    }
    return `${this._emoji} ${this._count}`;
  }
  
  /**
   * 表示用文字列
   * @returns {string}
   */
  toString() {
    return this.toMarkdown();
  }
  
  /**
   * 同じリアクションかどうか判定
   * @param {Reaction} other
   * @returns {boolean}
   */
  equals(other) {
    if (!(other instanceof Reaction)) {
      return false;
    }
    return this._emoji === other._emoji && this._count === other._count;
  }
}

