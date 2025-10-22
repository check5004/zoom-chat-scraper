# Zoomチャット スクレイピング仕様書

## 調査日
2025年10月22日

## 概要
ZoomチャットのDOM構造を調査し、スクレイピング手法を確立するためのドキュメント。

---

## 0. プロジェクト要件

### 0.1 目的

Zoomチャットの履歴を指定した開始日時以降について完全にスクレイピングし、Markdownファイルと画像フォルダとしてダウンロード可能にする。

### 0.2 実行環境

- **実行場所**: Chromeのデベロッパーツールのコンソール
- **対象ページ**: Zoomチャット画面（ユーザーが手動で開いた状態）
- **前提条件**: Zoomにログイン済み、対象のチャットを開いている

### 0.3 機能要件

#### 開始日時の指定
- スクリプト実行時にダイアログ（`prompt`）で開始日時を入力
- 入力形式: 「2025-10-15」や「10/15」など柔軟に対応
- 入力された日付は正確でない可能性があるため、その日時より後の最初のチャットを探す

#### データ取得範囲
- 指定された開始日時以降のチャットメッセージ全て
- メインメッセージだけでなく、全ての返信も含む
- 折りたたまれている返信は全て展開して取得
- 「もっと見る」で隠れている古い返信も全て読み込んで取得

#### スクロール制御
- チャット画面は随時読み込み（Lazy Loading）方式
- 上にスクロールすると古いメッセージが読み込まれる
- 全ての履歴を読み込むため、最上部までスクロールしてから開始
- 返信展開中は適切なタイミングでフォーカスやスクロールを制御

#### 取得するデータ
1. **メッセージ本文**: テキストコンテンツ
2. **送信者名**: メッセージを送信したユーザー名
3. **タイムスタンプ**: 送信日時
4. **メンション**: @ユーザー名の情報
5. **リアクション**: スタンプの絵文字と数（例: 🙇‍♂️ 1）
6. **画像**: 添付された画像ファイル
7. **リンク**: URL
8. **編集フラグ**: 編集済みかどうか
9. **親子関係**: メインメッセージと返信の関係

#### 出力形式
- **Markdownファイル**: 
  - ファイル名: `zoom-chat-{タイムスタンプ}.md`
  - 例: `zoom-chat-20251022-143025.md`
- **画像フォルダ**: 
  - フォルダ名: `zoom-chat-{タイムスタンプ}_images/`
  - 画像ファイル名: `{fileId}.png` または `image_{連番}.png`
- **ダウンロード方法**: ブラウザのダウンロード機能を使用

#### Markdownフォーマット
- 日付でセクション分け
- メインメッセージと返信の階層を維持
- 画像は相対パスで埋め込み: `![](./zoom-chat-{timestamp}_images/{filename})`
- リアクションは絵文字で表示
- メンションは `@ユーザー名` として表示

### 0.4 技術的制約と注意点

#### Zoomチャットの時系列仕様（重要）
- **親メッセージの表示順序は「アクティビティの時系列」である**
  - 返信があると、その親メッセージが最新（一番下）に移動する
  - つまり、親メッセージ自体の投稿日時順ではなく、返信を含めた最終アクティビティ順に並ぶ
- **日付区切りの意味**
  - チャット背景に表示される日付区切り（`dateIndicator`）は、アクティビティの日付を示す
  - 「10月 15」という区切りは、「この付近でアクティビティがあった日」を表す
- **スクロール制御への影響**
  - 開始日付より古いかどうかは、個々のメッセージではなく日付区切りで判定すべき
  - 日付区切りが開始日より古くなった時点でスクロールを停止できる

#### 返信の展開
- 返信は初期状態で折りたたまれている
- 返信が15件を超えると「View X more...」ボタンが表示される
- 全ての返信を取得するには、これらのボタンを全てクリックする必要がある
- **重要**: 返信を展開せずに次のメッセージに進むと、スクロールによりDOMが解放されてしまう

