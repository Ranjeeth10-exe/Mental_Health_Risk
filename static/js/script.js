/**
 * MindCare AI JavaScript Logic Module
 * Features: Form pagination, Dynamic question rendering, REST calls, local summary downloads.
 * Shows 10 curated DASS questions (balanced across Depression, Anxiety, Stress).
 * The remaining 32 Q*A fields are imputed server-side using dataset medians.
 */

// 10 curated DASS questions — balanced: 4 Stress, 3 Depression, 3 Anxiety
// The `id` corresponds to the original Q{id}A key expected by the backend.
const DASS_QUESTIONS = [
    { id: 1,  text: "I found myself getting upset by quite trivial things.", category: "Stress" },
    { id: 3,  text: "I couldn't seem to experience any positive feeling at all.", category: "Depression" },
    { id: 6,  text: "I tended to over-react to situations.", category: "Stress" },
    { id: 9,  text: "I found myself in situations that made me so anxious I was most relieved when they ended.", category: "Anxiety" },
    { id: 13, text: "I felt sad and depressed.", category: "Depression" },
    { id: 20, text: "I felt scared without any good reason.", category: "Anxiety" },
    { id: 22, text: "I found it hard to wind down.", category: "Stress" },
    { id: 26, text: "I felt down-hearted and blue.", category: "Depression" },
    { id: 28, text: "I felt I was close to panic.", category: "Anxiety" },
    { id: 29, text: "I found it hard to calm down after something upset me.", category: "Stress" }
];

// State tracking
let currentQuestionIndex = 0;
const totalQuestions = DASS_QUESTIONS.length;
const selectedAnswers = {}; // Map question index (0-9) to selection value (1-4)
let predictionResult = null; // Store predicted JSON locally for PDF/Text print out

// DOM elements
const questionsSlider = document.getElementById("questions-slider");
const prevBtn = document.getElementById("prev-question-btn");
const nextBtn = document.getElementById("next-question-btn");
const submitBtn = document.getElementById("submit-assessment-btn");
const progressText = document.getElementById("question-progress-text");
const progressTag = document.getElementById("question-category-tag");
const progressBar = document.getElementById("assessment-progress-bar");
const loadingOverlay = document.getElementById("loading-overlay");
const resultsSection = document.getElementById("results");

// Initialize on page load
document.addEventListener("DOMContentLoaded", () => {
    setupNavigationLinks();
    renderQuestionCards();
    showQuestion(0);
    setupFormListeners();
});

// Setup click logic for navigation active highlights
function setupNavigationLinks() {
    const sections = document.querySelectorAll(".section");
    const navLinks = document.querySelectorAll(".nav-link");
    const navToggle = document.getElementById("nav-toggle-btn");
    const navMenu = document.getElementById("nav-menu");

    // Mobile nav toggle
    navToggle.addEventListener("click", () => {
        navMenu.classList.toggle("menu-active");
    });

    navLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            navMenu.classList.remove("menu-active");
            
            const targetId = link.getAttribute("href").substring(1);
            if (!targetId) return;

            // Update active link state
            navLinks.forEach(l => l.classList.remove("active"));
            link.classList.add("active");

            // Update visible section state
            sections.forEach(sec => {
                if (sec.id === targetId) {
                    sec.classList.add("active-section");
                } else {
                    sec.classList.remove("active-section");
                }
            });

            // If navigating back to Home/Assessment, hide results section
            if (targetId !== "results") {
                resultsSection.style.display = "none";
            }
        });
    });

    // Landing CTA links
    document.getElementById("start-assessment-btn").addEventListener("click", (e) => {
        e.preventDefault();
        document.getElementById("nav-assessment-link").click();
    });
    
    document.getElementById("view-metrics-btn").addEventListener("click", (e) => {
        e.preventDefault();
        document.getElementById("nav-performance-link").click();
    });
}

