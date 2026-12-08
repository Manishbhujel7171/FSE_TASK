const STORAGE_KEY = "pitchpulse_fms_data_v1";

const DEFAULT_DATA = {
  teams: [
    { id: "t1", name: "Kathmandu United", coach: "Ramesh Maharjan", stadium: "Dasharath Stadium", color: "#22c55e" },
    { id: "t2", name: "Lalitpur City FC", coach: "Suresh Shrestha", stadium: "ANFA Complex", color: "#38bdf8" },
    { id: "t3", name: "Pokhara Thunders", coach: "Bikash Gurung", stadium: "Pokhara Rangasala", color: "#f59e0b" },
    { id: "t4", name: "Bhaktapur Warriors", coach: "Nabin Karki", stadium: "Maheshwori Ground", color: "#f43f5e" }
  ],
  players: [
    { id: "p1", name: "Anjan Bista", teamId: "t1", position: "Forward", number: 14, age: 27, goals: 6 },
    { id: "p2", name: "Rohit Chand", teamId: "t2", position: "Midfielder", number: 23, age: 33, goals: 3 },
    { id: "p3", name: "Ayush Ghalan", teamId: "t3", position: "Forward", number: 10, age: 22, goals: 5 },
    { id: "p4", name: "Kiran Chemjong", teamId: "t1", position: "Goalkeeper", number: 16, age: 35, goals: 0 },
    { id: "p5", name: "Manish Dangi", teamId: "t4", position: "Forward", number: 11, age: 24, goals: 4 },
    { id: "p6", name: "Arik Bista", teamId: "t2", position: "Midfielder", number: 8, age: 25, goals: 2 }
  ],
  matches: [
    { id: "m1", homeId: "t1", awayId: "t2", date: "2026-11-18", venue: "Dasharath Stadium", homeScore: 2, awayScore: 1, status: "Completed" },
    { id: "m2", homeId: "t3", awayId: "t4", date: "2026-11-21", venue: "Pokhara Rangasala", homeScore: 1, awayScore: 1, status: "Completed" },
    { id: "m3", homeId: "t4", awayId: "t1", date: "2026-11-26", venue: "Maheshwori Ground", homeScore: 0, awayScore: 3, status: "Completed" },
    { id: "m4", homeId: "t2", awayId: "t3", date: "2026-12-06", venue: "ANFA Complex", homeScore: null, awayScore: null, status: "Scheduled" }
  ]
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}

function getTeam(id) {
  return state.teams.find((t) => t.id === id);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Compute live league standings from completed matches
function calculateStandings() {
  const table = state.teams.map((team) => ({
    team,
    mp: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    pts: 0
  }));

  const map = Object.fromEntries(table.map((row) => [row.team.id, row]));

  state.matches
    .filter((m) => m.status === "Completed" && m.homeScore !== null && m.awayScore !== null)
    .forEach((m) => {
      const home = map[m.homeId];
      const away = map[m.awayId];
      if (!home || !away) return;

      home.mp += 1;
      away.mp += 1;
      home.gf += m.homeScore;
      home.ga += m.awayScore;
      away.gf += m.awayScore;
      away.ga += m.homeScore;

      if (m.homeScore > m.awayScore) {
        home.w += 1;
        home.pts += 3;
        away.l += 1;
      } else if (m.homeScore < m.awayScore) {
        away.w += 1;
        away.pts += 3;
        home.l += 1;
      } else {
        home.d += 1;
        away.d += 1;
        home.pts += 1;
        away.pts += 1;
      }
    });

  table.forEach((row) => {
    row.gd = row.gf - row.ga;
  });

  table.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.team.name.localeCompare(b.team.name));
  return table;
}

// Tab Navigation
const TAB_META = {
  dashboard: ["League Dashboard", "Live standings, club overview, and recent fixtures"],
  teams: ["Team Management", "Register clubs, assign head coaches, and manage home venues"],
  players: ["Player Squads", "Sign players, filter by club or position, and track goals"],
  matches: ["Matches & Results", "Schedule upcoming fixtures and record final scores"]
};

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.remove("active"));
    document.getElementById(`tab-${tab}`).classList.add("active");

    const [title, subtitle] = TAB_META[tab];
    document.getElementById("pageTitle").textContent = title;
    document.getElementById("pageSubtitle").textContent = subtitle;
  });
});

