/**
 * UserInterface
 * 
 * ユーザーとのインタラクションを担当
 * プレゼンテーション層：入力と出力の制御
 */
class UserInterface {
  /**
   * 開始日時の入力ダイアログを表示
   * @returns {Date|null} - ユーザーが入力した日付、またはキャンセル時null
   */
  static promptStartDate() {
    const input = prompt(
      'スクレイピングの開始日時を入力してください\n' +
      '例: 2025-10-15, 10/15, 10月15日\n' +
      '(空欄の場合は全期間)',
      ''
    );
    
    // キャンセルまたは空欄
    if (input === null || input.trim() === '') {
      return null;
    }
    
    // 日付をパース
    const result = DateRangeFilter.parseAndValidate(input);
    
    if (!result.success) {
      alert(`エラー: ${result.error}`);
      return this.promptStartDate(); // 再入力
    }
    
    // 確認
    const dateStr = result.date.toLocaleDateString('ja-JP');
    const confirmed = confirm(`${dateStr} 以降のメッセージをスクレイピングします。\nよろしいですか？`);
    
    if (!confirmed) {
      return this.promptStartDate(); // 再入力
    }
    
    return result.date;
  }
  
  /**
   * 進捗状況を表示
   * @param {Object} progress - {phase, message, current, total}
   */
  static showProgress(progress) {
    const { phase, message, current, total } = progress;
    
    let displayMessage = `[${phase}] ${message}`;
    
    if (total > 0) {
      const percentage = Math.round((current / total) * 100);
      displayMessage += ` (${percentage}%)`;
    }
    
    console.log(displayMessage);
  }
  
  /**
   * 完了メッセージを表示
   * @param {ChatThread} chatThread
   */
  static showCompletionMessage(chatThread) {
    const stats = chatThread.getStatistics();
    
    const message = 
      '✅ スクレイピング完了！\n\n' +
      `メッセージ数: ${stats.totalMessages}件\n` +
      `返信数: ${stats.totalReplies}件\n` +
      `画像数: ${stats.totalImages}件\n` +
      `投稿者数: ${stats.uniqueSenders}人\n\n` +
      'ダウンロードを開始します...';
    
    alert(message);
  }
  
  /**
   * エラーメッセージを表示
   * @param {string} error
   */
  static showError(error) {
    alert(`❌ エラーが発生しました:\n\n${error}`);
  }
  
  /**
   * 確認ダイアログを表示
   * @param {string} message
   * @returns {boolean}
   */
  static confirm(message) {
    return confirm(message);
  }
  
  /**
   * スクレイピング開始の確認
   * @param {number} estimatedTime - 推定所要時間（秒）
   * @returns {boolean}
   */
  static confirmStart(estimatedTime) {
    const minutes = Math.ceil(estimatedTime / 60);
    
    const message = 
      'Zoomチャットのスクレイピングを開始します。\n\n' +
      `推定所要時間: 約${minutes}分\n\n` +
      '処理中はブラウザを操作しないでください。\n' +
      'よろしいですか？';
    
    return confirm(message);
  }
  
  /**
   * カスタム進捗表示（コンソールに表示）
   * @param {string} title
   * @param {number} current
   * @param {number} total
   */
  static showProgressBar(title, current, total) {
    const percentage = Math.round((current / total) * 100);
    const barLength = 30;
    const filledLength = Math.round((barLength * current) / total);
    const bar = '█'.repeat(filledLength) + '░'.repeat(barLength - filledLength);
    
    console.log(`${title}: [${bar}] ${percentage}% (${current}/${total})`);
  }
  
  /**
   * ウェルカムメッセージを表示
   */
  static showWelcome() {
    console.log('='.repeat(60));
    console.log('Zoom Chat Scraper');
    console.log('='.repeat(60));
    console.log('');
    console.log('このスクリプトはZoomチャットをスクレイピングし、');
    console.log('Markdownファイルと画像をダウンロードします。');
    console.log('');
  }
  
  /**
   * 統計情報を表示
   * @param {ChatThread} chatThread
   */
  static showStatistics(chatThread) {
    const stats = chatThread.getStatistics();
    
    console.log('');
    console.log('='.repeat(60));
    console.log('統計情報');
    console.log('='.repeat(60));
    console.log(`チャンネル名: ${chatThread.channelName}`);
    console.log(`総メッセージ数: ${stats.totalMessages}件`);
    console.log(`総返信数: ${stats.totalReplies}件`);
    console.log(`総画像数: ${stats.totalImages}件`);
    console.log(`投稿者数: ${stats.uniqueSenders}人`);
    console.log(`日付範囲: ${stats.dateRange.join(', ')}`);
    console.log('='.repeat(60));
    console.log('');
  }
  
  /**
   * デバッグ情報を表示
   * @param {Object} info
   */
  static showDebugInfo(info) {
    console.log('');
    console.log('--- Debug Info ---');
    console.log(JSON.stringify(info, null, 2));
    console.log('------------------');
    console.log('');
  }
}

