// 成功畢業島主程式：資料載入、介面互動、點擊房子／清單傳送小明到門口、搜尋、主題與 WebGL 降級
import { IslandWorld } from './world.js';

const STORAGE = {
  theme: 'tw-pu-ai-theme-mode',
  read: 'tw-pu-ai-read-buildings',
  visited: 'tw-pu-ai-intro-seen',
};

const state = {
  content: null,
  world: null,
  readSet: new Set(),
  focusedIslandId: null,
  activeBuildingId: null,
  activeSemester: 'fall',
  searchQuery: '',
  themeChoice: 'auto',
  timeMode: 'auto',
  lastClockText: '',
};

const els = {
  sceneWrap: document.getElementById('scene-wrap'),
  canvasHost: document.getElementById('canvas-host'),
  islandLabels: document.getElementById('island-labels'),
  buildingLabels: document.getElementById('building-labels'),
  speechBubble: document.getElementById('speech-bubble'),
  bubbleName: document.getElementById('bubble-name'),
  bubbleSub: document.getElementById('bubble-sub'),
  bubbleText: document.getElementById('bubble-text'),
  bubbleNext: document.getElementById('bubble-next'),
  bubbleClose: document.getElementById('bubble-close'),

  siteTitle: document.getElementById('site-title'),
  siteTagline: document.getElementById('site-tagline'),
  clockDisplay: document.getElementById('clock-display'),
  progressDisplay: document.getElementById('progress-display'),

  btnList: document.getElementById('btn-list'),
  btnOverview: document.getElementById('btn-overview'),
  btnWalk: document.getElementById('btn-walk'),
  btnSettings: document.getElementById('btn-settings'),
  btnHelp: document.getElementById('btn-help'),
  btnReplayIntro: document.getElementById('btn-replay-intro'),

  settingsPopover: document.getElementById('settings-popover'),
  settingsClose: document.getElementById('settings-close'),
  toggleReducedMotion: document.getElementById('toggle-reduced-motion'),
  toggleLowQuality: document.getElementById('toggle-low-quality'),

  walkHud: document.getElementById('walk-hud'),
  walkTip: document.getElementById('walk-tip'),
  btnWalkView: document.getElementById('btn-walk-view'),
  btnWalkExit: document.getElementById('btn-walk-exit'),

  listDrawer: document.getElementById('list-drawer'),
  listClose: document.getElementById('list-close'),
  listContent: document.getElementById('list-content'),
  searchInput: document.getElementById('search-input'),
  btnClearProgress: document.getElementById('btn-clear-progress'),

  contentDrawer: document.getElementById('content-drawer'),
  panelClose: document.getElementById('panel-close'),
  panelBadge: document.getElementById('panel-badge'),
  panelTitle: document.getElementById('panel-title'),
  panelBody: document.getElementById('panel-body'),

  helpModal: document.getElementById('help-modal'),
  helpClose: document.getElementById('help-close'),
  helpStart: document.getElementById('help-start'),
  mascotWelcome: document.getElementById('mascot-welcome'),

  lightbox: document.getElementById('lightbox'),
  lightboxImg: document.getElementById('lightbox-img'),
  lightboxClose: document.getElementById('lightbox-close'),

  fallbackView: document.getElementById('fallback-view'),
  fallbackContent: document.getElementById('fallback-content'),
};

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function loadStorage() {
  try {
    const savedRead = JSON.parse(localStorage.getItem(STORAGE.read) || '[]');
    if (Array.isArray(savedRead)) state.readSet = new Set(savedRead);
    const savedTheme = localStorage.getItem(STORAGE.theme);
    if (savedTheme && ['auto', 'sunset', 'sand', 'dusk'].includes(savedTheme)) {
      state.themeChoice = savedTheme;
    }
  } catch {
    // 忽略隱私模式 storage 錯誤
  }
}

function saveReadProgress() {
  try {
    localStorage.setItem(STORAGE.read, JSON.stringify([...state.readSet]));
  } catch {
    // ignore
  }
  updateProgressHUD();
  renderLocationList();
}

function getAllBuildings() {
  const out = [];
  for (const isl of state.content.islands) {
    for (const b of isl.buildings) out.push({ island: isl, building: b });
  }
  return out;
}

function updateProgressHUD() {
  const all = getAllBuildings();
  els.progressDisplay.textContent = `已探索 ${state.readSet.size} / ${all.length} 棟`;
}

function checkWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

function formatHour(h) {
  const hh = Math.floor(((h % 24) + 24) % 24);
  const mm = Math.floor((h - Math.floor(h)) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function phaseMeta(phase) {
  if (phase === 'day') return { icon: '☀️', label: '白天' };
  if (phase === 'dusk') return { icon: '🌇', label: '黃昏' };
  return { icon: '🌙', label: '夜晚' };
}

// ========= 浮動 3D 標籤渲染 =========
const islandTagEls = new Map();
const buildingTagEls = new Map();

function ensureIslandTag(item) {
  let btn = islandTagEls.get(item.id);
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `island-tag${item.isCenter ? ' is-center' : ''}`;
    btn.dataset.islandId = item.id;
    btn.addEventListener('click', () => selectIsland(item.id));
    els.islandLabels.appendChild(btn);
    islandTagEls.set(item.id, btn);
  }
  const isl = state.content.islands.find((x) => x.id === item.id);
  const total = isl ? isl.buildings.length : 0;
  const done = isl ? isl.buildings.filter((b) => state.readSet.has(b.id)).length : 0;
  const numLabel = item.isCenter ? '總覽' : String(item.order);
  const progText = done === total && total > 0 ? '✓' : `${done}/${total}`;
  const html = `<span class="tag-num">${numLabel}</span><span>${escHtml(item.name)}</span><span class="tag-prog${done === total && total > 0 ? ' done' : ''}">${progText}</span>`;
  if (btn.dataset.lastHtml !== html) {
    btn.innerHTML = html;
    btn.dataset.lastHtml = html;
  }
  return btn;
}

function updateOverlays(islandLabels, bubblePos) {
  for (const item of islandLabels) {
    const btn = ensureIslandTag(item);
    if (!item.visible) {
      btn.style.display = 'none';
    } else {
      btn.style.display = 'inline-flex';
      btn.style.left = `${item.x.toFixed(1)}px`;
      btn.style.top = `${item.y.toFixed(1)}px`;
    }
  }

  // 當鎖定某座島時，顯示該島各棟小屋的浮動標籤方便點擊
  const targetIsland = state.focusedIslandId;
  const activeBLabels = targetIsland && state.world ? state.world.getBuildingLabelsForIsland(targetIsland) : [];
  const visibleIds = new Set(activeBLabels.map((b) => b.id));
  for (const [id, el] of buildingTagEls.entries()) {
    if (!visibleIds.has(id)) el.style.display = 'none';
  }
  for (const b of activeBLabels) {
    let el = buildingTagEls.get(b.id);
    if (!el) {
      el = document.createElement('button');
      el.type = 'button';
      el.className = 'building-tag';
      el.addEventListener('click', () => selectBuilding(b.id));
      els.buildingLabels.appendChild(el);
      buildingTagEls.set(b.id, el);
    }
    el.textContent = `🏠 ${b.label}`;
    el.style.display = 'inline-block';
    el.style.left = `${b.x.toFixed(1)}px`;
    el.style.top = `${b.y.toFixed(1)}px`;
  }

  // 更新對話泡泡跟隨螢幕位置
  if (!els.speechBubble.hidden && bubblePos && bubblePos.visible) {
    const pad = 160;
    const cx = Math.max(pad, Math.min(window.innerWidth - pad, bubblePos.x));
    const cy = Math.max(120, Math.min(window.innerHeight - 40, bubblePos.y));
    els.speechBubble.style.left = `${cx}px`;
    els.speechBubble.style.top = `${cy}px`;
  }
}

// ========= 居民／動物一句話問候泡泡 =========
function showBubble(payload) {
  els.bubbleName.textContent = payload.name;
  els.bubbleSub.textContent = payload.sub;
  els.bubbleText.textContent = payload.text;
  els.bubbleNext.hidden = !payload.canNext;
  els.speechBubble.hidden = false;
  document.body.classList.add('bubble-open');
}

function closeBubble() {
  els.speechBubble.hidden = true;
  document.body.classList.remove('bubble-open');
  state.world?.clearBubbleEntity();
}

// ========= 選取島嶼與建築（點擊即傳送小明到門口旁 + 上帝視角飛近 + 開啟面板） =========
function selectIsland(islandId) {
  const isl = state.content.islands.find((x) => x.id === islandId);
  if (!isl) return;
  closeBubble();
  els.settingsPopover.hidden = true;
  state.focusedIslandId = islandId;
  const firstB = isl.buildings[0];
  if (firstB) {
    selectBuilding(firstB.id);
    return;
  }
  state.world?.focusIsland(islandId, () => openIslandOverview(isl));
}

function selectBuilding(buildingId, fromList = false) {
  const entry = getAllBuildings().find((x) => x.building.id === buildingId);
  if (!entry) return;
  closeBubble();
  els.settingsPopover.hidden = true;
  if (fromList && window.innerWidth < 960) {
    els.listDrawer.hidden = true;
    els.btnList.setAttribute('aria-expanded', 'false');
  }

  state.focusedIslandId = entry.island.id;
  state.activeBuildingId = buildingId;
  state.activeSemester = pickDefaultSemester(entry.building);
  state.readSet.add(buildingId);
  saveReadProgress();

  const panelWasOpen = !els.contentDrawer.hidden;
  if (state.world) {
    if (panelWasOpen) {
      // 同面板內切換分棟或清單點選時，即時更新內容並傳送小明＋運鏡
      renderBuildingPanel(entry.island, entry.building);
      state.world.teleportHeroAndFocusBuilding(buildingId, null);
    } else {
      // 首次點島／點屋：先上帝視角飛近並傳送小明到門口，運鏡結束後打開內容面板
      state.world.teleportHeroAndFocusBuilding(buildingId, () => {
        renderBuildingPanel(entry.island, entry.building);
        els.contentDrawer.hidden = false;
      });
    }
  } else {
    renderBuildingPanel(entry.island, entry.building);
    els.contentDrawer.hidden = false;
  }
}

function pickDefaultSemester(building) {
  if (building.kind !== 'semester') return 'fall';
  const fallLen = (building.semesters?.fall || []).length;
  const springLen = (building.semesters?.spring || []).length;
  if (fallLen === 0 && springLen > 0) return 'spring';
  return 'fall';
}

function closeContentPanel(returnOverview = true) {
  if (els.contentDrawer.hidden) return;
  els.contentDrawer.hidden = true;
  state.activeBuildingId = null;
  if (returnOverview && state.world && !state.world.walkMode) {
    state.focusedIslandId = null;
    state.world.focusOverview();
  }
}

// ========= 面板內容渲染（含上下學期切換、「這學期沒有相關課程」、新舊通識比較、人文素養、課程架構圖） =========
function renderBuildingPanel(island, building) {
  els.panelBadge.textContent = `${island.badge}・${island.name}`;
  els.panelTitle.textContent = building.name;

  const switcherHtml = `
    <div class="house-switcher" role="tablist" aria-label="${escHtml(island.name)}各棟建築">
      ${island.buildings
        .map(
          (b) => `
          <button type="button" class="house-tab${b.id === building.id ? ' active' : ''}" data-switch-building="${escHtml(b.id)}" role="tab" aria-selected="${b.id === building.id}">
            🏠 ${escHtml(b.shortLabel || b.name)} ${state.readSet.has(b.id) ? '✓' : ''}
          </button>`
        )
        .join('')}
    </div>
  `;

  let innerHtml = `
    <p class="panel-lead">${escHtml(building.summary || island.intro)}</p>
    <div class="goal-box"><strong>🎯 學習目標：</strong>${escHtml(island.learningGoal)}</div>
    ${switcherHtml}
  `;

  if (building.kind === 'overview') {
    innerHtml += renderOverviewBuilding(building);
  } else if (building.kind === 'semester') {
    innerHtml += renderSemesterBuilding(building);
  } else if (building.kind === 'ge-compare') {
    innerHtml += renderGeCompareBuilding(building);
  } else if (building.kind === 'ge-detail') {
    innerHtml += renderGeDetailBuilding(building);
  } else if (building.kind === 'hu-rules') {
    innerHtml += renderHuRulesBuilding(building);
  } else if (building.kind === 'hu-items') {
    innerHtml += renderHuItemsBuilding(building);
  }

  // 底部：小明教授提示 + 已讀打勾切換
  const isRead = state.readSet.has(building.id);
  innerHtml += `
    <div class="read-action-bar">
      <span style="font-size:12.5px;color:var(--muted);">👨‍🏫 小明已在「${escHtml(building.shortLabel || building.name)}」門口旁</span>
      <button type="button" id="btn-toggle-read" class="read-toggle-btn${isRead ? ' is-read' : ''}">
        ${isRead ? '✓ 已讀完這棟' : '標記為已讀'}
      </button>
    </div>
  `;

  els.panelBody.innerHTML = innerHtml;
  els.panelBody.scrollTop = 0;

  // 綁定同島分棟切換
  els.panelBody.querySelectorAll('[data-switch-building]').forEach((btn) => {
    btn.addEventListener('click', () => selectBuilding(btn.dataset.switchBuilding));
  });

  // 綁定上下學期分頁
  els.panelBody.querySelectorAll('[data-sem]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeSemester = btn.dataset.sem;
      renderBuildingPanel(island, building);
    });
  });

  // 綁定課程架構圖點擊放大
  const chartBtn = els.panelBody.querySelector('#btn-open-chart');
  if (chartBtn) {
    chartBtn.addEventListener('click', () => {
      els.lightboxImg.src = building.curriculumMapImage;
      els.lightbox.hidden = false;
    });
  }

  // 綁定已讀切換
  const readBtn = els.panelBody.querySelector('#btn-toggle-read');
  if (readBtn) {
    readBtn.addEventListener('click', () => {
      if (state.readSet.has(building.id)) state.readSet.delete(building.id);
      else state.readSet.add(building.id);
      saveReadProgress();
      renderBuildingPanel(island, building);
    });
  }
}

