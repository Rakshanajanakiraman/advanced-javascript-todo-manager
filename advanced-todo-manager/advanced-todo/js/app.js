/**
 * ══════════════════════════════════════════════════
 *  TASKFLOW — Advanced To-Do Manager
 *  app.js · Vanilla JS ES6+ · Zero Dependencies
 * ══════════════════════════════════════════════════
 *
 *  Architecture
 *  ─────────────
 *  1.  Constants & Config
 *  2.  Centralised State
 *  3.  LocalStorage Layer
 *  4.  ID & Date Utilities
 *  5.  CRUD Operations
 *  6.  Derived Data (filter + search)
 *  7.  DOM References
 *  8.  Dashboard Renderer
 *  9.  Task Element Builder
 *  10. Main List Renderer
 *  11. Empty State Manager
 *  12. Search Highlighting
 *  13. Priority Selection (Add Form)
 *  14. Event Delegation — Task List
 *  15. Add Task Events
 *  16. Search Events
 *  17. Filter Events
 *  18. Clear Completed
 *  19. App Init
 */

'use strict';

/* ══════════════════════════════════════════════════
   1. CONSTANTS & CONFIG
   ══════════════════════════════════════════════════ */
const STORAGE_KEY = 'taskflow_v2_tasks';

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

const FILTER_LABELS = {
  all:       { empty: 'No tasks yet.',          sub: 'Add your first task above.' },
  active:    { empty: 'No active tasks.',        sub: 'All tasks are complete — nice work!' },
  completed: { empty: 'No completed tasks yet.', sub: 'Complete a task to see it here.' },
  high:      { empty: 'No high-priority tasks.', sub: 'Set a task to High to see it here.' },
  medium:    { empty: 'No medium-priority tasks.', sub: '' },
  low:       { empty: 'No low-priority tasks.',  sub: '' },
};

/* ══════════════════════════════════════════════════
   2. CENTRALISED STATE
   ══════════════════════════════════════════════════ */
/**
 * Single source of truth.
 * Every UI read derives from here; the DOM is never queried for data.
 *
 * @typedef {{
 *   id:          string,
 *   title:       string,
 *   completed:   boolean,
 *   priority:    'high'|'medium'|'low',
 *   createdAt:   number,
 *   updatedAt:   number
 * }} Task
 *
 * @type {{ tasks: Task[], filter: string, searchQuery: string }}
 */
const state = {
  tasks:       [],
  filter:      'all',
  searchQuery: '',
};

/* ══════════════════════════════════════════════════
   3. LOCALSTORAGE LAYER
   ══════════════════════════════════════════════════ */
/** Persist current task array to localStorage */
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
  } catch (e) {
    console.warn('LocalStorage write failed:', e);
  }
}

/** Hydrate state.tasks from localStorage on boot */
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state.tasks = raw ? JSON.parse(raw) : [];
  } catch {
    state.tasks = [];
  }
}

/* ══════════════════════════════════════════════════
   4. ID & DATE UTILITIES
   ══════════════════════════════════════════════════ */
/**
 * Returns a cryptographically unique string ID.
 * Falls back gracefully when crypto API is unavailable.
 * @returns {string}
 */
function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Formats a Unix timestamp as a human-readable short date string.
 * @param {number} ts   Unix ms timestamp
 * @returns {string}    e.g. "Jun 28, 2:14 PM"
 */
