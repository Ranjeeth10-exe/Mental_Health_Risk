/**
 * MindCare AI — Script v2
 * Features: Three.js particle galaxy bg, 3D UI interactions,
 * animated stat counters, DASS form pagination, REST prediction calls.
 */

/* ══════════════════════════════════════════════════════
   THREE.JS PARTICLE BACKGROUND
══════════════════════════════════════════════════════ */
(function initThreeBackground() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas || typeof THREE === 'undefined') return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    // ── Stars / Particles ─────────────────────────────
    const starCount = 1800;
    const starGeo   = new THREE.BufferGeometry();
    const positions  = new Float32Array(starCount * 3);
    const colours    = new Float32Array(starCount * 3);

    const palette = [
        new THREE.Color(0x6c63ff),
        new THREE.Color(0xa78bfa),
        new THREE.Color(0x22d3ee),
        new THREE.Color(0xffffff),
    ];

    for (let i = 0; i < starCount; i++) {
        positions[i * 3]     = (Math.random() - 0.5) * 30;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 30;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 20;

        const c = palette[Math.floor(Math.random() * palette.length)];
        colours[i * 3]     = c.r;
        colours[i * 3 + 1] = c.g;
        colours[i * 3 + 2] = c.b;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colours, 3));

    const starMat = new THREE.PointsMaterial({
        size: 0.04,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        sizeAttenuation: true,
    });

    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // ── Floating Torus Knots (glowing) ───────────────
    const tori = [];
    const torusData = [
        { r:0.6, t:0.12, p:3, q:4, colour:0x6c63ff, pos:[-4,2,-3], speed:0.004 },
        { r:0.4, t:0.08, p:2, q:5, colour:0xa78bfa, pos:[3,-1.5,-4], speed:0.006 },
        { r:0.3, t:0.06, p:4, q:3, colour:0x22d3ee, pos:[0, 3,-5], speed:0.003 },
    ];

    torusData.forEach(d => {
        const geo = new THREE.TorusKnotGeometry(d.r, d.t, 80, 12, d.p, d.q);
        const mat = new THREE.MeshBasicMaterial({ color: d.colour, wireframe: true, transparent: true, opacity: 0.25 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(...d.pos);
        mesh.userData.speed = d.speed;
        scene.add(mesh);
        tori.push(mesh);
    });

    // ── Mouse parallax ───────────────────────────────
    let mouse = { x: 0, y: 0 };
    document.addEventListener('mousemove', e => {
        mouse.x = (e.clientX / window.innerWidth  - 0.5) * 0.5;
        mouse.y = (e.clientY / window.innerHeight - 0.5) * 0.5;
    });

    // ── Resize handler ───────────────────────────────
    window.addEventListener('resize', () => {
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    });

    // ── Animation loop ───────────────────────────────
    let frame = 0;
    function animate() {
        requestAnimationFrame(animate);
        frame += 0.001;

        starField.rotation.y += 0.0003;
        starField.rotation.x += 0.00015;

        tori.forEach(t => {
            t.rotation.x += t.userData.speed;
            t.rotation.y += t.userData.speed * 0.7;
        });

        // Smooth camera parallax
        camera.position.x += (mouse.x * 1.5 - camera.position.x) * 0.05;
        camera.position.y += (-mouse.y * 1.5 - camera.position.y) * 0.05;
        camera.lookAt(scene.position);

        renderer.render(scene, camera);
    }

    animate();
})();

/* ══════════════════════════════════════════════════════
   ANIMATED STAT COUNTERS
══════════════════════════════════════════════════════ */
function animateCounters() {
    document.querySelectorAll('.stat-number').forEach(el => {
        const target = parseFloat(el.dataset.target);
        const isFloat = !Number.isInteger(target);
        const duration = 1800;
        const start = performance.now();

        function step(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3);
            const current = target * ease;
            el.textContent = isFloat ? current.toFixed(1) : Math.floor(current);
            if (progress < 1) requestAnimationFrame(step);
        }

        requestAnimationFrame(step);
    });
}

/* ══════════════════════════════════════════════════════
   DASS QUESTIONS DATA
══════════════════════════════════════════════════════ */
const DASS_QUESTIONS = [
    { id: 1,  text: "I found myself getting upset by quite trivial things.",                                               category: "Stress" },
    { id: 3,  text: "I couldn't seem to experience any positive feeling at all.",                                          category: "Depression" },
    { id: 6,  text: "I tended to over-react to situations.",                                                               category: "Stress" },
    { id: 9,  text: "I found myself in situations that made me so anxious I was most relieved when they ended.",           category: "Anxiety" },
    { id: 13, text: "I felt sad and depressed.",                                                                           category: "Depression" },
    { id: 20, text: "I felt scared without any good reason.",                                                              category: "Anxiety" },
    { id: 22, text: "I found it hard to wind down.",                                                                       category: "Stress" },
    { id: 26, text: "I felt down-hearted and blue.",                                                                       category: "Depression" },
    { id: 28, text: "I felt I was close to panic.",                                                                        category: "Anxiety" },
    { id: 29, text: "I found it hard to calm down after something upset me.",                                              category: "Stress" },
];