// Populate Team Dropdowns
function syncTeamSelects() {
  const optionsHtml = state.teams
    .map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`)
    .join("");

  document.getElementById("playerTeam").innerHTML = optionsHtml || `<option value="">No teams available</option>`;
  document.getElementById("homeTeamSelect").innerHTML = optionsHtml;
  document.getElementById("awayTeamSelect").innerHTML = optionsHtml;

  if (state.teams.length > 1) {
    document.getElementById("awayTeamSelect").selectedIndex = 1;
  }

  const filterSelect = document.getElementById("filterTeam");
  const prevFilter = filterSelect.value;
  filterSelect.innerHTML = `<option value="ALL">All Clubs</option>${optionsHtml}`;
  if ([...filterSelect.options].some((o) => o.value === prevFilter)) {
    filterSelect.value = prevFilter;
  }

  updateAutoVenue();
}

function updateAutoVenue() {
  const homeId = document.getElementById("homeTeamSelect").value;
  const homeTeam = getTeam(homeId);
  if (homeTeam) {
    document.getElementById("matchVenue").value = homeTeam.stadium;
  }
}

document.getElementById("homeTeamSelect").addEventListener("change", updateAutoVenue);

// Render Dashboard
function renderDashboard() {
  const completedMatches = state.matches.filter((m) => m.status === "Completed");
  const totalGoals = completedMatches.reduce((sum, m) => sum + (m.homeScore || 0) + (m.awayScore || 0), 0);

  document.getElementById("kpiTeams").textContent = state.teams.length;
  document.getElementById("kpiPlayers").textContent = state.players.length;
  document.getElementById("kpiPlayed").textContent = completedMatches.length;
  document.getElementById("kpiGoals").textContent = totalGoals;

  // Standings
  const standings = calculateStandings();
  const tbody = document.getElementById("standingsBody");
  if (!standings.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-state">No teams registered yet.</td></tr>`;
  } else {
    tbody.innerHTML = standings
      .map(
        (row, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <span class="team-pill">
            <span class="color-dot" style="background:${row.team.color}"></span>
            ${escapeHtml(row.team.name)}
          </span>
        </td>
        <td>${row.mp}</td>
        <td>${row.w}</td>
        <td>${row.d}</td>
        <td>${row.l}</td>
        <td>${row.gf}</td>
        <td>${row.ga}</td>
        <td>${row.gd >= 0 ? "+" + row.gd : row.gd}</td>
        <td class="pts-cell">${row.pts}</td>
      </tr>`
      )
      .join("");
  }

  // Top Scorers
  const topScorers = [...state.players].sort((a, b) => b.goals - a.goals).slice(0, 5);
  const scorersList = document.getElementById("topScorersList");
  scorersList.innerHTML = topScorers.length
    ? topScorers
        .map((p, i) => {
          const team = getTeam(p.teamId);
          return `
        <li class="ranking-item">
          <div>
            <strong>${i + 1}. ${escapeHtml(p.name)}</strong>
            <div class="ranking-meta">${team ? escapeHtml(team.name) : "Free Agent"} · ${escapeHtml(p.position)}</div>
          </div>
          <span class="goals-badge">${p.goals} G</span>
        </li>`;
        })
        .join("")
    : `<li class="empty-state">No players added yet.</li>`;

  // Recent Matches
  const recent = [...state.matches].slice(-4).reverse();
  const recentContainer = document.getElementById("recentMatchesList");
  recentContainer.innerHTML = recent.length
    ? recent
        .map((m) => {
          const home = getTeam(m.homeId)?.name || "Unknown";
          const away = getTeam(m.awayId)?.name || "Unknown";
          const scoreLabel = m.status === "Completed" ? `${m.homeScore} - ${m.awayScore}` : m.date;
          return `
        <div class="mini-fixture-item">
          <span>${escapeHtml(home)} vs ${escapeHtml(away)}</span>
          <strong>${escapeHtml(scoreLabel)}</strong>
        </div>`;
        })
        .join("")
    : `<p class="empty-state">No fixtures scheduled.</p>`;
}

// Render Teams
function renderTeams() {
  const query = document.getElementById("teamSearch").value.trim().toLowerCase();
  const filtered = state.teams.filter(
    (t) => t.name.toLowerCase().includes(query) || t.coach.toLowerCase().includes(query)
  );

  const grid = document.getElementById("teamsGrid");
  if (!filtered.length) {
    grid.innerHTML = `<p class="empty-state">No matching teams found.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((team) => {
      const squadCount = state.players.filter((p) => p.teamId === team.id).length;
      return `
      <div class="team-card" style="border-top: 4px solid ${team.color}">
        <div class="team-card-header">
          <div>
            <h4>${escapeHtml(team.name)}</h4>
            <p class="team-meta">Coach: ${escapeHtml(team.coach)}</p>
            <p class="team-meta">Venue: ${escapeHtml(team.stadium)}</p>
          </div>
          <button class="btn-sm btn-danger" onclick="deleteTeam('${team.id}')" title="Delete Team">Delete</button>
        </div>
        <div class="team-stats-row">
          <span>Squad Size: <strong>${squadCount}</strong></span>
          <span>ID: ${team.id.toUpperCase()}</span>
        </div>
      </div>`;
    })
    .join("");
}

// Render Players
function renderPlayers() {
  const teamFilter = document.getElementById("filterTeam").value;
  const posFilter = document.getElementById("filterPosition").value;
  const search = document.getElementById("playerSearch").value.trim().toLowerCase();

  const filtered = state.players.filter((p) => {
    const matchTeam = teamFilter === "ALL" || p.teamId === teamFilter;
    const matchPos = posFilter === "ALL" || p.position === posFilter;
    const matchName = p.name.toLowerCase().includes(search);
    return matchTeam && matchPos && matchName;
  });

  const tbody = document.getElementById("playersBody");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No players match your filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((p) => {
      const team = getTeam(p.teamId);
      return `
      <tr>
        <td><strong>#${p.number}</strong></td>
        <td>${escapeHtml(p.name)}</td>
        <td>${team ? escapeHtml(team.name) : "Unassigned"}</td>
        <td>${escapeHtml(p.position)}</td>
        <td>${p.age}</td>
        <td><strong>${p.goals}</strong></td>
        <td>
          <button class="btn-sm" onclick="addGoal('${p.id}')" title="Add 1 Goal">+1 Goal</button>
          <button class="btn-sm btn-danger" onclick="deletePlayer('${p.id}')" title="Remove Player">✕</button>
        </td>
      </tr>`;
    })
    .join("");
}

// Render Matches
function renderMatches() {
  const filter = document.getElementById("matchStatusFilter").value;
  const filtered = state.matches.filter((m) => filter === "ALL" || m.status === filter);

  const container = document.getElementById("matchesList");
  if (!filtered.length) {
    container.innerHTML = `<p class="empty-state">No matches found for this filter.</p>`;
    return;
  }

  container.innerHTML = filtered
    .map((m) => {
      const home = getTeam(m.homeId)?.name || "Unknown Team";
      const away = getTeam(m.awayId)?.name || "Unknown Team";
      const isDone = m.status === "Completed";
      return `
      <div class="match-card">
        <div>
          <div class="match-teams">
            <span>${escapeHtml(home)}</span>
            <span class="score-box">${isDone ? `${m.homeScore} : ${m.awayScore}` : "VS"}</span>
            <span>${escapeHtml(away)}</span>
          </div>
          <div class="team-meta" style="margin-top:0.35rem">
            📅 ${escapeHtml(m.date)} · 🏟️ ${escapeHtml(m.venue)}
          </div>
        </div>
        <div class="match-actions">
          <span class="status-pill ${isDone ? "status-completed" : "status-scheduled"}">${m.status}</span>
          <button class="btn-sm" onclick="openScoreModal('${m.id}')">${isDone ? "Edit Score" : "Enter Score"}</button>
          <button class="btn-sm btn-danger" onclick="deleteMatch('${m.id}')">✕</button>
        </div>
      </div>`;
    })
    .join("");
}

// Form Submissions
document.getElementById("teamForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("teamName").value.trim();
  const coach = document.getElementById("teamCoach").value.trim();
  const stadium = document.getElementById("teamStadium").value.trim();
  const color = document.getElementById("teamColor").value;

  if (!name || !coach || !stadium) return;

  state.teams.push({ id: uid("t"), name, coach, stadium, color });
  saveState();
  e.target.reset();
  renderAll();
});

document.getElementById("playerForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("playerName").value.trim();
  const teamId = document.getElementById("playerTeam").value;
  const position = document.getElementById("playerPosition").value;
  const number = Number(document.getElementById("playerNumber").value);
  const age = Number(document.getElementById("playerAge").value);
  const goals = Number(document.getElementById("playerGoals").value);

  if (!name || !teamId) return;

  state.players.push({ id: uid("p"), name, teamId, position, number, age, goals });
  saveState();
  e.target.reset();
  renderAll();
});

