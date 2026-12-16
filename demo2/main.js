// デフォルトの準備タスク選択肢（プリセット）
const DEFAULT_STEP_PRESETS = [
  { id: 1, name: 'シャワーを浴びる', mins: 15 },
  { id: 2, name: '朝ごはんを食べる', mins: 15 },
  { id: 3, name: '着替え・身支度', mins: 10 },
  { id: 4, name: 'メイク・ヘアセット', mins: 20 },
  { id: 5, name: '持ち物・課題チェック', mins: 5 },
  { id: 6, name: '駅までの移動', mins: 15 }
];

let stepPresets = JSON.parse(localStorage.getItem('reverse_presets')) || DEFAULT_STEP_PRESETS;
let steps = JSON.parse(localStorage.getItem('reverse_steps')) || [
  { id: 101, name: 'シャワーを浴びる', mins: 15 },
  { id: 102, name: '朝ごはんを食べる', mins: 15 },
  { id: 103, name: '着替え・身支度', mins: 10 }
];

// ドラッグ中の要素インデックスを保持
let draggedIndex = null;

// DOM要素
const deadlineInput = document.getElementById('deadlineInput');
const presetTaskSelect = document.getElementById('presetTaskSelect');
const newPresetName = document.getElementById('newPresetName');
const newPresetMins = document.getElementById('newPresetMins');
const presetTagsArea = document.getElementById('presetTagsArea');

// 保存された目標時刻があれば復元
const savedDeadline = localStorage.getItem('reverse_deadline');
if (savedDeadline) {
  deadlineInput.value = savedDeadline;
}

deadlineInput.addEventListener('change', () => {
  localStorage.setItem('reverse_deadline', deadlineInput.value);
  calculate();
});