function renderOverviewBuilding(b) {
  const deptHtml = b.deptGoals
    .map((g) => `<div class="course-card"><h3>${escHtml(g.title)}</h3><p>${escHtml(g.desc)}</p></div>`)
    .join('');
  const genHtml = `<ul class="course-bullets">${b.genGoals.map((g) => `<li>${escHtml(g)}</li>`).join('')}</ul>`;
  const mapGroups = b.curriculumGroups
    .map(
      (grp) => `
      <div class="course-card">
        <h3>${escHtml(grp.category)}</h3>
        <div class="pill-list">${grp.items.map((it) => `<span class="course-pill">${escHtml(it)}</span>`).join('')}</div>
      </div>`
    )
    .join('');

  return `
    <h3 class="section-heading">🏫 行銷與數位經營管理學系教育目標</h3>
    ${deptHtml}
    <h3 class="section-heading">🌱 共同暨通識課程教育目標</h3>
    <div class="course-card">${genHtml}</div>
    <h3 class="section-heading">📊 四年課程架構圖（含三大選修學程）</h3>
    <button type="button" id="btn-open-chart" class="chart-thumb-btn" aria-label="點擊放大檢視課程架構圖">
      <img src="./${escHtml(b.curriculumMapImage)}" alt="靜宜大學行銷與數位經營管理學系課程架構圖">
      <span class="chart-caption">🔍 點擊圖片放大檢視完整課程架構圖</span>
    </button>
    ${mapGroups}
  `;
}

