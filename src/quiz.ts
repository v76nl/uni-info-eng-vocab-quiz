import { LEGACY_WEIGHT_STORAGE_KEY, type TermConfig } from "./config/terms";
import { fetchQuizData, type QuizItem } from "./csv";
import { WeightStore } from "./storage";

type ActiveTab = "quiz" | "wordbook" | "list";

interface DebugWindow extends Window {
    printWeights?: (sortBy?: "default" | "weight") => void;
    pw?: () => void;
    pww?: () => void;
}

let quizData: QuizItem[] = [];
let currentQuestionIndex = -1;
let recentIndices: number[] = [];
let activeTerm: TermConfig | null = null;
let weightStore: WeightStore | null = null;
let sessionId = 0;
let pendingTimers: number[] = [];
let controlsInitialized = false;

function scheduleTimer(callback: () => void, delayMs: number): void {
    const id = window.setTimeout(() => {
        pendingTimers = pendingTimers.filter((t) => t !== id);
        callback();
    }, delayMs);
    pendingTimers.push(id);
}

function clearTimers(): void {
    for (const id of pendingTimers) {
        window.clearTimeout(id);
    }
    pendingTimers = [];
}

function checkScrollShadows(wrapper: Element, container: Element): void {
    const scrollTop = wrapper.scrollTop;
    const clientHeight = wrapper.clientHeight;
    const scrollHeight = wrapper.scrollHeight;

    if (scrollHeight <= clientHeight) {
        container.classList.remove("show-bottom-shadow");
        return;
    }

    const isBottom = scrollTop + clientHeight >= scrollHeight - 5;
    if (isBottom) {
        container.classList.remove("show-bottom-shadow");
    } else {
        container.classList.add("show-bottom-shadow");
    }
}

function initTableScrollListeners(): void {
    const containers = document.querySelectorAll(".scroll-fade-container");
    containers.forEach((container) => {
        const wrapper = container.querySelector(".table-wrapper") as HTMLElement | null;
        if (!wrapper) return;

        checkScrollShadows(wrapper, container);

        if (!wrapper.dataset.scrollBound) {
            wrapper.dataset.scrollBound = "true";
            wrapper.addEventListener("scroll", () => {
                checkScrollShadows(wrapper, container);
            });
        }
    });
}

function renderVocabList(): void {
    const tbody = document.getElementById("vocab-list-body");
    if (!tbody) return;

    tbody.innerHTML = "";
    for (const item of quizData) {
        const tr = document.createElement("tr");

        const tdWord = document.createElement("td");
        tdWord.textContent = item.word;

        const tdDef = document.createElement("td");
        tdDef.textContent = item.definition;

        tr.appendChild(tdWord);
        tr.appendChild(tdDef);
        tbody.appendChild(tr);
    }

    initTableScrollListeners();
}

function renderWordbook(): void {
    const tbody = document.getElementById("wordbook-list-body");
    if (!tbody) return;

    tbody.innerHTML = "";
    for (const item of quizData) {
        const tr = document.createElement("tr");

        const tdWord = document.createElement("td");
        tdWord.textContent = item.word;

        const tdDef = document.createElement("td");

        const maskWrapper = document.createElement("span");
        maskWrapper.className = "wordbook-mask";

        const textSpan = document.createElement("span");
        textSpan.className = "wordbook-text";
        textSpan.textContent = item.definition;

        maskWrapper.appendChild(textSpan);

        tdDef.addEventListener("click", () => {
            if (!maskWrapper.classList.contains("revealed")) {
                maskWrapper.classList.add("revealed");
            }
        });

        tdDef.appendChild(maskWrapper);
        tr.appendChild(tdWord);
        tr.appendChild(tdDef);
        tbody.appendChild(tr);
    }

    initTableScrollListeners();
}

function setActiveTab(tab: ActiveTab): void {
    const btnQuiz = document.getElementById("btn-quiz");
    const btnWordbook = document.getElementById("btn-wordbook");
    const btnList = document.getElementById("btn-list");
    const quizContainer = document.getElementById("quiz-container");
    const wordbookContainer = document.getElementById("wordbook-container");
    const listContainer = document.getElementById("list-container");

    if (
        !btnQuiz ||
        !btnWordbook ||
        !btnList ||
        !quizContainer ||
        !wordbookContainer ||
        !listContainer
    ) {
        return;
    }

    quizContainer.classList.toggle("hidden", tab !== "quiz");
    wordbookContainer.classList.toggle("hidden", tab !== "wordbook");
    listContainer.classList.toggle("hidden", tab !== "list");

    btnQuiz.classList.toggle("active", tab === "quiz");
    btnWordbook.classList.toggle("active", tab === "wordbook");
    btnList.classList.toggle("active", tab === "list");

    if (tab === "wordbook") {
        renderWordbook();
    } else if (tab === "list") {
        renderVocabList();
    }
}

function resetHeaderTitle(title: string): void {
    const titleEl = document.getElementById("header-title");
    if (!titleEl) return;

    titleEl.textContent = title;
    titleEl.classList.remove("fade-out", "hidden");
}

