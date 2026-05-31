const analyzeBtn = document.getElementById("analyze");
const groqInput = document.getElementById("groqkey");
const changeKeyBtn = document.getElementById("changekey");
const statusText = document.getElementById("status-text");
const resultText = document.getElementById("result");

analyzeBtn.addEventListener("click", analyzeReviews);

function setStatus(message, kind = "idle") {
  statusText.textContent = message;
  statusText.dataset.state = kind;
}

function setLoading(isLoading) {
  analyzeBtn.disabled = isLoading;
  changeKeyBtn.disabled = isLoading;
  analyzeBtn.textContent = isLoading ? "Analyzing..." : "Analyze Reviews";
  resultText.classList.toggle("is-loading", isLoading);
}

function clearResult() {
  resultText.className = "result-panel";
  resultText.innerHTML = `
    <div class="empty-state">
      <p class="empty-title">No analysis yet</p>
      <p class="empty-copy">Run the checker and I'll show a clean summary here.</p>
    </div>
  `;
}

function stripCodeFences(raw) {
  return String(raw || "")
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
}

function parseAnalysisResult(raw) {
  const cleaned = stripCodeFences(raw);

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch (nestedError) {
        return null;
      }
    }

    return null;
  }
}

function scoreTone(score) {
  if (score === null || Number.isNaN(score)) return "neutral";
  if (score >= 75) return "good";
  if (score >= 45) return "warn";
  return "bad";
}

function makeStat(label, value) {
  const stat = document.createElement("div");
  stat.className = "stat-card";

  const statLabel = document.createElement("span");
  statLabel.className = "stat-label";
  statLabel.textContent = label;

  const statValue = document.createElement("strong");
  statValue.className = "stat-value";
  statValue.textContent = value;

  stat.append(statLabel, statValue);
  return stat;
}

function renderAnalysisResult(rawResult) {
  const parsed = parseAnalysisResult(rawResult);

  if (!parsed) {
    resultText.className = "result-panel result-panel--raw";
    resultText.replaceChildren();

    const title = document.createElement("p");
    title.className = "result-title";
    title.textContent = "Could not parse the response";

    const raw = document.createElement("pre");
    raw.className = "raw-result";
    raw.textContent = String(rawResult || "No response");

    resultText.append(title, raw);
    return;
  }

  const trustScore = Number(parsed.trust_score);
  const scoreValue = Number.isFinite(trustScore) ? trustScore : null;
  const scoreClass = scoreTone(scoreValue);
  const reasons = Array.isArray(parsed.reasons)
    ? parsed.reasons.filter(Boolean)
    : parsed.reasons
      ? [String(parsed.reasons)]
      : [];

  resultText.className = `result-panel result-panel--${scoreClass}`;
  resultText.replaceChildren();

  const header = document.createElement("div");
  header.className = "result-header";

  const headerCopy = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "result-eyebrow";
  eyebrow.textContent = "Analysis Result";

  const title = document.createElement("h3");
  title.className = "result-title";
  title.textContent = "Review trust summary";

  const subtitle = document.createElement("p");
  subtitle.className = "result-subtitle";
  subtitle.textContent =
    scoreValue === null
      ? "Groq returned a result, but the score was missing."
      : scoreValue >= 75
        ? "Mostly genuine with low duplication signals."
        : scoreValue >= 45
          ? "Mixed quality. A few patterns look suspicious."
          : "High fraud risk. Many reviews look repetitive or artificial.";

  headerCopy.append(eyebrow, title, subtitle);

  const scoreBadge = document.createElement("div");
  scoreBadge.className = `score-badge score-badge--${scoreClass}`;
  scoreBadge.textContent =
    scoreValue === null ? "N/A" : `${Math.round(scoreValue)}/100`;

  header.append(headerCopy, scoreBadge);

  const stats = document.createElement("div");
  stats.className = "stats-grid";
  stats.append(
    makeStat("Genuine", parsed.genuine_reviews ?? parsed.genuineReviews ?? "-"),
    makeStat(
      "Suspicious",
      parsed.suspicious_reviews ?? parsed.suspiciousReviews ?? "-",
    ),
    makeStat(
      "AI Generated",
      parsed.ai_generated_reviews ?? parsed.aiGeneratedReviews ?? "-",
    ),
  );

  const reasonsCard = document.createElement("div");
  reasonsCard.className = "reasons-card";

  const reasonsTitle = document.createElement("p");
  reasonsTitle.className = "section-label";
  reasonsTitle.textContent = "Why this score";

  reasonsCard.append(reasonsTitle);

  if (reasons.length) {
    const list = document.createElement("ul");
    list.className = "reasons-list";

    reasons.slice(0, 5).forEach((reason) => {
      const item = document.createElement("li");
      item.textContent = reason;
      list.appendChild(item);
    });

    reasonsCard.appendChild(list);
  } else {
    const empty = document.createElement("p");
    empty.className = "muted-copy";
    empty.textContent = "No reasons were returned with this response.";
    reasonsCard.appendChild(empty);
  }

  resultText.append(header, stats, reasonsCard);
}

