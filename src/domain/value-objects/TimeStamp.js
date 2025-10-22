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
      const currentMonth = now.getMonth();
      
      // カッコを除去（全角・半角両対応）
      const cleanText = text.replace(/[（(）)]/g, '').trim();
      
      // "Today, 11:00 午前" パターン
      if (cleanText.startsWith('Today') || cleanText.match(/^今日/)) {
        const timeMatch = cleanText.match(/(\d{1,2}):(\d{2})\s*(午前|午後|AM|PM)/);
        if (timeMatch) {
          const hour = parseInt(timeMatch[1]);
          const minute = parseInt(timeMatch[2]);
          const isPM = timeMatch[3] === '午後' || timeMatch[3] === 'PM';
          
          const date = new Date(now);
          date.setHours(isPM && hour !== 12 ? hour + 12 : (hour === 12 && !isPM ? 0 : hour));
          date.setMinutes(minute);
          date.setSeconds(0);
          date.setMilliseconds(0);
          return date;
        }
      }
      
      // "Yesterday, 9:24 午前" パターン
      if (cleanText.startsWith('Yesterday') || cleanText.match(/^昨日/)) {
        const timeMatch = cleanText.match(/(\d{1,2}):(\d{2})\s*(午前|午後|AM|PM)/);
        if (timeMatch) {
          const hour = parseInt(timeMatch[1]);
          const minute = parseInt(timeMatch[2]);
          const isPM = timeMatch[3] === '午後' || timeMatch[3] === 'PM';
          
          const date = new Date(now);
          date.setDate(date.getDate() - 1);
          date.setHours(isPM && hour !== 12 ? hour + 12 : (hour === 12 && !isPM ? 0 : hour));
          date.setMinutes(minute);
          date.setSeconds(0);
          date.setMilliseconds(0);
          return date;
        }
      }
      
      // "月, 1:18 午後" パターン（今週の曜日）
      const weekdayMatch = cleanText.match(/^(月|火|水|木|金|土|日)/);
      if (weekdayMatch) {
        const timeMatch = cleanText.match(/(\d{1,2}):(\d{2})\s*(午前|午後)/);
        if (timeMatch) {
          // 曜日から日付を推測（簡易実装）
          const weekdayMap = { '日': 0, '月': 1, '火': 2, '水': 3, '木': 4, '金': 5, '土': 6 };
          const targetWeekday = weekdayMap[weekdayMatch[1]];
          const currentWeekday = now.getDay();
          
          // 過去1週間以内の該当曜日を探す
          let daysAgo = (currentWeekday - targetWeekday + 7) % 7;
          if (daysAgo === 0) daysAgo = 7; // 今日の場合は1週間前とみなす
          
          const hour = parseInt(timeMatch[1]);
          const minute = parseInt(timeMatch[2]);
          const isPM = timeMatch[3] === '午後';
          
          const date = new Date(now);
          date.setDate(date.getDate() - daysAgo);
          date.setHours(isPM && hour !== 12 ? hour + 12 : (hour === 12 && !isPM ? 0 : hour));
          date.setMinutes(minute);
          date.setSeconds(0);
          date.setMilliseconds(0);
          return date;
        }
      }
      
      // "10月 15, 3:11 午後" パターン
      const dateMatch = cleanText.match(/(\d{1,2})月\s*(\d{1,2}),?\s*(\d{1,2}):(\d{2})\s*(午前|午後)/);
      if (dateMatch) {
        const month = parseInt(dateMatch[1]) - 1; // 0-indexed
        const day = parseInt(dateMatch[2]);
        const hour = parseInt(dateMatch[3]);
        const minute = parseInt(dateMatch[4]);
        const isPM = dateMatch[5] === '午後';
        
        // 年の推定：
        // 基本は今年とする
        // ただし、指定された月日が未来の場合は前年とみなす
        let year = currentYear;
        const tempDate = new Date(year, month, day, 
          isPM && hour !== 12 ? hour + 12 : (hour === 12 && !isPM ? 0 : hour), 
          minute, 0, 0);
        
        // 推定した日付が未来の場合は前年に修正
        if (tempDate > now) {
          year = currentYear - 1;
        }
        
        const date = new Date(year, month, day, 
          isPM && hour !== 12 ? hour + 12 : (hour === 12 && !isPM ? 0 : hour), 
          minute, 0, 0);
        return date;
      }
      
      // "9:50 午前" パターン（日付部分なし、今日と仮定）
      const timeOnlyMatch = cleanText.match(/^(\d{1,2}):(\d{2})\s*(午前|午後|AM|PM)$/);
      if (timeOnlyMatch) {
        const hour = parseInt(timeOnlyMatch[1]);
        const minute = parseInt(timeOnlyMatch[2]);
        const isPM = timeOnlyMatch[3] === '午後' || timeOnlyMatch[3] === 'PM';
        
        const date = new Date(now);
        date.setHours(isPM && hour !== 12 ? hour + 12 : (hour === 12 && !isPM ? 0 : hour));
        date.setMinutes(minute);
        date.setSeconds(0);
        date.setMilliseconds(0);
        
        // もし推定した時刻が未来なら、昨日の可能性もある
        // ただし、チャットの文脈では今日として扱うのが自然
        return date;
      }
      
      // パースできない場合はnull
      console.warn(`⚠️ タイムスタンプのパースに失敗: "${text}"`);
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
    if (!targetDate) {
      // 比較対象がない場合は常にtrueを返す（すべて含める）
      return true;
    }
    
    if (!this._parsedDate) {
      // パースできない場合は警告を出力してfalseを返す（フィルタで除外）
      console.warn(`⚠️ 日付フィルタ: タイムスタンプをパースできないため除外します: "${this._rawText}"`);
      return false;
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