function renderSemesterBuilding(b) {
  const fallLabel = b.semesterLabels?.fall || '上學期';
  const springLabel = b.semesterLabels?.spring || '下學期';
  const fallList = b.semesters?.fall || [];
  const springList = b.semesters?.spring || [];
  const currentList = state.activeSemester === 'fall' ? fallList : springList;

  const tabsHtml = `
    <div class="semester-tabs" role="tablist" aria-label="上學期與下學期切換">
      <button type="button" class="sem-tab${state.activeSemester === 'fall' ? ' active' : ''}" data-sem="fall" role="tab" aria-selected="${state.activeSemester === 'fall'}">
        ${escHtml(fallLabel)}（${fallList.length}）
      </button>
      <button type="button" class="sem-tab${state.activeSemester === 'spring' ? ' active' : ''}" data-sem="spring" role="tab" aria-selected="${state.activeSemester === 'spring'}">
        ${escHtml(springLabel)}（${springList.length}）
      </button>
    </div>
  `;

  if (currentList.length === 0) {
    return `${tabsHtml}<div class="empty-semester">❄️ 這學期沒有相關課程</div>`;
  }

  const cardsHtml = currentList
    .map(
      (c) => `
      <article class="course-card">
        <div class="course-card-head">
          <h3>${escHtml(c.name)}</h3>
          <span class="course-tag">${escHtml(c.tag)}</span>
        </div>
        <p>${escHtml(c.intro)}</p>
        ${
          c.design?.length
            ? `<strong style="font-size:12.5px;">📌 課程重點與規劃：</strong><ul class="course-bullets">${c.design.map((d) => `<li>${escHtml(d)}</li>`).join('')}</ul>`
            : ''
        }
      </article>`
    )
    .join('');

  return tabsHtml + cardsHtml;
}

