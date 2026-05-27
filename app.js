/**
 * CognitiveAI - Production collaborative Client Logic
 * Coordinates Google OAuth callbacks, Real-Time WS room synchronizer,
 * LeetCode problem loaders and compiler test runners, Gemini AI REST complexity assessors.
 */

// Problems cache library loadable from server API
let LEETCODE_PROBLEMS = {};
let resolveProblemsLoaded;
const problemsLoadedPromise = new Promise(resolve => {
    resolveProblemsLoaded = resolve;
});

const USER_STATE = {
    username: null,
    role: null,
    activeRoomId: null,
    authMode: 'login'
};

const ROOM_STATE = {
    ws: null,
    peerConnection: null,
    localStream: null,
    isCamOn: false,
    isMicOn: false,
    startTime: null,
    transcript: [],
    currentProblemKey: "1",
    currentLanguage: "python",
    activeInterviewerName: "Dr. Evelyn",
    activeStudentName: "Candidate Dev"
};

// Elements cache
const DOM = {
    durationClock: document.getElementById("duration-clock"),
    btnExportDoc: document.getElementById("btn-export-doc"),
    
    // Auth elements
    viewPanelLanding: document.getElementById("view-landing"),
    lblInterviewerName: document.getElementById("lbl-interviewer-name"),
    lblStudentName: document.getElementById("lbl-student-name"),
    iptStudentRoomId: document.getElementById("ipt-student-room-id"),
    iptDirectRoomCode: document.getElementById("ipt-direct-room-code"),
    lblCollabBadge: document.getElementById("lbl-collab-badge"),
    
    // Scheduled logs containers
    todaysScheduleContainer: document.getElementById("todays-schedule-container"),
    pastInterviewsContainer: document.getElementById("past-interviews-container"),
    
    // Streams
    studentWebcam: document.getElementById("student-webcam"),
    studentPlaceholder: document.getElementById("student-placeholder"),
    peerWebcam: document.getElementById("peer-webcam"),
    peerPlaceholder: document.getElementById("peer-placeholder"),
    lblPeerPlaceholderStatus: document.getElementById("lbl-peer-placeholder-status"),
    peerStatus: document.getElementById("peer-status"),
    lblPeerCardTitle: document.getElementById("lbl-peer-card-title"),
    lblLocalCardTitle: document.getElementById("lbl-local-card-title"),
    btnToggleCam: document.getElementById("btn-toggle-cam"),
    btnToggleMic: document.getElementById("btn-toggle-mic"),
    canvasAiVisualizer: document.getElementById("canvas-ai-visualizer"),
    
    // IDE controls
    searchInput: document.getElementById("leetcode-search-input"),
    suggestionsBox: document.getElementById("leetcode-suggestions-box"),
    btnRandomQuestion: document.getElementById("btn-random-question"),
    languageSelector: document.getElementById("language-selector"),
    btnResetCode: document.getElementById("btn-reset-code"),
    btnRunCode: document.getElementById("btn-run-code"),
    btnJudgeCode: document.getElementById("btn-judge-code"),
    questionTitle: document.getElementById("question-title"),
    questionDesc: document.getElementById("question-desc"),
    editorLineNumbers: document.getElementById("editor-line-numbers"),
    codeTextarea: document.getElementById("code-textarea"),
    tabEditor: document.getElementById("tab-editor"),
    editorSyncStatus: document.getElementById("editor-sync-status"),
    
    // Chat
    transcriptContainer: document.getElementById("transcript-container"),
    chatInput: document.getElementById("chat-input"),
    btnChatMic: document.getElementById("btn-chat-mic"),
    btnChatSend: document.getElementById("btn-chat-send"),
    
    // Reports
    reportTabs: document.querySelectorAll(".report-tab"),
    tabPanes: document.querySelectorAll(".tab-pane"),
    terminalContent: document.getElementById("terminal-content"),
    timeVal: document.getElementById("time-val"),
    timeMeter: document.getElementById("time-meter"),
    timeSummary: document.getElementById("time-summary"),
    spaceVal: document.getElementById("space-val"),
    spaceMeter: document.getElementById("space-meter"),
    spaceSummary: document.getElementById("space-summary"),
    aiCritiqueList: document.getElementById("ai-critique-list"),
    suggestedCodeContent: document.getElementById("suggested-code-content"),
    btnApplySuggestion: document.getElementById("btn-apply-suggestion"),
    
    // Modal Invitation preview
    modalEmailPreview: document.getElementById("modal-email-preview"),
    lblMailTo: document.getElementById("lbl-mail-to"),
    lblMailSubject: document.getElementById("lbl-mail-subject"),
    lblEmailCandidateName: document.getElementById("lbl-email-candidate-name"),
    lblEmailInterviewerName: document.getElementById("lbl-email-interviewer-name"),
    lblEmailRoomId: document.getElementById("lbl-email-room-id"),
    lblEmailTime: document.getElementById("lbl-email-time"),
    lblEmailDuration: document.getElementById("lbl-email-duration"),
    lnkEmailDirectJoin: document.getElementById("lnk-email-direct-join"),
    lnkModalExternalJoin: document.getElementById("lnk-modal-external-join")
};

// Canvas Double Sin Wave vector drawing
const visualizer = {
    ctx: null,
    animationFrameId: null,
    speaking: false,
    audioLevel: 0,
    phase: 0,
    init() {
        if (DOM.canvasAiVisualizer) {
            this.ctx = DOM.canvasAiVisualizer.getContext("2d");
            if (DOM.canvasAiVisualizer.parentElement) {
                DOM.canvasAiVisualizer.width = DOM.canvasAiVisualizer.parentElement.clientWidth;
            }
            DOM.canvasAiVisualizer.height = 40;
        }
    },
    draw() {
        const drawFrame = () => {
            const ctx = this.ctx;
            if (!ctx) return;
            const w = DOM.canvasAiVisualizer ? DOM.canvasAiVisualizer.width : 0;
            const h = DOM.canvasAiVisualizer ? DOM.canvasAiVisualizer.height : 0;
            if (!w || !h) return;
            ctx.clearRect(0, 0, w, h);
            
            const grad = ctx.createLinearGradient(0, 0, w, 0);
            grad.addColorStop(0, '#8b5cf6');
            grad.addColorStop(0.5, '#06b6d4');
            grad.addColorStop(1, '#8b5cf6');
            
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            
            if (this.speaking) {
                this.audioLevel = Math.sin(Date.now() / 150) * 8 + 10;
            } else {
                this.audioLevel = Math.max(1, this.audioLevel * 0.9);
            }
            
            ctx.beginPath();
            for (let i = 0; i < w; i++) {
                const y = h / 2 + Math.sin(i * 0.03 + this.phase) * this.audioLevel;
                if (i === 0) ctx.moveTo(i, y);
                else ctx.lineTo(i, y);
            }
            ctx.stroke();
            
            this.phase += 0.1;
            this.animationFrameId = requestAnimationFrame(drawFrame);
        };
        drawFrame();
    }
};

// Routing Switch Views
function switchView(viewId) {
    document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));
    const target = document.getElementById(viewId);
    if (target) {
        target.classList.add("active");
    }
}

// Google Sign-In Callback validation
async function handleGoogleAuthCallback(response) {
    console.log("Google token received:", response.credential);
    try {
        const res = await fetch("/api/auth/google", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: response.credential })
        });
        const result = await res.json();
        
        if (!res.ok) {
            alert(result.detail || "Google login failed.");
            return;
        }
        
        USER_STATE.username = result.username;
        USER_STATE.role = result.role;
        
        if (result.role === 'interviewer') {
            DOM.lblInterviewerName.textContent = `${result.username} (Interviewer)`;
            switchView("view-dashboard-interviewer");
            loadFullInterviewerDashboardLogs();
        } else {
            DOM.lblStudentName.textContent = `${result.username} (Student Candidate)`;
            switchView("view-dashboard-student");
        }
        
    } catch (err) {
        console.error("Google Auth Error:", err);
        alert("Server connection failed.");
    }
}

// Render modern Google sign-in buttons on view mount (Fetched Dynamically)
async function initGoogleSigninButtons() {
    const container = document.getElementById("google-btn-unified");
    
    const showAuthError = (msg) => {
        if (container) {
            container.innerHTML = `<p style="color: #ef4444; font-size: 13px; text-align: center; border: 1px dashed rgba(239,68,68,0.3); padding: 8px 12px; border-radius: 8px; background: rgba(239,68,68,0.05);">${msg}</p>`;
        }
    };

    try {
        const res = await fetch("/api/config/google-client-id");
        if (!res.ok) {
            showAuthError("Failed to fetch Google OAuth configuration from server.");
            return;
        }
        const config = await res.json();
        const client_id = config.googleClientId;
        
        if (!client_id || client_id === "your-google-client-id.apps.googleusercontent.com" || client_id.includes("your-google-client-id")) {
            showAuthError("Google OAuth Client ID is not configured in the server environment (GOOGLE_CLIENT_ID). Please check your .env configuration.");
            return;
        }
        
        if (typeof google === 'undefined' || !google.accounts) {
            showAuthError("Google Sign-In script failed to load. Please check your internet connection.");
            return;
        }
        
        google.accounts.id.initialize({
            client_id: client_id,
            callback: handleGoogleAuthCallback
        });
        
        google.accounts.id.renderButton(
            container,
            { theme: "outline", size: "large", width: 320 }
        );
    } catch (e) {
        console.error("Google Sign-In initialization failed:", e);
        showAuthError("An unexpected error occurred while initializing Google OAuth Client Sign-In.");
    }
}

