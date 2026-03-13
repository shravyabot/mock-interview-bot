/* ── State ── */
let state = {
    jobType: "",
    interviewType: "",
    experienceLevel: "mid",
    videoMode: false,
    ttsMuted: false,
    questions: [],
    currentIndex: 0,
    results: [],
    webcamStream: null,
};

/* ── DOM refs ── */
const $ = (sel) => document.querySelector(sel);
const screens = {
    setup: $("#setup-screen"),
    interview: $("#interview-screen"),
    summary: $("#summary-screen"),
};

function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
    window.scrollTo(0, 0);
}

function showLoading(text) {
    $("#loading-text").textContent = text;
    $("#loading-overlay").classList.remove("hidden");
}

function hideLoading() {
    $("#loading-overlay").classList.add("hidden");
}

function scoreClass(score) {
    if (score >= 8) return "high";
    if (score >= 5) return "mid";
    return "low";
}

/* ── Bot Avatar State ── */
function setBotState(mode) {
    const avatar = $("#bot-avatar");
    const status = $("#bot-status");
    avatar.classList.remove("speaking", "listening", "thinking");
    switch (mode) {
        case "speaking":
            avatar.classList.add("speaking");
            status.textContent = "Speaking";
            break;
        case "listening":
            avatar.classList.add("listening");
            status.textContent = "Listening";
            break;
        case "thinking":
            avatar.classList.add("thinking");
            status.textContent = "Thinking...";
            break;
        default:
            status.textContent = "Ready";
    }
}

/* ── TTS (Text-to-Speech) ── */
function speak(text) {
    return new Promise((resolve) => {
        if (!state.videoMode || state.ttsMuted || !window.speechSynthesis) {
            setBotState("idle");
            resolve();
            return;
        }
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        // Prefer a natural-sounding English voice
        const voices = window.speechSynthesis.getVoices();
        const preferred = voices.find(
            (v) => v.lang.startsWith("en") && v.name.includes("Samantha")
        ) || voices.find((v) => v.lang.startsWith("en") && v.localService);
        if (preferred) utterance.voice = preferred;

        const indicator = $("#speaking-indicator");
        indicator.classList.remove("hidden");
        setBotState("speaking");

        utterance.onend = () => {
            indicator.classList.add("hidden");
            setBotState("idle");
            resolve();
        };
        utterance.onerror = () => {
            indicator.classList.add("hidden");
            setBotState("idle");
            resolve();
        };
        window.speechSynthesis.speak(utterance);
    });
}

// Pre-load voices (some browsers load async)
if (window.speechSynthesis) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

/* ── STT (Speech-to-Text) ── */
let recognition = null;
let isRecording = false;

function initSTT() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        console.warn("Speech recognition not supported in this browser.");
        return;
    }
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    let finalTranscript = "";

    recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript + " ";
            } else {
                interim += transcript;
            }
        }
        $("#answer-input").value = finalTranscript + interim;
    };

    recognition.onend = () => {
        // If still supposed to be recording (browser auto-stops sometimes), restart
        if (isRecording) {
            try { recognition.start(); } catch (e) { stopSTT(); }
        }
    };

    recognition.onerror = (event) => {
        if (event.error === "no-speech" || event.error === "aborted") return;
        console.warn("STT error:", event.error);
        stopSTT();
    };

    // Reset finalTranscript when starting fresh
    recognition._resetTranscript = () => { finalTranscript = $("#answer-input").value; };
}

function startSTT() {
    if (!recognition) initSTT();
    if (!recognition) {
        alert("Speech recognition is not supported in your browser. Try Chrome.");
        return;
    }
    recognition._resetTranscript();
    isRecording = true;
    recognition.start();
    $("#mic-btn").classList.add("recording");
    $("#mic-icon").innerHTML = "&#9209;";
    $("#stt-status").classList.remove("hidden");
    $("#stt-status-text").textContent = "Listening... click mic to stop";
    setBotState("listening");
}

function stopSTT() {
    isRecording = false;
    if (recognition) {
        try { recognition.stop(); } catch (e) {}
    }
    $("#mic-btn").classList.remove("recording");
    $("#mic-icon").innerHTML = "&#127908;";
    $("#stt-status").classList.add("hidden");
    if (!window.speechSynthesis || !window.speechSynthesis.speaking) {
        setBotState("idle");
    }
}

// Mic button toggle
$("#mic-btn").addEventListener("click", () => {
    if (isRecording) {
        stopSTT();
    } else {
        // Stop TTS if bot is speaking so mic can hear user
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        startSTT();
    }
});

initSTT();

/* ── Webcam ── */
async function startWebcam() {
    try {
        state.webcamStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        $("#webcam").srcObject = state.webcamStream;
    } catch (err) {
        console.warn("Webcam access denied:", err);
    }
}

function stopWebcam() {
    if (state.webcamStream) {
        state.webcamStream.getTracks().forEach((t) => t.stop());
        state.webcamStream = null;
        $("#webcam").srcObject = null;
    }
}

