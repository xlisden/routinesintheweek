/**
 * Seguimiento Semanal de Rutinas (Lunes a Domingo)
 * - Tema claro con paleta de 6 colores (#573F61, #2C2836, #992D3C, #916B2C, #50643C, #8C4256)
 * - Apartado para gestionar etiquetas (crear, renombrar, eliminar)
 * - Cada rutina puede tener de 0 a n etiquetas
 * - Botón general para limpiar/borrar todas las rutinas de siempre
 * - Las rutinas inician desde el día creado o el día más próximo a su realización (startDate)
 * - Botón para borrar rutinas individuales ("De ahora en adelante" o "General")
 * - Rutinas completadas se tachan y se mueven al final del día
 * - Histórico por fecha guardado en localStorage
 */

const STORAGE_KEY = 'routines_in_the_night_v4';
const PIN_STORAGE_KEY = 'routines_in_the_night_pin_v1';

const DAYS = [
  { id: 'mon', label: 'Lunes', short: 'Lun', jsIndex: 1 },
  { id: 'tue', label: 'Martes', short: 'Mar', jsIndex: 2 },
  { id: 'wed', label: 'Miércoles', short: 'Mié', jsIndex: 3 },
  { id: 'thu', label: 'Jueves', short: 'Jue', jsIndex: 4 },
  { id: 'fri', label: 'Viernes', short: 'Vie', jsIndex: 5 },
  { id: 'sat', label: 'Sábado', short: 'Sáb', jsIndex: 6 },
  { id: 'sun', label: 'Domingo', short: 'Dom', jsIndex: 0 },
];

const PALETTE = ['#573F61', '#2C2836', '#992D3C', '#916B2C', '#50643C', '#8C4256'];

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getMonday(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date, days) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function getDayIdFromDate(date) {
  const jsDay = date.getDay();
  const found = DAYS.find((d) => d.jsIndex === jsDay);
  return found ? found.id : 'mon';
}

function computeEffectiveStartDateKey(baseDate, frequency, specificDays) {
  const start = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  if (frequency === 'everyday' || !Array.isArray(specificDays) || specificDays.length === 0) {
    return toDateKey(start);
  }
  for (let offset = 0; offset < 7; offset++) {
    const candidate = addDays(start, offset);
    const dayId = getDayIdFromDate(candidate);
    if (specificDays.includes(dayId)) {
      return toDateKey(candidate);
    }
  }
  return toDateKey(start);
}

const DEFAULT_TAGS = [
  { id: 'tag-focus', name: 'Enfoque' },
  { id: 'tag-health', name: 'Salud' },
  { id: 'tag-work', name: 'Trabajo' },
  { id: 'tag-personal', name: 'Personal' },
];

function createDefaultState() {
  const today = new Date();
  const todayKey = toDateKey(today);
  const twoDaysAgo = addDays(today, -2);
  const twoDaysAgoKey = toDateKey(twoDaysAgo);

  return {
    visibleDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    showTagsOnCards: true,
    tags: structuredClone(DEFAULT_TAGS),
    routines: [
      {
        id: 'rt-1',
        name: 'Planificación y prioridades del día',
        description: 'Definir las 3 tareas clave antes de revisar mensajes.',
        frequency: 'everyday',
        days: [],
        tagIds: ['tag-focus', 'tag-work'],
        color: '#573F61',
        createdAt: twoDaysAgoKey,
        startDate: twoDaysAgoKey,
        endDate: null,
      },
      {
        id: 'rt-2',
        name: 'Bloque de concentración profunda',
        description: '90 minutos sin notificaciones ni interrupciones.',
        frequency: 'everyday',
        days: [],
        tagIds: ['tag-focus'],
        color: '#50643C',
        createdAt: todayKey,
        startDate: todayKey,
        endDate: null,
      },
      {
        id: 'rt-3',
        name: 'Entrenamiento de fuerza / Cardio',
        description: 'Sesión de 45 minutos y estiramientos.',
        frequency: 'specific',
        days: ['tue', 'thu'],
        tagIds: ['tag-health'],
        color: '#8C4256',
        createdAt: todayKey,
        startDate: computeEffectiveStartDateKey(today, 'specific', ['tue', 'thu']),
        endDate: null,
      },
      {
        id: 'rt-4',
        name: 'Revisión semanal y orden de espacio',
        description: 'Cerrar pendientes y preparar la próxima semana.',
        frequency: 'specific',
        days: ['fri', 'sun'],
        tagIds: [],
        color: '#916B2C',
        createdAt: todayKey,
        startDate: computeEffectiveStartDateKey(today, 'specific', ['fri', 'sun']),
        endDate: null,
      },
    ],
    historyLog: {
      [todayKey]: {
        'rt-1': { completed: true, updatedAt: new Date().toISOString() },
      },
      [twoDaysAgoKey]: {
        'rt-1': { completed: true, updatedAt: new Date().toISOString() },
      },
    },
  };
}

let state = loadState();
let currentWeekMonday = getMonday(new Date());
let selectedSpecificDays = ['mon'];
let selectedRoutineTagIds = [];
let pendingDeleteContext = null;

// DOM Elements
const dayTogglesEl = document.getElementById('dayToggles');
const weeklyBoardEl = document.getElementById('weeklyBoard');
const btnShowAllDays = document.getElementById('btnShowAllDays');
const btnShowWeekdays = document.getElementById('btnShowWeekdays');
const btnShowWeekend = document.getElementById('btnShowWeekend');
const btnPrevWeek = document.getElementById('btnPrevWeek');
const btnNextWeek = document.getElementById('btnNextWeek');
const btnGoToday = document.getElementById('btnGoToday');
const weekBadgeEl = document.getElementById('weekBadge');
const weekRangeTextEl = document.getElementById('weekRangeText');

const btnOpenModal = document.getElementById('btnOpenModal');
const btnCloseModal = document.getElementById('btnCloseModal');
const btnCancelModal = document.getElementById('btnCancelModal');
const routineModal = document.getElementById('routineModal');
const modalTitle = document.getElementById('modalTitle');
const routineForm = document.getElementById('routineForm');
const routineIdInput = document.getElementById('routineId');
const routineNameInput = document.getElementById('routineName');
const routineDescInput = document.getElementById('routineDesc');
const routineTagsSelector = document.getElementById('routineTagsSelector');
const btnManageTagsFromModal = document.getElementById('btnManageTagsFromModal');
const specificDaysField = document.getElementById('specificDaysField');
const specificDaysPicker = document.getElementById('specificDaysPicker');
const daysCounterText = document.getElementById('daysCounterText');
const daysErrorMsg = document.getElementById('daysErrorMsg');

// Tags Management Modal Elements
const btnOpenTags = document.getElementById('btnOpenTags');
const tagsModal = document.getElementById('tagsModal');
const btnCloseTagsModal = document.getElementById('btnCloseTagsModal');
const btnDoneTagsModal = document.getElementById('btnDoneTagsModal');
const newTagForm = document.getElementById('newTagForm');
const newTagNameInput = document.getElementById('newTagNameInput');
const tagsManagerList = document.getElementById('tagsManagerList');
const btnToggleCardsTags = document.getElementById('btnToggleCardsTags');
const btnToggleCardsTagsLabel = document.getElementById('btnToggleCardsTagsLabel');
const chkShowTagsOnCards = document.getElementById('chkShowTagsOnCards');