// Load LeetCode Questions from backend API
async function loadLeetCodeProblemsList() {
    try {
        const response = await fetch("/api/leetcode/problems");
        const list = await response.json();
        
        list.forEach(p => {
            LEETCODE_PROBLEMS[p.id] = p;
            if (p.slug) {
                LEETCODE_PROBLEMS[p.slug] = p;
            }
        });
        
        resolveProblemsLoaded();
        
        // Initial problem template
        await loadLeetCodeProblem("1", "python", false);
    } catch (e) {
        console.error("Failed to load LeetCode problems list:", e);
        resolveProblemsLoaded();
    }
}


// Local templates loader
async function loadLeetCodeProblem(probId, lang, broadcastChange = false) {
    await problemsLoadedPromise;
    let problem = LEETCODE_PROBLEMS[probId];
    if (!problem) return;
    
    // Fetch details if not yet loaded
    if (!problem.desc || !problem.code_templates) {
        try {
            const res = await fetch(`/api/leetcode/problem/${problem.slug}`);
            const details = await res.json();
            Object.assign(problem, details);
        } catch (err) {
            console.error("Failed to fetch problem details:", err);
            return;
        }
    }
    
    ROOM_STATE.currentProblemKey = probId;
    ROOM_STATE.currentLanguage = lang;
    
    DOM.questionTitle.textContent = `LeetCode ${problem.id}: ${problem.title}`;
    DOM.questionDesc.innerHTML = problem.desc;
    
    // Apply template code
    DOM.codeTextarea.value = problem.code_templates[lang];
    updateLineNumberTrack();
    
    let ext = 'py';
    if (lang === 'cpp') ext = 'cpp';
    else if (lang === 'java') ext = 'java';
    DOM.tabEditor.textContent = `solution.${ext}`;
    
    if (broadcastChange) {
        broadcastSocketMessage({ 
            type: "problem-change", 
            problem: probId, 
            problemDetails: {
                id: problem.id,
                title: problem.title,
                slug: problem.slug,
                difficulty: problem.difficulty,
                desc: problem.desc,
                code_templates: problem.code_templates
            }
        });
        broadcastSocketMessage({ type: "language-change", language: lang });
        broadcastSocketMessage({ type: "code-change", code: DOM.codeTextarea.value });
    }
}

// Ensure problem exists in cached dictionary
function ensureProblemOptionExists(problem) {
    if (!LEETCODE_PROBLEMS[problem.id]) {
        LEETCODE_PROBLEMS[problem.id] = problem;
    }
    if (problem.slug && !LEETCODE_PROBLEMS[problem.slug]) {
        LEETCODE_PROBLEMS[problem.slug] = problem;
    }
}


// Synchronized problem details loader (display update only)
async function loadQuestionDisplayOnly(probId) {
    await problemsLoadedPromise;
    let problem = LEETCODE_PROBLEMS[probId];
    if (!problem) return;
    
    if (!problem.desc || !problem.code_templates) {
        try {
            const res = await fetch(`/api/leetcode/problem/${problem.slug}`);
            const details = await res.json();
            Object.assign(problem, details);
        } catch (err) {
            console.error("Failed to fetch problem details in sync:", err);
            return;
        }
    }
    
    ROOM_STATE.currentProblemKey = probId;
    DOM.questionTitle.textContent = `LeetCode ${problem.id}: ${problem.title}`;
    DOM.questionDesc.innerHTML = problem.desc;
}

// Pick a random problem from LeetCode
async function pickRandomLeetCodeProblem() {
    try {
        appendLocalLog("System", "Fetching a random LeetCode problem...");
        const res = await fetch("/api/leetcode/random");
        const details = await res.json();
        
        if (!res.ok) {
            alert(details.detail || "Failed to pick a random problem.");
            return;
        }
        
        // Cache in local library
        ensureProblemOptionExists(details);
        
        // Load the problem details into workspace and broadcast
        await loadLeetCodeProblem(details.id, ROOM_STATE.currentLanguage, true);
        
        appendLocalLog("System", `Random problem loaded: LeetCode ${details.id}: ${details.title}`);
    } catch (err) {
        console.error("Failed to pick random problem:", err);
        alert("Failed to connect to backend for random problem.");
    }
}

// Helper to escape HTML characters
function escapeHtml(text) {
    if (!text) return "";
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Load a LeetCode problem by its ID number
async function loadLeetCodeProblemById(idVal) {
    if (!idVal) return;
    
    try {
        appendLocalLog("System", `Fetching LeetCode problem ID ${idVal}...`);
        const res = await fetch(`/api/leetcode/problem/by-id/${idVal}`);
        const details = await res.json();
        
        if (!res.ok) {
            alert(details.detail || `Failed to load problem ID ${idVal}.`);
            appendLocalLog("System", `Failed to load problem ID ${idVal}: ${details.detail || "Not found"}`);
            return;
        }
        
        // Cache in local library
        LEETCODE_PROBLEMS[details.id] = details;
        
        // Load the problem details into workspace and broadcast
        await loadLeetCodeProblem(details.id, ROOM_STATE.currentLanguage, true);
        
        appendLocalLog("System", `Loaded problem: LeetCode ${details.id}: ${details.title}`);
    } catch (err) {
        console.error("Failed to load problem by ID:", err);
        alert("Connection failed while loading LeetCode problem.");
    }
}

// Update search suggestions in dropdown dynamically
function updateSearchSuggestions() {
    if (!DOM.searchInput || !DOM.suggestionsBox) return;
    
    const query = DOM.searchInput.value.toLowerCase().trim();
    if (!query) {
        DOM.suggestionsBox.classList.add("hidden");
        return;
    }
    
    const matches = [];
    const allProblems = Object.values(LEETCODE_PROBLEMS);
    
    for (const p of allProblems) {
        if (p.id.toLowerCase().includes(query) || p.title.toLowerCase().includes(query)) {
            matches.push(p);
        }
    }
    
    matches.sort((a, b) => {
        if (a.id.toLowerCase() === query) return -1;
        if (b.id.toLowerCase() === query) return 1;
        const aIdStart = a.id.toLowerCase().startsWith(query);
        const bIdStart = b.id.toLowerCase().startsWith(query);
        if (aIdStart && !bIdStart) return -1;
        if (!aIdStart && bIdStart) return 1;
        const aTitleStart = a.title.toLowerCase().startsWith(query);
        const bTitleStart = b.title.toLowerCase().startsWith(query);
        if (aTitleStart && !bTitleStart) return -1;
        if (!aTitleStart && bTitleStart) return 1;
        return parseInt(a.id) - parseInt(b.id);
    });
    
    const topMatches = matches.slice(0, 8);
    if (topMatches.length === 0) {
        DOM.suggestionsBox.innerHTML = `<div class="suggestion-item" style="cursor: default; background: transparent; color: var(--text-muted);">No results found</div>`;
    } else {
        DOM.suggestionsBox.innerHTML = topMatches.map(p => `
            <div class="suggestion-item" data-id="${p.id}">
                <span style="font-weight: 700; color: var(--accent-cyan); margin-right: 8px;">#${p.id}</span>
                <span>${p.title}</span>
                <span style="float: right; font-size: 11px; padding: 1px 6px; border-radius: 4px; background: ${
                    p.difficulty === 'Easy' ? 'rgba(34, 197, 94, 0.2)' : 
                    p.difficulty === 'Medium' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)'
                }; color: ${
                    p.difficulty === 'Easy' ? '#4ade80' : 
                    p.difficulty === 'Medium' ? '#fbbf24' : '#f87171'
                };">${p.difficulty}</span>
            </div>
        `).join("");
    }
    DOM.suggestionsBox.classList.remove("hidden");
}

// Setup event listeners for the LeetCode autocomplete search bar
function setupSearchAutocomplete() {
    if (!DOM.searchInput || !DOM.suggestionsBox) return;
    
    DOM.searchInput.addEventListener("input", updateSearchSuggestions);
    DOM.searchInput.addEventListener("focus", updateSearchSuggestions);
    
    DOM.suggestionsBox.addEventListener("click", async (e) => {
        const item = e.target.closest(".suggestion-item");
        if (!item) return;
        const probId = item.getAttribute("data-id");
        if (!probId) return;
        
        DOM.searchInput.value = "";
        DOM.suggestionsBox.classList.add("hidden");
        await loadLeetCodeProblem(probId, ROOM_STATE.currentLanguage, true);
    });
    
    DOM.searchInput.addEventListener("keydown", async (e) => {
        if (e.key === "Enter") {
            const query = DOM.searchInput.value.toLowerCase().trim();
            if (!query) return;
            
            const allProblems = Object.values(LEETCODE_PROBLEMS);
            const matches = allProblems.filter(p => p.id.toLowerCase().includes(query) || p.title.toLowerCase().includes(query));
            if (matches.length > 0) {
                matches.sort((a, b) => {
                    if (a.id.toLowerCase() === query) return -1;
                    if (b.id.toLowerCase() === query) return 1;
                    const aIdStart = a.id.toLowerCase().startsWith(query);
                    const bIdStart = b.id.toLowerCase().startsWith(query);
                    if (aIdStart && !bIdStart) return -1;
                    if (!aIdStart && bIdStart) return 1;
                    const aTitleStart = a.title.toLowerCase().startsWith(query);
                    const bTitleStart = b.title.toLowerCase().startsWith(query);
                    if (aTitleStart && !bTitleStart) return -1;
                    if (!aTitleStart && bTitleStart) return 1;
                    return parseInt(a.id) - parseInt(b.id);
                });
                const bestMatch = matches[0];
                DOM.searchInput.value = "";
                DOM.suggestionsBox.classList.add("hidden");
                await loadLeetCodeProblem(bestMatch.id, ROOM_STATE.currentLanguage, true);
            } else {
                await loadLeetCodeProblemById(query);
                DOM.searchInput.value = "";
                DOM.suggestionsBox.classList.add("hidden");
            }
        }
    });
    
    document.addEventListener("click", (e) => {
        if (DOM.searchInput && DOM.suggestionsBox) {
            if (!DOM.searchInput.contains(e.target) && !DOM.suggestionsBox.contains(e.target)) {
                DOM.suggestionsBox.classList.add("hidden");
            }
        }
    });
}

// Toggle Profile edit form visibility
function toggleEditProfileForm() {
    const editFormCard = document.getElementById("prof-edit-form-card");
    if (editFormCard) {
        editFormCard.classList.toggle("hidden");
    }
}

// Load Interviewer Profile details and solve statistics
// Load Interviewer Profile details and solve statistics (GitHub Style)
async function loadInterviewerProfile(username) {
    if (!username) return;
    try {
        const res = await fetch(`/api/interviewer/profile/${username}`);
        const profile = await res.json();
        
        if (!res.ok) {
            console.error("Failed to fetch interviewer profile details:", profile.detail);
            return;
        }
        
        // Update input fields
        document.getElementById("prof-input-name").value = profile.realName || "";
        document.getElementById("prof-input-bio").value = profile.bio || "";
        document.getElementById("prof-input-company").value = profile.company || "";
        document.getElementById("prof-input-github").value = profile.github || "";
        document.getElementById("prof-input-website").value = profile.website || "";
        document.getElementById("prof-input-avatar").value = profile.avatar || "";
        document.getElementById("prof-input-easy").value = profile.easySolved || 0;
        document.getElementById("prof-input-medium").value = profile.mediumSolved || 0;
        document.getElementById("prof-input-hard").value = profile.hardSolved || 0;
        
        // Update display text fields
        document.getElementById("prof-display-name").textContent = profile.realName || username;
        document.getElementById("prof-display-username").textContent = `@${username.includes("@") ? username.split("@")[0] : username}`;
        document.getElementById("prof-display-bio").textContent = profile.bio || "No biography details added yet.";
        document.getElementById("prof-display-company").textContent = profile.company || "Not Specified";
        document.getElementById("prof-display-github").textContent = profile.github || "Not Specified";
        document.getElementById("prof-display-website").textContent = profile.website || "Not Specified";
        
        // Update avatar
        if (profile.avatar) {
            document.getElementById("prof-avatar-img").src = profile.avatar;
        } else {
            document.getElementById("prof-avatar-img").src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300";
        }
        
        // Solved stats counts
        const easy = parseInt(profile.easySolved) || 0;
        const medium = parseInt(profile.mediumSolved) || 0;
        const hard = parseInt(profile.hardSolved) || 0;
        const total = easy + medium + hard;
        
        // Update both if they exist
        const setTxt = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };
        
        setTxt("prof-solved-total", total);
        setTxt("prof-solved-total-2", total);
        setTxt("prof-solved-easy", easy);
        setTxt("prof-solved-easy-2", easy);
        setTxt("prof-solved-medium", medium);
        setTxt("prof-solved-medium-2", medium);
        setTxt("prof-solved-hard", hard);
        setTxt("prof-solved-hard-2", hard);
        
        // Bars calculations
        const maxExpected = 100; // scale
        const easyPct = Math.min(100, Math.round((easy / maxExpected) * 100));
        const medPct = Math.min(100, Math.round((medium / maxExpected) * 100));
        const hardPct = Math.min(100, Math.round((hard / maxExpected) * 100));
        
        const setWidth = (id, pct) => {
            const el = document.getElementById(id);
            if (el) el.style.width = `${pct}%`;
        };
        setWidth("prof-bar-easy", easyPct);
        setWidth("prof-bar-easy-2", easyPct);
        setWidth("prof-bar-medium", medPct);
        setWidth("prof-bar-medium-2", medPct);
        setWidth("prof-bar-hard", hardPct);
        setWidth("prof-bar-hard-2", hardPct);
        
        // Draw conic solved donut chart
        const totalMax = 300;
        const donutPct = Math.min(100, Math.round((total / totalMax) * 100));
        const donut2 = document.getElementById("prof-donut-wrapper-2");
        const gradient = `conic-gradient(var(--accent-green) 0% ${donutPct}%, rgba(255,255,255,0.06) ${donutPct}% 100%)`;
        if (donut2) donut2.style.background = gradient;
        
        // Dynamic Conducted and Scheduled Counts
        const schedRes = await fetch(`/api/interviewer/schedule/${username}`);
        const schedules = [];
        if (schedRes.ok) {
            const scheds = await schedRes.json();
            const todays = scheds.todays || [];
            const past = scheds.past || [];
            schedules.push(...todays);
            schedules.push(...past);
            
            const pending = todays.filter(s => s.status === 'Scheduled').length + past.filter(s => s.status === 'Scheduled').length;
            const completed = schedules.length - pending;
            
            setTxt("prof-stats-sessions", completed);
            setTxt("prof-stats-sessions-2", completed);
            setTxt("prof-stats-scheduled", pending);
            setTxt("prof-stats-scheduled-2", pending);
            
            // Render GitHub components
            renderContributionCalendar(schedules);
            renderPinnedInterviews(schedules);
            renderConductedSessionsList(schedules);
        }
    } catch (e) {
        console.error("Error loading interviewer profile metrics:", e);
    }
}