function selectNextQuestionIndex(): number {
    if (quizData.length === 0 || !weightStore) return -1;

    const maxRecentLength = Math.max(0, Math.min(2, quizData.length - 1));

    const availableIndices: number[] = [];
    const cumulativeWeights: number[] = [];
    let totalWeight = 0;

    for (let i = 0; i < quizData.length; i++) {
        if (!recentIndices.includes(i)) {
            availableIndices.push(i);
            const w = weightStore.get(quizData[i].word);
            totalWeight += w;
            cumulativeWeights.push(totalWeight);
        }
    }

    if (availableIndices.length === 0) {
        return Math.floor(Math.random() * quizData.length);
    }

    const r = Math.random() * totalWeight;
    let chosenIndex = availableIndices[0];
    for (let j = 0; j < cumulativeWeights.length; j++) {
        if (r < cumulativeWeights[j]) {
            chosenIndex = availableIndices[j];
            break;
        }
    }

    recentIndices.push(chosenIndex);
    if (recentIndices.length > maxRecentLength) {
        recentIndices.shift();
    }

    return chosenIndex;
}

function generateOptions(correctAnswer: string): string[] {
    const choices = [correctAnswer];
    const otherDefinitions = quizData
        .map((item) => item.definition)
        .filter((def) => def !== correctAnswer);

    const uniqueOthers = Array.from(new Set(otherDefinitions));
    const shuffledOthers = uniqueOthers.sort(() => 0.5 - Math.random());

    for (let i = 0; i < Math.min(3, shuffledOthers.length); i++) {
        choices.push(shuffledOthers[i]);
    }

    return choices.sort(() => 0.5 - Math.random());
}

function disableAllQuizButtons(): void {
    const optionsContainer = document.getElementById("options");
    if (optionsContainer) {
        const buttons = optionsContainer.querySelectorAll("button");
        buttons.forEach((btn) => {
            btn.disabled = true;
        });
    }

    const btnSkip = document.getElementById("btn-skip") as HTMLButtonElement | null;
    if (btnSkip) {
        btnSkip.disabled = true;
    }
}

function showAnswerFeedback(
    feedbackEl: HTMLElement,
    prefix: string,
    correct: string,
    withLineBreak: boolean
): void {
    feedbackEl.textContent = "";
    feedbackEl.appendChild(document.createTextNode(prefix));
    if (withLineBreak) {
        feedbackEl.appendChild(document.createElement("br"));
    }
    feedbackEl.appendChild(document.createTextNode("正解は「"));

    const answerSpan = document.createElement("span");
    answerSpan.className = "feedback-answer";
    answerSpan.textContent = correct;
    feedbackEl.appendChild(answerSpan);

    feedbackEl.appendChild(document.createTextNode("」"));
    feedbackEl.style.color = "var(--text-color)";
}

function showQuestion(): void {
    const current = quizData[currentQuestionIndex];
    if (!current) return;

    const questionEl = document.getElementById("question");
    if (questionEl) {
        questionEl.textContent = current.word;
    }

    const feedbackEl = document.getElementById("feedback");
    if (feedbackEl) {
        feedbackEl.textContent = "";
        feedbackEl.classList.remove("fade-out");
    }

    const optionsContainer = document.getElementById("options");
    if (optionsContainer) {
        optionsContainer.innerHTML = "";

        const options = generateOptions(current.definition);
        options.forEach((option) => {
            const button = document.createElement("button");
            button.textContent = option;
            button.addEventListener("click", () => {
                checkAnswer(option, current.definition);
            });
            optionsContainer.appendChild(button);
        });
    }

    const btnSkip = document.getElementById("btn-skip") as HTMLButtonElement | null;
    if (btnSkip) {
        btnSkip.disabled = false;
    }
}

function advanceAfterFeedback(delay: number, currentSession: number): void {
    const fadeOutDelay = Math.max(0, delay - 200);
    scheduleTimer(() => {
        if (currentSession !== sessionId) return;
        const feedback = document.getElementById("feedback");
        if (feedback) {
            feedback.classList.add("fade-out");
        }
    }, fadeOutDelay);

    scheduleTimer(() => {
        if (currentSession !== sessionId) return;
        currentQuestionIndex = selectNextQuestionIndex();
        if (currentQuestionIndex !== -1) {
            showQuestion();
        }
    }, delay);
}

function checkAnswer(selected: string, correct: string): void {
    const current = quizData[currentQuestionIndex];
    if (!current || !weightStore) return;

    disableAllQuizButtons();

    const isCorrect = selected === correct;
    weightStore.update(current.word, isCorrect);

    const feedback = document.getElementById("feedback");
    let delay = 2000;
    if (feedback) {
        if (isCorrect) {
            feedback.textContent = "正解！";
            feedback.style.color = "var(--accent-red)";
            delay = 1000;
        } else {
            showAnswerFeedback(feedback, "不正解……", correct, false);
            delay = 3000;
        }
    }

    advanceAfterFeedback(delay, sessionId);
}

function handleSkip(correct: string): void {
    const current = quizData[currentQuestionIndex];
    if (!current || !weightStore) return;

    disableAllQuizButtons();
    weightStore.update(current.word, false);

    const feedback = document.getElementById("feedback");
    if (feedback) {
        showAnswerFeedback(feedback, "スキップしました。", correct, true);
    }

    advanceAfterFeedback(2000, sessionId);
}