// Inject cards into questionnaire slider
function renderQuestionCards() {
    questionsSlider.innerHTML = "";
    
    DASS_QUESTIONS.forEach((q, index) => {
        const card = document.createElement("div");
        card.className = `question-card ${index === 0 ? "active-card" : ""}`;
        card.id = `q-card-${index}`;
        
        card.innerHTML = `
            <h3>Q${index + 1}. ${q.text}</h3>
            <div class="options-list">
                <label class="option-item" id="opt-${index}-1">
                    <input type="radio" name="question_${q.id}" value="1" onchange="selectOption(${index}, 1)">
                    <div class="custom-radio"></div>
                    <span>Never</span>
                </label>
                <label class="option-item" id="opt-${index}-2">
                    <input type="radio" name="question_${q.id}" value="2" onchange="selectOption(${index}, 2)">
                    <div class="custom-radio"></div>
                    <span>Sometimes</span>
                </label>
                <label class="option-item" id="opt-${index}-3">
                    <input type="radio" name="question_${q.id}" value="3" onchange="selectOption(${index}, 3)">
                    <div class="custom-radio"></div>
                    <span>Often</span>
                </label>
                <label class="option-item" id="opt-${index}-4">
                    <input type="radio" name="question_${q.id}" value="4" onchange="selectOption(${index}, 4)">
                    <div class="custom-radio"></div>
                    <span>Almost Always</span>
                </label>
            </div>
        `;
        
        questionsSlider.appendChild(card);
    });
}

// Handle question transitions
function showQuestion(index) {
    const cards = document.querySelectorAll(".question-card");
    cards.forEach((card, i) => {
        if (i === index) {
            card.classList.add("active-card");
        } else {
            card.classList.remove("active-card");
        }
    });

    currentQuestionIndex = index;
    const currentQ = DASS_QUESTIONS[currentQuestionIndex];

    // Update Category labels and CSS tags
    progressTag.textContent = `${currentQ.category} Scale`;
    progressTag.className = `category-tag ${currentQ.category.toLowerCase()}-tag`;

    // Update text indicators
    progressText.textContent = `Question ${currentQuestionIndex + 1} of ${totalQuestions}`;
    
    // Update progress bar
    const progressPercent = ((currentQuestionIndex + 1) / totalQuestions) * 100;
    progressBar.style.width = `${progressPercent}%`;

    // Manage Prev/Next buttons state
    prevBtn.disabled = currentQuestionIndex === 0;
    
    if (currentQuestionIndex === totalQuestions - 1) {
        nextBtn.style.display = "none";
        submitBtn.style.display = "inline-flex";
    } else {
        nextBtn.style.display = "inline-flex";
        submitBtn.style.display = "none";
    }

    // Auto-disable Next button if no answer has been selected for this card yet
    nextBtn.disabled = !selectedAnswers.hasOwnProperty(currentQuestionIndex);
}

// Option selection handler
window.selectOption = function(qIndex, val) {
    selectedAnswers[qIndex] = val;

    // Highlight selected options card in CSS
    for (let o = 1; o <= 4; o++) {
        const label = document.getElementById(`opt-${qIndex}-${o}`);
        if (o === val) {
            label.classList.add("selected-option");
        } else {
            label.classList.remove("selected-option");
        }
    }

    // Enable next button since option is picked
    if (currentQuestionIndex < totalQuestions - 1) {
        nextBtn.disabled = false;
    }
};

// Next & Previous click listeners
nextBtn.addEventListener("click", () => {
    if (currentQuestionIndex < totalQuestions - 1 && selectedAnswers.hasOwnProperty(currentQuestionIndex)) {
        showQuestion(currentQuestionIndex + 1);
    }
});

prevBtn.addEventListener("click", () => {
    if (currentQuestionIndex > 0) {
        showQuestion(currentQuestionIndex - 1);
    }
});

// Setup actions for submission and helper buttons
function setupFormListeners() {
    // Submit form fetch logic
    document.getElementById("dass-form").addEventListener("submit", (e) => {
        e.preventDefault();
        
        // Validate all 10 displayed questions are answered
        const missing = [];
        // Build payload using original DASS question IDs (Q1A, Q3A, Q6A etc.)
        // The backend expects Q1A-Q42A; unanswered ones are imputed by server-side medians.
        const payload = {};

        for (let i = 0; i < totalQuestions; i++) {
            if (!selectedAnswers.hasOwnProperty(i)) {
                missing.push(i + 1);
            } else {
                // Map display index -> original DASS question id for the backend key
                payload[`Q${DASS_QUESTIONS[i].id}A`] = selectedAnswers[i];
            }
        }

        // Fill the remaining 32 unanswered questions with the median value (2)
        // so the backend receives a full Q1A–Q42A payload without triggering validation errors.
        for (let i = 1; i <= 42; i++) {
            const key = `Q${i}A`;
            if (!(key in payload)) {
                payload[key] = 2; // median / neutral default
            }
        }

        if (missing.length > 0) {
            alert(`Please answer all ${totalQuestions} questions before submitting. Missing: Question ${missing.join(", ")}`);
            return;
        }

        // Trigger loading screen
        loadingOverlay.style.display = "flex";

        // POST JSON payloads to API
        fetch("/api/predict", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(errData => {
                    throw new Error(errData.error || "A server validation error occurred.");
                });
            }
            return response.json();
        })
        .then(res => {
            // Hide loading overlays
            loadingOverlay.style.display = "none";
            
            if (res.success) {
                predictionResult = res;
                renderResults(res);
            } else {
                alert(`Error: ${res.error}`);
            }
        })
        .catch(err => {
            loadingOverlay.style.display = "none";
            alert(`Prediction Request Failed: ${err.message}`);
        });
    });

    // Reset button
    document.getElementById("reset-assessment-btn").addEventListener("click", () => {
        // Clear selections
        for (let key in selectedAnswers) {
            delete selectedAnswers[key];
        }
        predictionResult = null;

        // Render clean cards and restart
        renderQuestionCards();
        showQuestion(0);

        // Hide results card
        resultsSection.style.display = "none";
        
        // Scroll back to top of assessment
        document.getElementById("nav-assessment-link").click();
    });

    // Report local download button
    document.getElementById("download-report-btn").addEventListener("click", () => {
        if (!predictionResult) return;
        downloadReportText();
    });
}