/* ── Setup Screen ── */
$("#job-type").addEventListener("change", () => {
    const custom = $("#custom-job");
    if ($("#job-type").value === "custom") {
        custom.classList.remove("hidden");
        custom.focus();
    } else {
        custom.classList.add("hidden");
    }
});

// Experience level pills
document.querySelectorAll("#experience-level .pill").forEach((pill) => {
    pill.addEventListener("click", () => {
        document.querySelectorAll("#experience-level .pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        state.experienceLevel = pill.dataset.value;
    });
});

// Mode toggle
document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.videoMode = btn.dataset.mode === "video";
        $("#mode-hint").textContent = state.videoMode
            ? "Camera on — the interviewer will read questions aloud."
            : "Type your answers in a text box.";
    });
});

// Mute button
$("#mute-btn").addEventListener("click", () => {
    state.ttsMuted = !state.ttsMuted;
    const btn = $("#mute-btn");
    btn.classList.toggle("muted", state.ttsMuted);
    $("#mute-icon").innerHTML = state.ttsMuted ? "&#128263;" : "&#128264;";
    if (state.ttsMuted) window.speechSynthesis.cancel();
});

$("#start-btn").addEventListener("click", async () => {
    const jobSelect = $("#job-type").value;
    state.jobType =
        jobSelect === "custom" ? $("#custom-job").value.trim() : jobSelect;
    state.interviewType = $("#interview-type").value;

    if (!state.jobType) {
        alert("Please enter a job type.");
        return;
    }

    showLoading("Generating interview questions...");

    try {
        const res = await fetch("/api/start", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                job_type: state.jobType,
                interview_type: state.interviewType,
                experience_level: state.experienceLevel,
            }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error);

        state.questions = data.questions;
        state.currentIndex = 0;
        state.results = [];

        // Start webcam if video mode
        if (state.videoMode) {
            await startWebcam();
            $("#video-panel").classList.remove("hidden");
        } else {
            $("#video-panel").classList.add("hidden");
        }

        startInterview();
    } catch (err) {
        alert("Error: " + err.message);
    } finally {
        hideLoading();
    }
});

/* ── Interview Screen ── */
function startInterview() {
    const levelLabels = { intern: "Intern", junior: "Junior", mid: "Mid-Level", senior: "Senior", staff: "Staff+" };
    const label = `${state.interviewType} · ${state.jobType} · ${levelLabels[state.experienceLevel] || "Mid"}`;
    $("#interview-label").textContent = label;
    showQuestion();
    showScreen("interview");
}

function showQuestion() {
    const i = state.currentIndex;
    const total = state.questions.length;
    const pct = ((i) / total) * 100;

    $("#progress-label").textContent = `Question ${i + 1} of ${total}`;
    $("#progress-fill").style.width = pct + "%";
    $("#question-number").textContent = `Question ${i + 1}`;
    $("#question-text").textContent = state.questions[i];
    $("#answer-input").value = "";
    $("#answer-input").focus();
    $("#feedback-section").classList.add("hidden");
    $(".answer-card").classList.remove("hidden");
    $("#submit-answer-btn").disabled = false;
    stopSTT();

    // Speak question aloud in video mode
    speak(state.questions[i]);
}

$("#submit-answer-btn").addEventListener("click", async () => {
    const answer = $("#answer-input").value.trim();
    if (!answer) {
        alert("Please type an answer before submitting.");
        return;
    }

    $("#submit-answer-btn").disabled = true;
    stopSTT();
    setBotState("thinking");
    showLoading("Evaluating your answer...");

    try {
        const res = await fetch("/api/evaluate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                job_type: state.jobType,
                interview_type: state.interviewType,
                experience_level: state.experienceLevel,
                question: state.questions[state.currentIndex],
                answer: answer,
            }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error);

        state.results.push({
            question: state.questions[state.currentIndex],
            answer: answer,
            feedback: data.feedback,
        });

        displayFeedback(data.feedback);
    } catch (err) {
        alert("Error: " + err.message);
        $("#submit-answer-btn").disabled = false;
    } finally {
        hideLoading();
    }
});

function displayFeedback(fb) {
    // Score
    const scoreBadge = $("#feedback-score");
    scoreBadge.textContent = `${fb.score}/10`;
    scoreBadge.className = "score-badge " + scoreClass(fb.score);

    // Score explanation
    $("#score-explanation").textContent = fb.score_explanation || "";

    // Strengths
    const sl = $("#strengths-list");
    sl.innerHTML = "";
    (fb.strengths || []).forEach((s) => {
        const li = document.createElement("li");
        li.textContent = s;
        sl.appendChild(li);
    });

    // Improvements
    const il = $("#improvements-list");
    il.innerHTML = "";
    (fb.improvements || []).forEach((imp) => {
        const li = document.createElement("li");
        li.textContent = imp;
        il.appendChild(li);
    });

    // Example answer
    $("#example-answer-text").textContent = fb.example_answer || "";

    // Tip
    $("#tip-text").textContent = fb.tip || "";

    // Next button label
    const isLast = state.currentIndex >= state.questions.length - 1;
    $("#next-btn").textContent = isLast ? "View Summary" : "Next Question";

    // Show feedback, hide answer input
    $(".answer-card").classList.add("hidden");
    $("#feedback-section").classList.remove("hidden");

    // Update progress
    const pct = ((state.currentIndex + 1) / state.questions.length) * 100;
    $("#progress-fill").style.width = pct + "%";

    // Read feedback aloud in video mode
    if (state.videoMode && !state.ttsMuted) {
        const summary = `Score: ${fb.score} out of 10. ${fb.score_explanation || ""} Tip: ${fb.tip || ""}`;
        speak(summary);
    }
}