// Delete Single Routine Modal Elements
const deleteModal = document.getElementById('deleteModal');
const deleteRoutineNameLabel = document.getElementById('deleteRoutineNameLabel');
const deleteSingleDayDesc = document.getElementById('deleteSingleDayDesc');
const deleteForwardDesc = document.getElementById('deleteForwardDesc');
const btnDeleteOnlyThisDay = document.getElementById('btnDeleteOnlyThisDay');
const btnDeleteForward = document.getElementById('btnDeleteForward');
const btnDeleteGeneral = document.getElementById('btnDeleteGeneral');
const btnCloseDeleteModal = document.getElementById('btnCloseDeleteModal');
const btnCancelDelete = document.getElementById('btnCancelDelete');

// Clear All Routines Forever Modal Elements
const btnOpenClearAll = document.getElementById('btnOpenClearAll');
const clearAllModal = document.getElementById('clearAllModal');
const btnCloseClearAllModal = document.getElementById('btnCloseClearAllModal');
const btnCancelClearAll = document.getElementById('btnCancelClearAll');
const btnConfirmClearAll = document.getElementById('btnConfirmClearAll');

// History Modal Elements
const btnOpenHistory = document.getElementById('btnOpenHistory');
const btnCloseHistory = document.getElementById('btnCloseHistory');
const historyModal = document.getElementById('historyModal');
const historyFilterStatus = document.getElementById('historyFilterStatus');
const historyFilterRoutine = document.getElementById('historyFilterRoutine');
const historyStatsSummary = document.getElementById('historyStatsSummary');
const historyBody = document.getElementById('historyBody');

const globalProgressText = document.getElementById('globalProgressText');
const globalProgressFill = document.getElementById('globalProgressFill');

// PIN Lock / Setup Gate Elements
const pinGateEl = document.getElementById('pinGate');
const pinCardEl = document.getElementById('pinCard');
const pinModeBadgeEl = document.getElementById('pinModeBadge');
const pinGateTitleEl = document.getElementById('pinGateTitle');
const pinGateSubtitleEl = document.getElementById('pinGateSubtitle');
const pinGateFormEl = document.getElementById('pinGateForm');
const pinPrimaryLabelEl = document.getElementById('pinPrimaryLabel');
const pinConfirmGroupEl = document.getElementById('pinConfirmGroup');
const pinErrorMsgEl = document.getElementById('pinErrorMsg');
const btnPinSubmitEl = document.getElementById('btnPinSubmit');
const btnPinClearEl = document.getElementById('btnPinClear');
const btnPinBackspaceEl = document.getElementById('btnPinBackspace');
const btnLockAppEl = document.getElementById('btnLockApp');
const appContainerEl = document.getElementById('appContainer');

const primaryPinInputs = Array.from(
  document.querySelectorAll('.pin-digit-input[data-pin-group="primary"]')
);
const confirmPinInputs = Array.from(
  document.querySelectorAll('.pin-digit-input[data-pin-group="confirm"]')
);

let isPinSetupMode = false;
let isAppUnlocked = false;
let activePinInput = primaryPinInputs[0] || null;

function loadState() {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('routines_in_the_night_v3') ||
      localStorage.getItem('routines_in_the_night_v2');
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.visibleDays) || !Array.isArray(parsed.routines)) {
      return createDefaultState();
    }
    if (parsed.visibleDays.length === 0) {
      parsed.visibleDays = DAYS.map((d) => d.id);
    }
    if (!Array.isArray(parsed.tags)) {
      parsed.tags = structuredClone(DEFAULT_TAGS);
    }
    if (typeof parsed.showTagsOnCards !== 'boolean') {
      parsed.showTagsOnCards = true;
    }
    if (!parsed.historyLog || typeof parsed.historyLog !== 'object') {
      parsed.historyLog = {};
    }
    const todayKey = toDateKey(new Date());
    const validTagIds = new Set(parsed.tags.map((t) => t.id));

    parsed.routines = parsed.routines.map((r) => {
      const freq = r.frequency === 'single' ? 'specific' : r.frequency;
      const days =
        r.frequency === 'single'
          ? r.day
            ? [r.day]
            : ['mon']
          : Array.isArray(r.days)
          ? r.days
          : [];
      const createdAt = r.createdAt || todayKey;
      const startDate =
        r.startDate ||
        computeEffectiveStartDateKey(parseDateKey(createdAt), freq, days);
      const tagIds = Array.isArray(r.tagIds)
        ? r.tagIds.filter((id) => validTagIds.has(id))
        : [];
      const excludedDates = Array.isArray(r.excludedDates) ? r.excludedDates : [];
      return {
        ...r,
        frequency: freq,
        days,
        tagIds,
        createdAt,
        startDate,
        endDate: r.endDate || null,
        excludedDates,
      };
    });
    return parsed;
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('No se pudo guardar en localStorage:', err);
  }
}

function routineAppliesOnDate(routine, dayId, dateKey) {
  const matchesWeekday =
    routine.frequency === 'everyday' ||
    (Array.isArray(routine.days) && routine.days.includes(dayId));
  if (!matchesWeekday) return false;

  if (routine.startDate && dateKey < routine.startDate) {
    return false;
  }
  if (routine.endDate && dateKey > routine.endDate) {
    return false;
  }
  if (Array.isArray(routine.excludedDates) && routine.excludedDates.includes(dateKey)) {
    return false;
  }
  return true;
}

function isRoutineCompletedOnDate(routineId, dateKey) {
  return Boolean(
    state.historyLog[dateKey] &&
      state.historyLog[dateKey][routineId] &&
      state.historyLog[dateKey][routineId].completed
  );
}

function setRoutineCompletionOnDate(routineId, dateKey, completed) {
  if (!state.historyLog[dateKey]) {
    state.historyLog[dateKey] = {};
  }
  state.historyLog[dateKey][routineId] = {
    completed,
    updatedAt: new Date().toISOString(),
  };
  saveState();
}

