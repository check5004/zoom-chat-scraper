/**
 * DateRangeFilter
 * 
 * 日付フィルタ処理のユースケース
 * アプリケーション層：ビジネスルールの調整
 */
class DateRangeFilter {
  /**
   * ユーザー入力の日付文字列をパース
   * @param {string} dateInput - ユーザー入力（例: "2025-10-15", "10/15", "10月15日"）
   * @returns {Date|null}
   */
  static parseUserInput(dateInput) {
    if (!dateInput || typeof dateInput !== 'string') {
      return null;
    }
    
    try {
      const input = dateInput.trim();
      
      // ISO 8601形式: "2025-10-15"
      const isoMatch = input.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (isoMatch) {
        const year = parseInt(isoMatch[1]);
        const month = parseInt(isoMatch[2]) - 1;
        const day = parseInt(isoMatch[3]);
        return new Date(year, month, day, 0, 0, 0, 0);
      }
      
      // スラッシュ形式: "10/15" または "2025/10/15"
      const slashMatch = input.match(/^(?:(\d{4})\/)?(\d{1,2})\/(\d{1,2})$/);
      if (slashMatch) {
        const year = slashMatch[1] ? parseInt(slashMatch[1]) : new Date().getFullYear();
        const month = parseInt(slashMatch[2]) - 1;
        const day = parseInt(slashMatch[3]);
        return new Date(year, month, day, 0, 0, 0, 0);
      }
      
      // 日本語形式: "10月15日" または "2025年10月15日"
      const jpMatch = input.match(/^(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日?$/);
      if (jpMatch) {
        const year = jpMatch[1] ? parseInt(jpMatch[1]) : new Date().getFullYear();
        const month = parseInt(jpMatch[2]) - 1;
        const day = parseInt(jpMatch[3]);
        return new Date(year, month, day, 0, 0, 0, 0);
      }
      
      // Date.parseで試行
      const parsed = Date.parse(input);
      if (!isNaN(parsed)) {
        const date = new Date(parsed);
        date.setHours(0, 0, 0, 0);
        return date;
      }
      
      return null;
    } catch (error) {
      console.error('Failed to parse date:', error);
      return null;
    }
  }
  
  /**
   * 日付の妥当性をチェック
   * @param {Date} date
   * @returns {boolean}
   */
  static isValidDate(date) {
    return date instanceof Date && !isNaN(date.getTime());
  }
  
  /**
   * 開始日時の候補を見つける
   * 指定日時以降の最初のメッセージを見つける
   * 
   * @param {Array<Message>} messages
   * @param {Date} targetDate
   * @returns {Message|null}
   */
  static findStartMessage(messages, targetDate) {
    for (const message of messages) {
      if (message.isAfterDate(targetDate)) {
        return message;
      }
      
      // メッセージ本体は対象外でも、返信が対象になる可能性
      const matchingReplies = message.replies.filter(reply => 
        reply.timestamp.isAfter(targetDate)
      );
      
      if (matchingReplies.length > 0) {
        return message;
      }
    }
    
    return null;
  }
  
  /**
   * ChatThreadを日付でフィルタ
   * @param {ChatThread} chatThread
   * @param {Date} startDate
   * @returns {ChatThread}
   */
  static filterChatThread(chatThread, startDate) {
    if (!this.isValidDate(startDate)) {
      // 無効な日付の場合は全て含める
      return chatThread;
    }
    
    return chatThread.filterByDate(startDate);
  }
  
  /**
   * 日付範囲の説明文を生成
   * @param {Date} startDate
   * @param {Date} [endDate]
   * @returns {string}
   */
  static getDateRangeDescription(startDate, endDate = null) {
    if (!this.isValidDate(startDate)) {
      return '全期間';
    }
    
    const start = startDate.toLocaleDateString('ja-JP');
    
    if (endDate && this.isValidDate(endDate)) {
      const end = endDate.toLocaleDateString('ja-JP');
      return `${start} 〜 ${end}`;
    }
    
    return `${start} 以降`;
  }
  
  /**
   * ユーザー入力から日付をパースして検証
   * @param {string} dateInput
   * @returns {{success: boolean, date: Date|null, error: string|null}}
   */
  static parseAndValidate(dateInput) {
    const date = this.parseUserInput(dateInput);
    
    if (!date) {
      return {
        success: false,
        date: null,
        error: '日付の形式が正しくありません。例: 2025-10-15, 10/15, 10月15日'
      };
    }
    
    if (!this.isValidDate(date)) {
      return {
        success: false,
        date: null,
        error: '無効な日付です'
      };
    }
    
    // 未来の日付チェック
    const now = new Date();
    if (date > now) {
      return {
        success: false,
        date: null,
        error: '未来の日付は指定できません'
      };
    }
    
    return {
      success: true,
      date: date,
      error: null
    };
  }
}