function renderGeCompareBuilding(b) {
  const compRows = b.comparisonRows
    .map(
      (r) => `
      <tr>
        <th>${escHtml(r.item)}</th>
        <td>${escHtml(r.newRule)}</td>
        <td>${escHtml(r.oldRule)}</td>
      </tr>`
    )
    .join('');

  const mapRows = b.mappingRows
    .map(
      (r) => `
      <tr>
        <td><strong>${escHtml(r.newDim)}</strong></td>
        <td>${escHtml(r.oldDim)}</td>
        <td>${escHtml(r.note)}</td>
      </tr>`
    )
    .join('');

  return `
    <h3 class="section-heading">⚖️ 115 新制 vs. 110–114 舊制總比較</h3>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>項目</th><th>115 學年度起（新制）</th><th>110–114 學年度（舊制）</th></tr></thead>
        <tbody>${compRows}</tbody>
      </table>
    </div>
    <h3 class="section-heading">🔄 舊制學生修習新制課程抵認對照</h3>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>115 新制向度</th><th>認定舊制向度</th><th>說明</th></tr></thead>
        <tbody>${mapRows}</tbody>
      </table>
    </div>
    <div class="course-card">
      <h3>📝 課程更名重要提醒</h3>
      <p>${escHtml(b.renameNote)}</p>
    </div>
  `;
}

function renderGeDetailBuilding(b) {
  return b.sections
    .map(
      (sec) => `
      <h3 class="section-heading">📚 ${escHtml(sec.group)}</h3>
      ${sec.items
        .map(
          (it) => `
          <article class="course-card">
            <div class="course-card-head">
              <h3>${escHtml(it.name)}</h3>
              <span class="course-tag">${escHtml(it.tag)}</span>
            </div>
            <p>${escHtml(it.desc)}</p>
          </article>`
        )
        .join('')}
    `
    )
    .join('');
}