function formatShortDate(date) {
  return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

function renderWeekHeader() {
  const sunday = addDays(currentWeekMonday, 6);
  const thisMonday = getMonday(new Date());
  const diffTime = currentWeekMonday.getTime() - thisMonday.getTime();
  const diffWeeks = Math.round(diffTime / (7 * 24 * 60 * 60 * 1000));

  if (diffWeeks === 0) {
    weekBadgeEl.textContent = 'Semana actual';
  } else if (diffWeeks === -1) {
    weekBadgeEl.textContent = 'Semana pasada';
  } else if (diffWeeks === 1) {
    weekBadgeEl.textContent = 'Próxima semana';
  } else if (diffWeeks < -1) {
    weekBadgeEl.textContent = `Hace ${Math.abs(diffWeeks)} semanas`;
  } else {
    weekBadgeEl.textContent = `En ${diffWeeks} semanas`;
  }

  weekRangeTextEl.textContent = `${formatShortDate(currentWeekMonday)} – ${formatShortDate(sunday)}`;
}

function renderDayToggles() {
  dayTogglesEl.innerHTML = '';
  DAYS.forEach((day) => {
    const isActive = state.visibleDays.includes(day.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `day-pill${isActive ? ' active' : ''}`;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.innerHTML = `<span class="pill-dot"></span><span>${day.label}</span>`;
    btn.addEventListener('click', () => toggleDayVisibility(day.id));
    dayTogglesEl.appendChild(btn);
  });
}

function toggleDayVisibility(dayId) {
  const isVisible = state.visibleDays.includes(dayId);
  if (isVisible) {
    if (state.visibleDays.length === 1) return;
    state.visibleDays = state.visibleDays.filter((d) => d !== dayId);
  } else {
    state.visibleDays = DAYS.map((d) => d.id).filter(
      (id) => id === dayId || state.visibleDays.includes(id)
    );
  }
  saveState();
  renderAll();
}

function renderWeeklyBoard() {
  weeklyBoardEl.innerHTML = '';
  const todayKey = toDateKey(new Date());

  const activeDays = DAYS.map((day, index) => {
    const date = addDays(currentWeekMonday, index);
    return {
      ...day,
      date,
      dateKey: toDateKey(date),
    };
  }).filter((d) => state.visibleDays.includes(d.id));

  weeklyBoardEl.style.setProperty('--visible-cols', String(Math.max(1, activeDays.length)));

  let totalVisibleTasks = 0;
  let totalVisibleCompleted = 0;

  activeDays.forEach((day) => {
    const applicableRoutines = state.routines.filter((r) =>
      routineAppliesOnDate(r, day.id, day.dateKey)
    );

    const pendingRoutines = [];
    const completedRoutines = [];

    applicableRoutines.forEach((routine) => {
      if (isRoutineCompletedOnDate(routine.id, day.dateKey)) {
        completedRoutines.push(routine);
      } else {
        pendingRoutines.push(routine);
      }
    });

    const sortedRoutines = [...pendingRoutines, ...completedRoutines];
    const completedCount = completedRoutines.length;

    totalVisibleTasks += sortedRoutines.length;
    totalVisibleCompleted += completedCount;

    const isToday = day.dateKey === todayKey;
    const allDone = sortedRoutines.length > 0 && completedCount === sortedRoutines.length;

    const col = document.createElement('section');
    col.className = `day-column${isToday ? ' is-today' : ''}`;
    col.setAttribute('aria-label', `${day.label} ${formatShortDate(day.date)}`);

    col.innerHTML = `
      <header class="day-header">
        <div class="day-title-wrap">
          <div class="day-title-top">
            <h2 class="day-title">${day.label}</h2>
            ${isToday ? '<span class="today-tag">Hoy</span>' : ''}
          </div>
          <span class="day-date-sub">${formatShortDate(day.date)}</span>
        </div>
        <div class="day-header-right">
          <span class="day-count${allDone ? ' all-done' : ''}">${completedCount}/${sortedRoutines.length}</span>
          <button type="button" class="day-add-btn" data-add-day="${day.id}" title="Añadir rutina para el ${day.label}" aria-label="Añadir rutina para el ${day.label}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
        </div>
      </header>
      <div class="day-routines"></div>
    `;

    const listEl = col.querySelector('.day-routines');

    if (sortedRoutines.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-day';
      empty.innerHTML = `<span>Sin rutinas activas</span>`;
      listEl.appendChild(empty);
    } else {
      let dividerInserted = false;

      sortedRoutines.forEach((routine) => {
        const isChecked = isRoutineCompletedOnDate(routine.id, day.dateKey);

        if (isChecked && !dividerInserted && pendingRoutines.length > 0) {
          const divider = document.createElement('div');
          divider.className = 'completed-divider';
          divider.textContent = 'Completadas';
          listEl.appendChild(divider);
          dividerInserted = true;
        }

        const card = createRoutineCardElement(routine, day, isChecked);
        listEl.appendChild(card);
      });
    }

    col.querySelector('[data-add-day]').addEventListener('click', () => {
      openModalForNew(day.id, day.date);
    });

    weeklyBoardEl.appendChild(col);
  });

  globalProgressText.textContent = `${totalVisibleCompleted} / ${totalVisibleTasks} completadas`;
  const pct = totalVisibleTasks > 0 ? Math.round((totalVisibleCompleted / totalVisibleTasks) * 100) : 0;
  globalProgressFill.style.width = `${pct}%`;
}

function getRoutineTagObjects(routine) {
  if (!Array.isArray(routine.tagIds) || routine.tagIds.length === 0) return [];
  const tagMap = new Map(state.tags.map((t) => [t.id, t]));
  return routine.tagIds.map((id) => tagMap.get(id)).filter(Boolean);
}

function createRoutineCardElement(routine, day, isChecked) {
  const card = document.createElement('article');
  card.className = `routine-card${isChecked ? ' is-completed' : ''}`;
  card.style.setProperty('--routine-color', routine.color || PALETTE[0]);

  const showTags = state.showTagsOnCards !== false;
  const routineTags = showTags ? getRoutineTagObjects(routine) : [];
  const tagsHtml =
    showTags && routineTags.length > 0
      ? `<span class="routine-tags-row">${routineTags
          .map((t) => `<span class="routine-tag-pill">${escapeHtml(t.name)}</span>`)
          .join('')}</span>`
      : '';

  card.innerHTML = `
    <label class="routine-check-label">
      <input type="checkbox" class="routine-checkbox" ${isChecked ? 'checked' : ''} />
      <span class="custom-check" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </span>
      <span class="routine-body">
        <span class="routine-title-row">
          <span class="routine-name">${escapeHtml(routine.name)}</span>
        </span>
        ${
          routine.description
            ? `<span class="routine-desc">${escapeHtml(routine.description)}</span>`
            : ''
        }
        ${tagsHtml}
      </span>
    </label>
    <div class="routine-actions">
      <button type="button" class="card-action-btn edit" title="Editar rutina" aria-label="Editar rutina">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 20h9"></path>
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
        </svg>
      </button>
      <button type="button" class="card-action-btn delete" title="Borrar rutina" aria-label="Borrar rutina">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      </button>
    </div>
  `;

  const checkbox = card.querySelector('.routine-checkbox');
  checkbox.addEventListener('change', () => {
    setRoutineCompletionOnDate(routine.id, day.dateKey, checkbox.checked);
    renderWeeklyBoard();
  });

  card.querySelector('.card-action-btn.edit').addEventListener('click', () => {
    openModalForEdit(routine.id);
  });

  card.querySelector('.card-action-btn.delete').addEventListener('click', () => {
    openDeleteModal(routine.id, day.dateKey, day.label, day.date);
  });

  return card;
}

/* 0 to N Tags Selector inside Routine Creation/Edit Modal */
function renderRoutineTagsSelector() {
  routineTagsSelector.innerHTML = '';
  if (state.tags.length === 0) {
    routineTagsSelector.innerHTML = `<span class="no-tags-hint">No hay etiquetas creadas. Haz clic en "Editar etiquetas" para crear una.</span>`;
    return;
  }

  state.tags.forEach((tag) => {
    const isSelected = selectedRoutineTagIds.includes(tag.id);
    const chipWrap = document.createElement('div');
    chipWrap.className = `tag-select-chip-wrap${isSelected ? ' selected' : ''}`;

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `tag-select-chip${isSelected ? ' selected' : ''}`;
    chip.setAttribute('aria-pressed', String(isSelected));
    chip.textContent = tag.name;
    chip.addEventListener('click', () => {
      if (selectedRoutineTagIds.includes(tag.id)) {
        selectedRoutineTagIds = selectedRoutineTagIds.filter((id) => id !== tag.id);
      } else {
        selectedRoutineTagIds.push(tag.id);
      }
      renderRoutineTagsSelector();
    });

    const editChipBtn = document.createElement('button');
    editChipBtn.type = 'button';
    editChipBtn.className = 'tag-chip-edit-btn';
    editChipBtn.title = `Editar nombre de "${tag.name}"`;
    editChipBtn.setAttribute('aria-label', `Editar nombre de ${tag.name}`);
    editChipBtn.innerHTML = `
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 20h9"></path>
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
      </svg>
    `;
    editChipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openTagsModal(tag.id);
    });

    chipWrap.appendChild(chip);
    chipWrap.appendChild(editChipBtn);
    routineTagsSelector.appendChild(chipWrap);
  });
}