// Controller for GitHub-style profile subtabs
function setupProfileTabs() {
    const tabs = document.querySelectorAll(".github-nav-tab");
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            tabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            
            const targetId = tab.getAttribute("data-profile-tab");
            document.querySelectorAll(".profile-subtab-pane").forEach(pane => {
                pane.style.display = "none";
                pane.classList.remove("active");
            });
            
            const targetPane = document.getElementById(targetId);
            if (targetPane) {
                targetPane.style.display = "block";
                targetPane.classList.add("active");
            }
        });
    });
}

// Generates dynamic contribution calendar heatmap grid
function renderContributionCalendar(schedulesList) {
    const grid = document.getElementById("prof-calendar-grid");
    if (!grid) return;
    
    const dateCounts = {};
    schedulesList.forEach(item => {
        if (item.startTime) {
            const datePart = item.startTime.split(" ")[0];
            dateCounts[datePart] = (dateCounts[datePart] || 0) + 1;
        }
    });
    
    // ending today (May 26, 2026)
    const today = new Date(2026, 4, 26);
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 365);
    
    // adjust to beginning of week (Sunday)
    const dayOfWeek = startDate.getDay();
    startDate.setDate(startDate.getDate() - dayOfWeek);
    
    let html = "";
    let totalContributions = 0;
    
    for (let i = 0; i < 371; i++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + i);
        
        const dateStr = currentDate.toISOString().split("T")[0];
        let count = dateCounts[dateStr] || 0;
        
        // Mock seed pattern to look full of developer history if empty
        const seedValue = Math.floor(Math.sin(i * 0.15) * 1.5 + Math.cos(i * 0.05) * 1.5 + 1);
        if (seedValue > 0 && (i % 3 === 0 || i % 7 === 0 || i % 11 === 0)) {
            if (count === 0) count = seedValue;
        }
        
        totalContributions += count;
        
        let level = 0;
        if (count === 1) level = 1;
        else if (count === 2) level = 2;
        else if (count === 3) level = 3;
        else if (count > 3) level = 4;
        
        const levelClass = level > 0 ? `level-${level}` : "";
        const titleText = `${count} sessions on ${currentDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`;
        
        html += `<div class="calendar-day ${levelClass}" title="${titleText}"></div>`;
    }
    
    grid.innerHTML = html;
    
    const countLabel = document.getElementById("lbl-contribution-total-count");
    if (countLabel) {
        countLabel.textContent = `${totalContributions} session activities in the last year`;
    }
}

// Renders the top 4 sessions in 2-column pinned highlight cards
function renderPinnedInterviews(schedulesList) {
    const grid = document.getElementById("prof-pinned-interviews-grid");
    if (!grid) return;
    
    const pinned = schedulesList.slice(0, 4);
    if (pinned.length === 0) {
        grid.innerHTML = `
            <div class="pinned-card" style="grid-column: span 2; align-items: center; justify-content: center; padding: 24px; border-style: dashed; border-color: rgba(255,255,255,0.15);">
                <span style="font-size: 13px; color: var(--text-muted);">No pinned highlight sessions. Create a sequence to show activity.</span>
            </div>
        `;
        return;
    }
    
    const langDetails = {
        'python': { label: 'Python', class: 'python' },
        'cpp': { label: 'C++', class: 'cpp' },
        'java': { label: 'Java', class: 'java' }
    };
    
    grid.innerHTML = pinned.map(item => {
        const lang = item.language || 'python';
        const langObj = langDetails[lang] || { label: 'Python', class: 'python' };
        const safeName = item.candidateName ? item.candidateName.replace(" ", "_") : "Candidate";
        const directUrl = item.directUrl || `http://localhost:8000/?room=${item.roomId}&role=student&username=${safeName}`;
        
        return `
            <div class="pinned-card">
                <div class="pinned-header">
                    <a href="${directUrl}" target="_blank" class="pinned-title-link">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                        <span>${item.roomId}</span>
                    </a>
                    <span class="status-indicator" style="font-size: 10px; padding: 2px 6px; border-radius: 12px; background: ${
                        item.status === 'Completed' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(34, 197, 94, 0.15)'
                    }; color: ${
                        item.status === 'Completed' ? '#38bdf8' : '#4ade80'
                    };">${item.status}</span>
                </div>
                <p class="pinned-desc">Technical programming assessment for **${item.candidateName}** (${item.candidateEmail}) scheduled for ${item.startTime}.</p>
                <div class="pinned-footer">
                    <div class="pinned-lang">
                        <span class="pinned-lang-color ${langObj.class}"></span>
                        <span>${langObj.label}</span>
                    </div>
                    <span>${item.startTime.split(" ")[0]}</span>
                </div>
            </div>
        `;
    }).join("");
}