document.getElementById("matchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const homeId = document.getElementById("homeTeamSelect").value;
  const awayId = document.getElementById("awayTeamSelect").value;
  const date = document.getElementById("matchDate").value;
  const venue = document.getElementById("matchVenue").value.trim();
  const errorEl = document.getElementById("matchFormError");

  if (!homeId || !awayId || homeId === awayId) {
    errorEl.textContent = "Please select two different clubs for the fixture.";
    errorEl.hidden = false;
    return;
  }

  errorEl.hidden = true;
  state.matches.push({
    id: uid("m"),
    homeId,
    awayId,
    date,
    venue,
    homeScore: null,
    awayScore: null,
    status: "Scheduled"
  });
  saveState();
  e.target.reset();
  updateAutoVenue();
  renderAll();
});

// Actions
window.deleteTeam = function (id) {
  state.teams = state.teams.filter((t) => t.id !== id);
  state.players = state.players.filter((p) => p.teamId !== id);
  state.matches = state.matches.filter((m) => m.homeId !== id && m.awayId !== id);
  saveState();
  renderAll();
};

window.addGoal = function (playerId) {
  const player = state.players.find((p) => p.id === playerId);
  if (player) {
    player.goals += 1;
    saveState();
    renderAll();
  }
};

window.deletePlayer = function (id) {
  state.players = state.players.filter((p) => p.id !== id);
  saveState();
  renderAll();
};

