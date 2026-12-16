const TOTAL_DAY_MINS = 24 * 60; // 1日 = 1440分

// デフォルトの行動プリセット
const DEFAULT_PRESETS = [
  { id: 1, name: '睡眠', mins: 420, color: '#6366f1' },        // 7時間
  { id: 2, name: '大学の授業（2コマ）', mins: 180, color: '#3b82f6' }, // 3時間
  { id: 3, name: 'アルバイト', mins: 240, color: '#f59e0b' },  // 4時間
  { id: 4, name: '通学・移動', mins: 90, color: '#8b5cf6' },   // 1時間30分
  { id: 5, name: '食事・お風呂・家事', mins: 120, color: '#ec4899' }, // 2時間
  { id: 6, name: '課題・自習', mins: 90, color: '#06b6d4' }    // 1時間30分
];

let presets = JSON.parse(localStorage.getItem('day_presets')) || DEFAULT_PRESETS;
let todayItems = JSON.parse(localStorage.getItem('day_items')) || [
  { id: 101, name: '睡眠', mins: 420, color: '#6366f1' },
  { id: 102, name: '大学の授業（2コマ）', mins: 180, color: '#3b82f6' },
  { id: 103, name: '食事・お風呂・家事', mins: 120, color: '#ec4899' }
];

// DOM要素の取得
const presetSelect = document.getElementById('presetSelect');
const presetTagsArea = document.getElementById('presetTagsArea');
const barContainer = document.getElementById('barContainer');
const legendArea = document.getElementById('legendArea');
const itemList = document.getElementById('itemList');
const freeTimeDisplay = document.getElementById('freeTimeDisplay');
const freePercentDisplay = document.getElementById('freePercentDisplay');

// 分数を「〇時間〇分」に変換する関数
function formatDuration(totalMins) {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h > 0 && m > 0) return `${h}時間 ${m}分`;
  if (h > 0) return `${h}時間`;
  return `${m}分`;
}