function startQuiz(currentSession: number): void {
    if (quizData.length === 0) return;

    currentQuestionIndex = selectNextQuestionIndex();
    if (currentQuestionIndex !== -1) {
        showQuestion();

        // クイズ開始後、ヘッダーをフェードアウトする (1.5秒後)
        scheduleTimer(() => {
            if (currentSession !== sessionId) return;
            const titleEl = document.getElementById("header-title");
            if (titleEl) {
                titleEl.classList.add("fade-out");
                scheduleTimer(() => {
                    if (currentSession !== sessionId) return;
                    titleEl.classList.add("hidden");
                }, 1000);
            }
        }, 1500);
    }
}

function registerDebugTools(): void {
    const debugWindow = window as DebugWindow;
    debugWindow.printWeights = (sortBy: "default" | "weight" = "default") => {
        if (!weightStore || !activeTerm) {
            console.log("学期が選択されていません。");
            return;
        }

        const store = weightStore;
        const list = quizData.map((item) => ({
            Word: item.word,
            Weight: store.get(item.word),
            Definition: item.definition
        }));

        if (sortBy === "weight") {
            list.sort((a, b) => {
                if (b.Weight !== a.Weight) {
                    return b.Weight - a.Weight;
                }
                return a.Word.localeCompare(b.Word);
            });
        }

        console.log(`[${activeTerm.title}]`);
        console.table(list);
        console.log("Hint: `pww()` で重み順にソートできます。");
    };

    debugWindow.pw = () => debugWindow.printWeights?.();
    debugWindow.pww = () => debugWindow.printWeights?.("weight");
}

export function initQuizControls(): void {
    if (controlsInitialized) return;
    controlsInitialized = true;

    const btnQuiz = document.getElementById("btn-quiz");
    const btnWordbook = document.getElementById("btn-wordbook");
    const btnList = document.getElementById("btn-list");
    const btnSkip = document.getElementById("btn-skip");

    btnQuiz?.addEventListener("click", () => setActiveTab("quiz"));
    btnWordbook?.addEventListener("click", () => setActiveTab("wordbook"));
    btnList?.addEventListener("click", () => setActiveTab("list"));

    btnSkip?.addEventListener("click", () => {
        const current = quizData[currentQuestionIndex];
        if (current) {
            handleSkip(current.definition);
        }
    });

    document.addEventListener("keydown", (e) => {
        if (!activeTerm) return;

        const quizContainer = document.getElementById("quiz-container");
        if (!quizContainer || quizContainer.classList.contains("hidden")) {
            return;
        }

        const key = e.key;
        if (["1", "2", "3", "4"].includes(key)) {
            const index = parseInt(key, 10) - 1;
            const optionsContainer = document.getElementById("options");
            const buttons = optionsContainer?.querySelectorAll("button");
            const targetButton = buttons?.[index] as HTMLButtonElement | undefined;

            if (targetButton && !targetButton.disabled) {
                targetButton.click();
            }
        } else if (key === "5" || key === " " || key === "Spacebar") {
            if (key === " " || key === "Spacebar") {
                e.preventDefault();
            }

            const skipButton = document.getElementById("btn-skip") as HTMLButtonElement | null;
            if (skipButton && !skipButton.disabled) {
                skipButton.click();
            }
        }
    });

    registerDebugTools();
}

export function stopTerm(): void {
    sessionId++;
    clearTimers();
    activeTerm = null;
}

export async function startTerm(term: TermConfig): Promise<void> {
    const currentSession = ++sessionId;
    clearTimers();

    activeTerm = term;
    quizData = [];
    currentQuestionIndex = -1;
    recentIndices = [];

    const legacyKey = term.id === "spring" ? LEGACY_WEIGHT_STORAGE_KEY : undefined;
    weightStore = new WeightStore(term.storageKey, legacyKey);
    weightStore.load();

    setActiveTab("quiz");
    resetHeaderTitle(term.title);

    const questionEl = document.getElementById("question");
    const optionsEl = document.getElementById("options");
    const feedbackEl = document.getElementById("feedback");
    const skipBtn = document.getElementById("btn-skip") as HTMLButtonElement | null;

    if (questionEl) questionEl.textContent = "読み込み中……";
    if (optionsEl) optionsEl.innerHTML = "";
    if (feedbackEl) {
        feedbackEl.textContent = "";
        feedbackEl.classList.remove("fade-out");
    }
    if (skipBtn) skipBtn.disabled = true;

    try {
        const loaded = await fetchQuizData(term.csvUrl);
        if (currentSession !== sessionId) return;

        quizData = loaded;
        if (quizData.length === 0) {
            if (questionEl) {
                questionEl.textContent = "単語データがありません。";
            }
            return;
        }

        renderVocabList();
        renderWordbook();
        startQuiz(currentSession);
    } catch {
        if (currentSession !== sessionId) return;
        if (questionEl) {
            questionEl.textContent = "データの読み込みに失敗。";
        }
    }
}