#### 処理順序
1. 最上部（最古のメッセージ）までスクロール
2. 開始日時以降の最初のメッセージを特定
3. そこから順番に返信を展開しながらデータ取得
4. 下（最新）に向かってスクロールしながら全データを取得
5. 画像をダウンロード
6. Markdownファイルを生成
7. ZIP化してダウンロード

#### パフォーマンス
- 各操作後に適切な待機時間を設ける（500ms〜1000ms推奨）
- DOM更新の完了を確認してから次の処理に進む
- 大量のメッセージがある場合、処理に数分かかる可能性がある

---

## 1. DOM構造

### 1.1 基本構造

```mermaid
graph TB
    A["main要素"] --> B["メッセージリストコンテナ<br/>._messageList_xxxxx_xx[role='list']"]
    B --> C["メッセージ読み込み済みコンテナ<br/>[data-testid='message_loaded']"]
    C --> D["スクロールコンテナ<br/>._messages_xxxxx_xx"]
    D --> E1["日付インジケーター<br/>._dateIndicator_xxxxx_xx"]
    D --> E2["メインメッセージグループ<br/>[data-main-msg-id]"]
    E2 --> F1["メインメッセージ<br/>[data-testid='message_main']"]
    E2 --> F2["返信コンテナ<br/>(展開時のみ表示)"]
    F1 --> G1["アバター"]
    F1 --> G2["メッセージ本文"]
    F1 --> G3["返信展開ボタン"]
    F1 --> G4["リアクション"]
    F2 --> H1["返信メッセージ<br/>[data-is-reply='true']"]
    F2 --> H2["もっと見るボタン<br/>(15件以上の返信がある場合)"]
```

### 1.2 メッセージ要素の詳細

#### メインメッセージ
```javascript
{
  selector: '[data-testid="message_main"]',
  attributes: {
    'data-message-id': '{GUID形式のメッセージID}',
    'data-is-reply': 'false'
  }
}
```

#### 返信メッセージ
```javascript
{
  selector: '[data-testid="message_reply"]' または '[data-is-reply="true"]',
  attributes: {
    'data-message-id': '{GUID形式のメッセージID}',
    'data-is-reply': 'true'
  }
}
```

---

## 2. 主要セレクター一覧

| 要素 | セレクター | 説明 |
|------|-----------|------|
| スクロールコンテナ | `[class*="messages_"]` | メッセージ全体のスクロール領域 |
| メッセージリスト | `._messageList_*[role="list"]` | メッセージのリストコンテナ |
| 日付セパレーター | `[class*="dateIndicator"]` | 「月」「Yesterday」「Today」などの日付表示 |
| メインメッセージ | `[data-testid="message_main"]` | 親メッセージ |
| 返信メッセージ | `[data-is-reply="true"]` | 返信（子）メッセージ |
| 返信展開ボタン | `[data-testid="toggle_reply_btn"]` | 「1 件の返信」「5 replies」などのボタン |
| もっと見るボタン | テキスト検索: "View * more..." | 返信の追加読み込みボタン |
| 送信者名 | `[class*="sender_"]` | メッセージ送信者の名前 |
| タイムスタンプ | `[class*="headerSubtext_"]` | 「月, 1:18 午後」などの時刻 |
| メッセージ本文 | `[class*="content_"]` | メッセージのテキスト本文 |
| メンション | `[class*="mention"]` | @ユーザー名 |
| リアクション | `button[class*="reaction"]` または `[class*="emoji"]` | 絵文字リアクション（例: "🙇‍♂️ 1"） |
| 画像（メッセージ内） | `img[class*="image_"][data-file-id]` | 添付画像 |
| アバター画像 | `img[class*="avatar"]` | プロフィール画像 |

---

## 3. スクロール処理

### 3.1 スクロール方向