function formatDate(ts) {
  return new Date(ts).toLocaleString('en-US', {
    month: 'short',
    day:   'numeric',
    hour:  'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Returns a relative label like "2 min ago" / "3 days ago".
 * Falls back to absolute date beyond 7 days.
 * @param {number} ts
 * @returns {string}
 */
function relativeTime(ts) {
  const diffMs  = Date.now() - ts;
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHr  = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1)   return 'just now';
  if (diffMin < 60)  return `${diffMin}m ago`;
  if (diffHr  < 24)  return `${diffHr}h ago`;
  if (diffDay < 7)   return `${diffDay}d ago`;
  return formatDate(ts);
}

/* ══════════════════════════════════════════════════
   5. CRUD OPERATIONS
   ══════════════════════════════════════════════════ */
/**
 * Creates a new task and prepends it to state.tasks.
 * @param {string} title
 * @param {'high'|'medium'|'low'} priority
 * @returns {boolean} false if title is blank
 */
function addTask(title, priority = 'medium') {
  const trimmed = title.trim();
  if (!trimmed) return false;

  const now = Date.now();
  /** @type {Task} */
  const task = {
    id:        uid(),
    title:     trimmed,
    completed: false,
    priority,
    createdAt: now,
    updatedAt: now,
  };

  state.tasks.unshift(task); // newest first
  saveTasks();
  return true;
}

/**
 * Updates a task's title and/or priority, and stamps updatedAt.
 * @param {string} id
 * @param {string} newTitle
 * @param {'high'|'medium'|'low'} newPriority
 * @returns {boolean} false if title is blank
 */
function updateTask(id, newTitle, newPriority) {
  const trimmed = newTitle.trim();
  if (!trimmed) return false;

  const task = state.tasks.find(t => t.id === id);
  if (!task) return false;

  task.title     = trimmed;
  task.priority  = newPriority || task.priority;
  task.updatedAt = Date.now();

  saveTasks();
  return true;
}

/**
 * Removes a task by ID.
 * @param {string} id
 */
function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveTasks();
}

/**
 * Toggles the completed flag on a task.
 * @param {string} id
 */
function toggleTask(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  task.updatedAt = Date.now();
  saveTasks();
}

/**
 * Deletes every completed task.
 */
function clearCompleted() {
  state.tasks = state.tasks.filter(t => !t.completed);
  saveTasks();
}

/* ══════════════════════════════════════════════════
   6. DERIVED DATA — filter + search
   ══════════════════════════════════════════════════ */
/**
 * Applies state.filter and state.searchQuery to state.tasks.
 * Returns a sorted, filtered, searched subset.
 * @returns {Task[]}
 */
function getVisibleTasks() {
  const q = state.searchQuery.toLowerCase().trim();

  return state.tasks
    // 1. Filter
    .filter(t => {
      switch (state.filter) {
        case 'active':    return !t.completed;
        case 'completed': return  t.completed;
        case 'high':      return t.priority === 'high';
        case 'medium':    return t.priority === 'medium';
        case 'low':       return t.priority === 'low';
        default:          return true;
      }
    })
    // 2. Search
    .filter(t => !q || t.title.toLowerCase().includes(q))
    // 3. Sort: priority (high→low), then newest
    .sort((a, b) =>
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
      b.createdAt - a.createdAt
    );
}

/* ══════════════════════════════════════════════════
   7. DOM REFERENCES
   ══════════════════════════════════════════════════ */
const taskInput          = document.getElementById('taskInput');
const addBtn             = document.getElementById('addBtn');
const searchInput        = document.getElementById('searchInput');
const clearSearchBtn     = document.getElementById('clearSearch');
const taskList           = document.getElementById('taskList');
const emptyState         = document.getElementById('emptyState');
const emptyTitle         = document.getElementById('emptyTitle');
const emptySub           = document.getElementById('emptySub');
const validationMsg      = document.getElementById('validationMsg');
const clearCompletedBtn  = document.getElementById('clearCompletedBtn');
const filterPills        = document.querySelectorAll('.filter-pill');
const prioBtns           = document.querySelectorAll('.prio-btn');

// Dashboard
const dashTotal     = document.getElementById('dashTotal');
const dashCompleted = document.getElementById('dashCompleted');
const dashPending   = document.getElementById('dashPending');
const dashRate      = document.getElementById('dashRate');
const rateBar       = document.getElementById('rateBar');

/* ══════════════════════════════════════════════════
   8. DASHBOARD RENDERER
   ══════════════════════════════════════════════════ */
/**
 * Syncs all four stat cards with current state.tasks.
 * Called on every render cycle.
 */
function renderDashboard() {
  const total     = state.tasks.length;
  const completed = state.tasks.filter(t => t.completed).length;
  const pending   = total - completed;
  const rate      = total === 0 ? 0 : Math.round((completed / total) * 100);

  dashTotal.textContent     = total;
  dashCompleted.textContent = completed;
  dashPending.textContent   = pending;
  dashRate.textContent      = `${rate}%`;
  rateBar.style.width       = `${rate}%`;
}

/* ══════════════════════════════════════════════════
   9. TASK ELEMENT BUILDER
   ══════════════════════════════════════════════════ */
/**
 * Builds a <li> element for one task.
 * No innerHTML for structure — only textContent/createElement.
 *
 * @param {Task}   task
 * @param {string} query  current search query for highlight
 * @returns {HTMLLIElement}
 */
function buildTaskElement(task, query) {
  /* li */
  const li = document.createElement('li');
  li.className  = `task-item${task.completed ? ' completed' : ''}`;
  li.dataset.id = task.id;
  li.dataset.priority = task.priority;

  /* checkbox */
  const cb = document.createElement('input');
  cb.type      = 'checkbox';
  cb.className = 'task-checkbox';
  cb.checked   = task.completed;
  cb.setAttribute('aria-label', `Mark "${task.title}" as ${task.completed ? 'active' : 'complete'}`);

  /* ─ body ─ */
  const body = document.createElement('div');
  body.className = 'task-body';

  /* — VIEW mode — */
  const view = document.createElement('div');
  view.className = 'task-view';

  const titleEl = document.createElement('p');
  titleEl.className = 'task-title';
  // Search highlight
  if (query) {
    titleEl.innerHTML = highlightText(task.title, query);
  } else {
    titleEl.textContent = task.title;
  }

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const badge = document.createElement('span');
  badge.className = `task-priority-badge badge--${task.priority}`;
  badge.textContent = task.priority;

  const ts = document.createElement('span');
  ts.className = 'task-timestamp';

  const dot = document.createElement('span');
  dot.className = 'ts-dot';
  dot.textContent = '·';

  const createdSpan = document.createElement('span');
  createdSpan.title = `Created: ${formatDate(task.createdAt)}`;
  createdSpan.textContent = relativeTime(task.createdAt);

  // Show "edited" if updatedAt differs meaningfully
  if (task.updatedAt - task.createdAt > 5000) {
    const editedDot = dot.cloneNode(true);
    const editedSpan = document.createElement('span');
    editedSpan.title       = `Edited: ${formatDate(task.updatedAt)}`;
    editedSpan.textContent = `edited ${relativeTime(task.updatedAt)}`;
    ts.appendChild(editedDot);
    ts.appendChild(editedSpan);
  }

  meta.appendChild(badge);
  meta.appendChild(dot.cloneNode(true));
  meta.appendChild(createdSpan);
  meta.appendChild(ts);

  view.appendChild(titleEl);
  view.appendChild(meta);

  /* — EDIT mode — */
  const editZone = document.createElement('div');
  editZone.className = 'task-edit';

  const editInput = document.createElement('input');
  editInput.type        = 'text';
  editInput.className   = 'task-edit-input';
  editInput.value       = task.title;
  editInput.maxLength   = 140;
  editInput.setAttribute('aria-label', 'Edit task title');

  // Edit priority buttons
  const editPrioWrap = document.createElement('div');
  editPrioWrap.className = 'edit-prio-group';
  editPrioWrap.setAttribute('role', 'group');
  editPrioWrap.setAttribute('aria-label', 'Change priority');

  ['high', 'medium', 'low'].forEach(p => {
    const pb = document.createElement('button');
    pb.type      = 'button';
    pb.className = `eprio-btn eprio-btn--${p === 'medium' ? 'med' : p}${task.priority === p ? ' active' : ''}`;
    pb.dataset.eprio = p;
    pb.textContent = p.charAt(0).toUpperCase() + p.slice(1);
    editPrioWrap.appendChild(pb);
  });

  const saveCancelWrap = document.createElement('div');
  saveCancelWrap.className = 'save-cancel-wrap';

  const saveBtn = document.createElement('button');
  saveBtn.type      = 'button';
  saveBtn.className = 'mini-btn mini-btn--save task-btn--save';
  saveBtn.textContent = 'Save';

  const cancelBtn = document.createElement('button');
  cancelBtn.type      = 'button';
  cancelBtn.className = 'mini-btn task-btn--cancel';
  cancelBtn.textContent = 'Cancel';

  saveCancelWrap.appendChild(editPrioWrap);
  saveCancelWrap.appendChild(saveBtn);
  saveCancelWrap.appendChild(cancelBtn);

  editZone.appendChild(editInput);
  editZone.appendChild(saveCancelWrap);

  body.appendChild(view);
  body.appendChild(editZone);

  /* ─ actions (top-right) ─ */
  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editBtn   = makeBtn('✏', 'task-btn--edit',   `Edit "${task.title}"`);
  const deleteBtn = makeBtn('✕', 'task-btn--delete', `Delete "${task.title}"`);

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.appendChild(cb);
  li.appendChild(body);
  li.appendChild(actions);

  return li;
}

/** @param {string} t  @param {string} cls  @param {string} label */
function makeBtn(t, cls, label) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `task-btn ${cls}`;
  b.textContent = t;
  b.setAttribute('aria-label', label);
  return b;
}