$("#next-btn").addEventListener("click", async () => {
    state.currentIndex++;
    if (state.currentIndex < state.questions.length) {
        showQuestion();
    } else {
        await showSummary();
    }
});

/* ── Summary Screen ── */
async function showSummary() {
    showLoading("Generating interview summary...");

    try {
        const res = await fetch("/api/summary", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                job_type: state.jobType,
                interview_type: state.interviewType,
                experience_level: state.experienceLevel,
                results: state.results,
            }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error);

        renderSummary(data.summary);
        showScreen("summary");
    } catch (err) {
        alert("Error: " + err.message);
    } finally {
        hideLoading();
    }
}

function renderSummary(s) {
    // Overall score
    const scoreEl = $("#overall-score");
    scoreEl.textContent = `${s.overall_score}/10`;
    scoreEl.className = "big-score " + scoreClass(s.overall_score);

    // Grade
    $("#grade-badge").textContent = s.grade || "";

    // Detailed feedback
    $("#detailed-feedback").textContent = s.detailed_feedback || "";

    // Score breakdown
    const bd = $("#score-breakdown");
    bd.innerHTML = "";
    (s.score_breakdown || []).forEach((item) => {
        const cls = scoreClass(item.score);
        bd.innerHTML += `
            <div class="breakdown-row">
                <span class="breakdown-q">Q${item.question_number}</span>
                <div class="breakdown-bar-bg">
                    <div class="breakdown-bar-fill ${cls}" style="width:${item.score * 10}%"></div>
                </div>
                <span class="breakdown-score">${item.score}/10</span>
                <span class="breakdown-note">${item.brief_note || ""}</span>
            </div>`;
    });

    // Strengths
    renderList("#summary-strengths", s.key_strengths);

    // Improvements
    renderList("#summary-improvements", s.areas_for_improvement);

    // Improvement plan
    renderList("#improvement-plan", s.improvement_plan);

    // Recommended topics
    renderList("#recommended-topics", s.recommended_topics);
}

function renderList(selector, items) {
    const el = $(selector);
    el.innerHTML = "";
    (items || []).forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        el.appendChild(li);
    });
}

/* ── End Interview / Skip / Restart ── */
function cleanupInterview() {
    stopWebcam();
    stopSTT();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
}

function resetToSetup() {
    cleanupInterview();
    state = {
        jobType: "",
        interviewType: "",
        experienceLevel: "mid",
        videoMode: false,
        ttsMuted: false,
        questions: [],
        currentIndex: 0,
        results: [],
        webcamStream: null,
    };
    $("#video-panel").classList.add("hidden");
    $("#confirm-modal").classList.add("hidden");
    // Reset UI toggles
    document.querySelectorAll("#experience-level .pill").forEach((p) => p.classList.remove("active"));
    document.querySelector('#experience-level .pill[data-value="mid"]').classList.add("active");
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
    $("#mode-text-btn").classList.add("active");
    $("#mode-hint").textContent = "Type your answers in a text box.";
    showScreen("setup");
}

// End Interview button — shows confirmation modal
$("#end-interview-btn").addEventListener("click", () => {
    cleanupInterview();
    $("#answered-count").textContent = state.results.length;
    $("#total-count").textContent = state.questions.length;
    // Show/hide "End & View Summary" based on whether there are answers
    $("#confirm-end-btn").style.display = state.results.length > 0 ? "" : "none";
    $("#confirm-modal").classList.remove("hidden");
});

// Modal: Continue Interview
$("#confirm-cancel-btn").addEventListener("click", () => {
    $("#confirm-modal").classList.add("hidden");
});

// Modal: End & View Summary (only if there are answered questions)
$("#confirm-end-btn").addEventListener("click", async () => {
    $("#confirm-modal").classList.add("hidden");
    if (state.results.length > 0) {
        await showSummary();
    } else {
        resetToSetup();
    }
});

// Modal: End & Exit back to setup
$("#confirm-exit-btn").addEventListener("click", () => {
    resetToSetup();
});

// Skip question button
$("#skip-btn").addEventListener("click", () => {
    state.results.push({
        question: state.questions[state.currentIndex],
        answer: "(skipped)",
        feedback: {
            score: 0,
            strengths: [],
            improvements: ["No answer provided."],
            tip: "Try to give at least a brief answer.",
        },
    });
    state.currentIndex++;
    if (state.currentIndex < state.questions.length) {
        showQuestion();
    } else {
        showSummary();
    }
});

// Restart from summary
$("#restart-btn").addEventListener("click", () => {
    resetToSetup();
});