```mermaid
graph TB
    A["最新メッセージ<br/>(画面下部)"] -->|上にスクロール| B["scrollTop を減少させる"]
    B --> C["古いメッセージが<br/>動的に読み込まれる"]
    C --> D["scrollHeight が増加"]
```

### 3.2 スクロール実装

```javascript
// スクロールコンテナを取得
const scrollContainer = document.querySelector('[class*="messages_"]');

// 最上部にスクロール（古いメッセージを読み込む）
scrollContainer.scrollTop = 0;

// スクロール状態の確認
const canScrollUp = scrollContainer.scrollTop > 0;
const canScrollDown = scrollContainer.scrollTop + scrollContainer.clientHeight < scrollContainer.scrollHeight;
```

### 3.3 遅延読み込み (Lazy Loading)

- **上にスクロール**: 古いメッセージが動的に読み込まれる
- **読み込み後**: `scrollHeight` が増加し、メッセージ数が増える
- **待機時間**: スクロール後、500ms〜1000ms程度待機してDOMの更新を確認

### 3.4 日付区切りによるスクロール制御

```mermaid
graph TB
    A["スクロール開始"] --> B["上方向にスクロール"]
    B --> C["日付区切り要素を取得<br/>[class*='dateIndicator']"]
    C --> D{"最古の日付区切りが<br/>開始日より古い?"}
    D -->|Yes| E["スクロール停止<br/>(十分遡った)"]
    D -->|No| F["メッセージ読み込み待機"]
    F --> B
    
    style E fill:#90EE90
    style D fill:#FFE4B5
```

**日付区切り要素の例:**
- `Today` → 今日
- `Yesterday` → 昨日
- `10月 15` → 10月15日
- `月` → 月曜日（今週または前週）

**判定ロジック:**
1. 日付区切り要素を全て取得
2. 最初（最も古い）の日付区切りをパース
3. 開始日より古い場合、即座にスクロールを停止
4. これにより、アクティビティの時系列に基づいた正確な判定が可能

---

## 4. 返信の展開処理

### 4.1 返信展開フロー

```mermaid
sequenceDiagram
    participant Script as スクリプト
    participant Button as 返信展開ボタン
    participant DOM as DOM
    participant API as Zoom API
    
    Script->>Button: クリック
    Button->>API: 返信データを取得
    API-->>DOM: 返信メッセージを挿入
    DOM-->>Script: 返信が表示される
    
    Note over Script,DOM: 15件以上の返信がある場合
    Script->>DOM: "View X more..." ボタンを探す
    Script->>Button: "View X more..." をクリック
    Button->>API: 追加の返信を取得
    API-->>DOM: 追加メッセージを挿入
    DOM-->>Script: 全ての返信が表示される
```

### 4.2 返信展開の実装

```javascript
// 1. 全ての返信展開ボタンを取得
const replyButtons = document.querySelectorAll('[data-testid="toggle_reply_btn"]');

// 2. 各ボタンをクリック
for (const button of replyButtons) {
  button.click();
  
  // 少し待機（DOMの更新を待つ）
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // 3. 親メッセージIDを取得
  const parentMessageId = button.closest('[data-message-id]')?.getAttribute('data-message-id');
  
  // 4. "View X more..." ボタンがあるか確認
  const parentContainer = button.closest('[data-main-msg-id]');
  const moreButton = Array.from(parentContainer?.querySelectorAll('button') || [])
    .find(btn => btn.textContent.includes('View') && btn.textContent.includes('more'));
  
  // 5. "もっと見る" ボタンがあればクリック
  while (moreButton) {
    moreButton.click();
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // 再度確認（全て読み込まれるまで繰り返す）
    const newMoreButton = Array.from(parentContainer?.querySelectorAll('button') || [])
      .find(btn => btn.textContent.includes('View') && btn.textContent.includes('more'));
    
    if (!newMoreButton) break;
  }
}
```

---

## 5. データ抽出

### 5.1 メッセージデータ構造