function renderTagsVisibilityControls() {
  const showTags = state.showTagsOnCards !== false;
  if (btnToggleCardsTags) {
    btnToggleCardsTags.classList.toggle('active', showTags);
    btnToggleCardsTags.setAttribute('aria-pressed', String(showTags));
  }
  if (btnToggleCardsTagsLabel) {
    btnToggleCardsTagsLabel.textContent = showTags
      ? 'Etiquetas visibles'
      : 'Etiquetas ocultas';
  }
  if (chkShowTagsOnCards) {
    chkShowTagsOnCards.checked = showTags;
  }
}

function setShowTagsOnCards(show) {
  state.showTagsOnCards = Boolean(show);
  saveState();
  renderTagsVisibilityControls();
  renderWeeklyBoard();
}

/* Tags Management Modal (Editar nombres de etiquetas y su existencia) */
function openTagsModal(focusTagId = null) {
  newTagNameInput.value = '';
  renderTagsVisibilityControls();
  renderTagsManagerList();
  tagsModal.classList.add('open');
  tagsModal.setAttribute('aria-hidden', 'false');
  setTimeout(() => {
    if (focusTagId && typeof focusTagId === 'string') {
      const targetInput = tagsManagerList.querySelector(
        `.tag-manager-input[data-tag-id="${focusTagId}"]`
      );
      if (targetInput) {
        targetInput.focus();
        targetInput.select();
        return;
      }
    }
    newTagNameInput.focus();
  }, 40);
}

function closeTagsModal() {
  // Commit any pending edits in tag inputs before closing
  tagsManagerList.querySelectorAll('.tag-manager-input').forEach((inputEl) => {
    const tagId = inputEl.getAttribute('data-tag-id');
    const tag = state.tags.find((t) => t.id === tagId);
    const trimmed = inputEl.value.trim();
    if (tag && trimmed && trimmed !== tag.name) {
      tag.name = trimmed;
    }
  });
  saveState();
  tagsModal.classList.remove('open');
  tagsModal.setAttribute('aria-hidden', 'true');
  renderRoutineTagsSelector();
  renderWeeklyBoard();
}

function renderTagsManagerList() {
  tagsManagerList.innerHTML = '';
  if (state.tags.length === 0) {
    tagsManagerList.innerHTML = `<div class="empty-day">No existen etiquetas actualmente.</div>`;
    return;
  }

  state.tags.forEach((tag) => {
    const usageCount = state.routines.filter(
      (r) => Array.isArray(r.tagIds) && r.tagIds.includes(tag.id)
    ).length;

    const row = document.createElement('div');
    row.className = 'tag-manager-row';

    row.innerHTML = `
      <input
        type="text"
        class="tag-manager-input"
        data-tag-id="${escapeHtml(tag.id)}"
        value="${escapeHtml(tag.name)}"
        maxlength="32"
        aria-label="Editar nombre de etiqueta"
      />
      <span class="tag-usage-badge">${usageCount} ${usageCount === 1 ? 'rutina' : 'rutinas'}</span>
      <button type="button" class="card-action-btn edit-tag-btn" title="Editar o guardar nombre de etiqueta" aria-label="Editar o guardar nombre de etiqueta">
        <svg class="icon-pencil" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 20h9"></path>
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
        </svg>
        <svg class="icon-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </button>
      <button type="button" class="card-action-btn delete" title="Eliminar etiqueta" aria-label="Eliminar etiqueta">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      </button>
    `;

    const inputEl = row.querySelector('.tag-manager-input');
    const editBtn = row.querySelector('.edit-tag-btn');

    const commitRename = (showFeedback = false) => {
      const trimmed = inputEl.value.trim();
      if (!trimmed) {
        inputEl.value = tag.name;
        row.classList.remove('is-dirty');
        return;
      }
      const changed = tag.name !== trimmed;
      tag.name = trimmed;
      inputEl.value = trimmed;
      row.classList.remove('is-dirty');
      if (changed || showFeedback) {
        saveState();
        renderRoutineTagsSelector();
        renderWeeklyBoard();
        row.classList.add('is-saved');
        setTimeout(() => row.classList.remove('is-saved'), 900);
      }
    };

    inputEl.addEventListener('input', () => {
      const trimmed = inputEl.value.trim();
      if (trimmed && trimmed !== tag.name) {
        row.classList.add('is-dirty');
        row.classList.remove('is-saved');
      } else {
        row.classList.remove('is-dirty');
      }
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitRename(true);
        inputEl.blur();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        inputEl.value = tag.name;
        row.classList.remove('is-dirty');
        inputEl.blur();
      }
    });

    inputEl.addEventListener('change', () => commitRename(false));
    inputEl.addEventListener('blur', () => commitRename(false));

    editBtn.addEventListener('mousedown', (e) => {
      // Prevent blur before click so we can either focus or save cleanly
      e.preventDefault();
    });

    editBtn.addEventListener('click', () => {
      if (row.classList.contains('is-dirty') || document.activeElement === inputEl) {
        commitRename(true);
        inputEl.blur();
      } else {
        inputEl.focus();
        inputEl.select();
      }
    });

    row.querySelector('.card-action-btn.delete').addEventListener('click', () => {
      deleteTag(tag.id);
    });

    tagsManagerList.appendChild(row);
  });
}

