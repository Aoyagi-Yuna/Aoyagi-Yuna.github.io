// デフォルトの選択肢（プリセット）
const DEFAULT_PRESETS = [
  { id: 1, title: '課題の締め切り', isImportant: true },
  { id: 2, title: 'レポート提出', isImportant: true },
  { id: 3, title: '小テスト・試験', isImportant: true },
  { id: 4, title: 'バイト', isImportant: false },
  { id: 5, title: 'ゼミ・研究室', isImportant: false },
  { id: 6, title: 'サークル・部活', isImportant: false },
  { id: 7, title: '友達とご飯・遊び', isImportant: false }
];

let presets = JSON.parse(localStorage.getItem('smart_presets')) || DEFAULT_PRESETS;
let tasks = JSON.parse(localStorage.getItem('smart_tasks_v3') || '[]');

// DOM要素
const dateSelect = document.getElementById('dateSelect');
const timeSelect = document.getElementById('timeSelect');
const presetSelect = document.getElementById('presetSelect');
const newPresetInput = document.getElementById('newPresetInput');
const newPresetImportant = document.getElementById('newPresetImportant');
const presetTagsArea = document.getElementById('presetTagsArea');

// 日付を YYYY-MM-DD 形式でセットする関数
function setDateOffset(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  dateSelect.value = `${yyyy}-${mm}-${dd}`;
}

// 初期化処理
function init() {
  setDateOffset(0); // 初期値は今日

  // 00:00 〜 23:30 まで30分刻みで時間プルダウンを生成
  for (let h = 0; h < 24; h++) {
    for (let m of [0, 30]) {
      const hhStr = String(h).padStart(2, '0');
      const mmStr = String(m).padStart(2, '0');
      const timeStr = `${hhStr}:${mmStr}`;
      const option = document.createElement('option');
      option.value = timeStr;
      option.textContent = timeStr;
      timeSelect.appendChild(option);
    }
  }

  renderPresets();
  renderTimeline();
}

// プリセット（予定選択肢）の描画
function renderPresets() {
  presetSelect.innerHTML = '';
  presetTagsArea.innerHTML = '';

  presets.forEach(p => {
    // プルダウンに追加
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.isImportant ? `★ ${p.title}（重要）` : p.title;
    presetSelect.appendChild(opt);

    // 下部の管理タグに追加
    const tag = document.createElement('span');
    tag.className = 'preset-tag' + (p.isImportant ? ' important' : '');
    tag.innerHTML = `${p.title}`;

    const delSpan = document.createElement('span');
    delSpan.className = 'tag-del';
    delSpan.textContent = '×';
    delSpan.title = '選択肢から削除';
    delSpan.addEventListener('click', () => deletePreset(p.id));

    tag.appendChild(delSpan);
    presetTagsArea.appendChild(tag);
  });
}

// 新しい選択肢（プリセット）を登録
document.getElementById('addPresetBtn').addEventListener('click', () => {
  const title = newPresetInput.value.trim();
  if (!title) {
    alert('新しい予定名を入力してください');
    return;
  }
  const newPreset = {
    id: Date.now(),
    title: title,
    isImportant: newPresetImportant.checked
  };
  presets.push(newPreset);
  localStorage.setItem('smart_presets', JSON.stringify(presets));

  newPresetInput.value = '';
  newPresetImportant.checked = false;
  renderPresets();
  presetSelect.value = newPreset.id; // 追加した選択肢をすぐ選択状態にする
});

function deletePreset(id) {
  if (presets.length <= 1) {
    alert('選択肢は最低1つ残す必要があります');
    return;
  }
  presets = presets.filter(p => p.id !== id);
  localStorage.setItem('smart_presets', JSON.stringify(presets));
  renderPresets();
}

// 今日・明日ボタン
document.getElementById('todayBtn').addEventListener('click', () => setDateOffset(0));
document.getElementById('tomorrowBtn').addEventListener('click', () => setDateOffset(1));

