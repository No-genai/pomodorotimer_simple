# ポモドーロタイマー：説明まとめ

## 1. 何を作ったか／誰が使うか

「作業25分→休憩5分」を繰り返すタイマー。ポモドーロテクニック（集中と休憩を繰り返す時間管理法）をブラウザで使えるようにした。作業と休憩の時間は自由に変更でき、集中して作業したい人が使う。

---

## 2. HTML・CSS・JavaScript の役割分担

家づくりに例えると、HTML＝骨組み、CSS＝内装、JS＝配線・スイッチ。3つはお互いのことを何も知らず、別々のファイルが別々の仕事をする。

### 例：「開始」ボタン1つで見る3つの役割

**HTML（構造）** — `index.html`
```html
<button id="start-btn" type="button">開始</button>
```
「ボタンが存在する」「`start-btn`という名札を付ける」だけを担当。色も動きも決めていない。

**CSS/Tailwind（見た目）** — 同じ行の`class="..."`
```html
class="px-5 py-2 rounded-lg bg-tomato-600 text-white font-semibold hover:bg-tomato-700 transition disabled:opacity-40"
```
余白・角丸・色など見た目だけを担当。押したら何が起きるかは書いていない。

**JavaScript（動き）** — `script.js`
```js
startBtn.addEventListener("click", startTimer);
```
「クリックされたら`startTimer`を呼ぶ」という反応だけを担当。ボタンの色や形には触れない。

### `id`の役割
`id="start-btn"`はHTML要素に付ける「名札」。JSはこの名札を使って要素を見つける。
```js
const startBtn = document.getElementById("start-btn");
```
これでHTMLの要素とJSの変数が「つながる」。

---

## 3. JavaScriptのどこで何が起きているか

### 全体の考え方（データ管理）
アプリの状態は`state`という1つのオブジェクトにまとめて持つ。
```js
const state = {
  workMinutes: 25,
  mode: "work",
  remainingSeconds: 25 * 60,
  isRunning: false,
  intervalId: null,
  completedSessions: 0,
};
```
どこかの関数がこの箱の中身を書き換え、その後`render()`が呼ばれて画面に反映される。

パターンは常に同じ：
```
① イベントが起きる（クリック・入力）
② イベントに対応する関数が呼ばれる
③ state（データ）が書き換わる
④ render() が呼ばれて、既存のHTML要素の中身を書き換える（新しく要素は作らない）
```

### 「開始」ボタンをクリックした時の完全なトレース

```js
function startTimer() {
  if (state.isRunning) return;              // 二重起動の防止
  state.isRunning = true;                    // state更新①
  state.intervalId = setInterval(tick, 1000); // 「1秒ごとにtickを呼んで」と予約
  render();                                   // 画面に即座に反映
}
```

**重要**：`setInterval`は「今すぐ実行」ではなく「1秒ごとに繰り返し実行してね」という**予約**。実行した瞬間に呼ばれるのは`render()`のみ。

| タイミング | 呼ばれる関数 | 画面で変わる部分 |
|---|---|---|
| クリックした瞬間 | `render()` | ボタンの押せる/押せない状態だけ（時間の数字はまだ変化なし） |
| 1秒後、2秒後…（毎秒） | `tick()` → `render()` | `state.remainingSeconds`が減り、時間の表示が更新される |

```js
function tick() {
  state.remainingSeconds -= 1;   // state更新
  // 0になったら作業⇄休憩を自動切り替え
  render();                       // 画面に反映
}
```

`intervalId`について：`setInterval`の戻り値（予約番号）を保存しているだけ。この番号自体は何もしない。後で`clearInterval(state.intervalId)`と使うことで、「どの予約を止めるか」を指定できる（`pauseTimer`・`resetTimer`で使用）。