```javascript
{
  messageId: string,           // data-message-id
  isReply: boolean,            // data-is-reply
  parentMessageId: string | null,  // 返信の場合、親メッセージID
  sender: string,              // 送信者名
  timestamp: string,           // タイムスタンプ
  content: string,             // メッセージ本文
  mentions: string[],          // メンション一覧
  reactions: [                 // リアクション
    { emoji: string, count: number }
  ],
  images: [                    // 画像
    { fileId: string, src: string }
  ],
  links: string[],             // リンク
  isEdited: boolean            // 編集済みかどうか
}
```

### 5.2 データ抽出の実装

```javascript
function extractMessageData(messageElement) {
  // 基本情報
  const messageId = messageElement.getAttribute('data-message-id');
  const isReply = messageElement.getAttribute('data-is-reply') === 'true';
  
  // 送信者名
  const senderElement = messageElement.querySelector('[class*="sender_"]');
  const sender = senderElement?.textContent || '';
  
  // タイムスタンプ
  const timestampElement = messageElement.querySelector('[class*="headerSubtext_"]');
  const timestamp = timestampElement?.textContent || '';
  
  // 編集済みフラグ
  const isEdited = !!messageElement.textContent.includes('編集済み') || 
                   !!messageElement.textContent.includes('(編集済み)');
  
  // メッセージ本文
  const contentElement = messageElement.querySelector('[class*="content_"]');
  const content = contentElement?.innerText || '';
  
  // メンション
  const mentionElements = messageElement.querySelectorAll('[class*="mention"]');
  const mentions = Array.from(mentionElements).map(el => el.textContent);
  
  // リアクション
  const reactionButtons = messageElement.querySelectorAll('button[class*="reaction"], button:has([class*="emoji"])');
  const reactions = Array.from(reactionButtons).map(btn => {
    const text = btn.textContent.trim();
    const match = text.match(/^(.+?)\s*(\d+)$/);
    if (match) {
      return { emoji: match[1], count: parseInt(match[2]) };
    }
    return { emoji: text, count: 1 };
  });
  
  // 画像
  const imageElements = messageElement.querySelectorAll('img[class*="image_"][data-file-id]');
  const images = Array.from(imageElements).map(img => ({
    fileId: img.getAttribute('data-file-id'),
    src: img.src,  // blob URL
    naturalWidth: img.naturalWidth,
    naturalHeight: img.naturalHeight
  }));
  
  // リンク
  const linkElements = messageElement.querySelectorAll('a');
  const links = Array.from(linkElements).map(a => a.href);
  
  return {
    messageId,
    isReply,
    sender,
    timestamp,
    content,
    mentions,
    reactions,
    images,
    links,
    isEdited
  };
}
```

---

## 6. 画像の取得

### 6.1 画像URL

Zoomチャット内の画像は `blob:` URL として表示されていますが、以下の情報が利用可能です：

- **data-file-id**: 画像の一意なID
- **naturalWidth / naturalHeight**: 画像の元のサイズ

### 6.2 画像ダウンロード方法

```javascript
async function downloadImage(imgElement) {
  const fileId = imgElement.getAttribute('data-file-id');
  const blobUrl = imgElement.src;
  
  // blob URLから画像データを取得
  const response = await fetch(blobUrl);
  const blob = await response.blob();
  
  // Blobから Base64 に変換
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
```

### 6.3 画像の保存

- ファイル名: `{fileId}.{拡張子}` または `image_{連番}.png`
- 保存先: `images/` ディレクトリ
- Markdownでの参照: `![画像説明](./images/{ファイル名})`

---

## 7. 親子関係の維持

### 7.1 メッセージ階層構造

```mermaid
graph TB
    A["メインメッセージ A"] --> B["返信 A-1"]
    A --> C["返信 A-2"]
    A --> D["返信 A-3"]
    E["メインメッセージ B"] --> F["返信 B-1"]
    G["メインメッセージ C<br/>(返信なし)"]
```

