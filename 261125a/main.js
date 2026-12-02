// HTMLの各要素を取得
let zipcodeInput = document.querySelector("#zipcodeInput");
let searchBtn = document.querySelector("#searchBtn");
let message = document.querySelector("#message");

let prefectureInput = document.querySelector("#prefectureInput");
let cityInput = document.querySelector("#cityInput");
let townInput = document.querySelector("#townInput");

// メッセージを表示する関数（色も切り替えられるようにする）
function showMessage(text, isError) {
  message.textContent = text;
  if (isError) {
    message.className = "small mb-3 text-danger"; // Bootstrapの文字色（赤）
  } else {
    message.className = "small mb-3 text-success"; // Bootstrapの文字色（緑）
  }
}

// 住所を検索して自動入力する関数
// ★ async（アシンク）：中で通信（時間のかかる処理）を待つための目印
async function searchAddress() {
  // 1. 入力された郵便番号からハイフンを消す（Nice機能の実現！）
  // ★ .trim()：前後の余分な空白を消す
  // ★ .replace("-", "")：文字の中のハイフンを空文字に置き換えて消す
  let zipcode = zipcodeInput.value.trim().replace("-", "");

  // 2. 7桁の数字かチェックする（Must機能）
  // ★ isNaN(...)：数字ではない（Not a Number）なら true になる命令
  if (zipcode.length !== 7 || isNaN(zipcode)) {
    showMessage("郵便番号は7桁の数字で入力してください（例：1000001）", true);
    return; // ここで処理をストップして関数を抜ける
  }

  showMessage("検索中です...", false);

  // 3. zipcloud API にデータを問い合わせる
  let url = `https://zipcloud.ibsnet.co.jp/api/search?zipcode=${zipcode}`;

  // ★ try { ... } catch { ... }：通信エラーなどが起きたときに安全に受け止める構文
  try {
    // ★ fetch(url)：指定したURLにインターネット経由でデータを取りに行く命令
    // ★ await（アウェイト）：データが届くまで次の行へ進まずに待つ命令
    let response = await fetch(url);

    // ★ .json()：届いたデータをJavaScriptで扱えるオブジェクト形式に変換する命令
    let data = await response.json();

    // 4. 検索結果が見つかったかチェックする（Must機能）
    // zipcloudは見つからないとき data.results が null になる仕様
    if (data.results === null) {
      showMessage("該当する住所が見つかりませんでした。番号を確認してください。", true);
      return;
    }

    // 5. 見つかった住所（配列の0番目）を各入力欄に入れる！
    let result = data.results[0];
    prefectureInput.value = result.address1; // 都道府県（例：東京都）
    cityInput.value = result.address2;       // 市区町村（例：千代田区）
    townInput.value = result.address3;       // 町域（例：千代田）

    showMessage("住所を自動入力しました！番地を入力してください。", false);

  } catch (error) {
    // ネットが切れているなどの通信エラー時
    showMessage("通信エラーが発生しました。時間をおいて試してください。", true);
  }
}

// 〜（これまでのコードはそのまま）〜

// 「住所検索」ボタンが押されたら searchAddress を実行
searchBtn.addEventListener("click", searchAddress);

// ★ここから「会員登録する」ボタンの処理を追加！
let addressDetailInput = document.querySelector("#addressDetailInput");
let registerBtn = document.querySelector("#registerBtn");

function registerMember() {
  // 都道府県・市区町村・町域・番地のどれかが空っぽかチェック
  if (
    prefectureInput.value.trim() === "" ||
    cityInput.value.trim() === "" ||
    townInput.value.trim() === "" ||
    addressDetailInput.value.trim() === ""
  ) {
    // ★ alert(...)：画面の上部にポップアップでメッセージを出す命令
    alert("住所がすべて入力されていません。番地まで入力してください！");
    return;
  }

  // すべて入力されていたら完了メッセージを表示
  alert(`以下の住所で会員登録しました！\n${prefectureInput.value}${cityInput.value}${townInput.value}${addressDetailInput.value}`);
}

registerBtn.addEventListener("click", registerMember);