function renderHuRulesBuilding(b) {
  const hl = b.highlights
    .map((h) => `<div class="course-card"><h3>${escHtml(h.label)}</h3><p>${escHtml(h.value)}</p></div>`)
    .join('');
  const rows = b.agencyList
    .map((a) => `<tr><td><strong>${escHtml(a.item)}</strong></td><td>${escHtml(a.unit)}</td></tr>`)
    .join('');
  return `
    <h3 class="section-heading">🎓 畢業門檻重點</h3>
    ${hl}
    <h3 class="section-heading">🏛️ 八大項次承辦單位一覽</h3>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>學習項次</th><th>負責單位</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderHuItemsBuilding(b) {
  return b.items
    .map(
      (it) => `
      <article class="course-card">
        <div class="course-card-head">
          <h3>${escHtml(it.name)}</h3>
          <span class="course-tag">${escHtml(it.unit)}</span>
        </div>
        <p>${escHtml(it.goal)}</p>
        <strong style="font-size:12.5px;">✅ 參加與認證方式：</strong>
        <ul class="course-bullets">${it.how.map((h) => `<li>${escHtml(h)}</li>`).join('')}</ul>
        ${
          it.links?.length
            ? `<div>${it.links.map((lk) => `<a class="ext-link" href="${escHtml(lk.url)}" target="_blank" rel="noopener noreferrer">🔗 ${escHtml(lk.label)} ↗</a>`).join('')}</div>`
            : ''
        }
      </article>`
    )
    .join('');
}

// ========= 地點清單與關鍵字搜尋 =========
function matchesQuery(text, q) {
  if (!q) return true;
  return String(text || '').toLowerCase().includes(q);
}

function buildingMatchesSearch(island, building, q) {
  if (!q) return true;
  const hay = [
    island.name,
    island.intro,
    building.name,
    building.summary,
    ...(building.semesters?.fall || []).map((c) => `${c.name} ${c.intro}`),
    ...(building.semesters?.spring || []).map((c) => `${c.name} ${c.intro}`),
    ...(building.sections || []).flatMap((s) => s.items.map((i) => `${i.name} ${i.desc}`)),
    ...(building.items || []).map((i) => `${i.name} ${i.goal} ${i.unit}`),
    ...(building.curriculumGroups || []).flatMap((g) => [g.category, ...g.items]),
  ].join(' ');
  return matchesQuery(hay, q);
}

function renderLocationList() {
  if (!state.content) return;
  const q = state.searchQuery.trim().toLowerCase();
  const blocks = [];

  for (const isl of state.content.islands) {
    const matchedBuildings = isl.buildings.filter((b) => buildingMatchesSearch(isl, b, q));
    if (q && matchedBuildings.length === 0 && !matchesQuery(isl.name + ' ' + isl.intro, q)) {
      continue;
    }
    const listBuildings = matchedBuildings.length ? matchedBuildings : isl.buildings;
    const prefix = isl.isCenter ? '⭐ 中央大島' : `島 ${isl.order}`;
    blocks.push(`
      <section class="island-list-card">
        <div class="island-list-top">
          <button type="button" class="island-list-title" data-pick-island="${escHtml(isl.id)}">${prefix}｜${escHtml(isl.name)}</button>
          <span class="course-tag">${escHtml(isl.landmark.name)}</span>
        </div>
        <p class="island-list-intro">${escHtml(isl.intro)}</p>
        <div class="building-grid">
          ${listBuildings
            .map((b) => {
              const read = state.readSet.has(b.id);
              return `
                <button type="button" class="building-pick-btn${read ? ' is-read' : ''}" data-pick-building="${escHtml(b.id)}">
                  <span>🏠 ${escHtml(b.shortLabel || b.name)}</span>
                  <span class="read-mark">${read ? '✓' : '→'}</span>
                </button>`;
            })
            .join('')}
        </div>
      </section>
    `);
  }

  // 清單尾端列出島上居民一句話問候（無 3D 時也可完整看到）
  if (!q) {
    const resItems = state.content.islands
      .flatMap((isl) =>
        (isl.residents || []).map(
          (r) => `<li><strong>${escHtml(r.name)}</strong>（${escHtml(isl.name)}・${escHtml(r.role)}）：「${escHtml(r.lines[0])}」</li>`
        )
      )
      .join('');
    blocks.push(`
      <section class="island-list-card">
        <div class="island-list-top">
          <strong style="font-size:14px;">🧑‍🤝‍🧑 島上居民親切問候</strong>
          <span class="demo-badge">示意</span>
        </div>
        <ul class="course-bullets" style="margin-top:4px;">${resItems}</ul>
      </section>
    `);
  }

  els.listContent.innerHTML = blocks.length
    ? blocks.join('')
    : '<div class="empty-semester">找不到符合關鍵字的島嶼或課程，試試看換個詞吧！</div>';

  els.listContent.querySelectorAll('[data-pick-island]').forEach((btn) => {
    btn.addEventListener('click', () => selectIsland(btn.dataset.pickIsland));
  });
  els.listContent.querySelectorAll('[data-pick-building]').forEach((btn) => {
    btn.addEventListener('click', () => selectBuilding(btn.dataset.pickBuilding, true));
  });
}

// ========= WebGL 失敗時的完整文字版 =========
function renderFallbackPage() {
  document.body.classList.add('fallback-active');
  els.sceneWrap.hidden = true;
  els.btnWalk.hidden = true;
  els.btnOverview.hidden = true;
  els.btnReplayIntro.hidden = true;
  els.fallbackView.hidden = false;

  const html = state.content.islands
    .map(
      (isl) => `
      <section class="island-list-card" style="margin-bottom:18px;">
        <h3 style="margin:0 0 6px;">${isl.isCenter ? '中央大島' : `第 ${isl.order} 島`}｜${escHtml(isl.name)}</h3>
        <p class="island-list-intro">${escHtml(isl.intro)}｜學習目標：${escHtml(isl.learningGoal)}</p>
        <div class="building-grid">
          ${isl.buildings
            .map(
              (b) => `<button type="button" class="building-pick-btn" data-fb-building="${escHtml(b.id)}">🏠 ${escHtml(b.name)} <span>閱讀 →</span></button>`
            )
            .join('')}
        </div>
      </section>`
    )
    .join('');

  els.fallbackContent.innerHTML = html;
  els.fallbackContent.querySelectorAll('[data-fb-building]').forEach((btn) => {
    btn.addEventListener('click', () => selectBuilding(btn.dataset.fbBuilding, true));
  });
}

// ========= 主題、日夜與漫遊綁定 =========
function applyThemeSelection(choice) {
  state.themeChoice = choice;
  try {
    localStorage.setItem(STORAGE.theme, choice);
  } catch {
    // ignore
  }
  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themeChoice === choice);
  });
  if (choice !== 'auto') {
    document.documentElement.setAttribute('data-theme', choice);
  }
  state.world?.setThemeMode(choice);
}

function applyTimeSelection(mode) {
  state.timeMode = mode;
  document.querySelectorAll('[data-time]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.time === mode);
  });
  state.world?.setTimeMode(mode);
}

function enterWalk() {
  if (!state.world) return;
  closeContentPanel(false);
  closeBubble();
  els.listDrawer.hidden = true;
  els.btnList.setAttribute('aria-expanded', 'false');
  els.settingsPopover.hidden = true;

  state.world.enterWalkMode(false);
  document.body.classList.add('walk-active');
  els.btnWalk.setAttribute('aria-pressed', 'true');
  els.walkHud.hidden = false;
  els.btnWalkView.textContent = '👁️ 切換第一人稱';
  els.walkTip.classList.remove('faded');
  clearTimeout(enterWalk._t);
  enterWalk._t = setTimeout(() => els.walkTip.classList.add('faded'), 5500);
}

function exitWalk() {
  if (!state.world) return;
  state.world.exitWalkMode();
  document.body.classList.remove('walk-active');
  els.btnWalk.setAttribute('aria-pressed', 'false');
  els.walkHud.hidden = true;
}

function bindUI() {
  els.btnList.addEventListener('click', () => {
    const nextOpen = els.listDrawer.hidden;
    els.listDrawer.hidden = !nextOpen;
    els.btnList.setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen) {
      els.settingsPopover.hidden = true;
      els.searchInput.focus();
    }
  });
  els.listClose.addEventListener('click', () => {
    els.listDrawer.hidden = true;
    els.btnList.setAttribute('aria-expanded', 'false');
  });

  els.panelClose.addEventListener('click', () => closeContentPanel(true));

  els.btnOverview.addEventListener('click', () => {
    closeBubble();
    closeContentPanel(false);
    exitWalk();
    state.focusedIslandId = null;
    state.world?.focusOverview();
  });

  els.btnWalk.addEventListener('click', () => {
    if (state.world?.walkMode) exitWalk();
    else enterWalk();
  });
  els.btnWalkExit.addEventListener('click', exitWalk);
  els.btnWalkView.addEventListener('click', () => {
    const isFP = state.world?.toggleWalkPerspective();
    els.btnWalkView.textContent = isFP ? '🧍 切換第三人稱' : '👁️ 切換第一人稱';
  });

  // 手機方向鍵按住持續移動
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir;
    const setDir = (val) => {
      if (state.world) state.world.dpad[dir] = val;
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      setDir(true);
    });
    btn.addEventListener('pointerup', () => setDir(false));
    btn.addEventListener('pointerleave', () => setDir(false));
    btn.addEventListener('pointercancel', () => setDir(false));
  });

  els.btnSettings.addEventListener('click', () => {
    const nextOpen = els.settingsPopover.hidden;
    els.settingsPopover.hidden = !nextOpen;
    els.btnSettings.setAttribute('aria-expanded', String(nextOpen));
  });
  els.settingsClose.addEventListener('click', () => {
    els.settingsPopover.hidden = true;
    els.btnSettings.setAttribute('aria-expanded', 'false');
  });

  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', () => applyThemeSelection(btn.dataset.themeChoice));
  });
  document.querySelectorAll('[data-time]').forEach((btn) => {
    btn.addEventListener('click', () => applyTimeSelection(btn.dataset.time));
  });

  els.toggleReducedMotion.addEventListener('change', () => {
    state.world?.setReducedMotion(els.toggleReducedMotion.checked);
  });
  els.toggleLowQuality.addEventListener('change', () => {
    state.world?.setQuality(els.toggleLowQuality.checked ? 'low' : 'high');
  });

  els.btnReplayIntro.addEventListener('click', () => {
    closeBubble();
    closeContentPanel(false);
    exitWalk();
    state.focusedIslandId = null;
    state.world?.playIntroCinema(false);
  });

  els.bubbleNext.addEventListener('click', () => state.world?.nextBubbleLine());
  els.bubbleClose.addEventListener('click', closeBubble);

  els.searchInput.addEventListener('input', () => {
    state.searchQuery = els.searchInput.value;
    renderLocationList();
  });

  els.btnClearProgress.addEventListener('click', () => {
    state.readSet.clear();
    saveReadProgress();
  });

  const closeHelp = () => {
    els.helpModal.hidden = true;
  };
  els.btnHelp.addEventListener('click', () => {
    els.helpModal.hidden = false;
  });
  els.helpClose.addEventListener('click', closeHelp);
  els.helpStart.addEventListener('click', closeHelp);
  els.helpModal.addEventListener('click', (e) => {
    if (e.target === els.helpModal) closeHelp();
  });

  els.lightboxClose.addEventListener('click', () => {
    els.lightbox.hidden = true;
  });
  els.lightbox.addEventListener('click', (e) => {
    if (e.target === els.lightbox) els.lightbox.hidden = true;
  });

  // 全域 Esc 快捷鍵
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!els.lightbox.hidden) {
      els.lightbox.hidden = true;
      return;
    }
    if (!els.helpModal.hidden) {
      els.helpModal.hidden = true;
      return;
    }
    if (!els.speechBubble.hidden) {
      closeBubble();
      return;
    }
    if (!els.settingsPopover.hidden) {
      els.settingsPopover.hidden = true;
      els.btnSettings.setAttribute('aria-expanded', 'false');
      return;
    }
    if (!els.contentDrawer.hidden) {
      closeContentPanel(true);
      return;
    }
    if (!els.listDrawer.hidden) {
      els.listDrawer.hidden = true;
      els.btnList.setAttribute('aria-expanded', 'false');
      return;
    }
    if (state.world?.walkMode) {
      exitWalk();
    }
  });
}

// ========= 初始化 =========
async function init() {
  loadStorage();
  bindUI();

  const res = await fetch('./data/content.json');
  if (!res.ok) throw new Error('無法載入 content.json');
  state.content = await res.json();

  els.siteTitle.textContent = state.content.meta.title;
  els.siteTagline.textContent = state.content.meta.tagline;
  els.mascotWelcome.textContent = state.content.meta.mascot.welcome;

  updateProgressHUD();
  renderLocationList();

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  els.toggleReducedMotion.checked = prefersReduced;

  if (!checkWebGL()) {
    renderFallbackPage();
    applyThemeSelection(state.themeChoice);
    return;
  }

  try {
    state.world = new IslandWorld(els.canvasHost, state.content, {
      onSelectIsland: (islandId) => selectIsland(islandId),
      onSelectBuilding: (buildingId) => selectBuilding(buildingId),
      onShowBubble: (payload) => showBubble(payload),
      onClickBlank: () => {
        closeBubble();
        els.settingsPopover.hidden = true;
        els.btnSettings.setAttribute('aria-expanded', 'false');
      },
      onFrameOverlay: (islandLabels, bubblePos) => updateOverlays(islandLabels, bubblePos),
      onAtmosphereUpdate: ({ themeId, phase, hour }) => {
        if (state.themeChoice === 'auto') {
          document.documentElement.setAttribute('data-theme', themeId);
        }
        const pm = phaseMeta(phase);
        const text = `${pm.icon} ${pm.label} ${formatHour(hour)}`;
        if (text !== state.lastClockText) {
          els.clockDisplay.textContent = text;
          state.lastClockText = text;
        }
      },
      onQualityAutoDowngraded: () => {
        els.toggleLowQuality.checked = true;
      },
    });

    // 暴露給自動化驗收或除錯用（唯讀參考）
    window.__ISLE_APP__ = { state, selectBuilding, selectIsland, enterWalk, exitWalk, applyThemeSelection, applyTimeSelection };

    applyThemeSelection(state.themeChoice);
    applyTimeSelection('auto');

    // 上帝視角開場運鏡（首次進站完整播放，再次造訪縮短）
    const seen = localStorage.getItem(STORAGE.visited) === '1';
    state.world.playIntroCinema(seen);
    try {
      localStorage.setItem(STORAGE.visited, '1');
    } catch {
      // ignore
    }
  } catch (err) {
    console.warn('3D 場景啟動失敗，自動改為文字清單版：', err);
    renderFallbackPage();
  }
}

init().catch((err) => {
  console.error('初始化失敗：', err);
});