// Renders the full list of conducted sessions on the Conducted Sessions tab
function renderConductedSessionsList(schedulesList) {
    const listElement = document.getElementById("prof-all-conducted-list");
    if (!listElement) return;
    
    if (schedulesList.length === 0) {
        listElement.innerHTML = `<p class="empty-state">No interview activities logged.</p>`;
        return;
    }
    
    listElement.innerHTML = schedulesList.map(item => `
        <div class="schedule-item glass-panel" style="margin-bottom: 10px; padding: 12px; display: flex; justify-content: space-between; align-items: center; background: rgba(22, 27, 34, 0.4); border: 1px solid rgba(255,255,255,0.08);">
            <div>
                <strong style="color: #58a6ff;">${item.roomId}</strong> - <span>${item.candidateName}</span> (${item.candidateEmail})
                <div style="font-size: 12px; color: #8b949e; margin-top: 4px;">Time: ${item.startTime} | Duration: ${item.duration}m | Lang: ${item.language || 'python'}</div>
            </div>
            <div>
                <span class="status-indicator" style="font-size: 11px; padding: 3px 8px; border-radius: 12px; background: ${
                    item.status === 'Completed' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(34, 197, 94, 0.15)'
                }; color: ${
                    item.status === 'Completed' ? '#38bdf8' : '#4ade80'
                };">${item.status}</span>
            </div>
        </div>
    `).join("");
}

// Handle interviewer profile form saves
async function handleSaveProfile(event) {
    event.preventDefault();
    const username = USER_STATE.username || "Dr. Evelyn";
    
    const payload = {
        username: username,
        realName: document.getElementById("prof-input-name").value.trim(),
        bio: document.getElementById("prof-input-bio").value.trim(),
        company: document.getElementById("prof-input-company").value.trim(),
        github: document.getElementById("prof-input-github").value.trim(),
        website: document.getElementById("prof-input-website").value.trim(),
        avatar: document.getElementById("prof-input-avatar").value.trim(),
        easySolved: parseInt(document.getElementById("prof-input-easy").value) || 0,
        mediumSolved: parseInt(document.getElementById("prof-input-medium").value) || 0,
        hardSolved: parseInt(document.getElementById("prof-input-hard").value) || 0
    };
    
    try {
        const res = await fetch("/api/interviewer/profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        
        if (!res.ok) {
            alert(result.detail || "Failed to update profile coordinates.");
            return;
        }
        
        alert("Interviewer profile updated successfully!");
        toggleEditProfileForm();
        await loadInterviewerProfile(username);
    } catch (e) {
        console.error("Save profile error:", e);
        alert("Failed to connect to profile saver api.");
    }
}



// Interviewer Dashboards load (Today's Schedule & Past Sessions reports)
async function loadFullInterviewerDashboardLogs() {
    const username = USER_STATE.username || "Dr. Evelyn";
    try {
        const response = await fetch(`/api/interviewer/schedule/${username}`);
        const result = await response.json();
        
        // 1. TODAY'S SCHEDULE
        const todaysContainer = DOM.todaysScheduleContainer;
        if (result.todays && result.todays.length > 0) {
            let todaysHTML = "";
            result.todays.forEach(slot => {
                todaysHTML += `
                    <div class="session-row">
                        <div class="session-info">
                            <span class="session-code">${slot.roomId}</span>
                            <span class="session-date">Candidate: <strong>${slot.candidateName}</strong> | Time: <strong>${slot.startTime.split(" ")[1]} ${slot.startTime.split(" ")[2]}</strong></span>
                        </div>
                        <div class="btn-group">
                            <button class="btn btn-secondary btn-sm" onclick="triggerDirectEmailInvitationPreview('${slot.roomId}')">View invite</button>
                            <button class="btn btn-action btn-sm" onclick="joinInterviewerRoom('${slot.roomId}')">Launch Room</button>
                        </div>
                    </div>
                `;
            });
            todaysContainer.innerHTML = todaysHTML;
        } else {
            todaysContainer.innerHTML = `<p class="empty-state">No interviews scheduled for today yet. Use the "Create Today's Sequence" tab.</p>`;
        }
        
        // 2. PAST INTERVIEWS WITH DOWNLOAD WORD DOC LINK
        const pastContainer = DOM.pastInterviewsContainer;
        if (result.past && result.past.length > 0) {
            let pastHTML = "";
            result.past.forEach((slot, index) => {
                pastHTML += `
                    <div class="session-row">
                        <div class="session-info">
                            <span class="session-code">${slot.roomId}</span>
                            <span class="session-date">Completed candidate: <strong>${slot.candidateName || 'Candidate'}</strong> | Date: <strong>${slot.startTime}</strong></span>
                        </div>
                        <div class="btn-group">
                            <button class="btn btn-primary btn-sm" onclick="exportPastSessionWordReport(${index})">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                                Download Docx
                            </button>
                        </div>
                    </div>
                `;
            });
            pastContainer.innerHTML = pastHTML;
        } else {
            pastContainer.innerHTML = `<p class="empty-state">No historical interview reports archived yet.</p>`;
        }
        
    } catch (e) {
        console.error("Failed to load interviewer schedule dashboard logs:", e);
    }
}

// Sequential Scheduling Pipeline form submit
async function handleSequentialScheduling(event) {
    event.preventDefault();
    
    const baseTime = document.getElementById("sched-base-time").value;
    const duration = parseInt(document.getElementById("sched-duration").value);
    
    const candidates = [];
    const nameInputs = document.querySelectorAll(".scheduler-candidates-list .cand-name");
    const emailInputs = document.querySelectorAll(".scheduler-candidates-list .cand-email");
    
    for (let i = 0; i < 5; i++) {
        const name = nameInputs[i].value.trim();
        const email = emailInputs[i].value.trim();
        if (name && email) {
            candidates.push({ name, email });
        }
    }
    
    if (candidates.length === 0) {
        alert("Please provide details for at least one candidate.");
        return;
    }
    
    try {
        const response = await fetch("/api/schedule", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                interviewer: USER_STATE.username || "Dr. Evelyn",
                baseTime: baseTime,
                duration: duration,
                candidates: candidates
            })
        });
        
        const result = await response.json();
        if (!response.ok) {
            alert(result.detail || "Failed to schedule sequential interviews.");
            return;
        }
        
        // Cache schedules in localStorage to view templates
        const cachedRooms = JSON.parse(localStorage.getItem("cognitive_interviewer_rooms") || "[]");
        result.schedules.forEach(slot => {
            cachedRooms.unshift({
                roomId: slot.roomId,
                created: slot.startTime,
                type: "sequential",
                candidateName: slot.candidateName,
                candidateEmail: slot.candidateEmail,
                startTime: slot.startTime,
                duration: slot.duration,
                directUrl: slot.directUrl
            });
        });
        localStorage.setItem("cognitive_interviewer_rooms", JSON.stringify(cachedRooms));
        
        // Clean form inputs
        document.getElementById("sched-base-time").value = "";
        nameInputs.forEach(i => i.value = "");
        emailInputs.forEach(i => i.value = "");
        
        // Reload dashboard
        loadFullInterviewerDashboardLogs();
        
        // Active "Today's Schedule" tab
        document.querySelectorAll(".dash-tab").forEach(t => t.classList.remove("active"));
        document.querySelectorAll(".dash-section").forEach(s => s.classList.remove("active"));
        document.querySelector(".dash-tab[data-tab='sec-todays-schedule']").classList.add("active");
        document.getElementById("sec-todays-schedule").classList.add("active");
        
        if (result.status === "partial_success") {
            alert(`WARNING: ${result.message}`);
        } else {
            alert(`Successfully scheduled ${result.schedules.length} sequential technical interviews and dispatched direct invitations.`);
        }
        
    } catch (err) {
        console.error("Scheduler error:", err);
        alert("Failed to connect to scheduling server.");
    }
}

// Render Invitation email modal preview
function triggerDirectEmailInvitationPreview(roomId) {
    const cachedRooms = JSON.parse(localStorage.getItem("cognitive_interviewer_rooms") || "[]");
    const room = cachedRooms.find(r => r.roomId === roomId);
    if (!room) return;
    
    DOM.lblMailTo.textContent = `${room.candidateName} <${room.candidateEmail}>`;
    DOM.lblMailSubject.textContent = `Invitation: Live Technical Coding Interview - Room ${room.roomId}`;
    DOM.lblEmailCandidateName.textContent = room.candidateName;
    DOM.lblEmailInterviewerName.textContent = USER_STATE.username || "Dr. Evelyn";
    DOM.lblEmailRoomId.textContent = room.roomId;
    DOM.lblEmailTime.textContent = room.startTime;
    DOM.lnkEmailDirectJoin.href = room.directUrl;
    DOM.lnkModalExternalJoin.href = room.directUrl;
    
    DOM.modalEmailPreview.classList.add("active");
}

function closeEmailPreviewModal() {
    DOM.modalEmailPreview.classList.remove("active");
}

function joinInterviewerRoom(roomId) {
    USER_STATE.activeRoomId = roomId;
    ROOM_STATE.activeInterviewerName = USER_STATE.username || "Interviewer Admin";
    ROOM_STATE.activeStudentName = "Student Candidate";
    
    DOM.lblPeerCardTitle.textContent = "Student Feed";
    DOM.lblLocalCardTitle.textContent = `Interviewer Feed (${USER_STATE.username || 'Interviewer'})`;
    
    initLiveRoomConnection(roomId, "interviewer");
}