// Generate the beautiful results layout
function renderResults(res) {
    const predictedLabel = res.label;
    const confidencePct = Math.round(res.confidence * 100);
    const probs = res.probabilities;

    // Get DOM results card handles
    const statusCard = document.getElementById("result-status-card");
    const riskTitle = document.getElementById("predicted-risk-title");
    const confidenceText = document.getElementById("prediction-confidence-val");
    const explanationText = document.getElementById("predicted-explanation");
    const suggestionsList = document.getElementById("wellness-suggestions-list");

    // Clean previous dynamically classes
    statusCard.className = "result-card";
    
    // Set classification parameters
    riskTitle.textContent = predictedLabel;
    confidenceText.textContent = `${confidencePct}%`;

    // Apply colors and layout based on status
    let explanation = "";
    let suggestionsHTML = "";
    
    if (res.class === 0) { // Low Risk
        statusCard.classList.add("result-card-low");
        explanation = "Your responses indicate a low level of psychological distress. The classification model suggests that you are currently managing Stress, Anxiety, and Depression indicators within healthy boundaries.";
        
        suggestionsHTML = `
            <div class="suggestion-item">
                <i class="fa-solid fa-heart suggestion-bullet"></i>
                <p>Continue practicing self-care, maintaining active physical exercise, and getting consistent sleep cycles (7-8 hours per day).</p>
            </div>
            <div class="suggestion-item">
                <i class="fa-solid fa-brain suggestion-bullet"></i>
                <p>Integrate 5-10 minutes of daily mindfulness meditation to maintain stress resilience.</p>
            </div>
            <div class="suggestion-item">
                <i class="fa-solid fa-people-group suggestion-bullet"></i>
                <p>Stay socially active and maintain solid communication lines with friends and family.</p>
            </div>
        `;
    } 
    else if (res.class === 1) { // Medium Risk
        statusCard.classList.add("result-card-medium");
        explanation = "Your responses indicate a moderate level of psychological distress. This suggests you may be experiencing heightened stress, mild autonomic arousal, or periods of lower mood. We recommend monitoring your symptoms.";
        
        suggestionsHTML = `
            <div class="suggestion-item">
                <i class="fa-solid fa-circle-exclamation suggestion-bullet"></i>
                <p>Identify primary daily stress triggers and practice breathing exercises (like box breathing) to reduce immediate autonomic arousal.</p>
            </div>
            <div class="suggestion-item">
                <i class="fa-solid fa-walking suggestion-bullet"></i>
                <p>Focus on structured physical activities, healthy nutrition, and limit excessive caffeine or alcohol intake.</p>
            </div>
            <div class="suggestion-item">
                <i class="fa-solid fa-book-open suggestion-bullet"></i>
                <p>Consider reading reputable self-help material on cognitive behavioral therapy (CBT) techniques for stress management.</p>
            </div>
            <div class="suggestion-item">
                <i class="fa-solid fa-bell-slash suggestion-bullet"></i>
                <p>Ensure you take regular digital detox intervals to disconnect from notifications and workplace stress.</p>
            </div>
        `;
    } 
    else { // High Risk
        statusCard.classList.add("result-card-high");
        explanation = "Your responses suggest a high level of psychological distress. These scores represent significant challenges across depression, anxiety, or stress categories. It is highly recommended to seek professional guidance.";
        
        suggestionsHTML = `
            <div class="suggestion-item">
                <i class="fa-solid fa-user-doctor suggestion-bullet"></i>
                <p><strong>Professional Consultation:</strong> We strongly encourage scheduling an appointment with a general practitioner, psychiatrist, or clinical counselor for a comprehensive medical diagnosis.</p>
            </div>
            <div class="suggestion-item">
                <i class="fa-solid fa-phone-flip suggestion-bullet"></i>
                <p><strong>Crisis Support:</strong> If you feel overwhelmed or are in crisis, please use your country's free mental health support lines or crisis interventions immediately.</p>
            </div>
            <div class="suggestion-item">
                <i class="fa-solid fa-spa suggestion-bullet"></i>
                <p>Practice grounding exercises to help with immediate somatic anxiety symptoms (e.g., focus on 5 things you can see, 4 you can touch, 3 you can hear).</p>
            </div>
        `;
    }

    explanationText.textContent = explanation;
    suggestionsList.innerHTML = suggestionsHTML;

    // Fill probability stats progress bars
    const probLowPct = Math.round((probs["Low Risk"] || 0) * 100);
    const probMediumPct = Math.round((probs["Medium Risk"] || 0) * 100);
    const probHighPct = Math.round((probs["High Risk"] || 0) * 100);

    document.getElementById("prob-low-val").textContent = `${probLowPct}%`;
    document.getElementById("prob-bar-low").style.width = `${probLowPct}%`;

    document.getElementById("prob-medium-val").textContent = `${probMediumPct}%`;
    document.getElementById("prob-bar-medium").style.width = `${probMediumPct}%`;

    document.getElementById("prob-high-val").textContent = `${probHighPct}%`;
    document.getElementById("prob-bar-high").style.width = `${probHighPct}%`;

    // Make results container visible
    resultsSection.style.display = "block";
    
    // Smooth scroll navigation to results
    window.scrollTo({
        top: resultsSection.offsetTop - 80,
        behavior: "smooth"
    });
}