/* ══════════════════════════════════════════════════
   10. MAIN LIST RENDERER
   ══════════════════════════════════════════════════ */
/**
 * Full re-render of the task list and dashboard.
 * Always called after any state mutation.
 */
function render() {
  const visible = getVisibleTasks();
  const q       = state.searchQuery.toLowerCase().trim();

  taskList.innerHTML = '';

  if (visible.length === 0) {
    showEmptyState(q);
  } else {
    hideEmptyState();
    const frag = document.createDocumentFragment();
    visible.forEach(task => frag.appendChild(buildTaskElement(task, q)));
    taskList.appendChild(frag);
  }

  renderDashboard();
}

/* ══════════════════════════════════════════════════
   11. EMPTY STATE MANAGER
   ══════════════════════════════════════════════════ */
function showEmptyState(query) {
  emptyState.classList.remove('hidden');
  if (query) {
    emptyTitle.textContent = `No tasks match "${query}".`;
    emptySub.textContent   = 'Try a different search term.';
  } else {
    const labels = FILTER_LABELS[state.filter] || FILTER_LABELS.all;
    emptyTitle.textContent = labels.empty;
    emptySub.textContent   = labels.sub;
  }
}

function hideEmptyState() {
  emptyState.classList.add('hidden');
}

/* ══════════════════════════════════════════════════
   12. SEARCH HIGHLIGHTING
   ══════════════════════════════════════════════════ */
