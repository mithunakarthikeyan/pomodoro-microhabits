const STORAGE_KEY = "focusFlowData_v1";

const BREAK_NUDGES = [
    "Look 20 feet away for 20 seconds to relax eye strain.",
    "Stand up, roll your shoulders back, and take 3 deep breaths.",
    "Drink a full glass of water before starting your next block.",
    "Step away from your screen—no scrolling social media on break!"
];

// Load saved state or initialize defaults
let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
    streak: 0,
    lastCompletedDate: null,
    sessionsToday: 0,
    goals: [
        { id: 1, text: "Review notes for 1 chapter", done: false },
        { id: 2, text: "Drink water during break", done: false }
    ]
};

let currentMode = "focus";
let timeLeft = 25 * 60;
let timerInterval = null;
let isRunning = false;

const timerDisplay = document.getElementById("timerDisplay");
const startPauseBtn = document.getElementById("startPauseBtn");
const resetBtn = document.getElementById("resetBtn");
const streakCount = document.getElementById("streakCount");
const burnoutNudge = document.getElementById("burnoutNudge");
const goalForm = document.getElementById("goalForm");
const goalInput = document.getElementById("goalInput");
const goalList = document.getElementById("goalList");
const clearDoneBtn = document.getElementById("clearDoneBtn");
const modeBtns = document.querySelectorAll(".mode-btn");

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getTodayString() {
    return new Date().toISOString().split("T")[0];
}

function getYesterdayString() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split("T")[0];
}

// Check if streak is still active on page load
function validateStreakOnLoad() {
    const today = getTodayString();
    const yesterday = getYesterdayString();

    if (state.lastCompletedDate !== today && state.lastCompletedDate !== yesterday) {
        state.streak = 0;
        state.sessionsToday = 0;
        saveState();
    } else if (state.lastCompletedDate !== today) {
        state.sessionsToday = 0;
        saveState();
    }
    streakCount.textContent = state.streak;
}

function incrementStreakIfNeeded() {
    const today = getTodayString();
    state.sessionsToday += 1;

    if (state.lastCompletedDate !== today) {
        state.streak += 1;
        state.lastCompletedDate = today;
    }
    streakCount.textContent = state.streak;
    saveState();
}

function updateTimerDisplay() {
    const mins = Math.floor(timeLeft / 60).toString().padStart(2, "0");
    const secs = (timeLeft % 60).toString().padStart(2, "0");
    timerDisplay.textContent = `${mins}:${secs}`;
    document.title = `${mins}:${secs} — Focus Flow`;
}

function switchMode(mode, minutes) {
    pauseTimer();
    currentMode = mode;
    timeLeft = minutes * 60;

    modeBtns.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.mode === mode);
    });

    if (mode === "focus") {
        document.body.classList.remove("break-mode");
    } else {
        document.body.classList.add("break-mode");
        const randomNudge = BREAK_NUDGES[Math.floor(Math.random() * BREAK_NUDGES.length)];
        burnoutNudge.textContent = `Break Habit: ${randomNudge}`;
    }

    updateTimerDisplay();
}

function startTimer() {
    if (isRunning) return;
    isRunning = true;
    startPauseBtn.textContent = "Pause";

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();

        if (timeLeft <= 0) {
            pauseTimer();
            handleSessionComplete();
        }
    }, 1000);
}

function pauseTimer() {
    isRunning = false;
    clearInterval(timerInterval);
    startPauseBtn.textContent = "Start";
}

function handleSessionComplete() {
    if (currentMode === "focus") {
        incrementStreakIfNeeded();
        // Auto-suggest a long break every 4 focus sessions to prevent burnout
        if (state.sessionsToday % 4 === 0) {
            switchMode("long", 15);
            burnoutNudge.textContent = "4 focus blocks complete! Take a full 15-minute recharge break.";
        } else {
            switchMode("short", 5);
        }
    } else {
        switchMode("focus", 25);
        burnoutNudge.textContent = "Break complete. Pick one micro-goal below and start your next block.";
    }
}

// Checklist Rendering & Events
function renderGoals() {
    goalList.innerHTML = "";
    state.goals.forEach(goal => {
        const li = document.createElement("li");
        li.className = `goal-item ${goal.done ? "completed" : ""}`;
        li.innerHTML = `
            <label>
                <input type="checkbox" ${goal.done ? "checked" : ""}>
                <span>${goal.text}</span>
            </label>
            <button class="delete-btn" title="Remove">✕</button>
        `;

        li.querySelector("input").addEventListener("change", () => {
            goal.done = !goal.done;
            saveState();
            renderGoals();
        });

        li.querySelector(".delete-btn").addEventListener("click", () => {
            state.goals = state.goals.filter(g => g.id !== goal.id);
            saveState();
            renderGoals();
        });

        goalList.appendChild(li);
    });
}

goalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = goalInput.value.trim();
    if (!text) return;

    state.goals.push({ id: Date.now(), text, done: false });
    goalInput.value = "";
    saveState();
    renderGoals();
});

clearDoneBtn.addEventListener("click", () => {
    state.goals = state.goals.filter(g => !g.done);
    saveState();
    renderGoals();
});

startPauseBtn.addEventListener("click", () => {
    isRunning ? pauseTimer() : startTimer();
});

resetBtn.addEventListener("click", () => {
    const activeBtn = document.querySelector(".mode-btn.active");
    switchMode(currentMode, parseInt(activeBtn.dataset.minutes, 10));
});

modeBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        switchMode(btn.dataset.mode, parseInt(btn.dataset.minutes, 10));
    });
});

// Initialize on load
validateStreakOnLoad();
updateTimerDisplay();
renderGoals();