clearResult();

// get reviews from content script
const getReviewFromContentScript = async () => {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tab.id, { action: "getReviews" }, (response) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError.message);
        return;
      }

      resolve(response?.reviews || []);
    });
  });
};

// get saved api key
async function getApiKey() {
  const data = await chrome.storage.local.get("API_KEY_GROQ");
  return data.API_KEY_GROQ;
}

async function analyzeReviews() {
  try {
    setLoading(true);
    setStatus("Checking reviews...", "loading");

    let reviews = await getReviewFromContentScript();

    if (!reviews.length) {
      setStatus("No reviews found on this page.", "error");
      clearResult();
      alert("No reviews found on this page man!");
      return;
    }

    let apiKey = await getApiKey();

    if (!apiKey) {
      apiKey = groqInput.value.trim();

      if (!apiKey) {
        setStatus("No API key found.", "error");
        clearResult();
        alert("No API key found");
        return;
      }

      await chrome.storage.local.set({
        API_KEY_GROQ: apiKey,
      });
    }

    groqInput.style.display = "none";
    setStatus("API key connected OK", "success");
    changeKeyBtn.style.display = "block";

    // clean reviews
    const uniqueReviews = [...new Set(reviews)].filter(
      (r) => r && r.length > 25,
    );

    const cleanedReviews = uniqueReviews
      .slice(0, 50)
      .map((r) => `- "${r}"`)
      .join("\n");

    // prompt for AI
    const prompt = `
You are a strict review fraud detection system.

Detect fake, repetitive, or AI-generated reviews.

Return ONLY JSON:

{
  "trust_score": 0,
  "genuine_reviews": 0,
  "suspicious_reviews": 0,
  "ai_generated_reviews": 0,
  "reasons": []
}

Reviews:
${cleanedReviews}
`;

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: "You are a strict ecommerce review detector.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.4,
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Groq API Error: ${response.status}`);
    }

    const data = await response.json();

    const result = data?.choices?.[0]?.message?.content || "No response";

    renderAnalysisResult(result);
    setStatus("Analysis complete.", "success");
  } catch (err) {
    console.error(err);
    setStatus("Something went wrong while analyzing.", "error");
    resultText.className = "result-panel result-panel--raw";
    resultText.innerHTML = "";
    const errorTitle = document.createElement("p");
    errorTitle.className = "result-title";
    errorTitle.textContent = "Analysis failed";
    const errorBody = document.createElement("pre");
    errorBody.className = "raw-result";
    errorBody.textContent = err instanceof Error ? err.message : String(err);
    resultText.append(errorTitle, errorBody);
    alert(err);
  } finally {
    setLoading(false);
  }
}