// プリセット（選択肢）の描画
function renderPresets() {
  presetSelect.innerHTML = '';
  presetTagsArea.innerHTML = '';

  presets.forEach(function (p) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.name}（${formatDuration(p.mins)}）`;
    presetSelect.appendChild(opt);

    const tag = document.createElement('span');
    tag.className = 'preset-tag';
    tag.innerHTML = `<span class="legend-dot" style="background:${p.color}"></span> ${p.name} (${formatDuration(p.mins)})`;

    const delSpan = document.createElement('span');
    delSpan.className = 'tag-del';
    delSpan.textContent = '×';
    delSpan.addEventListener('click', function () {
      deletePreset(p.id);
    });

    tag.appendChild(delSpan);
    presetTagsArea.appendChild(tag);
  });
}

// 1日に予定を追加
document.getElementById('addBtn').addEventListener('click', function () {
  const selectedId = Number(presetSelect.value);
  const preset = presets.find(function (p) {
    return p.id === selectedId;
  });
  if (!preset) return;

  todayItems.push({
    id: Date.now() + Math.random(),
    name: preset.name,
    mins: preset.mins,
    color: preset.color
  });

  saveAndRender();
});

// リセットボタン
document.getElementById('clearBtn').addEventListener('click', function () {
  if (confirm('今日の行動リストをリセットしますか？')) {
    todayItems = [];
    saveAndRender();
  }
});

// 新しい選択肢を登録
document.getElementById('addPresetBtn').addEventListener('click', function () {
  const name = document.getElementById('newNameInput').value.trim();
  const hours = parseInt(document.getElementById('newHourInput').value, 10) || 0;
  const mins = parseInt(document.getElementById('newMinInput').value, 10) || 0;
  const color = document.getElementById('newColorInput').value;

  const totalMins = hours * 60 + mins;

  if (!name || totalMins <= 0 || totalMins > TOTAL_DAY_MINS) {
    alert('行動名と、1分〜24時間以内の時間を入力してください');
    return;
  }

  const newPreset = {
    id: Date.now(),
    name: name,
    mins: totalMins,
    color: color
  };

  presets.push(newPreset);
  localStorage.setItem('day_presets', JSON.stringify(presets));

  document.getElementById('newNameInput').value = '';
  renderPresets();
  presetSelect.value = newPreset.id;
});

function deletePreset(id) {
  if (presets.length <= 1) {
    alert('選択肢は最低1つ残す必要があります');
    return;
  }
  presets = presets.filter(function (p) {
    return p.id !== id;
  });
  localStorage.setItem('day_presets', JSON.stringify(presets));
  renderPresets();
}

function removeItem(id) {
  todayItems = todayItems.filter(function (item) {
    return item.id !== id;
  });
  saveAndRender();
}

// 24時間バーとリストの描画
function renderBarAndList() {
  barContainer.innerHTML = '';
  legendArea.innerHTML = '';
  itemList.innerHTML = '';

  // 合計消費時間を計算
  let usedMins = 0;
  todayItems.forEach(function (item) {
    usedMins += item.mins;
  });

  const freeMins = TOTAL_DAY_MINS - usedMins;
  const baseMins = Math.max(TOTAL_DAY_MINS, usedMins); // 24時間超えにも対応

  // サマリー表示の更新
  freeTimeDisplay.className = 'free-time-big';
  if (freeMins < 0) {
    freeTimeDisplay.textContent = `24時間を ${formatDuration(Math.abs(freeMins))} オーバー！`;
    freeTimeDisplay.classList.add('over');
    freePercentDisplay.textContent = '時間不足';
  } else {
    freeTimeDisplay.textContent = formatDuration(freeMins);
    const percent = Math.round((freeMins / TOTAL_DAY_MINS) * 100);
    freePercentDisplay.textContent = `残り ${percent}%`;
    if (freeMins <= 180) {
      freeTimeDisplay.classList.add('warning'); // 残り3時間以下で黄色警告
    }
  }

  // バーの描画（使用済み時間）
  todayItems.forEach(function (item) {
    const widthPercent = (item.mins / baseMins) * 100;
    const seg = document.createElement('div');
    seg.className = 'bar-segment';
    seg.style.width = widthPercent + '%';
    seg.style.backgroundColor = item.color;
    seg.title = `${item.name}（${formatDuration(item.mins)}）`;
    if (widthPercent >= 8) {
      seg.textContent = item.name;
    }
    barContainer.appendChild(seg);

    // 凡例に追加
    const legend = document.createElement('div');
    legend.className = 'legend-item';
    legend.innerHTML = `<span class="legend-dot" style="background:${item.color}"></span>${item.name}`;
    legendArea.appendChild(legend);

    // 下部の内訳リストに追加
    const row = document.createElement('div');
    row.className = 'list-item';

    const leftDiv = document.createElement('div');
    leftDiv.className = 'list-left';
    leftDiv.innerHTML = `<span class="legend-dot" style="background:${item.color}"></span><strong>${item.name}</strong>（${formatDuration(item.mins)}）`;

    const delBtn = document.createElement('button');
    delBtn.className = 'del-btn';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', function () {
      removeItem(item.id);
    });

    row.appendChild(leftDiv);
    row.appendChild(delBtn);
    itemList.appendChild(row);
  });

  // 残りの可処分時間（緑色のバー）を描画
  if (freeMins > 0) {
    const freePercent = (freeMins / baseMins) * 100;
    const freeSeg = document.createElement('div');
    freeSeg.className = 'bar-segment bar-free';
    freeSeg.style.width = freePercent + '%';
    if (freePercent >= 10) {
      freeSeg.textContent = '自由時間';
    }
    barContainer.appendChild(freeSeg);

    const freeLegend = document.createElement('div');
    freeLegend.className = 'legend-item';
    freeLegend.innerHTML = `<span class="legend-dot" style="background:#10b981"></span><strong>自由時間（可処分時間）</strong>`;
    legendArea.appendChild(freeLegend);
  }
}

function saveAndRender() {
  localStorage.setItem('day_items', JSON.stringify(todayItems));
  renderBarAndList();
}

renderPresets();
renderBarAndList();