/**
 * Wraps matched substring in a <mark class="highlight"> span.
 * Does NOT use innerHTML from user input — escapes first.
 * @param {string} text
 * @param {string} query
 * @returns {string} safe HTML string
 */
function highlightText(text, query) {
  const escaped = escapeHtml(text);
  const escapedQ = escapeHtml(query);
  const re = new RegExp(`(${escapedQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return escaped.replace(re, '<mark class="highlight">$1</mark>');
}

/** Escapes HTML special chars to prevent XSS */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ══════════════════════════════════════════════════
   13. PRIORITY SELECTION (Add Form)
   ══════════════════════════════════════════════════ */
let selectedPriority = 'medium';

/** Activates a priority button in the add form */
prioBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    prioBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    selectedPriority = btn.dataset.priority;
  });
});

/* ══════════════════════════════════════════════════
   14. EVENT DELEGATION — Task List
   ══════════════════════════════════════════════════ */
/**
 * One click listener handles all task interactions.
 * Avoids per-task listeners and works on dynamically added elements.
 */
taskList.addEventListener('click', e => {
  const li = e.target.closest('.task-item');
  if (!li) return;
  const id = li.dataset.id;

  /* ─ Checkbox toggle ─ */
  if (e.target.classList.contains('task-checkbox')) {
    toggleTask(id);
    render();
    return;
  }

  /* ─ Edit button ─ */
  if (e.target.classList.contains('task-btn--edit')) {
    enterEditMode(li);
    return;
  }

  /* ─ Save button ─ */
  if (e.target.classList.contains('task-btn--save') || e.target.closest('.task-btn--save')) {
    commitEdit(li, id);
    return;
  }

  /* ─ Cancel button ─ */
  if (e.target.classList.contains('task-btn--cancel') || e.target.closest('.task-btn--cancel')) {
    render(); // discard — re-render from state
    return;
  }

  /* ─ Delete button ─ */
  if (e.target.classList.contains('task-btn--delete')) {
    const task = state.tasks.find(t => t.id === id);
    if (window.confirm(`Delete "${task?.title || 'this task'}"?`)) {
      deleteTask(id);
      render();
    }
    return;
  }

  /* ─ Edit-zone priority buttons ─ */
  if (e.target.dataset.eprio) {
    const editPrioWrap = li.querySelector('.edit-prio-group');
    editPrioWrap.querySelectorAll('.eprio-btn').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    return;
  }
});

/* Keyboard inside edit input */
taskList.addEventListener('keydown', e => {
  const editInput = e.target.closest('.task-edit-input');
  if (!editInput) return;

  const li = editInput.closest('.task-item');
  const id = li?.dataset.id;

  if (e.key === 'Enter')  { e.preventDefault(); commitEdit(li, id); }
  if (e.key === 'Escape') { e.preventDefault(); render(); }
});

/* ── Edit mode helpers ─────────────────────────── */
function enterEditMode(li) {
  li.classList.add('editing');
  const inp = li.querySelector('.task-edit-input');
  inp.focus();
  inp.setSelectionRange(inp.value.length, inp.value.length);
}

function commitEdit(li, id) {
  const inp         = li.querySelector('.task-edit-input');
  const activeEprio = li.querySelector('.eprio-btn.active');
  const newPriority = activeEprio?.dataset.eprio || state.tasks.find(t => t.id === id)?.priority;

  if (!updateTask(id, inp.value, newPriority)) {
    showValidation('Title cannot be empty.');
    inp.focus();
    return;
  }
  render();
}

/* ══════════════════════════════════════════════════
   15. ADD TASK EVENTS
   ══════════════════════════════════════════════════ */
let validationTimer = null;

function showValidation(msg) {
  validationMsg.textContent = msg;
  validationMsg.classList.add('visible');
  clearTimeout(validationTimer);
  validationTimer = setTimeout(() => validationMsg.classList.remove('visible'), 2800);
}

function handleAdd() {
  if (!addTask(taskInput.value, selectedPriority)) {
    showValidation('Task title cannot be empty.');
    taskInput.focus();
    return;
  }
  taskInput.value = '';
  taskInput.focus();
  render();
}

addBtn.addEventListener('click', handleAdd);
taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(); } });

/* ══════════════════════════════════════════════════
   16. SEARCH EVENTS
   ══════════════════════════════════════════════════ */
searchInput.addEventListener('input', () => {
  state.searchQuery = searchInput.value;
  clearSearchBtn.hidden = !state.searchQuery;
  render();
});

clearSearchBtn.addEventListener('click', () => {
  searchInput.value = '';
  state.searchQuery = '';
  clearSearchBtn.hidden = true;
  searchInput.focus();
  render();
});

/* ══════════════════════════════════════════════════
   17. FILTER EVENTS
   ══════════════════════════════════════════════════ */
filterPills.forEach(pill => {
  pill.addEventListener('click', () => {
    filterPills.forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    state.filter = pill.dataset.filter;
    render();
  });
});

/* ══════════════════════════════════════════════════
   18. CLEAR COMPLETED
   ══════════════════════════════════════════════════ */
clearCompletedBtn.addEventListener('click', () => {
  const count = state.tasks.filter(t => t.completed).length;
  if (!count) return;
  if (window.confirm(`Remove all ${count} completed task${count > 1 ? 's' : ''}?`)) {
    clearCompleted();
    render();
  }
});

/* ══════════════════════════════════════════════════
   19. APP INIT
   ══════════════════════════════════════════════════ */
function init() {
  loadTasks();
  render();
}

init();