// Local text summary file download generator
function downloadReportText() {
    if (!predictionResult) return;

    const dateStr = new Date().toLocaleString();
    let textContent = `========================================================\n`;
    textContent += `                MINDCARE AI REPORT SUMMARY\n`;
    textContent += `========================================================\n\n`;
    textContent += `Date Generated: ${dateStr}\n`;
    textContent += `Predicted Risk Level: ${predictionResult.label}\n`;
    textContent += `Model Confidence Score: ${Math.round(predictionResult.confidence * 100)}%\n\n`;
    
    textContent += `--- SCALING PROBABILITIES ---\n`;
    for (let key in predictionResult.probabilities) {
        textContent += `- ${key}: ${Math.round(predictionResult.probabilities[key] * 100)}%\n`;
    }
    textContent += `\n`;

    textContent += `--- QUESTIONNAIRE RESPONSES (10 Questions) ---\n`;
    const labelMap = { 1: "Never", 2: "Sometimes", 3: "Often", 4: "Almost Always" };

    DASS_QUESTIONS.forEach((q, idx) => {
        const val = selectedAnswers[idx];
        textContent += `Q${idx + 1}. [${q.category}] ${q.text}\n   Answer: ${labelMap[val] || "N/A"} (${val})\n\n`;
    });

    textContent += `--- SUBSCALE SNAPSHOT ---\n`;
    // Compute subscale scores from the 10 answered questions
    let depScore = 0, anxScore = 0, strScore = 0;
    const depIds = new Set([3, 13, 26]);
    const anxIds = new Set([9, 20, 28]);
    const strIds = new Set([1, 6, 22, 29]);

    DASS_QUESTIONS.forEach((q, idx) => {
        const val = selectedAnswers[idx] || 0;
        if (depIds.has(q.id)) depScore += val;
        if (anxIds.has(q.id)) anxScore += val;
        if (strIds.has(q.id)) strScore += val;
    });

    textContent += `* Depression Subscale (3 items): ${depScore} / 12\n`;
    textContent += `* Anxiety Subscale (3 items): ${anxScore} / 12\n`;
    textContent += `* Stress Subscale (4 items): ${strScore} / 16\n\n`;

    textContent += `========================================================\n`;
    textContent += `Disclaimer: MindCare AI is an educational screening\n`;
    textContent += `tool, not a medical diagnostic product. Please consult\n`;
    textContent += `a qualified mental health professional for medical care.\n`;
    textContent += `========================================================\n`;

    // Download file dynamically
    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `MindCare_AI_Screening_Report_${new Date().toISOString().slice(0,10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
