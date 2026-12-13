(() => {
  const QUESTION_COUNT = 64;
  const TEST_DURATION_MS = 20 * 60 * 1000;
  const STORAGE_KEY = "learners-license-practice-test";
  const startButton = document.querySelector("#start-button");
  const status = document.querySelector("#setup-status");
  const accountNav = document.querySelector("#account-nav");

  const showError = (message) => {
    status.textContent = message;
    status.classList.add("is-error");
  };

  const historyLink = document.createElement("a");
  historyLink.href = "./history.html";
  historyLink.textContent = "Test history";
  accountNav.replaceChildren(historyLink);

  startButton.addEventListener("click", async () => {
    startButton.disabled = true;
    status.classList.remove("is-error");
    status.textContent = "Preparing your test…";

    try {
      const view = await window.MockTestApi.startTest();
      if (!view || !Number.isFinite(view.attemptId) || !Array.isArray(view.questions) || !view.questions.length) {
        throw new Error("The server did not return any questions for this test.");
      }

      const now = Date.now();
      const test = {
        attemptId: view.attemptId,
        questions: view.questions,
        answers: {},
        startedAt: now,
        expiresAt: now + TEST_DURATION_MS,
        completed: false,
      };

      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(test));
      } catch {
        throw new Error("Browser session storage is unavailable. Enable it to start the test.");
      }
      window.location.href = "./test-question.html";
    } catch (error) {
      console.error("Could not start the practice test.", error);
      showError(error instanceof Error ? error.message : "An unexpected error stopped the test from starting.");
      startButton.disabled = false;
    }
  });
})();
