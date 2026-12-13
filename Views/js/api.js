// Browser-only replacement for the Spring Boot API used by the original group project.
// Tests are built from Assets/extracted_pdf_questions.json and every attempt is kept in
// this browser's localStorage, so the site can be hosted as static files (GitHub Pages).
(() => {
  const BANK_URL = "../Assets/extracted_pdf_questions.json";
  const HISTORY_KEY = "k53-mock-test-attempts";
  const MAX_SAVED_ATTEMPTS = 50;

  // Questions asked and minimum correct per category, as in the original TestService.
  const RULES = {
    "Rules of the road": { count: 28, passMark: 22 },
    "Road signs": { count: 28, passMark: 23 },
    "Controls of the vehicle": { count: 8, passMark: 6 },
  };
  const CATEGORY_ORDER = Object.keys(RULES);
  const OPTION_KEYS = ["answer_text_a", "answer_text_b", "answer_text_c", "answer_text_d"];

  let bankPromise;

  // Builds the question pool the same way the backend importer did: options from the
  // answer_text_* fields, the correct one from the letter in correct_answer, and
  // duplicates (same text and image) skipped.
  const loadBank = () => {
    bankPromise ??= fetch(BANK_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`The question bank could not be loaded (status ${response.status}).`);
        return response.json();
      })
      .then((entries) => {
        const byId = new Map();
        const seen = new Set();
        for (const entry of entries) {
          const text = String(entry.question_text || "").trim();
          const letter = /^\s*([A-Da-d])\s*[.)]/.exec(entry.correct_answer || "");
          const options = [];
          OPTION_KEYS.forEach((key, index) => {
            const optionText = String(entry[key] || "").trim();
            if (optionText) {
              options.push({
                optionId: entry.question_number * 10 + index + 1,
                text: optionText,
                correct: Boolean(letter) && key === `answer_text_${letter[1].toLowerCase()}`,
              });
            }
          });
          const key = `${text.toLowerCase()}|${entry.reference_image || ""}`;
          const valid = text && RULES[entry.category] && options.length >= 2
            && options.filter((option) => option.correct).length === 1 && !seen.has(key);
          if (!valid) continue;
          seen.add(key);
          byId.set(entry.question_number, {
            questionId: entry.question_number,
            category: entry.category,
            text,
            imagePath: entry.reference_image || null,
            explanation: entry.answer_information_text || null,
            options,
          });
        }
        return byId;
      })
      .catch((error) => {
        bankPromise = undefined;
        throw error;
      });
    return bankPromise;
  };

  const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const readAttempts = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeAttempts = (attempts) => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(attempts.slice(0, MAX_SAVED_ATTEMPTS)));
    } catch {
      throw new Error("This browser's storage is unavailable, so the test could not be saved.");
    }
  };

  const findAttempt = (attempts, attemptId) => {
    const attempt = attempts.find((entry) => entry.attemptId === Number(attemptId));
    if (!attempt) throw new Error("This test attempt was not found in this browser.");
    return attempt;
  };

  const compute = (attempt, bank) => {
    const byCategory = new Map();
    const incorrect = [];
    let score = 0;
    attempt.questionIds.forEach((questionId, index) => {
      const question = bank.get(questionId);
      if (!question) return;
      const tally = byCategory.get(question.category) || { correct: 0, asked: 0 };
      tally.asked += 1;
      byCategory.set(question.category, tally);
      const selectedId = attempt.answers[questionId] ?? null;
      const selected = question.options.find((option) => option.optionId === selectedId) || null;
      if (selected && selected.correct) {
        tally.correct += 1;
        score += 1;
        return;
      }
      const right = question.options.find((option) => option.correct);
      incorrect.push({
        questionId,
        order: index + 1,
        category: question.category,
        text: question.text,
        selectedOptionId: selected ? selected.optionId : null,
        selectedText: selected ? selected.text : null,
        correctOptionId: right.optionId,
        correctText: right.text,
        explanation: question.explanation,
      });
    });

    let passed = true;
    const categories = CATEGORY_ORDER.filter((name) => byCategory.has(name)).map((name) => {
      const { correct, asked } = byCategory.get(name);
      const rule = RULES[name];
      const required = Math.ceil((rule.passMark * asked) / rule.count);
      const categoryPassed = correct >= required;
      passed &&= categoryPassed;
      return { category: name, correct, asked, required, passed: categoryPassed };
    });
    return { attemptId: attempt.attemptId, score, total: attempt.questionIds.length, passed, categories, incorrect };
  };

  const startTest = async () => {
    const bank = await loadBank();
    const pool = [...bank.values()];
    const picked = shuffle(
      CATEGORY_ORDER.flatMap((name) =>
        shuffle(pool.filter((question) => question.category === name)).slice(0, RULES[name].count)),
    );
    if (!picked.length) throw new Error("No questions are available.");

    const attempt = {
      attemptId: Date.now(),
      startedAt: new Date().toISOString(),
      submittedAt: null,
      completed: false,
      score: null,
      passed: null,
      questionIds: picked.map((question) => question.questionId),
      answers: {},
    };
    writeAttempts([attempt, ...readAttempts()]);

    return {
      attemptId: attempt.attemptId,
      questions: picked.map((question, index) => ({
        questionId: question.questionId,
        order: index + 1,
        text: question.text,
        imagePath: question.imagePath,
        options: shuffle(question.options).map(({ optionId, text }) => ({ optionId, text })),
      })),
    };
  };

  const saveAnswer = async (attemptId, { questionId, optionId }) => {
    const attempts = readAttempts();
    const attempt = findAttempt(attempts, attemptId);
    if (attempt.completed) throw new Error("This test has already been submitted.");
    if (!attempt.questionIds.includes(questionId)) throw new Error("This question is not part of the test.");
    if (optionId === null || optionId === undefined) delete attempt.answers[questionId];
    else attempt.answers[questionId] = optionId;
    writeAttempts(attempts);
  };

  const submitTest = async (attemptId) => {
    const bank = await loadBank();
    const attempts = readAttempts();
    const attempt = findAttempt(attempts, attemptId);
    if (attempt.completed) throw new Error("This test has already been submitted.");
    const result = compute(attempt, bank);
    Object.assign(attempt, {
      completed: true,
      submittedAt: new Date().toISOString(),
      score: result.score,
      passed: result.passed,
    });
    writeAttempts(attempts);
    return result;
  };

  const getResults = async (attemptId) => {
    const attempt = findAttempt(readAttempts(), attemptId);
    if (!attempt.completed) throw new Error("This test has not been submitted yet.");
    return compute(attempt, await loadBank());
  };

  const history = async () =>
    readAttempts().map(({ attemptId, startedAt, submittedAt, completed, score, passed }) => ({
      attemptId, startedAt, submittedAt, completed, score, passed,
    }));

  const clearHistory = async () => {
    localStorage.removeItem(HISTORY_KEY);
  };

  window.MockTestApi = Object.freeze({ startTest, saveAnswer, submitTest, getResults, history, clearHistory });
})();