/* ══════════════════════════════════════════════════════
   STATE
══════════════════════════════════════════════════════ */
let currentQuestionIndex = 0;
const totalQuestions = DASS_QUESTIONS.length;
const selectedAnswers = {};
let predictionResult = null;

/* ══════════════════════════════════════════════════════
   DOM REFS
══════════════════════════════════════════════════════ */
const questionsSlider  = document.getElementById('questions-slider');
const prevBtn          = document.getElementById('prev-question-btn');
const nextBtn          = document.getElementById('next-question-btn');
const submitBtn        = document.getElementById('submit-assessment-btn');
const progressText     = document.getElementById('question-progress-text');
const progressTag      = document.getElementById('question-category-tag');
const progressBar      = document.getElementById('assessment-progress-bar');
const stepDotsContainer = document.getElementById('step-dots');
const loadingOverlay   = document.getElementById('loading-overlay');
const resultsSection   = document.getElementById('results');

/* ══════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
    setupNavbar();
    setupNavigationLinks();
    renderQuestionCards();
    renderStepDots();
    showQuestion(0);
    setupFormListeners();
    animateCounters();
});

/* ══════════════════════════════════════════════════════
   NAVBAR — scroll effect + hamburger
══════════════════════════════════════════════════════ */
function setupNavbar() {
    const navbar  = document.getElementById('navbar');
    const toggle  = document.getElementById('nav-toggle-btn');
    const navMenu = document.getElementById('nav-menu');

    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });

    toggle.addEventListener('click', () => {
        toggle.classList.toggle('open');
        navMenu.classList.toggle('menu-active');
    });
}

/* ══════════════════════════════════════════════════════
   NAVIGATION — section switching (no #performance)
══════════════════════════════════════════════════════ */
function setupNavigationLinks() {
    const sections = document.querySelectorAll('.section');
    const navLinks = document.querySelectorAll('.nav-link');
    const navMenu  = document.getElementById('nav-menu');
    const toggle   = document.getElementById('nav-toggle-btn');

    navLinks.forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            // Close mobile menu
            navMenu.classList.remove('menu-active');
            toggle.classList.remove('open');

            const targetId = link.getAttribute('href').substring(1);
            if (!targetId) return;

            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            sections.forEach(sec => {
                if (sec.id === targetId) {
                    sec.classList.add('active-section');
                } else {
                    sec.classList.remove('active-section');
                }
            });

            if (targetId !== 'results') {
                resultsSection.style.display = 'none';
            }

            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });

    // CTA buttons
    const startBtn = document.getElementById('start-assessment-btn');
    if (startBtn) {
        startBtn.addEventListener('click', e => {
            e.preventDefault();
            document.getElementById('nav-assessment-link').click();
        });
    }

    const learnBtn = document.getElementById('learn-more-btn');
    if (learnBtn) {
        learnBtn.addEventListener('click', e => {
            e.preventDefault();
            document.getElementById('nav-about-link').click();
        });
    }

    const navCta = document.getElementById('nav-start-cta');
    if (navCta) {
        navCta.addEventListener('click', e => {
            e.preventDefault();
            document.getElementById('nav-assessment-link').click();
        });
    }
}

/* ══════════════════════════════════════════════════════
   STEP DOTS
══════════════════════════════════════════════════════ */
function renderStepDots() {
    if (!stepDotsContainer) return;
    stepDotsContainer.innerHTML = '';
    for (let i = 0; i < totalQuestions; i++) {
        const dot = document.createElement('div');
        dot.className = 'step-dot' + (i === 0 ? ' current' : '');
        dot.id = `step-dot-${i}`;
        stepDotsContainer.appendChild(dot);
    }
}

function updateStepDots(index) {
    for (let i = 0; i < totalQuestions; i++) {
        const dot = document.getElementById(`step-dot-${i}`);
        if (!dot) continue;
        dot.classList.remove('current', 'done');
        if (i < index) dot.classList.add('done');
        else if (i === index) dot.classList.add('current');
    }
}

