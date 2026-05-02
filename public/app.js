const state = {
  selectedProjectId: null,
  snapshot: null
};

const mode = document.querySelector("#mode");
const projectName = document.querySelector("#projectName");
const note = document.querySelector("#note");
const ingest = document.querySelector("#ingest");
const refreshBrief = document.querySelector("#refreshBrief");
const brief = document.querySelector("#brief");
const actions = document.querySelector("#actions");
const memories = document.querySelector("#memories");

await loadState();

ingest.addEventListener("click", async () => {
  ingest.disabled = true;
  ingest.textContent = "Ingesting...";
  try {
    const response = await fetch("/api/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectName: projectName.value, note: note.value })
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Failed to ingest note");
    state.selectedProjectId = payload.projectId;
    state.snapshot = payload.state;
    render(payload.brief);
  } catch (error) {
    alert(error.message);
  } finally {
    ingest.disabled = false;
    ingest.textContent = "Ingest note";
  }
});

refreshBrief.addEventListener("click", async () => {
  if (!state.selectedProjectId) return;
  const response = await fetch("/api/brief", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ projectId: state.selectedProjectId, question: "What should happen next?" })
  });
  const payload = await response.json();
  state.snapshot = payload.state;
  render(payload.brief);
});

async function loadState() {
  const response = await fetch("/api/state");
  const payload = await response.json();
  mode.textContent = payload.mode === "openai" ? "OpenAI mode: live API calls" : "Demo mode: set OPENAI_API_KEY for live AI";
  state.snapshot = payload.state;
  state.selectedProjectId = payload.state.projects.at(-1)?.id ?? null;
  render(payload.state.briefs.at(-1));
}

function render(activeBrief) {
  const snapshot = state.snapshot;
  const projectId = state.selectedProjectId;
  const projectMemories = snapshot.memories.filter((memory) => memory.projectId === projectId).slice(-12).reverse();
  const projectActions = snapshot.actions.filter((action) => action.projectId === projectId && action.status === "open");

  brief.innerHTML = activeBrief ? renderBrief(activeBrief) : "Ingest a note to generate a brief.";
  brief.classList.toggle("empty", !activeBrief);

  actions.innerHTML = projectActions.length ? projectActions.map(renderAction).join("") : "No open actions.";
  actions.classList.toggle("empty", projectActions.length === 0);

  memories.innerHTML = projectMemories.length ? projectMemories.map(renderMemory).join("") : "No memories yet.";
  memories.classList.toggle("empty", projectMemories.length === 0);

  document.querySelectorAll("[data-action-id]").forEach((button) => {
    button.addEventListener("click", async () => {
      const response = await fetch(`/api/actions/${button.dataset.actionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "done" })
      });
      const payload = await response.json();
      state.snapshot = payload.state;
      render(activeBrief);
    });
  });
}

function renderBrief(item) {
  return `
    <article class="brief-card">
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.summary)}</p>
      ${renderList("Next steps", item.nextSteps)}
      ${renderList("Risks", item.risks)}
      ${renderList("Open questions", item.questions)}
      <div class="action-meta">${item.citedMemoryIds.map((id) => `<span class="pill">${escapeHtml(id)}</span>`).join("")}</div>
    </article>
  `;
}

function renderAction(item) {
  return `
    <article class="action">
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.rationale)}</p>
      <div class="action-meta">
        <span class="pill">${escapeHtml(item.priority)}</span>
        <span class="pill">${escapeHtml(item.status)}</span>
      </div>
      <button class="secondary" data-action-id="${item.id}">Mark done</button>
    </article>
  `;
}

function renderMemory(item) {
  return `
    <article class="memory">
      <div class="memory-meta">
        <span class="pill">${escapeHtml(item.kind)}</span>
        <span class="pill">importance ${item.importance}</span>
      </div>
      <p>${escapeHtml(item.text)}</p>
    </article>
  `;
}

function renderList(title, items) {
  if (!items?.length) return "";
  return `<strong>${title}</strong><ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
