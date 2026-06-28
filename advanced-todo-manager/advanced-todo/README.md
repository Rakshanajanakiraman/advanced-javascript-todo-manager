# TaskFlow — Advanced To-Do Manager

An advanced, state-driven task management application built with pure HTML5, CSS3, and Vanilla JavaScript ES6+. Zero frameworks. Zero dependencies. Portfolio-ready.

---

## Features

| Feature | Details |
|---|---|
| ✅ Create Task | Enter + button, with priority selection |
| ✅ Edit Task | Inline edit with title + priority change |
| ✅ Delete Task | With confirmation dialog |
| ✅ Complete / Uncomplete | Checkbox toggle |
| ✅ Search Tasks | Live highlighting of matched text |
| ✅ Filter: All / Active / Done | Instant re-render from state |
| ✅ Filter: High / Medium / Low | Priority-based filtering |
| ✅ Priority Levels | High · Medium · Low with color coding |
| ✅ Created Date | Relative ("2h ago") with absolute tooltip |
| ✅ Last Updated Date | Shows "edited" label after changes |
| ✅ Statistics Dashboard | Total · Done · Pending · Completion % |
| ✅ Completion Rate Bar | Animated live progress bar |
| ✅ Clear Completed | Bulk delete with confirmation |
| ✅ Empty State Messages | Context-aware (per filter/search) |
| ✅ Responsive Design | Mobile-first, 2-col stats on mobile |
| ✅ Event Delegation | Single listener handles all task events |
| ✅ LocalStorage Persistence | Auto-save + auto-load on every change |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Markup | HTML5 (semantic, ARIA-labelled) |
| Styles | CSS3 (Custom Properties, Grid, Flexbox) |
| Logic | Vanilla JavaScript ES6+ |
| Persistence | `window.localStorage` |
| Fonts | DM Sans + DM Mono (Google Fonts) |

---

## Folder Structure

```
advanced-todo/
├── index.html          ← Semantic HTML shell
├── css/
│   └── style.css       ← Design tokens → layout → components
├── js/
│   └── app.js          ← State · CRUD · Render · Events (19 sections)
├── assets/             ← Reserved for icons/images
└── README.md
```

---

## Getting Started

No build step required.

```bash
# Unzip and open
unzip advanced-todo.zip
open advanced-todo/index.html
```

---

## State Structure

```js
const state = {
  tasks:       [],     // Array of Task objects
  filter:      'all',  // 'all'|'active'|'completed'|'high'|'medium'|'low'
  searchQuery: '',     // current search string
};
```

Each task object:

```js
{
  id:        'uuid-string',
  title:     'Design the landing page',
  completed: false,
  priority:  'high',           // 'high' | 'medium' | 'low'
  createdAt: 1700000000000,    // Unix ms timestamp
  updatedAt: 1700000500000,    // Stamped on every edit/toggle
}
```

---

## State Flow

```
User Action
    │
    ▼
CRUD Function (addTask / updateTask / deleteTask / toggleTask)
    │
    ├── mutates state.tasks
    ├── saveTasks()  →  localStorage.setItem(...)
    └── render()
            │
            ├── getVisibleTasks()  ← applies filter + search + sort
            ├── buildTaskElement() ← createElement, no innerHTML for structure
            ├── renderDashboard()  ← syncs all 4 stat cards
            └── showEmptyState() / hideEmptyState()
```

---

## Event Delegation

A **single `click` listener** on the `<ul>` handles every task action:

```js
taskList.addEventListener('click', e => {
  const li = e.target.closest('.task-item');
  if (!li) return;

  if (e.target.classList.contains('task-checkbox'))   toggleTask(id);
  if (e.target.classList.contains('task-btn--edit'))  enterEditMode(li);
  if (e.target.classList.contains('task-btn--save'))  commitEdit(li, id);
  if (e.target.classList.contains('task-btn--delete')) deleteTask(id);
  // ...
});
```

Benefits: works on dynamically added elements, no listener leaks, single point of maintenance.

---

## Search Highlighting

Matched substrings are wrapped in `<mark class="highlight">` using a safe pipeline:

```
raw title → escapeHtml() → regex replace → innerHTML
```

User input is always escaped before being placed into a regex or innerHTML, preventing XSS.

---

## LocalStorage

```js
// Save
localStorage.setItem('taskflow_v2_tasks', JSON.stringify(state.tasks));

// Load
const raw = localStorage.getItem('taskflow_v2_tasks');
state.tasks = raw ? JSON.parse(raw) : [];
```

Data is persisted after every mutation and loaded automatically on `init()`.

---

## Statistics Dashboard

| Stat | Derivation |
|---|---|
| Total | `state.tasks.length` |
| Done | `tasks.filter(t => t.completed).length` |
| Pending | `Total - Done` |
| Rate | `Math.round((Done / Total) * 100)` |

The rate bar animates via CSS `transition: width 400ms ease`.

---

## Future Enhancements

- [ ] Drag-and-drop reordering
- [ ] Due dates with overdue highlighting
- [ ] Tags / categories
- [ ] Dark mode toggle
- [ ] Export to JSON / CSV
- [ ] Undo last action (toast + 5s timer)
- [ ] Cloud sync via REST API

---

## Author

**Rakshana**  
AI & ML Student  

*Built as an internship-ready, portfolio-quality project demonstrating advanced Vanilla JavaScript: state management, CRUD, event delegation, LocalStorage, search, filtering, priority logic, timestamps, and responsive UI — all without a single framework.*