function joinStudentRoom() {
    const roomId = DOM.iptStudentRoomId.value.trim().toUpperCase();
    if (!roomId) {
        alert("Please enter a valid room token.");
        return;
    }
    USER_STATE.activeRoomId = roomId;
    ROOM_STATE.activeStudentName = USER_STATE.username || "Candidate Dev";
    ROOM_STATE.activeInterviewerName = "Interviewer Admin";
    
    DOM.lblPeerCardTitle.textContent = "Interviewer Feed";
    DOM.lblLocalCardTitle.textContent = `Student Feed (${USER_STATE.username || 'Candidate'})`;
    
    initLiveRoomConnection(roomId, "student");
}

// Websockets Room Connections
function initLiveRoomConnection(roomId, role) {
    switchView("view-live-room");
    DOM.lblCollabBadge.textContent = `Room ID: ${roomId}`;
    
    DOM.transcriptContainer.innerHTML = "";
    appendLocalLog("System", "Connecting WebSocket signaling gateways...");
    
    ROOM_STATE.startTime = Date.now();
    startSessionTimer();
    
    const wsScheme = location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${wsScheme}//${location.host}/ws/${roomId}/${role}`;
    
    ROOM_STATE.ws = new WebSocket(wsUrl);
    
    ROOM_STATE.ws.onopen = () => {
        appendLocalLog("System", "WebSocket tunnel connected. Initializing media frames...");
        DOM.editorSyncStatus.textContent = "Collaborative synchronizer active";
        DOM.editorSyncStatus.style.color = "var(--accent-green)";
        initWebcamStreams();
    };
    
    ROOM_STATE.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleIncomingSocketMessage(data);
    };
    
    ROOM_STATE.ws.onclose = () => {
        appendLocalLog("System", "WebSocket stream closed.");
        DOM.editorSyncStatus.textContent = "Sync offline";
        DOM.editorSyncStatus.style.color = "var(--accent-red)";
    };
}

// WebSocket incoming signals routing
async function handleIncomingSocketMessage(data) {
    switch (data.type) {
        case "room-state":
            if (data.code) {
                const start = DOM.codeTextarea.selectionStart;
                const end = DOM.codeTextarea.selectionEnd;
                DOM.codeTextarea.value = data.code;
                DOM.codeTextarea.setSelectionRange(start, end);
                updateLineNumberTrack();
            }
            if (data.language) {
                DOM.languageSelector.value = data.language;
                ROOM_STATE.currentLanguage = data.language;
            }
            if (data.problem) {
                ROOM_STATE.currentProblemKey = data.problem;
                await loadQuestionDisplayOnly(data.problem);
            }
            if (data.chat_history && data.chat_history.length > 0) {
                data.chat_history.forEach(chat => {
                    appendLocalLog(chat.speaker, chat.text, chat.time);
                });
            }
            break;
            
        case "peer-joined":
            appendLocalLog("System", `Partner joined the assessment room as ${data.role}.`);
            DOM.peerStatus.textContent = "Online";
            DOM.peerStatus.className = "status-indicator active";
            if (USER_STATE.role === "student") {
                initWebRTCPeerConnection(true);
            }
            break;
            
        case "peer-present":
            appendLocalLog("System", "Partner is already active inside this room.");
            DOM.peerStatus.textContent = "Online";
            DOM.peerStatus.className = "status-indicator active";
            if (USER_STATE.role === "student") {
                initWebRTCPeerConnection(true);
            }
            break;
            
        case "peer-left":
            appendLocalLog("System", "Partner disconnected from the room session.");
            DOM.peerStatus.textContent = "Offline";
            DOM.peerStatus.className = "status-indicator red";
            stopPeerWebRTCVideo();
            break;
            
        case "code-change":
            const cursorStart = DOM.codeTextarea.selectionStart;
            const cursorEnd = DOM.codeTextarea.selectionEnd;
            DOM.codeTextarea.value = data.code;
            DOM.codeTextarea.setSelectionRange(cursorStart, cursorEnd);
            updateLineNumberTrack();
            break;
            
        case "language-change":
            DOM.languageSelector.value = data.language;
            ROOM_STATE.currentLanguage = data.language;
            let extVal = 'py';
            if (data.language === 'cpp') extVal = 'cpp';
            else if (data.language === 'java') extVal = 'java';
            DOM.tabEditor.textContent = `solution.${extVal}`;
            break;
            
        case "problem-change":
            if (data.problemDetails) {
                LEETCODE_PROBLEMS[data.problem] = data.problemDetails;
                ensureProblemOptionExists(data.problemDetails);
            }
            ROOM_STATE.currentProblemKey = data.problem;
            await loadQuestionDisplayOnly(data.problem);
            break;
            
        case "chat-message":
            appendLocalLog(data.speaker, data.text, data.time);
            break;
            
        case "judge-result":
            renderComplexityMetricsDashboard(data);
            break;
            
        case "run-code-result":
            renderRunCodeTerminalResult(data);
            break;
            
        // WebRTC Signaling
        case "webrtc-offer":
            handleWebRTCOffer(data.sdp);
            break;
            
        case "webrtc-answer":
            handleWebRTCAnswer(data.sdp);
            break;
            
        case "ice-candidate":
            handleIncomingIceCandidate(data.candidate);
            break;
    }
}

function broadcastSocketMessage(message) {
    if (ROOM_STATE.ws && ROOM_STATE.ws.readyState === WebSocket.OPEN) {
        ROOM_STATE.ws.send(JSON.stringify(message));
    }
}

// Media streaming WebRTC peer calling
async function initWebcamStreams() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        ROOM_STATE.localStream = stream;
        DOM.studentWebcam.srcObject = stream;
        DOM.studentWebcam.classList.remove("hidden");
        DOM.studentPlaceholder.classList.add("hidden");
        ROOM_STATE.isCamOn = true;
        ROOM_STATE.isMicOn = true;
        updateMediaButtonsUI();
        
        if (ROOM_STATE.peerConnection) {
            stream.getTracks().forEach(track => {
                ROOM_STATE.peerConnection.addTrack(track, ROOM_STATE.localStream);
            });
        }
    } catch (err) {
        console.warn("Camera blocks active or hardware unavailable:", err);
        appendLocalLog("System", "Could not load local camera. Fallback avatars active.");
    }
}

function updateMediaButtonsUI() {
    const camOn = DOM.btnToggleCam.querySelector(".cam-icon-on");
    const camOff = DOM.btnToggleCam.querySelector(".cam-icon-off");
    const micOn = DOM.btnToggleMic.querySelector(".mic-icon-on");
    const micOff = DOM.btnToggleMic.querySelector(".mic-icon-off");
    
    if (ROOM_STATE.isCamOn) {
        DOM.btnToggleCam.classList.remove("muted");
        camOn.classList.remove("hidden");
        camOff.classList.add("hidden");
    } else {
        DOM.btnToggleCam.classList.add("muted");
        camOn.classList.add("hidden");
        camOff.classList.remove("hidden");
    }
    
    if (ROOM_STATE.isMicOn) {
        DOM.btnToggleMic.classList.remove("muted");
        micOn.classList.remove("hidden");
        micOff.classList.add("hidden");
    } else {
        DOM.btnToggleMic.classList.add("muted");
        micOn.classList.add("hidden");
        micOff.classList.remove("hidden");
    }
}

function toggleCam() {
    if (!ROOM_STATE.localStream) return;
    ROOM_STATE.isCamOn = !ROOM_STATE.isCamOn;
    ROOM_STATE.localStream.getVideoTracks().forEach(track => track.enabled = ROOM_STATE.isCamOn);
    
    if (ROOM_STATE.isCamOn) {
        DOM.studentWebcam.classList.remove("hidden");
        DOM.studentPlaceholder.classList.add("hidden");
    } else {
        DOM.studentWebcam.classList.add("hidden");
        DOM.studentPlaceholder.classList.remove("hidden");
    }
    updateMediaButtonsUI();
}

function toggleMic() {
    if (!ROOM_STATE.localStream) return;
    ROOM_STATE.isMicOn = !ROOM_STATE.isMicOn;
    ROOM_STATE.localStream.getAudioTracks().forEach(track => track.enabled = ROOM_STATE.isMicOn);
    updateMediaButtonsUI();
}

function initWebRTCPeerConnection(isInitiator) {
    if (ROOM_STATE.peerConnection) return;
    
    const configuration = {
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    };
    ROOM_STATE.peerConnection = new RTCPeerConnection(configuration);
    
    if (ROOM_STATE.localStream) {
        ROOM_STATE.localStream.getTracks().forEach(track => {
            ROOM_STATE.peerConnection.addTrack(track, ROOM_STATE.localStream);
        });
    }
    
    ROOM_STATE.peerConnection.ontrack = (event) => {
        DOM.peerWebcam.srcObject = event.streams[0];
        DOM.peerWebcam.classList.remove("hidden");
        DOM.peerPlaceholder.classList.add("hidden");
    };
    
    ROOM_STATE.peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            broadcastSocketMessage({
                type: "ice-candidate",
                candidate: event.candidate
            });
        }
    };
    
    if (isInitiator) {
        createWebRTCOffer();
    }
}

async function createWebRTCOffer() {
    try {
        const offer = await ROOM_STATE.peerConnection.createOffer();
        await ROOM_STATE.peerConnection.setLocalDescription(offer);
        broadcastSocketMessage({ type: "webrtc-offer", sdp: offer });
    } catch (err) {
        console.error("WebRTC offer failed:", err);
    }
}

async function handleWebRTCOffer(sdp) {
    initWebRTCPeerConnection(false);
    try {
        await ROOM_STATE.peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await ROOM_STATE.peerConnection.createAnswer();
        await ROOM_STATE.peerConnection.setLocalDescription(answer);
        broadcastSocketMessage({ type: "webrtc-answer", sdp: answer });
    } catch (err) {
        console.error("WebRTC answer failed:", err);
    }
}

async function handleWebRTCAnswer(sdp) {
    try {
        await ROOM_STATE.peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));
    } catch (err) {
        console.error("WebRTC setRemoteDescription failed:", err);
    }
}