/* ══════════════════════════════════════════════════════
   RENDER QUESTION CARDS
══════════════════════════════════════════════════════ */
function renderQuestionCards() {
    questionsSlider.innerHTML = '';
    DASS_QUESTIONS.forEach((q, index) => {
        const card = document.createElement('div');
        card.className = `question-card${index === 0 ? ' active-card' : ''}`;
        card.id = `q-card-${index}`;

        card.innerHTML = `
            <h3>Q${index + 1}. ${q.text}</h3>
            <div class="options-list">
                ${buildOption(index, q.id, 1, 'Never')}
                ${buildOption(index, q.id, 2, 'Sometimes')}
                ${buildOption(index, q.id, 3, 'Often')}
                ${buildOption(index, q.id, 4, 'Almost Always')}
            </div>
        `;
        questionsSlider.appendChild(card);
    });
}

function buildOption(qIndex, qId, val, label) {
    return `
        <label class="option-item" id="opt-${qIndex}-${val}">
            <input type="radio" name="question_${qId}" value="${val}" onchange="selectOption(${qIndex}, ${val})">
            <div class="custom-radio"></div>
            <span>${label}</span>
        </label>
    `;
}

/* ══════════════════════════════════════════════════════
   SHOW QUESTION
══════════════════════════════════════════════════════ */
function showQuestion(index) {
    const cards = document.querySelectorAll('.question-card');
    cards.forEach((card, i) => {
        card.classList.toggle('active-card', i === index);
    });

    currentQuestionIndex = index;
    const q = DASS_QUESTIONS[index];

    // Category pill
    progressTag.textContent = `${q.category} Scale`;
    progressTag.className = `category-pill ${q.category.toLowerCase()}-pill`;

    // Progress text
    progressText.textContent = `Question ${index + 1} of ${totalQuestions}`;

    // Progress bar
    progressBar.style.width = `${((index + 1) / totalQuestions) * 100}%`;

    // Step dots
    updateStepDots(index);

    // Button states
    prevBtn.disabled = index === 0;

    if (index === totalQuestions - 1) {
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'inline-flex';
    } else {
        nextBtn.style.display = 'inline-flex';
        submitBtn.style.display = 'none';
    }

    nextBtn.disabled = !selectedAnswers.hasOwnProperty(index);
    submitBtn.disabled = !selectedAnswers.hasOwnProperty(index);
}

/* ══════════════════════════════════════════════════════
   OPTION SELECTION
══════════════════════════════════════════════════════ */
window.selectOption = function (qIndex, val) {
    selectedAnswers[qIndex] = val;

    // Highlight UI
    for (let o = 1; o <= 4; o++) {
        const label = document.getElementById(`opt-${qIndex}-${o}`);
        if (label) label.classList.toggle('selected-option', o === val);
    }

    if (currentQuestionIndex < totalQuestions - 1) nextBtn.disabled = false;
    submitBtn.disabled = false;
};

/* ══════════════════════════════════════════════════════
   NAV BUTTONS
══════════════════════════════════════════════════════ */
prevBtn.addEventListener('click', () => {
    if (currentQuestionIndex > 0) showQuestion(currentQuestionIndex - 1);
});

nextBtn.addEventListener('click', () => {
    if (currentQuestionIndex < totalQuestions - 1 && selectedAnswers.hasOwnProperty(currentQuestionIndex)) {
        showQuestion(currentQuestionIndex + 1);
    }
});

