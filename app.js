const storageKey = "shakti-ai-tasks";
let tasks = JSON.parse(localStorage.getItem(storageKey) || "[]");
let deferredPrompt;

const taskForm = document.querySelector("#taskForm");
const taskList = document.querySelector("#taskList");
const installButton = document.querySelector("#installButton");

function saveTasks() {
  localStorage.setItem(storageKey, JSON.stringify(tasks));
  render();
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function isToday(value) {
  const date = new Date(value);
  const now = new Date();
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
}

function render() {
  tasks.sort((a, b) => new Date(a.due) - new Date(b.due));
  taskList.innerHTML = tasks.length ? tasks.map(task => `
    <article class="task ${task.priority} ${task.done ? "done" : ""}">
      <input type="checkbox" aria-label="Mark ${escapeHtml(task.title)} complete" data-action="toggle" data-id="${task.id}" ${task.done ? "checked" : ""}>
      <div>
        <h3>${escapeHtml(task.title)}</h3>
        <p>${escapeHtml(task.category)} · ${new Date(task.due).toLocaleString()} · ${task.priority.toUpperCase()}</p>
      </div>
      <button type="button" data-action="delete" data-id="${task.id}" aria-label="Delete ${escapeHtml(task.title)}">Delete</button>
    </article>
  `).join("") : '<p class="empty">No tasks in the queue.</p>';

  document.querySelector("#openCount").textContent = tasks.filter(task => !task.done).length;
  document.querySelector("#todayCount").textContent = tasks.filter(task => isToday(task.due) && !task.done).length;
  document.querySelector("#criticalCount").textContent = tasks.filter(task => task.priority === "critical" && !task.done).length;
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  tasks.push({
    id: crypto.randomUUID(),
    title: document.querySelector("#taskTitle").value.trim(),
    category: document.querySelector("#taskCategory").value,
    priority: document.querySelector("#taskPriority").value,
    due: document.querySelector("#taskDue").value,
    done: false
  });
  taskForm.reset();
  saveTasks();
});

taskList.addEventListener("click", event => {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  const id = control.dataset.id;
  if (control.dataset.action === "toggle") {
    tasks = tasks.map(task => task.id === id ? { ...task, done: control.checked } : task);
  } else if (control.dataset.action === "delete") {
    tasks = tasks.filter(task => task.id !== id);
  }
  saveTasks();
});

document.querySelector("#clearCompleted").addEventListener("click", () => {
  tasks = tasks.filter(task => !task.done);
  saveTasks();
});

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installButton.hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
}

render();