// スケジュール追加ボタン
document.getElementById('addBtn').addEventListener('click', () => {
  const dateVal = dateSelect.value;
  const timeVal = timeSelect.value;
  const selectedPresetId = Number(presetSelect.value);
  const selectedPreset = presets.find(p => p.id === selectedPresetId);

  if (!dateVal || !selectedPreset) {
    alert('日付と予定を選択してください');
    return;
  }

  const [year, month, day] = dateVal.split('-').map(Number);
  let hour = 23;
  let minute = 59;
  let hasTime = false;

  if (timeVal !== 'all-day') {
    const [h, m] = timeVal.split(':').map(Number);
    hour = h;
    minute = m;
    hasTime = true;
  }

  const targetDate = new Date(year, month - 1, day, hour, minute, 0);

  tasks.push({
    id: Date.now() + Math.random(),
    timestamp: targetDate.getTime(),
    hasTime: hasTime,
    title: selectedPreset.title,
    isImportant: selectedPreset.isImportant
  });

  tasks.sort((a, b) => a.timestamp - b.timestamp);
  saveAndRender();
});

// 全消去ボタン
document.getElementById('clearBtn').addEventListener('click', () => {
  if (confirm('登録されているスケジュールをすべて削除しますか？')) {
    tasks = [];
    saveAndRender();
  }
});

function formatRemain(ms) {
  if (ms <= 0) return '時間経過';
  const totalMin = Math.floor(ms / 60000);
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `あと ${days}日 ${hours}時間 ${mins}分`;
  if (hours > 0) return `あと ${hours}時間 ${mins}分`;
  return `あと ${mins}分！`;
}

function renderTimeline() {
  const now = Date.now();
  const timeline = document.getElementById('timelineArea');
  timeline.innerHTML = '';

  const upcoming = tasks.filter(t => t.timestamp > now);
  const nextTask = upcoming[0];
  const urgentTask = upcoming.find(t => t.isImportant);

  // 最優先フォーカス更新
  const nextTitleEl = document.getElementById('nextTaskTitle');
  const nextRemainEl = document.getElementById('nextTaskRemain');
  if (nextTask) {
    const d = new Date(nextTask.timestamp);
    const dateStr = `${d.getMonth() + 1}/${d.getDate()} ${nextTask.hasTime ? d.toTimeString().slice(0, 5) : '(終日)'}`;
    nextTitleEl.textContent = `${dateStr} ${nextTask.title}`;
    nextRemainEl.textContent = formatRemain(nextTask.timestamp - now);
  } else {
    nextTitleEl.textContent = '現在予定されているタスクはありません';
    nextRemainEl.textContent = '';
  }

  // 重要締め切りアラート更新
  const urgentEl = document.getElementById('urgentDeadlineArea');
  if (urgentTask && urgentTask.id !== nextTask?.id) {
    const d = new Date(urgentTask.timestamp);
    const dateStr = `${d.getMonth() + 1}/${d.getDate()} ${urgentTask.hasTime ? d.toTimeString().slice(0, 5) : ''}`;
    urgentEl.innerHTML = `
      <div class="urgent-box">
        <div class="urgent-label">⚠️ 迫りくる重要タスク</div>
        <div class="urgent-title">${dateStr} ${urgentTask.title}（${formatRemain(urgentTask.timestamp - now)}）</div>
      </div>`;
  } else {
    urgentEl.innerHTML = '';
  }

  // 日付別グループ表示
  let currentGroup = '';
  tasks.forEach(task => {
    const d = new Date(task.timestamp);
    const week = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];
    const groupLabel = `${d.getMonth() + 1}/${d.getDate()} (${week})`;

    if (groupLabel !== currentGroup) {
      currentGroup = groupLabel;
      const header = document.createElement('div');
      header.className = 'date-header';
      header.textContent = groupLabel;
      timeline.appendChild(header);
    }

    const item = document.createElement('div');
    item.className = 'task-item' + (task.timestamp <= now ? ' past' : '');
    const timeStr = task.hasTime ? d.toTimeString().slice(0, 5) : '終日';
    const badge = task.isImportant ? '<span class="badge-important">重要</span>' : '';

    const textDiv = document.createElement('div');
    textDiv.innerHTML = `<strong>${timeStr}</strong> ${task.title}${badge}`;

    const delBtn = document.createElement('button');
    delBtn.className = 'del-btn';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', () => deleteTask(task.id));

    item.appendChild(textDiv);
    item.appendChild(delBtn);
    timeline.appendChild(item);
  });
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveAndRender();
}

function saveAndRender() {
  localStorage.setItem('smart_tasks_v3', JSON.stringify(tasks));
  renderTimeline();
}

init();
setInterval(renderTimeline, 10000);