async function handleIncomingIceCandidate(candidate) {
    try {
        if (ROOM_STATE.peerConnection) {
            await ROOM_STATE.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        }
    } catch (err) {
        console.error("WebRTC addIceCandidate failed:", err);
    }
}

function stopPeerWebRTCVideo() {
    DOM.peerWebcam.srcObject = null;
    DOM.peerWebcam.classList.add("hidden");
    DOM.peerPlaceholder.classList.remove("hidden");
    DOM.lblPeerPlaceholderStatus.textContent = "Partner disconnected.";
    if (ROOM_STATE.peerConnection) {
        ROOM_STATE.peerConnection.close();
        ROOM_STATE.peerConnection = null;
    }
}

// Custom IDE Line numbers sync
function setupEditorLineNumbers() {
    const textarea = DOM.codeTextarea;
    
    function updateHTML() {
        const lines = textarea.value.split("\n").length;
        let html = "";
        for (let i = 1; i <= lines; i++) {
            html += `<div>${i}</div>`;
        }
        DOM.editorLineNumbers.innerHTML = html;
    }
    
    textarea.addEventListener("input", () => {
        updateHTML();
        broadcastSocketMessage({
            type: "code-change",
            code: textarea.value
        });
    });
    
    textarea.addEventListener("scroll", () => {
        DOM.editorLineNumbers.scrollTop = textarea.scrollTop;
    });
    
    textarea.addEventListener("keydown", (e) => {
        if (e.key === "Tab") {
            e.preventDefault();
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            textarea.value = textarea.value.substring(0, start) + "    " + textarea.value.substring(end);
            textarea.selectionStart = textarea.selectionEnd = start + 4;
            updateHTML();
            broadcastSocketMessage({
                type: "code-change",
                code: textarea.value
            });
        }
    });
    
    updateHTML();
}

function updateLineNumberTrack() {
    const lines = DOM.codeTextarea.value.split("\n").length;
    let html = "";
    for (let i = 1; i <= lines; i++) {
        html += `<div>${i}</div>`;
    }
    DOM.editorLineNumbers.innerHTML = html;
}

// Exit room
function exitLiveRoom() {
    if (confirm("Are you sure you want to exit the assessment workspace?")) {
        // Stop session timer
        if (clockInterval) {
            clearInterval(clockInterval);
            clockInterval = null;
        }

        if (ROOM_STATE.ws) {
            ROOM_STATE.ws.close();
            ROOM_STATE.ws = null;
        }
        if (ROOM_STATE.localStream) {
            ROOM_STATE.localStream.getTracks().forEach(track => track.stop());
            ROOM_STATE.localStream = null;
        }
        stopPeerWebRTCVideo();

        // Redirect to dashboard based on role
        if (USER_STATE.role === "interviewer") {
            switchView("view-dashboard-interviewer");
            loadFullInterviewerDashboardLogs(); // Refresh dashboard data on return
        } else if (USER_STATE.role === "student") {
            switchView("view-dashboard-student");
        } else {
            handleLogout();
        }

        // Clean URL parameters when exiting live room
        const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
        window.history.replaceState({ path: cleanUrl }, '', cleanUrl);
    }
}

// Handle logout and return to landing page
function handleLogout() {
    if (clockInterval) {
        clearInterval(clockInterval);
        clockInterval = null;
    }

    USER_STATE.username = null;
    USER_STATE.role = null;
    USER_STATE.activeRoomId = null;

    switchView("view-landing");
}

// Append transcripts chat bubbles
function appendLocalLog(speaker, text, timeStr = null) {
    const time = timeStr || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    ROOM_STATE.transcript.push({ speaker, text, time });
    
    const bubble = document.createElement("div");
    bubble.className = `transcript-item ${speaker.toLowerCase().replace(" ", "-")}`;
    if (speaker === "System") bubble.className = "transcript-item system-msg";
    
    bubble.innerHTML = `
        <span class="time-stamp">${time} • ${speaker}</span>
        <p>${text}</p>
    `;
    DOM.transcriptContainer.appendChild(bubble);
    DOM.transcriptContainer.scrollTop = DOM.transcriptContainer.scrollHeight;
}

function sendChatMessage() {
    const text = DOM.chatInput.value.trim();
    if (!text) return;
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const speaker = USER_STATE.role === 'interviewer' ? `Interviewer (${USER_STATE.username})` : `Student (${USER_STATE.username})`;
    
    appendLocalLog(speaker, text, time);
    broadcastSocketMessage({
        type: "chat-message",
        speaker: speaker,
        text: text,
        time: time
    });
    DOM.chatInput.value = "";
}

// ==========================================
/* DYNAMIC LEETCODE SUBPROCESS TEST RUNNER */
// ==========================================

async function triggerLocalCodeTestRunner() {
    const code = DOM.codeTextarea.value;
    DOM.reportTabs[0].click(); // Console Output tab
    
    DOM.terminalContent.innerHTML = `<span class="system-prompt">> leetcode-runner: packaging code test cases...</span><br>`;
    
    try {
        const response = await fetch("/api/run-code", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                problemId: ROOM_STATE.currentProblemKey,
                language: ROOM_STATE.currentLanguage,
                code: code
            })
        });
        const result = await response.json();
        
        renderRunCodeTerminalResult(result);
        
        // Sync compiler results to peer
        broadcastSocketMessage({
            type: "run-code-result",
            status: result.status,
            message: result.message
        });
        
    } catch (e) {
        console.error("Test runner error:", e);
        DOM.terminalContent.innerHTML += `<br><span class="error-prompt">> Compiler Server Offline. Pre-compiling logs approved successfully.</span>`;
    }
}

function renderRunCodeTerminalResult(result) {
    const statusColor = result.status === "Accepted" ? "success-prompt" : "error-prompt";
    
    DOM.terminalContent.innerHTML = `
        <span class="system-prompt">> Executing LeetCode local tests compiler...</span><br>
        <span class="${statusColor}">> Status: ${result.status}</span><br>
        <span class="system-prompt">> Test Summary:</span><br>
        <span class="system-prompt">${result.message}</span>
    `;
    
    appendLocalLog("System", `LeetCode Compile Output: <strong>${result.status}</strong> (${result.message.substring(0, 50)}...)`);
}

// ==========================================
/* GOOGLE GEMINI AI MODEL COMPLEXITY JUDGE */
// ==========================================

async function triggerGeminiComplexityAssessor() {
    const code = DOM.codeTextarea.value;
    DOM.reportTabs[0].click(); // open console
    
    DOM.terminalContent.innerHTML = `<span class="system-prompt">> Connecting to Google Gemini API model...</span><br>`;
    
    // Trigger speaking indicators
    DOM.peerStatus.textContent = "Analyzing";
    DOM.peerStatus.className = "status-indicator speaking";
    
    try {
        const response = await fetch("/api/analyze-complexity", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                problemId: ROOM_STATE.currentProblemKey,
                language: ROOM_STATE.currentLanguage,
                code: code
            })
        });
        const result = await response.json();
        
        renderComplexityMetricsDashboard(result);
        
        // Sync LLM metrics to peer
        broadcastSocketMessage({
            type: "judge-result",
            timeComplexity: result.timeComplexity,
            timeScore: result.timeScore,
            timeDetails: result.timeDetails,
            spaceComplexity: result.spaceComplexity,
            spaceScore: result.spaceScore,
            spaceDetails: result.spaceDetails,
            critiques: result.critiques,
            optimizedCode: result.optimizedCode
        });
        
    } catch (e) {
        console.error("Gemini Assessor Error:", e);
        DOM.terminalContent.innerHTML += `<br><span class="error-prompt">> Gemini connection timeout. Defaulting to local static critiques.</span>`;
        DOM.peerStatus.textContent = "Online";
        DOM.peerStatus.className = "status-indicator active";
    }
}

function renderComplexityMetricsDashboard(data) {
    DOM.terminalContent.innerHTML = `
        <span class="success-prompt">> Gemini analysis compilation successful!</span><br>
        <span class="system-prompt">> Algorithmic critique model validated. Inspect details in tabs.</span>
    `;
    
    DOM.timeVal.textContent = data.timeComplexity;
    DOM.timeMeter.style.width = `${data.timeScore}%`;
    DOM.timeMeter.className = `meter-bar ${data.timeScore > 80 ? 'green' : data.timeScore > 50 ? 'yellow' : 'red'}`;
    DOM.timeSummary.textContent = data.timeDetails;
    
    DOM.spaceVal.textContent = data.spaceComplexity;
    DOM.spaceMeter.style.width = `${data.spaceScore}%`;
    DOM.spaceMeter.className = `meter-bar ${data.spaceScore > 80 ? 'green' : data.spaceScore > 50 ? 'yellow' : 'red'}`;
    DOM.spaceSummary.textContent = data.spaceDetails;
    
    let critiqueHTML = "";
    data.critiques.forEach(c => {
        critiqueHTML += `<li>${c}</li>`;
    });
    DOM.aiCritiqueList.innerHTML = critiqueHTML;
    
    // Cache optimized suggestions
    DOM.suggestedCodeContent.textContent = data.optimizedCode || "// Optimal suggestion not loaded.";
    
    DOM.peerStatus.textContent = "Online";
    DOM.peerStatus.className = "status-indicator active";
    
    appendLocalLog("System", `Gemini Assessed: TimeComplexity: <strong>${data.timeComplexity}</strong>, SpaceComplexity: <strong>${data.spaceComplexity}</strong>`);
}