### `render()`の中身（`script.js`より抜粋）
```js
function render() {
  timerDisplay.textContent = "25:00";          // 時間表示
  modeLabel.textContent = "作業中";              // モード表示
  progressBar.style.width = "0%";               // バーの幅
  sessionCount.textContent = 0;                  // 完了回数
  startBtn.disabled = state.isRunning;           // ボタン状態
  pauseBtn.disabled = !state.isRunning;
}
```
`render()`は「stateの中身を見て、既存のHTML要素の中身を書き換えるだけ」の関数。新しく要素を作り直すことはしていない。

---

## 4. なぜTailwindをビルドして公開したのか

### CDN方式との違い（3つの理由）

| 理由 | CDN方式 | ビルド方式（このアプリ） |
|---|---|---|
| **重さ** | 全部入りの巨大なCSS（数百KB〜1MB以上） | 実際に使うクラスだけ（`dist/output.css` = 19.6KB） |
| **処理のタイミング** | 訪問者が来るたびに毎回、ブラウザの中でHTML→CSSを組み立てる | 自分のパソコンで1回だけビルドし、完成品だけ配る |
| **外部依存リスク** | Tailwind側のサーバーが落ちるとサイトの見た目が壊れる | 自分のサーバーに完成品を置くので無関係 |

### 仕組み
`src/input.css`（材料、数行）
```css
@import "tailwindcss";
```
これを`tailwindcss`というプログラムが読み込み（`-i`）、`index.html`で使われているクラス名をチェックして、必要な分だけ`dist/output.css`（完成品）に書き出す（`-o`）。
```bash
tailwindcss -i src/input.css -o dist/output.css
```
`index.html`はこの完成品を読み込むだけ。
```html
<link rel="stylesheet" href="dist/output.css">
```

### なぜ`node_modules`をアップロードしないのか

| もの | 例え | サイズ |
|---|---|---|
| `package.json` | 買い物リスト（何が必要かのメモ） | 数行 |
| `node_modules` | キッチン一式（道具・材料庫） | 18MB |
| `src/input.css` | 料理人への注文メモ | 数行 |
| `dist/output.css` | 完成した料理 | 19.6KB |

`node_modules`の中身（Tailwindの知識・機能）は、ビルドを通して`dist/output.css`という完成品に凝縮される。サイトを公開するときに必要なのは完成品だけで、道具一式（`node_modules`）は不要。しかも`node_modules`は`package.json`さえあれば`npm install`でいつでも再現できるので、わざわざ運ぶ意味も薄い。

---

## 5. 本番URLが表示されるまでに何が起きているか

会社の名前（ドメイン名）と、電話帳案内（Route53）、配送センター（CloudFront）、本社倉庫（S3）に例えると分かりやすい。

| 登場人物 | 例え | 役割 |
|---|---|---|
| ドメイン名（例: `mamolii.com`） | 会社の名前 | 人間が覚えやすいニックネーム。本当の住所（IPアドレス）ではない |
| Route 53 | 住所案内所 | ドメイン名から本当の住所（IPアドレス）を教える（＝名前解決） |
| CloudFront | 各地の配送センター | 訪問者に近い場所からコンテンツのコピー（キャッシュ）を高速に届ける |
| S3 | 本社倉庫 | 実際のファイル（HTML/CSS/JS）が保管されている本体 |

### 流れ

```
① ブラウザに mamolii.com と入力
② Route53に「このドメインのIPアドレスは？」とリクエスト（名前解決）
③ 教えてもらったIPアドレスでCloudFrontにアクセス
④ CloudFrontが近くにキャッシュ（コピー）があればそれを返す
   なければS3（本社倉庫）まで取りに行ってから返す
⑤ ブラウザがHTML・CSS・JSファイルを受け取る
⑥ HTMLをDOM（木構造）に組み立て、CSSで見た目を整え、JSで動きをつけて画面に表示
```

ドメイン名を使う理由：①人間が数字（IPアドレス）を覚えられない　②サーバーが変わってもドメイン名は変えずに済む（Route53側の対応表だけ更新すればいい）。

CloudFrontを挟む理由：①S3は物理的な場所が限られていて遠いと表示が遅くなる　②世界各地に「支店」を置くことで速度を上げつつ、S3への負荷も減らせる。