// プリセット（選択肢）の描画
function renderStepPresets() {
  presetTaskSelect.innerHTML = '';
  presetTagsArea.innerHTML = '';

  stepPresets.forEach(p => {
    // プルダウンに追加
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.name}（${p.mins}分）`;
    presetTaskSelect.appendChild(opt);

    // 下部の管理タグに追加
    const tag = document.createElement('span');
    tag.className = 'preset-tag';
    tag.textContent = `${p.name} (${p.mins}分)`;

    const delSpan = document.createElement('span');
    delSpan.className = 'tag-del';
    delSpan.textContent = '×';
    delSpan.title = '選択肢から削除';
    delSpan.addEventListener('click', () => deleteStepPreset(p.id));

    tag.appendChild(delSpan);
    presetTagsArea.appendChild(tag);
  });
}

// プルダウンから準備タスクを追加
document.getElementById('addSelectedStepBtn').addEventListener('click', () => {
  const selectedId = Number(presetTaskSelect.value);
  const preset = stepPresets.find(p => p.id === selectedId);
  if (!preset) return;

  steps.push({
    id: Date.now() + Math.random(),
    name: preset.name,
    mins: preset.mins
  });
  saveStepsAndCalculate();
});

// 新しい選択肢（プリセット）を登録
document.getElementById('addPresetBtn').addEventListener('click', () => {
  const name = newPresetName.value.trim();
  const mins = parseInt(newPresetMins.value, 10);

  if (!name || isNaN(mins) || mins <= 0) {
    alert('タスク名と正しい分数（1以上）を入力してください');
    return;
  }

  const newPreset = {
    id: Date.now(),
    name: name,
    mins: mins
  };

  stepPresets.push(newPreset);
  localStorage.setItem('reverse_presets', JSON.stringify(stepPresets));

  newPresetName.value = '';
  renderStepPresets();
  presetTaskSelect.value = newPreset.id;
});

function deleteStepPreset(id) {
  if (stepPresets.length <= 1) {
    alert('選択肢は最低1つ残す必要があります');
    return;
  }
  stepPresets = stepPresets.filter(p => p.id !== id);
  localStorage.setItem('reverse_presets', JSON.stringify(stepPresets));
  renderStepPresets();
}

function removeStep(id) {
  steps = steps.filter(s => s.id !== id);
  saveStepsAndCalculate();
}

// 配列の要素を移動するヘルパー（ドラッグ＆ドロップ・上下ボタン共通）
function moveStep(fromIndex, toIndex) {
  if (toIndex < 0 || toIndex >= steps.length || fromIndex === toIndex) return;
  const [movedItem] = steps.splice(fromIndex, 1);
  steps.splice(toIndex, 0, movedItem);
  saveStepsAndCalculate();
}

function saveStepsAndCalculate() {
  localStorage.setItem('reverse_steps', JSON.stringify(steps));
  calculate();
}

function formatHM(date) {
  return date.toTimeString().slice(0, 5);
}

function calculate() {
  const deadlineVal = deadlineInput.value;
  if (!deadlineVal) return;

  const now = new Date();
  document.getElementById('clockDisplay').textContent = `現在時刻 ${now.toTimeString().slice(0, 8)}`;

  const [dh, dm] = deadlineVal.split(':').map(Number);
  let endTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), dh, dm, 0);

  if (endTime.getTime() < now.getTime() - 60000) {
    endTime.setDate(endTime.getDate() + 1);
  }

  // 後ろのタスクから順に開始時刻を逆算
  let cursor = new Date(endTime.getTime());
  const computed = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const stepEnd = new Date(cursor.getTime());
    const stepStart = new Date(cursor.getTime() - steps[i].mins * 60000);
    computed.unshift({ ...steps[i], start: stepStart, end: stepEnd });
    cursor = stepStart;
  }

  const listEl = document.getElementById('scheduleList');
  listEl.innerHTML = '';

  let currentStatus = '';
  let subStatus = '';

  if (computed.length > 0) {
    const firstStart = computed[0].start;
    if (now < firstStart) {
      const freeMins = Math.ceil((firstStart - now) / 60000);
      currentStatus = `☕ まだ自由時間です（あと ${freeMins}分 余裕あり）`;
      subStatus = `${formatHM(firstStart)} から「${computed[0].name}」を開始してください`;
    } else if (now >= endTime) {
      currentStatus = '🚨 目標時刻を過ぎています！';
    }
  }

  computed.forEach((item, index) => {
    const isNow = now >= item.start && now < item.end;
    const isDone = now >= item.end;

    if (isNow) {
      const leftMins = Math.ceil((item.end - now) / 60000);
      currentStatus = `🔥 今すぐ「${item.name}」を進めてください！`;
      subStatus = `この作業の残り時間：あと ${leftMins}分（${formatHM(item.end)} までに完了）`;
    }

    const div = document.createElement('div');
    div.className = 'step-item' + (isNow ? ' active' : '') + (isDone ? ' done' : '');
    div.draggable = true; // ドラッグ可能に設定

    // --- ドラッグ＆ドロップイベント ---
    div.addEventListener('dragstart', (e) => {
      draggedIndex = index;
      div.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    div.addEventListener('dragend', () => {
      div.classList.remove('dragging');
      document.querySelectorAll('.step-item').forEach(el => el.classList.remove('drag-over'));
    });

    div.addEventListener('dragover', (e) => {
      e.preventDefault(); // ドロップを許可するために必須
      if (draggedIndex !== index) {
        div.classList.add('drag-over');
      }
    });

    div.addEventListener('dragleave', () => {
      div.classList.remove('drag-over');
    });

    div.addEventListener('drop', (e) => {
      e.preventDefault();
      div.classList.remove('drag-over');
      if (draggedIndex !== null && draggedIndex !== index) {
        moveStep(draggedIndex, index);
      }
      draggedIndex = null;
    });

    // 左側：ドラッグハンドル ＋ 時間 ＋ タスク名
    const leftDiv = document.createElement('div');
    leftDiv.className = 'step-left';
    leftDiv.innerHTML = `
      <span class="drag-handle" title="ドラッグして移動">⋮⋮</span>
      <div>
        <span class="step-time">${formatHM(item.start)} 〜 ${formatHM(item.end)}</span>
        <span class="step-name">${item.name} (${item.mins}分)</span>
      </div>
    `;

    // 右側：上下入れ替えボタン ＋ 削除ボタン
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'step-actions';

    const upBtn = document.createElement('button');
    upBtn.className = 'order-btn';
    upBtn.textContent = '↑';
    upBtn.title = '1つ上へ';
    upBtn.addEventListener('click', () => moveStep(index, index - 1));

    const downBtn = document.createElement('button');
    downBtn.className = 'order-btn';
    downBtn.textContent = '↓';
    downBtn.title = '1つ下へ';
    downBtn.addEventListener('click', () => moveStep(index, index + 1));

    const delBtn = document.createElement('button');
    delBtn.className = 'del-btn';
    delBtn.textContent = '✕';
    delBtn.title = '削除';
    delBtn.addEventListener('click', () => removeStep(item.id));

    actionsDiv.appendChild(upBtn);
    actionsDiv.appendChild(downBtn);
    actionsDiv.appendChild(delBtn);

    div.appendChild(leftDiv);
    div.appendChild(actionsDiv);
    listEl.appendChild(div);
  });

  // ゴール行（ドラッグ対象外）
  const goalDiv = document.createElement('div');
  goalDiv.className = 'step-item goal';
  goalDiv.innerHTML = `<div><span class="step-time">${formatHM(endTime)}</span> 🏁 <strong>出発・締切ゴール</strong></div>`;
  listEl.appendChild(goalDiv);

  document.getElementById('actionDisplay').textContent = currentStatus || '準備タスクを追加してください';
  document.getElementById('subDisplay').textContent = subStatus;
}

renderStepPresets();
setInterval(calculate, 1000);
calculate();