window.deleteMatch = function (id) {
  state.matches = state.matches.filter((m) => m.id !== id);
  saveState();
  renderAll();
};

// Score Modal
const scoreModal = document.getElementById("scoreModal");

window.openScoreModal = function (matchId) {
  const match = state.matches.find((m) => m.id === matchId);
  if (!match) return;

  document.getElementById("modalMatchId").value = match.id;
  document.getElementById("modalHomeLabel").textContent = getTeam(match.homeId)?.name || "Home";
  document.getElementById("modalAwayLabel").textContent = getTeam(match.awayId)?.name || "Away";
  document.getElementById("modalHomeScore").value = match.homeScore ?? 0;
  document.getElementById("modalAwayScore").value = match.awayScore ?? 0;
  scoreModal.hidden = false;
};

function closeScoreModal() {
  scoreModal.hidden = true;
}

document.getElementById("closeModalBtn").addEventListener("click", closeScoreModal);
document.getElementById("cancelModalBtn").addEventListener("click", closeScoreModal);

document.getElementById("scoreForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const matchId = document.getElementById("modalMatchId").value;
  const homeScore = Number(document.getElementById("modalHomeScore").value);
  const awayScore = Number(document.getElementById("modalAwayScore").value);

  const match = state.matches.find((m) => m.id === matchId);
  if (match) {
    match.homeScore = homeScore;
    match.awayScore = awayScore;
    match.status = "Completed";
    saveState();
    renderAll();
  }
  closeScoreModal();
});

// Filters & Search Listeners
document.getElementById("teamSearch").addEventListener("input", renderTeams);
document.getElementById("filterTeam").addEventListener("change", renderPlayers);
document.getElementById("filterPosition").addEventListener("change", renderPlayers);
document.getElementById("playerSearch").addEventListener("input", renderPlayers);
document.getElementById("matchStatusFilter").addEventListener("change", renderMatches);

document.getElementById("resetDemoBtn").addEventListener("click", () => {
  state = structuredClone(DEFAULT_DATA);
  saveState();
  renderAll();
});

function renderAll() {
  syncTeamSelects();
  renderDashboard();
  renderTeams();
  renderPlayers();
  renderMatches();
}

// Set default date in match form
document.getElementById("matchDate").valueAsDate = new Date();
renderAll();