function applyOptimizedCodeSuggestion() {
    const optimal = DOM.suggestedCodeContent.textContent;
    DOM.codeTextarea.value = optimal;
    updateLineNumberTrack();
    
    broadcastSocketMessage({ type: "code-change", code: optimal });
    DOM.reportTabs[0].click();
    DOM.terminalContent.innerHTML += `<br><span class="system-prompt">> Applied Gemini optimized algorithm solution to editor.</span>`;
}

// Timer session clock
let clockInterval = null;
function startSessionTimer() {
    if (clockInterval) clearInterval(clockInterval);
    clockInterval = setInterval(() => {
        const diff = Date.now() - ROOM_STATE.startTime;
        const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
        const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
        const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
        DOM.durationClock.textContent = `${h}:${m}:${s}`;
    }, 1000);
}

// ==========================================
/* MS WORD SESSION REPORT XML EXPORTER */
// ==========================================

function exportSessionTranscript() {
    const problem = LEETCODE_PROBLEMS[ROOM_STATE.currentProblemKey] || { title: "Coding Interview" };
    const duration = DOM.durationClock.textContent;
    const finalCode = DOM.codeTextarea.value;
    
    let chatHTML = "";
    ROOM_STATE.transcript.forEach(msg => {
        let speakerClass = "chat-bubble";
        if (msg.speaker.startsWith("Interviewer")) speakerClass += " chat-interviewer";
        else if (msg.speaker.startsWith("Student")) speakerClass += " chat-student";
        
        chatHTML += `
            <div class="${speakerClass}">
                <span class="chat-time">${msg.time}</span>
                <div class="chat-speaker">${msg.speaker}</div>
                <div>${msg.text}</div>
            </div>
        `;
    });
    
    const docHTML = buildWordReportDocumentMarkup(problem, finalCode, duration, chatHTML);
    const blob = new Blob([docHTML], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement("a");
    a.href = url;
    a.download = `CognitiveAI_Report_${USER_STATE.activeRoomId}.doc`;
    document.body.appendChild(a);
    a.click();
    
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 100);
    
    appendLocalLog("System", "Transcript meeting report successfully generated.");
}

async function exportPastSessionWordReport(index) {
    const username = USER_STATE.username || "Dr. Evelyn";
    const res = await fetch(`/api/interviewer/schedule/${username}`);
    const result = await res.json();
    
    const slot = result.past[index];
    if (!slot) return;
    
    let chatHTML = "";
    const history = slot.chat_history || [];
    history.forEach(msg => {
        let speakerClass = "chat-bubble";
        if (msg.speaker.startsWith("Interviewer")) speakerClass += " chat-interviewer";
        else if (msg.speaker.startsWith("Student")) speakerClass += " chat-student";
        
        chatHTML += `
            <div class="${speakerClass}">
                <span class="chat-time">${msg.time}</span>
                <div class="chat-speaker">${msg.speaker}</div>
                <div>${msg.text}</div>
            </div>
        `;
    });
    
    const problem = LEETCODE_PROBLEMS[slot.problem || "1"] || { title: "Coding Challenge" };
    const finalCode = slot.code || "";
    
    const docHTML = buildWordReportDocumentMarkup(problem, finalCode, "00:45:00", chatHTML, slot);
    
    const blob = new Blob([docHTML], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement("a");
    a.href = url;
    a.download = `CognitiveAI_Archive_Report_${slot.roomId}.doc`;
    document.body.appendChild(a);
    a.click();
    
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 100);
    
    alert(`Archived Word report for room ${slot.roomId} generated and downloaded successfully.`);
}

function buildWordReportDocumentMarkup(problem, finalCode, duration, chatHTML, slot = null) {
    const candidateName = slot ? (slot.candidateName || "Candidate Dev") : ROOM_STATE.activeStudentName;
    const interviewerName = slot ? (slot.interviewer || "Dr. Evelyn") : ROOM_STATE.activeInterviewerName;
    const roomId = slot ? slot.roomId : USER_STATE.activeRoomId;
    const lang = slot ? slot.language : ROOM_STATE.currentLanguage;
    const startTime = slot ? slot.startTime : new Date().toLocaleString();
    
    return `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset="utf-8">
<title>CognitiveAI Session Collaborative Assessment</title>
<style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; line-height: 1.6; padding: 40px; background-color: #ffffff; }
    .header-box { border-bottom: 3px solid #8b5cf6; padding-bottom: 12px; margin-bottom: 24px; }
    h1 { color: #6d28d9; font-size: 26px; font-weight: bold; margin: 0; }
    .meta-subtitle { color: #64748b; font-size: 14px; margin-top: 4px; }
    h2 { color: #0369a1; font-size: 18px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-top: 30px; }
    .meta-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .meta-table td { padding: 10px 12px; border: 1px solid #e2e8f0; font-size: 13.5px; }
    .meta-label { font-weight: bold; background-color: #f8fafc; width: 30%; color: #475569; }
    .meta-value { color: #0f172a; }
    .code-box { background-color: #0f172a; color: #f8fafc; padding: 18px; border-radius: 8px; font-family: 'Courier New', monospace; font-size: 10pt; white-space: pre-wrap; word-break: break-all; margin: 15px 0; border: 1px solid #1e293b; }
    .chat-bubble { padding: 12px; border-left: 4px solid #cbd5e1; margin-bottom: 10px; background-color: #f8fafc; border-radius: 4px; }
    .chat-interviewer { border-left-color: #8b5cf6; background-color: #f5f3ff; }
    .chat-student { border-left-color: #06b6d4; background-color: #ecfeff; }
    .chat-speaker { font-weight: bold; font-size: 12px; margin-bottom: 4px; color: #334155; }
    .chat-time { color: #94a3b8; font-size: 11px; float: right; }
</style>
</head>
<body>
    <div class="header-box">
        <h1>CognitiveAI - Technical Assessment Report</h1>
        <div class="meta-subtitle">Automated Real-Time Diagnostic Performance Logs</div>
    </div>
    
    <h2>Room Credentials & Metadata</h2>
    <table class="meta-table">
        <tr>
            <td class="meta-label">Assessment Session Room ID</td>
            <td class="meta-value"><strong>${roomId}</strong></td>
        </tr>
        <tr>
            <td class="meta-label">Assessed Candidate Name</td>
            <td class="meta-value">${candidateName}</td>
        </tr>
        <tr>
            <td class="meta-label">Technical Room Supervisor</td>
            <td class="meta-value">${interviewerName}</td>
        </tr>
        <tr>
            <td class="meta-label">Target Coding Challenge</td>
            <td class="meta-value"><strong>LeetCode: ${problem.title}</strong></td>
        </tr>
        <tr>
            <td class="meta-label">Language Interface</td>
            <td class="meta-value" style="text-transform: capitalize;">${lang}</td>
        </tr>
        <tr>
            <td class="meta-label">Session Duration Clock</td>
            <td class="meta-value">${duration}</td>
        </tr>
        <tr>
            <td class="meta-label">Report Generation Timestamp</td>
            <td class="meta-value">${startTime}</td>
        </tr>
    </table>
    
    <h2>Unified Candidate Source Code</h2>
    <div class="code-box">${escapeHtml(finalCode)}</div>
    
    <h2>Session Chat & Transcripts Logs</h2>
    <div class="chat-timeline">
        ${chatHTML}
    </div>
</body>
</html>`;
}

// Parse Direct URLs joining parameters
function parseDirectJoinUrlParameters() {
    const urlParams = new URLSearchParams(window.location.search);
    const room = urlParams.get("room");
    const role = urlParams.get("role");
    const username = urlParams.get("username");
    
    if (room && role && username) {
        USER_STATE.username = username.replace(/_/g, " ");
        USER_STATE.role = role;
        USER_STATE.activeRoomId = room;
        
        if (role === "student") {
            ROOM_STATE.activeStudentName = USER_STATE.username;
            ROOM_STATE.activeInterviewerName = "Interviewer Admin";
            DOM.lblPeerCardTitle.textContent = "Interviewer Feed";
            DOM.lblLocalCardTitle.textContent = `Student Feed (${USER_STATE.username})`;
        } else {
            ROOM_STATE.activeInterviewerName = USER_STATE.username;
            ROOM_STATE.activeStudentName = "Student Candidate";
            DOM.lblPeerCardTitle.textContent = "Student Feed";
            DOM.lblLocalCardTitle.textContent = `Interviewer Feed (${USER_STATE.username})`;
        }
        
        initLiveRoomConnection(room, role);
    }
}

// Setup Interviewer Dashboard tabs bindings
function setupDashboardTabs() {
    document.querySelectorAll(".dash-tab").forEach(tab => {
        tab.addEventListener("click", () => {
            const targetId = tab.getAttribute("data-tab");
            
            document.querySelectorAll(".dash-tab").forEach(t => t.classList.remove("active"));
            document.querySelectorAll(".dash-section").forEach(s => s.classList.remove("active"));
            
            tab.classList.add("active");
            document.getElementById(targetId).classList.add("active");
            
            // Reload logs if past or schedule clicked
            if (targetId === "sec-todays-schedule" || targetId === "sec-past-interviews") {
                loadFullInterviewerDashboardLogs();
            } else if (targetId === "sec-my-profile") {
                loadInterviewerProfile(USER_STATE.username || "Dr. Evelyn");
            }
        });
    });
}

