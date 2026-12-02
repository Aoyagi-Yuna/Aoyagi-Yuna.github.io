// HTML要素を取得
let areaSelect = document.querySelector("#areaSelect");
let coldestInfo = document.querySelector("#coldestInfo");
let ctx = document.querySelector("#tempChart");

// 今描いているグラフを覚えておく変数
let myChart = null;

// データを取得してグラフを描くメインの関数
async function updateWeatherChart() {
  let areaCode = areaSelect.value;
  let url = `https://www.jma.go.jp/bosai/forecast/data/forecast/${areaCode}.json`;

  coldestInfo.textContent = "気象庁からデータを取得中です...";

  try {
    let response = await fetch(url);
    let data = await response.json();

    // 1. 気象庁JSONの中から「週間予報（data[1]）」の気温データを取り出す
    let weeklyData = data[1];
    let tempSeries = weeklyData.timeSeries[1];

    let rawDates = tempSeries.timeDefines;
    let rawMaxTemps = tempSeries.areas[0].tempsMax;
    let rawMinTemps = tempSeries.areas[0].tempsMin;

    // 2. グラフ用にデータを整える
    let labels = [];
    let maxTemps = [];
    let minTemps = [];

    for (let i = 0; i < rawDates.length; i++) {
      labels.push(formatDate(rawDates[i]));
      maxTemps.push(rawMaxTemps[i] === "" ? null : Number(rawMaxTemps[i]));
      minTemps.push(rawMinTemps[i] === "" ? null : Number(rawMinTemps[i]));
    }

    // 3. いちばん寒い日を探す
    let coldestTemp = 999;
    let coldestDate = "";

    for (let i = 0; i < minTemps.length; i++) {
      if (minTemps[i] !== null && minTemps[i] < coldestTemp) {
        coldestTemp = minTemps[i];
        coldestDate = labels[i];
      }
    }

    // ★ここを書き換え（一番寒い日 ＋ 服装アドバイスを表示）
    if (coldestDate !== "") {
      let adviceText = getClothingAdvice(coldestTemp, areaCode);

      coldestInfo.innerHTML = `
        🥶 今週いちばん寒い日は<strong>「${coldestDate}」（最低気温 ${coldestTemp}℃）</strong>です！<br>
        🧥 <strong>服装の目安：</strong>${adviceText}
      `;
    }

    // 4. すでにグラフが描かれていたら消す
    if (myChart !== null) {
      myChart.destroy();
    }

    // 5. Chart.js で折れ線グラフを描画
    myChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: "最高気温 (℃)",
            data: maxTemps,
            borderColor: "#dc3545",
            backgroundColor: "#dc3545",
            tension: 0.2
          },
          {
            label: "最低気温 (℃)",
            data: minTemps,
            borderColor: "#0d6efd",
            backgroundColor: "#0d6efd",
            tension: 0.2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        spanGaps: true
      }
    });

  } catch (error) {
    coldestInfo.textContent = "データの取得に失敗しました。時間をおいて再度お試しください。";
  }
}

// ==========================================
// ここから下に補助用の関数をまとめて配置してOK！
// ==========================================

// 日付を「12/2」の形に整える関数
function formatDate(dateString) {
  let d = new Date(dateString);
  let month = d.getMonth() + 1;
  let day = d.getDate();
  return `${month}/${day}`;
}

// ★一番最後に追加した「気温と地域から服装アドバイスを作る関数」
function getClothingAdvice(temp, areaCode) {
  let advice = "";

  // 1. 気温ごとの基本アドバイス
  if (temp < 5) {
    advice = "ダウンコートやマフラー・手袋が必須の寒さです！";
  } else if (temp < 10) {
    advice = "冬用の厚手コートやニットでしっかり防寒しましょう。";
  } else if (temp < 15) {
    advice = "ジャケットやパーカー、重ね着がちょうどいい気温です。";
  } else if (temp < 20) {
    advice = "長袖シャツや薄手のカーディガンで快適に過ごせます。";
  } else {
    advice = "半袖や薄手の服装でも過ごせる暖かさです！";
  }

  // 2. 地域ごとの一言プラス
  if (areaCode === "016000" || areaCode === "040000") {
    advice += "（※北国は路面凍結や風にも注意！滑りにくい靴が安心です）";
  } else if (areaCode === "150000" || areaCode === "170000") {
    advice += "（※日本海側は急な雨や雪が多いので、撥水アウターがおすすめです）";
  } else if (areaCode === "471000") {
    if (temp < 18) {
      advice += "（※沖縄にしては肌寒い日です！風を通さない上着があると安心です）";
    }
  }

  return advice;
}

// イベント設定と初回実行
areaSelect.addEventListener("change", updateWeatherChart);
updateWeatherChart();