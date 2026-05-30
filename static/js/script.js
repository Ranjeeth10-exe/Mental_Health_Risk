/**
 * MindCare AI JavaScript Logic Module
 * Features: Form pagination, Dynamic question rendering, REST calls, local summary downloads.
 */

// Questionnaire statements and subscale categorizations
const DASS_QUESTIONS = [
    { id: 1, text: "I found myself getting upset by quite trivial things.", category: "Stress" },
    { id: 2, text: "I was aware of dryness of my mouth.", category: "Anxiety" },
    { id: 3, text: "I couldn't seem to experience any positive feeling at all.", category: "Depression" },
    { id: 4, text: "I experienced breathing difficulty (e.g., excessively rapid breathing, breathlessness in the absence of physical exertion).", category: "Anxiety" },
    { id: 5, text: "I just couldn't seem to get going.", category: "Depression" },
    { id: 6, text: "I tended to over-react to situations.", category: "Stress" },
    { id: 7, text: "I had a feeling of shakiness (e.g., legs going to give way).", category: "Anxiety" },
    { id: 8, text: "I found it difficult to relax.", category: "Stress" },
    { id: 9, text: "I found myself in situations that made me so anxious I was most relieved when they ended.", category: "Anxiety" },
    { id: 10, text: "I felt that I had nothing to look forward to.", category: "Depression" },
    { id: 11, text: "I found myself getting upset rather easily.", category: "Stress" },
    { id: 12, text: "I felt that I was using a lot of nervous energy.", category: "Stress" },
    { id: 13, text: "I felt sad and depressed.", category: "Depression" },
    { id: 14, text: "I found myself getting impatient when I was delayed in any way (e.g., elevators, traffic lights, being kept waiting).", category: "Stress" },
    { id: 15, text: "I had a feeling of faintness.", category: "Anxiety" },
    { id: 16, text: "I felt that I had lost interest in just about everything.", category: "Depression" },
    { id: 17, text: "I felt I wasn't worth much as a person.", category: "Depression" },
    { id: 18, text: "I felt that I was rather touchy.", category: "Stress" },
    { id: 19, text: "I perspired noticeably (e.g., hands sweaty) in the absence of high temperatures or physical exertion.", category: "Anxiety" },
    { id: 20, text: "I felt scared without any good reason.", category: "Anxiety" },
    { id: 21, text: "I felt that life wasn't worthwhile.", category: "Depression" },
    { id: 22, text: "I found it hard to wind down.", category: "Stress" },
    { id: 23, text: "I had difficulty in swallowing.", category: "Anxiety" },
    { id: 24, text: "I couldn't seem to get any enjoyment out of the things I did.", category: "Depression" },
    { id: 25, text: "I was aware of the action of my heart in the absence of physical exertion (e.g., sense of heart rate increase, heart missing a beat).", category: "Anxiety" },
    { id: 26, text: "I felt down-hearted and blue.", category: "Depression" },
    { id: 27, text: "I found that I was very irritable.", category: "Stress" },
    { id: 28, text: "I felt I was close to panic.", category: "Anxiety" },
    { id: 29, text: "I found it hard to calm down after something upset me.", category: "Stress" },
    { id: 30, text: "I feared that I would be \"thrown\" by some trivial but unfamiliar task.", category: "Anxiety" },
    { id: 31, text: "I was unable to become enthusiastic about anything.", category: "Depression" },
    { id: 32, text: "I found it difficult to tolerate interruptions to what I was doing.", category: "Stress" },
    { id: 33, text: "I was in a state of nervous tension.", category: "Stress" },
    { id: 34, text: "I felt I was pretty worthless.", category: "Depression" },
    { id: 35, text: "I was intolerant of anything that kept me from getting on with what I was doing.", category: "Stress" },
    { id: 36, text: "I felt terrified.", category: "Anxiety" },
    { id: 37, text: "I could see nothing in the future to be hopeful about.", category: "Depression" },
    { id: 38, text: "I felt that life was meaningless.", category: "Depression" },
    { id: 39, text: "I found myself getting agitated.", category: "Stress" },
    { id: 40, text: "I was worried about situations in which I might panic and make a fool of myself.", category: "Anxiety" },
    { id: 41, text: "I experienced trembling (e.g., in the hands).", category: "Anxiety" },
    { id: 42, text: "I found it difficult to work up the initiative to do things.", category: "Depression" }
];

// State tracking
let currentQuestionIndex = 0;
const totalQuestions = DASS_QUESTIONS.length;
const selectedAnswers = {}; // Map question index (0-41) to selection value (1-4)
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
            <h3>Q${q.id}. ${q.text}</h3>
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
        
        // Final sanity validation: Make sure all 42 answers are set
        const missing = [];
        const payload = {};
        for (let i = 0; i < totalQuestions; i++) {
            if (!selectedAnswers.hasOwnProperty(i)) {
                missing.push(i + 1);
            } else {
                payload[`Q${i + 1}A`] = selectedAnswers[i];
            }
        }

        if (missing.length > 0) {
            alert(`Please answer all questions before submitting. Missing: Q${missing.join(", Q")}`);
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

    // Assemble text report string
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

    textContent += `--- SUB-SCALE ITEM TOTAL SCORES ---\n`;
    // Compute total scores for clinical reference
    let depScore = 0;
    let anxScore = 0;
    let strScore = 0;

    const depItems = [3, 5, 10, 13, 16, 17, 21, 24, 26, 31, 34, 37, 38, 42];
    const anxItems = [2, 4, 7, 9, 15, 19, 20, 23, 25, 28, 30, 36, 40, 41];
    const strItems = [1, 6, 8, 11, 12, 14, 18, 22, 27, 29, 32, 33, 35, 39];

    depItems.forEach(i => depScore += (selectedAnswers[i - 1] || 0));
    anxItems.forEach(i => anxScore += (selectedAnswers[i - 1] || 0));
    strItems.forEach(i => strScore += (selectedAnswers[i - 1] || 0));

    textContent += `* Depression Subscale Sum: ${depScore} (Expected range: 14 to 56)\n`;
    textContent += `* Anxiety Subscale Sum: ${anxScore} (Expected range: 14 to 56)\n`;
    textContent += `* Stress Subscale Sum: ${strScore} (Expected range: 14 to 56)\n`;
    textContent += `* Total Global Score Sum: ${depScore + anxScore + strScore} (Expected range: 42 to 168)\n\n`;

    textContent += `--- COMPREHENSIVE QUESTIONNAIRE LOGS ---\n`;
    DASS_QUESTIONS.forEach((q, idx) => {
        const val = selectedAnswers[idx];
        const labelMap = { 1: "Never", 2: "Sometimes", 3: "Often", 4: "Almost Always" };
        textContent += `Q${q.id}. ${q.text}\n   Answer: ${labelMap[val]} (${val}) [Subscale: ${q.category}]\n\n`;
    });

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