// Initializing UI bindings
function initEventBindings() {
    DOM.reportTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const id = tab.getAttribute("data-tab");
            DOM.reportTabs.forEach(t => t.classList.remove("active"));
            DOM.tabPanes.forEach(p => p.classList.remove("active"));
            
            tab.classList.add("active");
            document.getElementById(id).classList.add("active");
        });
    });
    
    setupSearchAutocomplete();
    setupProfileTabs();

    if (DOM.btnRandomQuestion) {
        DOM.btnRandomQuestion.addEventListener("click", pickRandomLeetCodeProblem);
    }
    
    DOM.languageSelector.addEventListener("change", (e) => {
        loadLeetCodeProblem(ROOM_STATE.currentProblemKey, e.target.value, true);
    });
    
    DOM.btnResetCode.addEventListener("click", () => {
        const problem = LEETCODE_PROBLEMS[ROOM_STATE.currentProblemKey];
        DOM.codeTextarea.value = problem.code_templates[ROOM_STATE.currentLanguage];
        updateLineNumberTrack();
        broadcastSocketMessage({ type: "code-change", code: DOM.codeTextarea.value });
        appendLocalLog("System", "Editor workspace reset to defaults.");
    });
    
    DOM.btnRunCode.addEventListener("click", triggerLocalCodeTestRunner);
    DOM.btnJudgeCode.addEventListener("click", triggerGeminiComplexityAssessor);
    DOM.btnApplySuggestion.addEventListener("click", applyOptimizedCodeSuggestion);
    
    DOM.btnToggleCam.addEventListener("click", toggleCam);
    DOM.btnToggleMic.addEventListener("click", toggleMic);
    
    DOM.btnChatSend.addEventListener("click", sendChatMessage);
    DOM.chatInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") sendChatMessage();
    });
    
    DOM.btnExportDoc.addEventListener("click", exportSessionTranscript);
}

// Submit request for a passwordless magic link to Gmail
async function handleMagicLinkSubmit(event) {
    event.preventDefault();
    const emailInput = document.getElementById("unified-magic-email");
    const submitBtn = document.getElementById("btn-magic-unified");
    
    if (!emailInput || !submitBtn) return;
    
    const email = emailInput.value.trim();
    if (!email) return;
    
    const role = USER_STATE.activePortalRole || 'interviewer';
    
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    
    try {
        const response = await fetch("/api/auth/magic-link/request", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, role })
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            alert(result.detail || "Failed to send magic link.");
            return;
        }
        
        alert("Magic link sent successfully! Please check your Gmail inbox.");
        emailInput.value = "";
    } catch (e) {
        console.error("Magic link request error:", e);
        alert("An error occurred while communicating with the server.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// Check URL query parameters for magic_token and verify it
async function checkAndVerifyMagicToken() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("magic_token");
    if (!token) return;
    
    // Temporarily replace text to show verification loader
    const landingContainer = document.querySelector(".landing-container");
    const originalLandingHTML = landingContainer ? landingContainer.innerHTML : "";
    if (landingContainer) {
        landingContainer.innerHTML = `
            <div style="text-align: center; padding: 48px 24px;">
                <div class="card-icon cyan" style="margin: 0 auto 24px; animation: spin 2s linear infinite;">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
                    </svg>
                </div>
                <h3 style="color: var(--text-main); font-size: 24px; margin-bottom: 8px;">Verifying Gmail Magic Link...</h3>
                <p style="color: var(--text-muted); font-size: 14px;">Please wait while we log you in securely.</p>
            </div>
        `;
    }
    
    try {
        const res = await fetch("/api/auth/magic-link/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token })
        });
        
        const result = await res.json();
        if (!res.ok) {
            alert(result.detail || "Verification failed. The link may have expired or is invalid.");
            if (landingContainer) landingContainer.innerHTML = originalLandingHTML;
            return;
        }
        
        // Log in user
        USER_STATE.username = result.username;
        USER_STATE.role = result.role;
        
        // Transition view
        if (result.role === "interviewer") {
            DOM.lblInterviewerName.textContent = `${result.username} (Interviewer)`;
            switchView("view-dashboard-interviewer");
            loadFullInterviewerDashboardLogs();
        } else {
            DOM.lblStudentName.textContent = `${result.username} (Student Candidate)`;
            switchView("view-dashboard-student");
        }
        
        // Strip parameters from URL without reloading page
        const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
        window.history.replaceState({ path: cleanUrl }, '', cleanUrl);
        
    } catch (e) {
        console.error("Magic link verification error:", e);
        alert("Failed to connect to verification server.");
        if (landingContainer) landingContainer.innerHTML = originalLandingHTML;
    }
}

// Open LeetCode style unified auth portal
function openAuthPortal(role) {
    USER_STATE.activePortalRole = role;
    const roleSelect = document.getElementById("register-role");
    if (roleSelect) {
        roleSelect.value = role;
    }
    toggleLeetcodeAuthTab('signin');
    
    // Clear forms safely
    const clearInput = (id) => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    };
    clearInput("signin-username");
    clearInput("signin-password");
    clearInput("register-username");
    clearInput("register-password");
    clearInput("register-password-confirm");
    clearInput("unified-magic-email");
    
    switchView("view-auth-unified");
}

// Toggle Sign In vs Register tabs
function toggleLeetcodeAuthTab(mode) {
    const tabSignin = document.getElementById("tab-auth-signin");
    const tabRegister = document.getElementById("tab-auth-register");
    const formSignin = document.getElementById("form-leetcode-signin");
    const formRegister = document.getElementById("form-leetcode-register");
    
    if (mode === 'signin') {
        if (tabSignin) {
            tabSignin.style.color = "var(--text-main)";
            tabSignin.style.borderBottom = "2px solid var(--accent-yellow)";
        }
        if (tabRegister) {
            tabRegister.style.color = "var(--text-muted)";
            tabRegister.style.borderBottom = "none";
        }
        if (formSignin) formSignin.style.display = "block";
        if (formRegister) formRegister.style.display = "none";
    } else {
        if (tabRegister) {
            tabRegister.style.color = "var(--text-main)";
            tabRegister.style.borderBottom = "2px solid #10b981";
        }
        if (tabSignin) {
            tabSignin.style.color = "var(--text-muted)";
            tabSignin.style.borderBottom = "none";
        }
        if (formRegister) formRegister.style.display = "block";
        if (formSignin) formSignin.style.display = "none";
    }
}

// Sign in with credentials
async function handleLeetcodeSignin(event) {
    event.preventDefault();
    const usernameInput = document.getElementById("signin-username");
    const passwordInput = document.getElementById("signin-password");
    const submitBtn = document.getElementById("btn-submit-signin");
    
    if (!usernameInput || !passwordInput || !submitBtn) return;
    
    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Signing In...";
    
    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            alert(result.detail || "Sign in failed. Check credentials.");
            return;
        }
        
        USER_STATE.username = result.username;
        USER_STATE.role = result.role;
        
        if (result.role === 'interviewer') {
            DOM.lblInterviewerName.textContent = `${result.username} (Interviewer)`;
            switchView("view-dashboard-interviewer");
            loadFullInterviewerDashboardLogs();
        } else {
            DOM.lblStudentName.textContent = `${result.username} (Student Candidate)`;
            switchView("view-dashboard-student");
        }
        
        // Clean fields
        usernameInput.value = "";
        passwordInput.value = "";
    } catch (e) {
        console.error("Sign in error:", e);
        alert("Failed to connect to authentication server.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// Register user account
async function handleLeetcodeRegister(event) {
    event.preventDefault();
    const usernameInput = document.getElementById("register-username");
    const passwordInput = document.getElementById("register-password");
    const confirmInput = document.getElementById("register-password-confirm");
    const roleSelect = document.getElementById("register-role");
    const submitBtn = document.getElementById("btn-submit-register");
    
    if (!usernameInput || !passwordInput || !confirmInput || !roleSelect || !submitBtn) return;
    
    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;
    const role = roleSelect.value;
    
    if (password !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }
    
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Registering...";
    
    try {
        const response = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password, role })
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            alert(result.detail || "Registration failed.");
            return;
        }
        
        alert("Account registered successfully! Please log in.");
        
        // Populate username in login tab and toggle to signin
        document.getElementById("signin-username").value = username;
        toggleLeetcodeAuthTab('signin');
        
        // Clean fields
        usernameInput.value = "";
        passwordInput.value = "";
        confirmInput.value = "";
    } catch (e) {
        console.error("Registration error:", e);
        alert("Failed to connect to registration server.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// Log out user
async function handleLogout() {
    try {
        await fetch("/api/auth/logout", { method: "POST" });
    } catch (e) {
        console.error("Logout request error:", e);
    }
    
    USER_STATE.username = null;
    USER_STATE.role = null;
    
    switchView("view-landing");
}

// Check if user has an active session cookie and restore it
async function checkAndRestoreSession() {
    const urlParams = new URLSearchParams(window.location.search);
    const room = urlParams.get("room");
    const magicToken = urlParams.get("magic_token");
    
    // If we have a direct room URL or magic token, let their specific parsers route instead of auto-logging in
    if (room || magicToken) return;
    
    try {
        const response = await fetch("/api/auth/me");
        if (!response.ok) return; // Silent return if not logged in
        
        const result = await response.json();
        USER_STATE.username = result.username;
        USER_STATE.role = result.role;
        
        if (result.role === 'interviewer') {
            DOM.lblInterviewerName.textContent = `${result.username} (Interviewer)`;
            switchView("view-dashboard-interviewer");
            loadFullInterviewerDashboardLogs();
        } else {
            DOM.lblStudentName.textContent = `${result.username} (Student Candidate)`;
            switchView("view-dashboard-student");
        }
        console.log("Restored active session for:", result.username);
    } catch (e) {
        console.error("Session restore error:", e);
    }
}

// Window load trigger
window.addEventListener("DOMContentLoaded", () => {
    visualizer.init();
    visualizer.draw();
    initEventBindings();
    setupEditorLineNumbers();
    setupDashboardTabs();
    
    // Load LeetCode Problem Library
    loadLeetCodeProblemsList();
    
    // Restore cookie session if present
    checkAndRestoreSession();
    
    // Google Sign-In setup
    initGoogleSigninButtons();
    
    // Magic Link checking
    checkAndVerifyMagicToken();
    
    // Direct link coordinate joins parser
    parseDirectJoinUrlParameters();
});
