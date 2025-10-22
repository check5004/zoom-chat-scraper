/**
 * Mention Value Object
 * 
 * メッセージ内のメンション（@ユーザー名）を表す値オブジェクト
 * 不変オブジェクトとして実装
 */
class Mention {
  /**
   * @param {string} userName - メンションされたユーザー名
   */
  constructor(userName) {
    if (!userName || typeof userName !== 'string') {
      throw new Error('UserName must be a non-empty string');
    }
    
    // @を除去して正規化
    this._userName = userName.replace(/^@/, '').trim();
    
    Object.freeze(this);
  }
  
  get userName() { return this._userName; }
  
  /**
   * Markdown形式での表示文字列を生成
   * @returns {string}
   */
  toMarkdown() {
    return `@${this._userName}`;
  }
  
  /**
   * 表示用文字列
   * @returns {string}
   */
  toString() {
    return this.toMarkdown();
  }
  
  /**
   * 同じメンションかどうか判定
   * @param {Mention} other
   * @returns {boolean}
   */
  equals(other) {
    if (!(other instanceof Mention)) {
      return false;
    }
    return this._userName === other._userName;
  }
}