### 7.2 親子関係の抽出

```javascript
function extractMessagesWithHierarchy() {
  const messages = [];
  
  // 全てのメインメッセージグループを取得
  const mainMessageGroups = document.querySelectorAll('[data-main-msg-id]');
  
  for (const group of mainMessageGroups) {
    // メインメッセージ
    const mainMessage = group.querySelector('[data-testid="message_main"]');
    const mainData = extractMessageData(mainMessage);
    
    // 返信メッセージ
    const replyMessages = group.querySelectorAll('[data-is-reply="true"]');
    const replies = Array.from(replyMessages).map(reply => {
      const replyData = extractMessageData(reply);
      replyData.parentMessageId = mainData.messageId;
      return replyData;
    });
    
    messages.push({
      ...mainData,
      replies: replies
    });
  }
  
  return messages;
}
```

---

## 8. スクレイピングフロー全体像

```mermaid
flowchart TB
    Start["開始"] --> Input["ユーザーに開始日時を<br/>ダイアログで入力させる"]
    Input --> Parse["日付をパース"]
    Parse --> ScrollTop["最上部にスクロール<br/>(最古のメッセージまで)"]
    ScrollTop --> Wait1["読み込み待機<br/>(500ms)"]
    Wait1 --> CheckMore{"まだ古い<br/>メッセージがある?"}
    CheckMore -->|Yes| ScrollTop
    CheckMore -->|No| FindStart["開始日時以降の<br/>最初のメッセージを検索"]
    
    FindStart --> ExpandAll["全ての返信展開ボタンを<br/>順次クリック"]
    ExpandAll --> LoadMore["各返信の<br/>'View X more...'ボタンを<br/>全てクリック"]
    LoadMore --> ScrollDown["下にスクロールして<br/>最新メッセージまで読み込む"]
    ScrollDown --> Wait2["読み込み待機<br/>(500ms)"]
    Wait2 --> CheckEnd{"最新メッセージに<br/>到達?"}
    CheckEnd -->|No| ExpandNew["新規に表示された<br/>返信ボタンを展開"]
    ExpandNew --> ScrollDown
    CheckEnd -->|Yes| Extract["全メッセージデータを抽出"]
    
    Extract --> FilterDate["開始日時以降の<br/>メッセージのみフィルタ"]
    FilterDate --> DownloadImages["画像をダウンロード"]
    DownloadImages --> GenerateMarkdown["Markdownファイルを生成"]
    GenerateMarkdown --> CreateZip["Markdownファイルと<br/>imagesフォルダをZIP化"]
    CreateZip --> Download["ダウンロード"]
    Download --> End["完了"]
```

---

## 9. 注意事項

### 9.1 動的読み込み

- スクロール後は必ず待機時間を設ける（推奨: 500ms〜1000ms）
- `scrollHeight` の変化を監視して読み込み完了を検出
- 返信展開後も同様に待機が必要

### 9.2 返信の折りたたみ

- 返信は初期状態で折りたたまれている
- 返信展開ボタン（`[data-testid="toggle_reply_btn"]`）をクリックして展開が必要
- 15件以上の返信がある場合、「View X more...」ボタンで追加読み込みが必要
- **重要**: 返信を展開しないまま次のメッセージに進むと、スクロールによりDOMが解放される可能性がある

### 9.3 順次処理の必要性

- 返信の展開は、メインメッセージを1つずつ処理する
- 各メインメッセージの返信を全て展開してからデータを抽出
- 次のメインメッセージに進む前に、現在のメッセージのデータを保存

```javascript
// 推奨される処理順序
for (const mainMessageGroup of mainMessageGroups) {
  // 1. 返信を展開
  await expandAllReplies(mainMessageGroup);
  
  // 2. データを抽出
  const messageData = extractMessageData(mainMessageGroup);
  
  // 3. データを保存
  allMessages.push(messageData);
  
  // 4. 次のメッセージに進む
}
```

