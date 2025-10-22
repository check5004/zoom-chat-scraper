/**
 * TimeStamp Value Object
 * 
 * メッセージのタイムスタンプを表す値オブジェクト
 * 不変オブジェクトとして実装
 */
class TimeStamp {
  /**
   * @param {string} rawText - Zoomチャットから取得した時刻文字列
   *                           例: "10月 15, 3:11 午後", "Yesterday, 9:24 午前", "Today, 11:00 午前", "月, 1:18 午後"
   */
  constructor(rawText) {
    if (!rawText || typeof rawText !== 'string') {
      throw new Error('RawText must be a non-empty string');
    }
    
    this._rawText = rawText.trim();
    this._parsedDate = this._parseDate(this._rawText);
    
    Object.freeze(this);
  }
  
  get rawText() { return this._rawText; }
  get parsedDate() { return this._parsedDate; }
  
  /**
   * 日付文字列をパース
   * @private
   * @param {string} text
   * @returns {Date|null}
   */
  _parseDate(text) {
    try {
      const now = new Date();
      const currentYear = now.getFullYear();
      
      // "Today, 11:00 午前" パターン
      if (text.startsWith('Today') || text.match(/^今日/)) {
        const timeMatch = text.match(/(\d{1,2}):(\d{2})\s*(午前|午後|AM|PM)/);
        if (timeMatch) {
          const hour = parseInt(timeMatch[1]);
          const minute = parseInt(timeMatch[2]);
          const isPM = timeMatch[3] === '午後' || timeMatch[3] === 'PM';
          
          const date = new Date(now);
          date.setHours(isPM && hour !== 12 ? hour + 12 : hour);
          date.setMinutes(minute);
          date.setSeconds(0);
          date.setMilliseconds(0);
          return date;
        }
      }
      
      // "Yesterday, 9:24 午前" パターン
      if (text.startsWith('Yesterday') || text.match(/^昨日/)) {
        const timeMatch = text.match(/(\d{1,2}):(\d{2})\s*(午前|午後|AM|PM)/);
        if (timeMatch) {
          const hour = parseInt(timeMatch[1]);
          const minute = parseInt(timeMatch[2]);
          const isPM = timeMatch[3] === '午後' || timeMatch[3] === 'PM';
          
          const date = new Date(now);
          date.setDate(date.getDate() - 1);
          date.setHours(isPM && hour !== 12 ? hour + 12 : hour);
          date.setMinutes(minute);
          date.setSeconds(0);
          date.setMilliseconds(0);
          return date;
        }
      }
      
      // "月, 1:18 午後" パターン（今週の曜日）
      const weekdayMatch = text.match(/^(月|火|水|木|金|土|日)/);
      if (weekdayMatch) {
        const timeMatch = text.match(/(\d{1,2}):(\d{2})\s*(午前|午後)/);
        if (timeMatch) {
          // 曜日から日付を推測（簡易実装：完全な日付がわからないのでnullを返す）
          // より正確には、現在の週との相対位置から計算する必要がある
          return null;
        }
      }
      
      // "10月 15, 3:11 午後" パターン
      const dateMatch = text.match(/(\d{1,2})月\s*(\d{1,2}),?\s*(\d{1,2}):(\d{2})\s*(午前|午後)/);
      if (dateMatch) {
        const month = parseInt(dateMatch[1]) - 1; // 0-indexed
        const day = parseInt(dateMatch[2]);
        const hour = parseInt(dateMatch[3]);
        const minute = parseInt(dateMatch[4]);
        const isPM = dateMatch[5] === '午後';
        
        const date = new Date(currentYear, month, day, 
          isPM && hour !== 12 ? hour + 12 : hour, 
          minute, 0, 0);
        return date;
      }
      
      // パースできない場合はnull
      return null;
    } catch (error) {
      console.warn(`Failed to parse date: ${text}`, error);
      return null;
    }
  }
  
  /**
   * 指定された日時以降かどうか判定
   * @param {Date} targetDate
   * @returns {boolean}
   */
  isAfter(targetDate) {
    if (!this._parsedDate || !targetDate) {
      // パースできない場合は常にtrueを返す（すべて含める）
      return true;
    }
    return this._parsedDate >= targetDate;
  }
  
  /**
   * 指定された日時より前かどうか判定
   * @param {Date} targetDate
   * @returns {boolean}
   */
  isBefore(targetDate) {
    if (!this._parsedDate || !targetDate) {
      return false;
    }
    return this._parsedDate < targetDate;
  }
  
  /**
   * Markdown形式での表示文字列を生成
   * @returns {string}
   */
  toMarkdown() {
    return this._rawText;
  }
  
  /**
   * 表示用文字列
   * @returns {string}
   */
  toString() {
    return this._rawText;
  }
  
  /**
   * ISO 8601形式の文字列に変換
   * @returns {string|null}
   */
  toISOString() {
    return this._parsedDate ? this._parsedDate.toISOString() : null;
  }
}