function createNewTag(name) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const newTag = {
    id: `tag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmed,
  };
  state.tags.push(newTag);
  saveState();
  renderTagsManagerList();
  renderRoutineTagsSelector();
}

function deleteTag(tagId) {
  state.tags = state.tags.filter((t) => t.id !== tagId);
  // Remove tag reference from all routines and current modal selection
  state.routines.forEach((r) => {
    if (Array.isArray(r.tagIds)) {
      r.tagIds = r.tagIds.filter((id) => id !== tagId);
    }
  });
  selectedRoutineTagIds = selectedRoutineTagIds.filter((id) => id !== tagId);
  saveState();
  renderTagsManagerList();
  renderRoutineTagsSelector();
  renderWeeklyBoard();
}

/* Delete Routine Modal: "Solo en ese día", "De ahora en adelante", "General" */
function openDeleteModal(routineId, referenceDateKey, dayLabel, dateObj) {
  const routine = state.routines.find((r) => r.id === routineId);
  if (!routine) return;

  pendingDeleteContext = {
    routineId,
    referenceDateKey,
  };

  deleteRoutineNameLabel.textContent = `"${routine.name}"`;
  const formattedDate = `${dayLabel} ${formatShortDate(dateObj)}`;
  deleteSingleDayDesc.textContent = `Elimina la rutina únicamente el ${formattedDate}, manteniéndola activa en los demás días que le correspondan.`;
  deleteForwardDesc.textContent = `Deja de mostrar esta rutina desde el ${formattedDate} en adelante, conservando intacto su histórico en fechas anteriores.`;

  deleteModal.classList.add('open');
  deleteModal.setAttribute('aria-hidden', 'false');
}

function closeDeleteModal() {
  deleteModal.classList.remove('open');
  deleteModal.setAttribute('aria-hidden', 'true');
  pendingDeleteContext = null;
}

function executeDeleteOnlyThisDay() {
  if (!pendingDeleteContext) return;
  const { routineId, referenceDateKey } = pendingDeleteContext;
  const routine = state.routines.find((r) => r.id === routineId);
  if (!routine) {
    closeDeleteModal();
    return;
  }

  if (!Array.isArray(routine.excludedDates)) {
    routine.excludedDates = [];
  }
  if (!routine.excludedDates.includes(referenceDateKey)) {
    routine.excludedDates.push(referenceDateKey);
  }

  if (state.historyLog[referenceDateKey] && state.historyLog[referenceDateKey][routineId]) {
    delete state.historyLog[referenceDateKey][routineId];
  }

  saveState();
  closeDeleteModal();
  renderWeeklyBoard();
}

function executeDeleteForward() {
  if (!pendingDeleteContext) return;
  const { routineId, referenceDateKey } = pendingDeleteContext;
  const routine = state.routines.find((r) => r.id === routineId);
  if (!routine) {
    closeDeleteModal();
    return;
  }

  const refDate = parseDateKey(referenceDateKey);
  const dayBeforeKey = toDateKey(addDays(refDate, -1));

  Object.keys(state.historyLog).forEach((dateKey) => {
    if (dateKey >= referenceDateKey && state.historyLog[dateKey]) {
      delete state.historyLog[dateKey][routineId];
    }
  });

  if (routine.startDate && dayBeforeKey < routine.startDate) {
    state.routines = state.routines.filter((r) => r.id !== routineId);
  } else {
    routine.endDate = dayBeforeKey;
  }

  saveState();
  closeDeleteModal();
  renderWeeklyBoard();
}

function executeDeleteGeneral() {
  if (!pendingDeleteContext) return;
  const { routineId } = pendingDeleteContext;

  state.routines = state.routines.filter((r) => r.id !== routineId);
  Object.keys(state.historyLog).forEach((dateKey) => {
    if (state.historyLog[dateKey] && state.historyLog[dateKey][routineId]) {
      delete state.historyLog[dateKey][routineId];
    }
  });

  saveState();
  closeDeleteModal();
  renderWeeklyBoard();
}

/* Clear All Routines Forever Modal */
function openClearAllModal() {
  clearAllModal.classList.add('open');
  clearAllModal.setAttribute('aria-hidden', 'false');
}

function closeClearAllModal() {
  clearAllModal.classList.remove('open');
  clearAllModal.setAttribute('aria-hidden', 'true');
}

function executeClearAllRoutinesForever() {
  state.routines = [];
  state.historyLog = {};
  saveState();
  closeClearAllModal();
  renderAll();
}

/* Specific 1 to N Days Picker in Modal */
function renderSpecificDaysPicker() {
  specificDaysPicker.innerHTML = '';
  DAYS.forEach((day) => {
    const isSelected = selectedSpecificDays.includes(day.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `specific-day-chip${isSelected ? ' selected' : ''}`;
    btn.setAttribute('aria-pressed', String(isSelected));
    btn.textContent = day.short;
    btn.addEventListener('click', () => toggleSpecificDaySelection(day.id));
    specificDaysPicker.appendChild(btn);
  });
  const count = selectedSpecificDays.length;
  daysCounterText.textContent = `${count} ${count === 1 ? 'día seleccionado' : 'días seleccionados'}`;
  if (count >= 1) {
    daysErrorMsg.hidden = true;
  }
}

function toggleSpecificDaySelection(dayId) {
  const exists = selectedSpecificDays.includes(dayId);
  if (exists) {
    selectedSpecificDays = selectedSpecificDays.filter((id) => id !== dayId);
  } else {
    selectedSpecificDays.push(dayId);
    selectedSpecificDays = DAYS.map((d) => d.id).filter((id) =>
      selectedSpecificDays.includes(id)
    );
  }
  renderSpecificDaysPicker();
}

let modalCreationBaseDate = null;

function openModalForNew(preselectedDay = null, baseDate = null) {
  modalTitle.textContent = 'Nueva rutina';
  routineIdInput.value = '';
  routineForm.reset();
  daysErrorMsg.hidden = true;
  modalCreationBaseDate = baseDate || new Date();
  selectedRoutineTagIds = [];

  if (preselectedDay) {
    setRadioValue('frequency', 'specific');
    selectedSpecificDays = [preselectedDay];
    specificDaysField.hidden = false;
  } else {
    setRadioValue('frequency', 'everyday');
    selectedSpecificDays = [getDayIdFromDate(new Date())];
    specificDaysField.hidden = true;
  }

  renderRoutineTagsSelector();
  renderSpecificDaysPicker();
  setRadioValue('color', PALETTE[0]);
  showModal();
}

function openModalForEdit(routineId) {
  const routine = state.routines.find((r) => r.id === routineId);
  if (!routine) return;

  modalTitle.textContent = 'Editar rutina';
  routineIdInput.value = routine.id;
  routineNameInput.value = routine.name;
  routineDescInput.value = routine.description || '';
  daysErrorMsg.hidden = true;
  modalCreationBaseDate = null;
  selectedRoutineTagIds = Array.isArray(routine.tagIds) ? [...routine.tagIds] : [];

  setRadioValue('frequency', routine.frequency);
  if (routine.frequency === 'specific') {
    specificDaysField.hidden = false;
    selectedSpecificDays =
      Array.isArray(routine.days) && routine.days.length > 0
        ? [...routine.days]
        : ['mon'];
  } else {
    specificDaysField.hidden = true;
    selectedSpecificDays = ['mon'];
  }

  renderRoutineTagsSelector();
  renderSpecificDaysPicker();
  setRadioValue('color', PALETTE.includes(routine.color) ? routine.color : PALETTE[0]);
  showModal();
}

function showModal() {
  routineModal.classList.add('open');
  routineModal.setAttribute('aria-hidden', 'false');
  setTimeout(() => routineNameInput.focus(), 40);
}

function closeModal() {
  routineModal.classList.remove('open');
  routineModal.setAttribute('aria-hidden', 'true');
}

/* History Log Modal */
function openHistoryModal() {
  const currentFilterVal = historyFilterRoutine.value || 'all';
  historyFilterRoutine.innerHTML = `<option value="all">Todas las rutinas</option>`;
  state.routines.forEach((r) => {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = r.name;
    historyFilterRoutine.appendChild(opt);
  });
  if ([...historyFilterRoutine.options].some((o) => o.value === currentFilterVal)) {
    historyFilterRoutine.value = currentFilterVal;
  }

  renderHistoryList();
  historyModal.classList.add('open');
  historyModal.setAttribute('aria-hidden', 'false');
}

function closeHistoryModal() {
  historyModal.classList.remove('open');
  historyModal.setAttribute('aria-hidden', 'true');
}

function renderHistoryList() {
  const statusFilter = historyFilterStatus.value;
  const routineFilter = historyFilterRoutine.value;

  const today = new Date();
  const dateKeysSet = new Set();

  for (let i = 0; i < 14; i++) {
    dateKeysSet.add(toDateKey(addDays(today, -i)));
  }
  Object.keys(state.historyLog).forEach((k) => dateKeysSet.add(k));

  for (let i = 0; i < 7; i++) {
    const d = addDays(currentWeekMonday, i);
    if (d <= today) {
      dateKeysSet.add(toDateKey(d));
    }
  }

  const sortedDateKeys = Array.from(dateKeysSet).sort((a, b) => (a < b ? 1 : -1));

  let totalDone = 0;
  let totalMissed = 0;
  const dayCardsHtml = [];

  sortedDateKeys.forEach((dateKey) => {
    const dateObj = parseDateKey(dateKey);
    const dayId = getDayIdFromDate(dateObj);
    const dayMeta = DAYS.find((item) => item.id === dayId);

    const applicable = state.routines.filter((r) => {
      if (routineFilter !== 'all' && r.id !== routineFilter) return false;
      return routineAppliesOnDate(r, dayId, dateKey);
    });

    if (applicable.length === 0) return;

    const itemsForDay = [];
    let dayDoneCount = 0;

    applicable.forEach((routine) => {
      const completed = isRoutineCompletedOnDate(routine.id, dateKey);
      if (completed) {
        totalDone++;
        dayDoneCount++;
      } else {
        totalMissed++;
      }

      if (statusFilter === 'completed' && !completed) return;
      if (statusFilter === 'missed' && completed) return;

      itemsForDay.push({
        routine,
        completed,
      });
    });

    if (itemsForDay.length === 0) return;

    const formattedFullDate = dateObj.toLocaleDateString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const itemsHtml = itemsForDay
      .map(
        ({ routine, completed }) => `
        <div class="history-item">
          <div class="history-item-left">
            <span class="history-color-bar" style="background: ${routine.color || PALETTE[0]}"></span>
            <span class="history-routine-name">${escapeHtml(routine.name)}</span>
          </div>
          <span class="history-status-badge ${completed ? 'completed' : 'missed'}">
            ${completed ? '✓ Cumplida' : '✕ No cumplida'}
          </span>
        </div>
      `
      )
      .join('');

    dayCardsHtml.push(`
      <div class="history-day-card">
        <div class="history-day-header">
          <span class="history-day-title">${escapeHtml(
            formattedFullDate.charAt(0).toUpperCase() + formattedFullDate.slice(1)
          )}</span>
          <span class="history-day-summary">${dayDoneCount} de ${applicable.length} cumplidas (${dayMeta ? dayMeta.short : ''})</span>
        </div>
        <div class="history-day-list">
          ${itemsHtml}
        </div>
      </div>
    `);
  });

  const totalEvaluated = totalDone + totalMissed;
  const rate = totalEvaluated > 0 ? Math.round((totalDone / totalEvaluated) * 100) : 0;

  historyStatsSummary.innerHTML = `
    <span class="stat-pill done">Cumplidas: ${totalDone}</span>
    <span class="stat-pill missed">No cumplidas: ${totalMissed}</span>
    <span>Efectividad: ${rate}%</span>
  `;

  if (dayCardsHtml.length === 0) {
    historyBody.innerHTML = `<div class="empty-day">No hay registros activos para el filtro seleccionado.</div>`;
  } else {
    historyBody.innerHTML = dayCardsHtml.join('');
  }
}

function setRadioValue(name, value) {
  const radios = routineForm.querySelectorAll(`input[name="${name}"]`);
  radios.forEach((r) => {
    r.checked = r.value === value;
  });
}

function getRadioValue(name) {
  const checked = routineForm.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : null;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Event Listeners
routineForm.querySelectorAll('input[name="frequency"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    const freq = getRadioValue('frequency');
    specificDaysField.hidden = freq !== 'specific';
    daysErrorMsg.hidden = true;
  });
});

routineForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = routineNameInput.value.trim();
  if (!name) return;

  const description = routineDescInput.value.trim();
  const frequency = getRadioValue('frequency') || 'everyday';

  if (frequency === 'specific' && selectedSpecificDays.length < 1) {
    daysErrorMsg.hidden = false;
    return;
  }

  const days = frequency === 'specific' ? [...selectedSpecificDays] : [];
  const tagIds = [...selectedRoutineTagIds];
  const color = getRadioValue('color') || PALETTE[0];
  const existingId = routineIdInput.value;

  if (existingId) {
    const idx = state.routines.findIndex((r) => r.id === existingId);
    if (idx !== -1) {
      const prev = state.routines[idx];
      const baseCreatedDate = prev.createdAt ? parseDateKey(prev.createdAt) : new Date();
      state.routines[idx] = {
        ...prev,
        name,
        description,
        frequency,
        days,
        tagIds,
        color,
        startDate: computeEffectiveStartDateKey(baseCreatedDate, frequency, days),
      };
    }
  } else {
    const creationBase = modalCreationBaseDate || new Date();
    const createdAtKey = toDateKey(creationBase);
    const effectiveStartKey = computeEffectiveStartDateKey(creationBase, frequency, days);

    state.routines.push({
      id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      description,
      frequency,
      days,
      tagIds,
      color,
      createdAt: createdAtKey,
      startDate: effectiveStartKey,
      endDate: null,
      excludedDates: [],
    });
  }

  if (frequency === 'specific' && days.length > 0) {
    const updatedVisible = new Set(state.visibleDays);
    days.forEach((d) => updatedVisible.add(d));
    state.visibleDays = DAYS.map((d) => d.id).filter((id) => updatedVisible.has(id));
  }

  saveState();
  closeModal();
  renderAll();
});

btnOpenModal.addEventListener('click', () => openModalForNew(null, new Date()));
btnCloseModal.addEventListener('click', closeModal);
btnCancelModal.addEventListener('click', closeModal);

routineModal.addEventListener('click', (e) => {
  if (e.target === routineModal) closeModal();
});

// Tags Management Modal Events
btnOpenTags.addEventListener('click', () => openTagsModal());
btnManageTagsFromModal.addEventListener('click', () => openTagsModal());
btnCloseTagsModal.addEventListener('click', closeTagsModal);
btnDoneTagsModal.addEventListener('click', closeTagsModal);

if (btnToggleCardsTags) {
  btnToggleCardsTags.addEventListener('click', () => {
    setShowTagsOnCards(state.showTagsOnCards === false);
  });
}

if (chkShowTagsOnCards) {
  chkShowTagsOnCards.addEventListener('change', () => {
    setShowTagsOnCards(chkShowTagsOnCards.checked);
  });
}

newTagForm.addEventListener('submit', (e) => {
  e.preventDefault();
  createNewTag(newTagNameInput.value);
  newTagNameInput.value = '';
  newTagNameInput.focus();
});

tagsModal.addEventListener('click', (e) => {
  if (e.target === tagsModal) closeTagsModal();
});

// Delete single routine modal events
btnDeleteOnlyThisDay.addEventListener('click', executeDeleteOnlyThisDay);
btnDeleteForward.addEventListener('click', executeDeleteForward);
btnDeleteGeneral.addEventListener('click', executeDeleteGeneral);
btnCloseDeleteModal.addEventListener('click', closeDeleteModal);
btnCancelDelete.addEventListener('click', closeDeleteModal);

deleteModal.addEventListener('click', (e) => {
  if (e.target === deleteModal) closeDeleteModal();
});

// Clear All Routines Forever Modal Events
btnOpenClearAll.addEventListener('click', openClearAllModal);
btnCloseClearAllModal.addEventListener('click', closeClearAllModal);
btnCancelClearAll.addEventListener('click', closeClearAllModal);
btnConfirmClearAll.addEventListener('click', executeClearAllRoutinesForever);

clearAllModal.addEventListener('click', (e) => {
  if (e.target === clearAllModal) closeClearAllModal();
});

// History modal events
btnOpenHistory.addEventListener('click', openHistoryModal);
btnCloseHistory.addEventListener('click', closeHistoryModal);
historyFilterStatus.addEventListener('change', renderHistoryList);
historyFilterRoutine.addEventListener('change', renderHistoryList);

historyModal.addEventListener('click', (e) => {
  if (e.target === historyModal) closeHistoryModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (tagsModal.classList.contains('open')) {
      closeTagsModal();
      return;
    }
    if (routineModal.classList.contains('open')) closeModal();
    if (deleteModal.classList.contains('open')) closeDeleteModal();
    if (clearAllModal.classList.contains('open')) closeClearAllModal();
    if (historyModal.classList.contains('open')) closeHistoryModal();
  }
});

// Quick Day Visibility Filters
btnShowAllDays.addEventListener('click', () => {
  state.visibleDays = DAYS.map((d) => d.id);
  saveState();
  renderAll();
});

btnShowWeekdays.addEventListener('click', () => {
  state.visibleDays = ['mon', 'tue', 'wed', 'thu', 'fri'];
  saveState();
  renderAll();
});

btnShowWeekend.addEventListener('click', () => {
  state.visibleDays = ['sat', 'sun'];
  saveState();
  renderAll();
});

// Week Navigation
btnPrevWeek.addEventListener('click', () => {
  currentWeekMonday = addDays(currentWeekMonday, -7);
  renderAll();
});

btnNextWeek.addEventListener('click', () => {
  currentWeekMonday = addDays(currentWeekMonday, 7);
  renderAll();
});

btnGoToday.addEventListener('click', () => {
  currentWeekMonday = getMonday(new Date());
  renderAll();
});

function renderAll() {
  renderWeekHeader();
  renderDayToggles();
  renderTagsVisibilityControls();
  renderWeeklyBoard();
}

/* =========================================================
   4-Digit Numeric PIN Configuration & Access Gate
   - First time in a browser/device: asks user to configure a 4-digit PIN.
   - Subsequent visits in a browser with a configured PIN: asks for the PIN to show content.
   ========================================================= */
function getStoredPin() {
  try {
    const val = localStorage.getItem(PIN_STORAGE_KEY);
    return val && /^\d{4}$/.test(val) ? val : null;
  } catch {
    return null;
  }
}

function saveStoredPin(pin) {
  try {
    localStorage.setItem(PIN_STORAGE_KEY, pin);
  } catch (err) {
    console.error('No se pudo guardar la clave en localStorage:', err);
  }
}

function getPinValueFromInputs(inputs) {
  return inputs.map((inp) => inp.value.trim()).join('');
}

function clearPinInputs(inputs) {
  inputs.forEach((inp) => {
    inp.value = '';
    inp.classList.remove('filled');
  });
}

function showPinError(msg) {
  pinErrorMsgEl.textContent = msg;
  pinErrorMsgEl.hidden = false;
  pinCardEl.classList.remove('shake');
  void pinCardEl.offsetWidth;
  pinCardEl.classList.add('shake');
}

function hidePinError() {
  pinErrorMsgEl.hidden = true;
  pinErrorMsgEl.textContent = '';
}

function openPinGate() {
  const existingPin = getStoredPin();
  isPinSetupMode = !existingPin;
  isAppUnlocked = false;

  appContainerEl.hidden = true;
  appContainerEl.setAttribute('aria-hidden', 'true');
  pinGateEl.hidden = false;
  pinGateEl.setAttribute('aria-hidden', 'false');

  clearPinInputs(primaryPinInputs);
  clearPinInputs(confirmPinInputs);
  hidePinError();

  if (isPinSetupMode) {
    pinModeBadgeEl.textContent = 'Primera vez en este navegador';
    pinGateTitleEl.textContent = 'Configura tu clave de acceso';
    pinGateSubtitleEl.innerHTML =
      'Crea una clave de <strong>4 dígitos numéricos</strong> para proteger tus rutinas en este dispositivo o navegador.';
    pinPrimaryLabelEl.textContent = 'Nueva clave de 4 dígitos';
    pinConfirmGroupEl.hidden = false;
    confirmPinInputs.forEach((inp) => inp.setAttribute('required', 'required'));
    btnPinSubmitEl.textContent = 'Guardar clave y mostrar contenido';
  } else {
    pinModeBadgeEl.textContent = 'Acceso protegido';
    pinGateTitleEl.textContent = 'Ingresa tu clave';
    pinGateSubtitleEl.innerHTML =
      'Escribe tu clave configurada de <strong>4 dígitos numéricos</strong> para desbloquear y ver el contenido.';
    pinPrimaryLabelEl.textContent = 'Clave de 4 dígitos';
    pinConfirmGroupEl.hidden = true;
    confirmPinInputs.forEach((inp) => inp.removeAttribute('required'));
    btnPinSubmitEl.textContent = 'Desbloquear contenido';
  }

  activePinInput = primaryPinInputs[0];
  setTimeout(() => {
    if (primaryPinInputs[0]) primaryPinInputs[0].focus();
  }, 40);
}

function unlockApplication() {
  isAppUnlocked = true;
  pinGateEl.hidden = true;
  pinGateEl.setAttribute('aria-hidden', 'true');
  appContainerEl.hidden = false;
  appContainerEl.setAttribute('aria-hidden', 'false');
  renderAll();
}

function handlePinSubmit(e) {
  if (e) e.preventDefault();
  hidePinError();

  const primaryPin = getPinValueFromInputs(primaryPinInputs);
  if (!/^\d{4}$/.test(primaryPin)) {
    showPinError('Debes ingresar exactamente 4 dígitos numéricos (0-9).');
    const firstEmpty = primaryPinInputs.find((inp) => !/^\d$/.test(inp.value));
    if (firstEmpty) firstEmpty.focus();
    return;
  }

  if (isPinSetupMode) {
    const confirmPin = getPinValueFromInputs(confirmPinInputs);
    if (!/^\d{4}$/.test(confirmPin)) {
      showPinError('Confirma los 4 dígitos numéricos en el segundo campo.');
      const firstEmptyConfirm = confirmPinInputs.find((inp) => !/^\d$/.test(inp.value));
      if (firstEmptyConfirm) firstEmptyConfirm.focus();
      return;
    }

    if (primaryPin !== confirmPin) {
      showPinError('Las claves no coinciden. Verifica e inténtalo de nuevo.');
      clearPinInputs(confirmPinInputs);
      if (confirmPinInputs[0]) confirmPinInputs[0].focus();
      return;
    }

    saveStoredPin(primaryPin);
    unlockApplication();
  } else {
    const storedPin = getStoredPin();
    if (primaryPin !== storedPin) {
      showPinError('Clave incorrecta. Inténtalo nuevamente.');
      clearPinInputs(primaryPinInputs);
      if (primaryPinInputs[0]) primaryPinInputs[0].focus();
      return;
    }
    unlockApplication();
  }
}

function getAllActivePinInputs() {
  return isPinSetupMode
    ? [...primaryPinInputs, ...confirmPinInputs]
    : [...primaryPinInputs];
}

function wirePinInputsGroup(inputs, isPrimaryGroup) {
  inputs.forEach((input, idx) => {
    input.addEventListener('focus', () => {
      activePinInput = input;
      input.select();
    });

    input.addEventListener('input', () => {
      hidePinError();
      const digitsOnly = input.value.replace(/\D/g, '');
      if (!digitsOnly) {
        input.value = '';
        input.classList.remove('filled');
        return;
      }

      input.value = digitsOnly.slice(-1);
      input.classList.add('filled');

      if (idx < inputs.length - 1) {
        inputs[idx + 1].focus();
      } else if (isPrimaryGroup && isPinSetupMode && confirmPinInputs[0]) {
        confirmPinInputs[0].focus();
      } else if (!isPinSetupMode && idx === inputs.length - 1) {
        const currentPin = getPinValueFromInputs(primaryPinInputs);
        if (/^\d{4}$/.test(currentPin)) {
          handlePinSubmit();
        }
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        hidePinError();
        if (input.value) {
          input.value = '';
          input.classList.remove('filled');
          e.preventDefault();
        } else if (idx > 0) {
          inputs[idx - 1].value = '';
          inputs[idx - 1].classList.remove('filled');
          inputs[idx - 1].focus();
          e.preventDefault();
        } else if (!isPrimaryGroup && isPinSetupMode) {
          const lastPrimary = primaryPinInputs[primaryPinInputs.length - 1];
          if (lastPrimary) {
            lastPrimary.value = '';
            lastPrimary.classList.remove('filled');
            lastPrimary.focus();
            e.preventDefault();
          }
        }
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        inputs[idx - 1].focus();
        e.preventDefault();
      } else if (e.key === 'ArrowRight' && idx < inputs.length - 1) {
        inputs[idx + 1].focus();
        e.preventDefault();
      } else if (
        e.key.length === 1 &&
        !/\d/.test(e.key) &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
      }
    });

    input.addEventListener('paste', (e) => {
      e.preventDefault();
      hidePinError();
      const pasted = (e.clipboardData || window.clipboardData)
        .getData('text')
        .replace(/\D/g, '');
      if (!pasted) return;

      for (let i = 0; i < pasted.length && idx + i < inputs.length; i++) {
        inputs[idx + i].value = pasted[i];
        inputs[idx + i].classList.add('filled');
      }

      const nextFocusIdx = Math.min(idx + pasted.length, inputs.length - 1);
      inputs[nextFocusIdx].focus();

      if (!isPinSetupMode) {
        const currentPin = getPinValueFromInputs(primaryPinInputs);
        if (/^\d{4}$/.test(currentPin)) {
          handlePinSubmit();
        }
      }
    });
  });
}

wirePinInputsGroup(primaryPinInputs, true);
wirePinInputsGroup(confirmPinInputs, false);

// On-screen numeric keypad buttons
document.querySelectorAll('.pin-key[data-key]').forEach((btn) => {
  btn.addEventListener('click', () => {
    hidePinError();
    const digit = btn.getAttribute('data-key');
    const allInputs = getAllActivePinInputs();

    let targetInput =
      activePinInput && allInputs.includes(activePinInput) && !activePinInput.value
        ? activePinInput
        : allInputs.find((inp) => !inp.value);

    if (!targetInput) {
      targetInput = activePinInput || allInputs[allInputs.length - 1];
    }

    if (targetInput) {
      targetInput.value = digit;
      targetInput.classList.add('filled');
      const currentIdx = allInputs.indexOf(targetInput);
      if (currentIdx !== -1 && currentIdx < allInputs.length - 1) {
        allInputs[currentIdx + 1].focus();
      } else {
        targetInput.focus();
        if (!isPinSetupMode) {
          const currentPin = getPinValueFromInputs(primaryPinInputs);
          if (/^\d{4}$/.test(currentPin)) {
            handlePinSubmit();
          }
        }
      }
    }
  });
});

btnPinClearEl.addEventListener('click', () => {
  hidePinError();
  clearPinInputs(primaryPinInputs);
  clearPinInputs(confirmPinInputs);
  if (primaryPinInputs[0]) primaryPinInputs[0].focus();
});

btnPinBackspaceEl.addEventListener('click', () => {
  hidePinError();
  const allInputs = getAllActivePinInputs();
  const filledInputs = allInputs.filter((inp) => inp.value !== '');
  if (filledInputs.length > 0) {
    const lastFilled = filledInputs[filledInputs.length - 1];
    lastFilled.value = '';
    lastFilled.classList.remove('filled');
    lastFilled.focus();
  } else if (primaryPinInputs[0]) {
    primaryPinInputs[0].focus();
  }
});

pinGateFormEl.addEventListener('submit', handlePinSubmit);

if (btnLockAppEl) {
  btnLockAppEl.addEventListener('click', () => {
    openPinGate();
  });
}

// Initial boot: Always ask for PIN (or setup on first visit in this browser) before showing content
openPinGate();