### 9.4 画像のblob URL

- 画像は `blob:` URL で表示されている
- `data-file-id` を使って識別
- 実際の画像データは `fetch(blobUrl)` で取得可能
- Zoomのセッションが有効な間のみアクセス可能

### 9.5 日付フォーマット

- **日本語**: 「月, 1:18 午後」「Yesterday, 9:24 午前」「Today, 11:00 午前」
- **英語**: 「Mon, 1:18 PM」「Yesterday, 9:24 AM」
- 日付セパレーター: 「10月 16」「月」「Yesterday」「Today」など

---

## 10. 実装時の推奨アプローチ

### 10.1 段階的な実装

1. **Phase 1**: 基本的なメッセージ抽出（返信なし）
2. **Phase 2**: 返信の展開と抽出
3. **Phase 3**: スクロールによる全メッセージ読み込み
4. **Phase 4**: 画像のダウンロードと埋め込み
5. **Phase 5**: Markdown生成とダウンロード

### 10.2 テスト方法

```javascript
// 1. 小規模テスト: 現在表示されているメッセージのみ
const visibleMessages = extractMessagesWithHierarchy();
console.log(visibleMessages);

// 2. 返信展開テスト: 1つのメッセージの返信を全て展開
const firstReplyButton = document.querySelector('[data-testid="toggle_reply_btn"]');
firstReplyButton?.click();

// 3. スクロールテスト: 少しだけスクロール
const scrollContainer = document.querySelector('[class*="messages_"]');
scrollContainer.scrollTop -= 500;
```

---

## 11. 実験結果

### 11.1 スクロール実験

- **実験前**: メッセージ数 14件、scrollHeight 5227px
- **スクロール実行**: scrollTop を 0 に設定
- **実験後**: メッセージ数 21件、scrollHeight 8394px
- **結果**: 上にスクロールすることで古いメッセージが動的に読み込まれることを確認

### 11.2 返信展開実験

- **実験対象**: メッセージID `{DB037643-86B8-414B-8F49-7C864A042EBF}`
- **ボタンテキスト**: 「1 件の返信」
- **実験結果**: クリック後、返信メッセージが表示されることを確認
- **返信メッセージID**: `{157C8844-B045-4838-98DB-0CD280184D24}`

---

## 12. 次のステップ

このドキュメントを基に、以下の順序で実装を進めることを推奨：

1. ✅ **DOM構造の調査** (完了)
2. ✅ **基本的なデータ抽出関数の作成** (仕様確定)
3. ⬜ **返信展開ロジックの実装**
4. ⬜ **スクロール制御ロジックの実装**
5. ⬜ **画像ダウンロード機能の実装**
6. ⬜ **Markdown生成機能の実装**
7. ⬜ **日付フィルタ機能の実装**
8. ⬜ **ダウンロード機能の実装**
9. ⬜ **統合テスト**

---

## 付録: クラス名の変更リスク

**注意**: Zoomのクラス名は動的に生成されており（例: `_messages_tvgni_33`）、将来的に変更される可能性があります。

### 推奨される対策

- `data-testid` 属性を優先的に使用（例: `[data-testid="message_main"]`）
- クラス名は部分一致で検索（例: `[class*="messages_"]`）
- 複数の選択肢を用意して、フォールバック処理を実装

---

## まとめ

本ドキュメントでは、ZoomチャットのDOM構造を詳細に調査し、スクレイピングに必要な以下の情報を確立しました：

1. ✅ メッセージのDOM構造とセレクター
2. ✅ スクロールによる動的読み込みの挙動
3. ✅ 返信展開のメカニズム
4. ✅ 画像の取得方法
5. ✅ 親子関係の維持方法
6. ✅ データ抽出のロジック

これらの情報を基に、実際のスクレイピングスクリプトを実装することができます。