/* ══════════════════════════════════════════════════════
   FORM SUBMIT + HELPERS
══════════════════════════════════════════════════════ */
function setupFormListeners() {

    // Form submission
    document.getElementById('dass-form').addEventListener('submit', e => {
        e.preventDefault();

        // Validate all shown questions answered
        const missing = [];
        const payload = {};

        for (let i = 0; i < totalQuestions; i++) {
            if (!selectedAnswers.hasOwnProperty(i)) {
                missing.push(i + 1);
            } else {
                payload[`Q${DASS_QUESTIONS[i].id}A`] = selectedAnswers[i];
            }
        }

        // Fill remaining 32 with median
        for (let i = 1; i <= 42; i++) {
            const key = `Q${i}A`;
            if (!(key in payload)) payload[key] = 2;
        }

        if (missing.length > 0) {
            alert(`Please answer all questions. Missing: #${missing.join(', ')}`);
            return;
        }

        loadingOverlay.style.display = 'flex';

        fetch('/api/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        })
        .then(res => {
            if (!res.ok) return res.json().then(d => { throw new Error(d.error || 'Server error'); });
            return res.json();
        })
        .then(res => {
            loadingOverlay.style.display = 'none';
            if (res.success) {
                predictionResult = res;
                renderResults(res);
            } else {
                alert(`Error: ${res.error}`);
            }
        })
        .catch(err => {
            loadingOverlay.style.display = 'none';
            alert(`Request failed: ${err.message}`);
        });
    });

    // Reset
    document.getElementById('reset-assessment-btn').addEventListener('click', () => {
        for (let key in selectedAnswers) delete selectedAnswers[key];
        predictionResult = null;
        renderQuestionCards();
        renderStepDots();
        showQuestion(0);
        resultsSection.style.display = 'none';
        document.getElementById('nav-assessment-link').click();
    });

    // Download
    document.getElementById('download-report-btn').addEventListener('click', () => {
        if (predictionResult) downloadReportText();
    });
}

/* ══════════════════════════════════════════════════════
   RENDER RESULTS
══════════════════════════════════════════════════════ */
function renderResults(res) {
    const predictedLabel   = res.label;
    const confidencePct    = Math.round(res.confidence * 100);
    const probs            = res.probabilities;

    const statusCard       = document.getElementById('result-status-card');
    const riskTitle        = document.getElementById('predicted-risk-title');
    const confidenceVal    = document.getElementById('prediction-confidence-val');
    const explanationText  = document.getElementById('predicted-explanation');
    const suggestionsList  = document.getElementById('wellness-suggestions-list');
    const resultBadge      = document.getElementById('result-badge');

    // Reset classes
    statusCard.className = 'result-orb-card';

    riskTitle.textContent     = predictedLabel;
    confidenceVal.textContent = `${confidencePct}%`;

    let explanation = '';
    let suggestionsHTML = '';
    let badgeLabel = 'Evaluation Complete';

    if (res.class === 0) {
        statusCard.classList.add('result-card-low');
        badgeLabel = '🟢 Low Risk';
        explanation = 'Your responses indicate a low level of psychological distress. The model suggests you are managing Stress, Anxiety, and Depression indicators within healthy boundaries. Keep it up!';
        suggestionsHTML = `
            <div class="suggestion-item" style="animation-delay:0.1s">
                <i class="fa-solid fa-heart suggestion-bullet"></i>
                <p>Continue practising self-care — regular physical exercise, consistent sleep (7–8 hrs), and balanced nutrition.</p>
            </div>
            <div class="suggestion-item" style="animation-delay:0.2s">
                <i class="fa-solid fa-brain suggestion-bullet"></i>
                <p>Integrate 5–10 minutes of daily mindfulness meditation to maintain stress resilience.</p>
            </div>
            <div class="suggestion-item" style="animation-delay:0.3s">
                <i class="fa-solid fa-people-group suggestion-bullet"></i>
                <p>Stay socially connected — meaningful relationships are one of the strongest protective factors for mental health.</p>
            </div>
        `;
    } else if (res.class === 1) {
        statusCard.classList.add('result-card-medium');
        badgeLabel = '🟡 Moderate Risk';
        explanation = 'Your responses indicate a moderate level of psychological distress. You may be experiencing heightened stress, mild anxiety, or lower mood. Monitoring symptoms and practising self-care is recommended.';
        suggestionsHTML = `
            <div class="suggestion-item" style="animation-delay:0.1s">
                <i class="fa-solid fa-circle-exclamation suggestion-bullet"></i>
                <p>Identify daily stress triggers and practise box breathing (4-4-4-4 rhythm) to reduce autonomic arousal.</p>
            </div>
            <div class="suggestion-item" style="animation-delay:0.2s">
                <i class="fa-solid fa-dumbbell suggestion-bullet"></i>
                <p>Focus on structured physical activity, healthy nutrition, and limiting caffeine or alcohol intake.</p>
            </div>
            <div class="suggestion-item" style="animation-delay:0.3s">
                <i class="fa-solid fa-book-open suggestion-bullet"></i>
                <p>Explore reputable self-help resources on Cognitive Behavioural Therapy (CBT) techniques for stress management.</p>
            </div>
            <div class="suggestion-item" style="animation-delay:0.4s">
                <i class="fa-solid fa-bell-slash suggestion-bullet"></i>
                <p>Schedule regular digital detox intervals — disconnect from notifications and allow mental recovery time.</p>
            </div>
        `;
    } else {
        statusCard.classList.add('result-card-high');
        badgeLabel = '🔴 High Risk';
        explanation = 'Your responses suggest a high level of psychological distress across depression, anxiety, or stress categories. Please reach out to a qualified mental health professional. You are not alone.';
        suggestionsHTML = `
            <div class="suggestion-item" style="animation-delay:0.1s">
                <i class="fa-solid fa-user-doctor suggestion-bullet"></i>
                <p><strong>Seek professional help:</strong> Please schedule an appointment with a GP, psychiatrist, or licensed counsellor for a comprehensive evaluation.</p>
            </div>
            <div class="suggestion-item" style="animation-delay:0.2s">
                <i class="fa-solid fa-phone-flip suggestion-bullet"></i>
                <p><strong>Crisis support:</strong> If you feel overwhelmed, call iCall India (9152987821) or Vandrevala Foundation (1860-2662-345) immediately.</p>
            </div>
            <div class="suggestion-item" style="animation-delay:0.3s">
                <i class="fa-solid fa-spa suggestion-bullet"></i>
                <p>Practise grounding: focus on 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste.</p>
            </div>
        `;
    }

    resultBadge.textContent = badgeLabel;
    explanationText.textContent = explanation;
    suggestionsList.innerHTML = suggestionsHTML;

    // Probability bars — animate
    const pLow    = Math.round((probs['Low Risk']    || 0) * 100);
    const pMedium = Math.round((probs['Medium Risk'] || 0) * 100);
    const pHigh   = Math.round((probs['High Risk']   || 0) * 100);

    // Reset to 0 first for animation
    document.getElementById('prob-bar-low').style.width = '0%';
    document.getElementById('prob-bar-medium').style.width = '0%';
    document.getElementById('prob-bar-high').style.width = '0%';

    setTimeout(() => {
        document.getElementById('prob-low-val').textContent    = `${pLow}%`;
        document.getElementById('prob-bar-low').style.width    = `${pLow}%`;
        document.getElementById('prob-medium-val').textContent = `${pMedium}%`;
        document.getElementById('prob-bar-medium').style.width = `${pMedium}%`;
        document.getElementById('prob-high-val').textContent   = `${pHigh}%`;
        document.getElementById('prob-bar-high').style.width   = `${pHigh}%`;
    }, 300);

    // Show results
    resultsSection.style.display = 'block';
    resultsSection.classList.add('active-section');

    // Hide other sections
    document.querySelectorAll('.section').forEach(sec => {
        if (sec.id !== 'results') sec.classList.remove('active-section');
    });
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ══════════════════════════════════════════════════════
   DOWNLOAD REPORT
══════════════════════════════════════════════════════ */
function downloadReportText() {
    if (!predictionResult) return;

    const dateStr = new Date().toLocaleString();
    const labelMap = { 1: 'Never', 2: 'Sometimes', 3: 'Often', 4: 'Almost Always' };

    let txt = '========================================================\n';
    txt += '            MINDCARE AI SCREENING REPORT\n';
    txt += '========================================================\n\n';
    txt += `Date Generated      : ${dateStr}\n`;
    txt += `Predicted Risk Level: ${predictionResult.label}\n`;
    txt += `Confidence Score    : ${Math.round(predictionResult.confidence * 100)}%\n\n`;

    txt += '--- SCALE PROBABILITIES ---\n';
    for (let key in predictionResult.probabilities) {
        txt += `  ${key}: ${Math.round(predictionResult.probabilities[key] * 100)}%\n`;
    }
    txt += '\n';

    txt += '--- QUESTIONNAIRE RESPONSES (10 Questions) ---\n';
    DASS_QUESTIONS.forEach((q, i) => {
        const val = selectedAnswers[i];
        txt += `Q${i + 1}. [${q.category}] ${q.text}\n   Answer: ${labelMap[val] || 'N/A'} (${val})\n\n`;
    });

    txt += '--- SUBSCALE SCORES ---\n';
    let dep = 0, anx = 0, str = 0;
    const depIds = new Set([3,13,26]);
    const anxIds = new Set([9,20,28]);
    const strIds = new Set([1,6,22,29]);
    DASS_QUESTIONS.forEach((q, i) => {
        const v = selectedAnswers[i] || 0;
        if (depIds.has(q.id)) dep += v;
        if (anxIds.has(q.id)) anx += v;
        if (strIds.has(q.id)) str += v;
    });
    txt += `  Depression (3 items): ${dep}/12\n`;
    txt += `  Anxiety    (3 items): ${anx}/12\n`;
    txt += `  Stress     (4 items): ${str}/16\n\n`;

    txt += '========================================================\n';
    txt += 'DISCLAIMER: MindCare AI is an educational tool, not a\n';
    txt += 'medical diagnostic product. Please consult a qualified\n';
    txt += 'mental health professional for medical advice.\n';
    txt += '========================================================\n';

    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = `MindCare_AI_Report_${new Date().toISOString().slice(0,10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}
