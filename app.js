"use strict";

const storageKey = "sudip-taskflow-items-v1";
const defaultTasks = [
  { id: "task-1", title: "Plan the week", priority: "High", done: false },
  { id: "task-2", title: "Review project notes", priority: "Normal", done: false },
  { id: "task-3", title: "Make time to learn", priority: "Low", done: true },
];
const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const priorityInput = document.querySelector("#task-priority");
const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const taskStatus = document.querySelector("#task-status");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
let activeFilter = "all";
let tasks = loadTasks();

function setStatus(message, kind = "") {
  taskStatus.textContent = message;
  taskStatus.dataset.kind = kind;
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) {
      return defaultTasks;
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every((task) =>
      task && typeof task.id === "string" && typeof task.title === "string"
      && typeof task.done === "boolean" && typeof task.priority === "string"
    )) {
      throw new Error("Saved task data has an unexpected format.");
    }
    return parsed;
  } catch (error) {
    setStatus(`Could not load saved tasks: ${error instanceof Error ? error.message : "storage is unavailable"}`, "error");
    return defaultTasks;
  }
}

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    setStatus("Changes saved in this browser.", "success");
  } catch (error) {
    setStatus(`Could not save your changes: ${error instanceof Error ? error.message : "browser storage is unavailable"}`, "error");
  }
}

function renderTasks() {
  const visible = tasks.filter((task) => {
    if (activeFilter === "active") return !task.done;
    if (activeFilter === "done") return task.done;
    return true;
  });
  taskList.replaceChildren();
  const remaining = tasks.filter((task) => !task.done).length;
  taskCount.textContent = `${remaining} ${remaining === 1 ? "task" : "tasks"} remaining`;

  if (visible.length === 0) {
    const empty = document.createElement("li");
    empty.className = "task-empty";
    empty.textContent = "No tasks here. Add a task above to get started.";
    taskList.append(empty);
    return;
  }

  visible.forEach((task) => {
    const row = document.createElement("li");
    row.className = `task-row${task.done ? " task-row--done" : ""}`;
    const main = document.createElement("div");
    main.className = "task-row__main";
    const toggle = document.createElement("button");
    toggle.className = "task-row__toggle";
    toggle.type = "button";
    toggle.dataset.toggle = task.id;
    toggle.setAttribute("aria-label", task.done ? `Mark ${task.title} as active` : `Complete ${task.title}`);
    toggle.setAttribute("aria-pressed", String(task.done));
    if (task.done) {
      toggle.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
    }
    const content = document.createElement("div");
    const title = document.createElement("p");
    title.className = "task-row__title";
    title.textContent = task.title;
    const meta = document.createElement("p");
    meta.className = "task-row__meta";
    meta.textContent = task.priority;
    content.append(title, meta);
    main.append(toggle, content);

    const remove = document.createElement("button");
    remove.className = "icon-button";
    remove.type = "button";
    remove.dataset.delete = task.id;
    remove.setAttribute("aria-label", `Delete ${task.title}`);
    remove.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg>';
    row.append(main, remove);
    taskList.append(row);
  });
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) {
    setStatus("Enter a task before adding it.", "error");
    taskInput.focus();
    return;
  }
  tasks.unshift({ id: crypto.randomUUID(), title, priority: priorityInput.value, done: false });
  taskInput.value = "";
  saveTasks();
  renderTasks();
  taskInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    renderTasks();
  });
});

taskList.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-toggle]");
  const remove = event.target.closest("[data-delete]");
  if (toggle) {
    tasks = tasks.map((task) => task.id === toggle.dataset.toggle ? { ...task, done: !task.done } : task);
    saveTasks();
    renderTasks();
  } else if (remove) {
    tasks = tasks.filter((task) => task.id !== remove.dataset.delete);
    saveTasks();
    renderTasks();
  }
});

clearCompletedButton.addEventListener("click", () => {
  const previousCount = tasks.length;
  tasks = tasks.filter((task) => !task.done);
  if (tasks.length === previousCount) {
    setStatus("There are no completed tasks to clear.");
    return;
  }
  saveTasks();
  renderTasks();
});

renderTasks();
