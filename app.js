const stages = [
  {
    city: "Ba Chúc → Cần Thơ", subject: "ĐỊA LÝ", km: 280,
    question: "Turn northeast towards Can Tho. Which river delta are we crossing?",
    translation: "Rẽ về hướng đông bắc đến Cần Thơ. Chúng ta đang đi qua đồng bằng sông nào?",
    choices: ["The Red River Delta", "The Mekong Delta", "The Central Coastal Plain", "The Northern Midlands"],
    answer: 1, explain: "The Mekong Delta is in southern Vietnam, where the Mekong River reaches the sea."
  },
  {
    city: "TP. Hồ Chí Minh", subject: "TOÁN HỌC", km: 430,
    question: "Your car uses 6 litres per 100 km. How far can you go with 15 litres?",
    translation: "Xe tiêu thụ 6 lít cho mỗi 100 km. Với 15 lít, bạn đi được bao xa?",
    choices: ["150 km", "200 km", "250 km", "300 km"],
    answer: 2, explain: "15 ÷ 6 × 100 = 250 km. Great calculation under pressure!"
  },
  {
    city: "Đà Lạt · Lâm Đồng", subject: "VẬT LÝ", km: 850,
    question: "The mountain road is steep and wet. Which force helps the tyres grip the road?",
    translation: "Đường đèo dốc và ướt. Lực nào giúp lốp xe bám mặt đường?",
    choices: ["Gravity", "Magnetism", "Friction", "Air resistance"],
    answer: 2, explain: "Friction between the tyres and the road helps the car grip and move safely."
  },
  {
    city: "Nha Trang · Khánh Hòa", subject: "HÓA HỌC", km: 1120,
    question: "Salty sea air makes iron rust faster. What is the chemical symbol for iron?",
    translation: "Không khí biển mặn làm sắt gỉ nhanh hơn. Ký hiệu hóa học của sắt là gì?",
    choices: ["Ir", "Fe", "In", "I"],
    answer: 1, explain: "Iron is Fe, from the Latin word ferrum. Protective coating activated!"
  },
  {
    city: "Huế · Đèo Hải Vân", subject: "ÂM NHẠC", km: 1350,
    question: "Listen to the beat to unlock Turbo Boost! Is this rhythm fast (allegro) or slow (adagio)?",
    translation: "Nghe nhịp điệu để mở Turbo! Nhịp này nhanh (allegro) hay chậm (adagio)?",
    choices: ["Fast — allegro", "Slow — adagio", "Steady — andante", "No rhythm"],
    answer: 0, explain: "Allegro means fast and lively. Turbo Boost unlocked!"
  },
  {
    city: "Phong Nha · Quảng Bình", subject: "KHOA HỌC", km: 1600,
    question: "Bats use sound waves to fly in dark caves. What is this ability called?",
    translation: "Dơi dùng sóng âm để bay trong hang tối. Khả năng này gọi là gì?",
    choices: ["Photosynthesis", "Echolocation", "Migration", "Camouflage"],
    answer: 1, explain: "Echolocation uses returning echoes to locate objects in the dark."
  },
  {
    city: "Nghệ An / Thanh Hóa", subject: "NGỮ VĂN", km: 1780,
    question: "Complete the proverb: “A journey of a thousand miles begins with a single ___.”",
    translation: "Hoàn thành câu tục ngữ: “Hành trình ngàn dặm bắt đầu từ một ___.”",
    choices: ["road", "step", "dream", "map"],
    answer: 1, explain: "A journey of a thousand miles begins with a single step. Keep going!"
  },
  {
    city: "Hà Nội · Ba Đình", subject: "LỊCH SỬ", km: 1950,
    question: "In which year was the Declaration of Independence read at Ba Dinh Square?",
    translation: "Tuyên ngôn Độc lập được đọc tại Quảng trường Ba Đình vào năm nào?",
    choices: ["1930", "1945", "1954", "1975"],
    answer: 1, explain: "President Ho Chi Minh read the Declaration of Independence on 2 September 1945."
  }
];

const modal = document.querySelector("#game-modal");
const gameContent = document.querySelector("#game-content");
const closeModalButton = document.querySelector("#close-modal");
const progressKey = "d3-english-rally-progress";
let rallyState = loadProgress();
let activeStage = rallyState.completed;
let selectedAnswer = null;
let answerLocked = false;
let wrongPenaltyTimer = null;
let arenaTimer = null;
let arenaState = null;

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey));
    if (saved && Number.isInteger(saved.completed) && saved.completed >= 0 && saved.completed <= stages.length) {
      return {
        completed: saved.completed,
        fuel: Number.isFinite(saved.fuel) ? Math.min(100, Math.max(0, saved.fuel)) : 70,
        nitro: Number.isFinite(saved.nitro) ? Math.max(0, saved.nitro) : 0
      };
    }
  } catch (error) {
    console.warn("Could not read saved rally progress.", error);
  }
  return { completed: 0, fuel: 70, nitro: 0 };
}

function saveProgress() {
  try {
    localStorage.setItem(progressKey, JSON.stringify(rallyState));
  } catch (error) {
    console.warn("Could not save rally progress.", error);
  }
}

function openModal() {
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function stopTimers() {
  clearInterval(arenaTimer);
  clearTimeout(wrongPenaltyTimer);
}

function closeModal() {
  stopTimers();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  modal.hidden = true;
  document.body.style.overflow = "";
}

function speak(text, rate = 0.9) {
  if (!("speechSynthesis" in window)) {
    showNotice("Trình duyệt này chưa hỗ trợ đọc văn bản. Hãy thử Chrome hoặc Edge.");
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-GB";
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
}

function showNotice(message) {
  let notice = document.querySelector(".live-notice");
  if (!notice) {
    notice = document.createElement("div");
    notice.className = "live-notice";
    notice.setAttribute("role", "status");
    notice.style.cssText = "position:fixed;z-index:20;bottom:20px;left:50%;transform:translateX(-50%);max-width:90%;padding:12px 16px;border:1px solid #ffffff35;border-radius:5px;background:#1d2c40;color:#eef3f8;font-size:12px;text-align:center";
    document.body.append(notice);
  }
  notice.textContent = message;
  clearTimeout(notice.dismissTimer);
  notice.dismissTimer = setTimeout(() => notice.remove(), 3500);
}

function openRally() {
  activeStage = rallyState.completed;
  selectedAnswer = null;
  answerLocked = false;
  openModal();
  renderRally();
}

function renderRally(feedback = "") {
  const stage = stages[activeStage];
  if (!stage) {
    renderRallyFinish();
    return;
  }
  const percent = Math.round(rallyState.completed / stages.length * 100);
  const checkpoints = stages.map((item, index) => `
    <div class="checkpoint ${index < rallyState.completed ? "done" : ""}">
      <b>${index < rallyState.completed ? "✓" : index + 1}</b><span>${item.city.split("·")[0].split("→")[0].trim()}</span>
    </div>`).join("");
  gameContent.innerHTML = `
    <div class="game-heading"><span class="game-kicker">01 / RALLY XUYÊN VIỆT</span><h2 id="modal-title">Đường đua tri thức</h2><p>Vượt từng chặng, thu thập huy hiệu và chạm đích Hà Nội.</p></div>
    <div class="progress-wrap"><div class="progress-meta"><span>HÀNH TRÌNH</span><span>${Math.round(rallyState.completed === 0 ? 0 : stages[rallyState.completed - 1].km)} / 1.950 KM · ${percent}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div></div>
    <div class="checkpoint-strip">${checkpoints}</div>
    <div class="race-stats">
      <div class="race-stat"><span>⛽ NHIÊN LIỆU</span><strong>${Math.round(rallyState.fuel)}%</strong><div class="fuel-track"><div class="fuel-fill" style="width:${rallyState.fuel}%"></div></div></div>
      <div class="race-stat"><span>⚡ NITRO TRI THỨC</span><strong>${rallyState.nitro} ${rallyState.nitro === 1 ? "BOOST" : "BOOSTS"}</strong></div>
      <div class="race-stat"><span>🏅 HUY HIỆU</span><strong>${rallyState.completed} / 8</strong></div>
    </div>
    <div class="question-box">
      <div class="question-top"><span class="subject-badge">CHẶNG ${activeStage + 1} · ${stage.subject} · ${stage.city}</span><button class="listen-button" id="listen-question">🔊 LISTEN</button></div>
      <h3>${stage.question}</h3><div class="question-translation">${stage.translation}</div>
      <div class="answer-options">${stage.choices.map((choice, index) => `<button class="answer-option ${selectedAnswer === index ? "selected" : ""}" data-answer="${index}" ${answerLocked ? "disabled" : ""}>${String.fromCharCode(65 + index)}. ${choice}</button>`).join("")}</div>
      ${feedback}
      <div class="question-actions">
        <button class="secondary-button" id="use-nitro" ${rallyState.nitro < 1 || answerLocked ? "disabled" : ""}>⚡ Dùng Nitro</button>
        <button class="primary-action" id="submit-answer" ${selectedAnswer === null || answerLocked ? "disabled" : ""}>${answerLocked ? "ĐANG TĂNG TỐC..." : "TRẢ LỜI"}</button>
      </div>
    </div>`;
  gameContent.querySelector("#listen-question").addEventListener("click", () => speak(stage.question, stage.subject === "ÂM NHẠC" ? 1.15 : 0.9));
  gameContent.querySelectorAll("[data-answer]").forEach((button) => {
    button.addEventListener("click", () => {
      if (answerLocked) return;
      selectedAnswer = Number(button.dataset.answer);
      renderRally();
    });
  });
  gameContent.querySelector("#submit-answer").addEventListener("click", submitRallyAnswer);
  gameContent.querySelector("#use-nitro").addEventListener("click", useNitro);
}

function useNitro() {
  if (rallyState.nitro < 1 || answerLocked) return;
  rallyState.nitro -= 1;
  rallyState.fuel = Math.min(100, rallyState.fuel + 5);
  saveProgress();
  renderRally();
  showNotice("Đã dùng Nitro! +5% nhiên liệu. Sẵn sàng cho chặng tiếp theo.");
}

function submitRallyAnswer() {
  if (selectedAnswer === null || answerLocked) return;
  const stage = stages[activeStage];
  const correct = selectedAnswer === stage.answer;
  answerLocked = true;
  if (correct) {
    rallyState.nitro += 1;
    rallyState.fuel = Math.min(100, rallyState.fuel + 10);
  } else {
    rallyState.fuel = Math.max(0, rallyState.fuel - 8);
  }
  saveProgress();
  const statValues = gameContent.querySelectorAll(".race-stat strong");
  statValues[0].textContent = `${Math.round(rallyState.fuel)}%`;
  statValues[1].textContent = `${rallyState.nitro} ${rallyState.nitro === 1 ? "BOOST" : "BOOSTS"}`;
  gameContent.querySelector(".fuel-fill").style.width = `${rallyState.fuel}%`;
  const choices = gameContent.querySelectorAll(".answer-option");
  choices[stage.answer].classList.add("correct");
  if (!correct) choices[selectedAnswer].classList.add("wrong");
  const feedback = `<div class="feedback-box ${correct ? "good" : "bad"}" role="status">${correct ? "✓ Chính xác! +10% nhiên liệu và +1 Nitro. " : "✕ Chưa chính xác. Xe giảm tốc trong 3 giây. "}${stage.explain}</div>`;
  gameContent.querySelector(".question-box").insertAdjacentHTML("beforeend", feedback);
  gameContent.querySelector(".question-actions").innerHTML = `<span></span><button class="primary-action" id="next-stage" ${correct ? "" : "disabled"}>${activeStage === stages.length - 1 ? "VỀ ĐÍCH →" : "TIẾP TỤC →"}</button>`;
  const nextButton = gameContent.querySelector("#next-stage");
  const unlockNext = () => { if (nextButton?.isConnected) nextButton.disabled = false; };
  if (correct) unlockNext();
  else wrongPenaltyTimer = setTimeout(unlockNext, 3000);
  nextButton.addEventListener("click", advanceStage);
}

function advanceStage() {
  if (activeStage + 1 > rallyState.completed) rallyState.completed = activeStage + 1;
  activeStage += 1;
  selectedAnswer = null;
  answerLocked = false;
  saveProgress();
  renderRally();
}

function renderRallyFinish() {
  gameContent.innerHTML = `
    <div class="game-heading"><span class="game-kicker">HÀNH TRÌNH HOÀN TẤT</span><h2 id="modal-title">🏁 Bạn đã đến Hà Nội!</h2><p>1.950 km, 8 môn học và cả một hành trình tiếng Anh đáng nhớ.</p></div>
    <div class="result-banner"><h3>Rally Master!</h3><p>Bạn đã chinh phục cung đường Ba Chúc – Hà Nội. Các huy hiệu và tiến trình của bạn đã được lưu trên thiết bị này.</p></div>
    <div class="badge-row">${stages.map((item) => `<span class="earned-badge">✓ ${item.subject}</span>`).join("")}</div>
    <div class="question-actions"><button class="secondary-button" id="reset-rally">↺ Chơi lại từ đầu</button><button class="primary-action" id="finish-close">ĐÓNG</button></div>`;
  gameContent.querySelector("#reset-rally").addEventListener("click", () => {
    rallyState = { completed: 0, fuel: 70, nitro: 0 };
    activeStage = 0;
    saveProgress();
    renderRally();
  });
  gameContent.querySelector("#finish-close").addEventListener("click", closeModal);
}

const arenaRounds = [
  {
    role: "Vanguard", title: "MỞ Ý & NÊU LUẬN ĐIỂM", skill: "Opening Strike",
    prompt: "Your school is considering a four-day school week. State your team's position and give one clear reason.",
    hint: "Mở đầu bằng “We believe...” hoặc “In our view...”. Nêu lập trường và một lý do rõ ràng.",
    event: "MAP EVENT: Hãy dùng “For example” để thêm dẫn chứng thuyết phục!"
  },
  {
    role: "Counter / Rebuttal", title: "PHẢN BIỆN & ỨNG BIẾN", skill: "Paraphrase Slash",
    prompt: "The opposing team says: “A shorter week always means students learn less.” Respond thoughtfully.",
    hint: "Thừa nhận một phần ý kiến, sau đó phản biện bằng “However...” hoặc “That may be true, but...”.",
    event: "MAP EVENT: Đối thủ vừa đổi luận điểm! Dùng “Although...” để ghi điểm phản biện."
  },
  {
    role: "Closer / Diplomat", title: "FINAL CLASH · CHỐT HẠ", skill: "Diplomat's Finale",
    prompt: "Deliver your final statement: summarize your case and invite a constructive next step.",
    hint: "Kết luận bằng “To sum up...” và đưa ra một giải pháp dung hòa hoặc bước tiếp theo.",
    event: "FINAL CLASH: Dùng một cụm từ ngoại giao như “find common ground” để nhận điểm bonus!"
  }
];

function openArena() {
  openModal();
  arenaState = { round: 0, team: 0, rival: 0, roleScores: [0, 0, 0], usedSkills: [false, false, false], seconds: 60, submitted: false };
  renderArenaIntro();
}

function renderArenaIntro() {
  stopTimers();
  gameContent.innerHTML = `
    <div class="game-heading"><span class="game-kicker">02 / DEBATE ARENA · TRẬN 03:00</span><h2 id="modal-title">Ba vai trò. Một tiếng nói.</h2><p>Đội D3 lần lượt đảm nhận đủ ba vai. Viết câu trả lời tiếng Anh tự nhiên — mỗi lượt có tối đa 60 giây.</p></div>
    <div class="arena-select">
      <div class="role-card"><strong>VANGUARD</strong><span>Tiên phong · Mở ý, nêu luận điểm</span></div>
      <div class="role-card"><strong>COUNTER</strong><span>Phản đòn · Bắt lỗi, phản biện</span></div>
      <div class="role-card"><strong>CLOSER</strong><span>Chốt hạ · Thuyết phục, dung hòa</span></div>
    </div>
    <div class="arena-topic"><small>CHỦ ĐỀ TRẬN ĐẤU</small>Should schools have a four-day school week?</div>
    <div class="map-event">Kỹ năng đặc biệt mỗi lượt sẽ tăng điểm khi được kích hoạt trước khi gửi câu trả lời. Đội đối thủ do máy mô phỏng.</div>
    <div class="question-actions"><span></span><button class="primary-action" id="begin-arena">BẮT ĐẦU TRẬN ĐẤU →</button></div>`;
  gameContent.querySelector("#begin-arena").addEventListener("click", renderArenaRound);
}

function scoreResponse(text, roundIndex, skillUsed) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lower = text.toLowerCase();
  const connectors = ["because", "however", "although", "for example", "therefore", "in our view", "to sum up", "first", "also", "but"];
  const vocabulary = ["believe", "evidence", "benefit", "solution", "students", "learning", "flexible", "common ground", "research", "important", "agree", "school"];
  const connectorCount = connectors.filter((word) => lower.includes(word)).length;
  const vocabularyCount = vocabulary.filter((word) => lower.includes(word)).length;
  let score = Math.min(35, words.length * 1.1) + Math.min(20, connectorCount * 8) + Math.min(15, vocabularyCount * 5);
  if (words.length >= 12) score += 12;
  if (roundIndex === 1 && /however|although|that may be true|on the other hand/.test(lower)) score += 10;
  if (roundIndex === 2 && /to sum up|in conclusion|common ground|next step|together/.test(lower)) score += 10;
  if (skillUsed) score += 15;
  return Math.min(100, Math.round(score));
}

function renderArenaRound(result = null) {
  stopTimers();
  const round = arenaRounds[arenaState.round];
  const progress = (arenaState.round / 3) * 100;
  const completed = arenaState.submitted;
  gameContent.innerHTML = `
    <div class="game-heading"><span class="game-kicker">DEBATE ARENA · ROUND ${arenaState.round + 1}/3 · ${round.role.toUpperCase()}</span><h2 id="modal-title">${round.title}</h2></div>
    <div class="progress-wrap"><div class="progress-meta"><span>TRẬN ĐẤU</span><span>${arenaState.round === 0 ? "00" : arenaState.round === 1 ? "01" : "02"}:00 / 03:00</span></div><div class="progress-track"><div class="progress-fill" style="width:${progress}%;background:var(--cyan)"></div></div></div>
    <div class="arena-topic"><small>CHỦ ĐỀ · TRANH BIỆN HỌC ĐƯỜNG</small>Should schools have a four-day school week?</div>
    <div class="arena-scoreboard"><div class="score-side team"><span>ĐỘI D3</span><strong>${arenaState.team}</strong></div><div class="score-side rival"><span>ĐỐI THỦ</span><strong>${arenaState.rival}</strong></div></div>
    <div class="round-meta"><span>${completed ? "LƯỢT ĐÃ GỬI" : "THỜI GIAN CÒN LẠI"}</span><span id="timer-text">${completed ? "✓" : `${String(Math.floor(arenaState.seconds / 60)).padStart(2, "0")}:${String(arenaState.seconds % 60).padStart(2, "0")}`}</span></div>
    <div class="timer-track"><div class="timer-fill" id="timer-fill" style="width:${completed ? 0 : arenaState.seconds / 60 * 100}%"></div></div>
    ${arenaState.round > 0 ? `<div class="map-event">${round.event}</div>` : ""}
    <p class="prompt-line">${round.prompt}</p>
    ${completed ? `<div class="arena-result" role="status">${result}<br><span class="mvp">${round.role} · +${arenaState.roleScores[arenaState.round]} pts</span></div>` : `
      <textarea class="response-input" id="arena-response" maxlength="400" placeholder="Write your response in English..."></textarea>
      <div class="arena-hint">${round.hint} (Tối đa 400 ký tự)</div>
      <div class="skill-used" id="skill-status"></div>
      <div class="arena-actions"><button class="skill-button" id="use-skill" ${arenaState.usedSkills[arenaState.round] ? "disabled" : ""}>✦ ${round.skill}</button><button class="primary-action" id="submit-round">GỬI LẬP LUẬN →</button></div>`}
    ${completed ? `<div class="question-actions"><span></span><button class="primary-action" id="next-round">${arenaState.round === 2 ? "XEM KẾT QUẢ →" : "LƯỢT TIẾP THEO →"}</button></div>` : ""}`;
  if (completed) {
    gameContent.querySelector("#next-round").addEventListener("click", advanceArena);
    return;
  }
  const timerFill = gameContent.querySelector("#timer-fill");
  const timerText = gameContent.querySelector("#timer-text");
  arenaTimer = setInterval(() => {
    arenaState.seconds -= 1;
    if (timerText) timerText.textContent = `${String(Math.floor(arenaState.seconds / 60)).padStart(2, "0")}:${String(arenaState.seconds % 60).padStart(2, "0")}`;
    if (timerFill) timerFill.style.width = `${Math.max(0, arenaState.seconds / 60 * 100)}%`;
    if (arenaState.seconds <= 0) submitArenaResponse(true);
  }, 1000);
  gameContent.querySelector("#use-skill").addEventListener("click", () => {
    if (arenaState.usedSkills[arenaState.round]) return;
    arenaState.usedSkills[arenaState.round] = true;
    gameContent.querySelector("#use-skill").disabled = true;
    gameContent.querySelector("#skill-status").textContent = `✦ ${round.skill} activated — +15 bonus points if your response is submitted.`;
  });
  gameContent.querySelector("#submit-round").addEventListener("click", () => submitArenaResponse(false));
}

function submitArenaResponse(timedOut) {
  if (arenaState.submitted) return;
  const input = gameContent.querySelector("#arena-response");
  const text = input.value.trim();
  if (!text && !timedOut) {
    input.focus();
    showNotice("Hãy viết câu trả lời tiếng Anh trước khi gửi.");
    return;
  }
  stopTimers();
  const answer = text || "I need more time to organize my ideas.";
  const points = scoreResponse(answer, arenaState.round, arenaState.usedSkills[arenaState.round]);
  const rivalPoints = 48 + Math.floor(Math.random() * 18);
  arenaState.team += points;
  arenaState.roleScores[arenaState.round] = points;
  arenaState.rival += rivalPoints;
  arenaState.submitted = true;
  const positive = points >= 50 ? "Clear argument structure!" : points >= 30 ? "Good start — adding a reason or example can make your case stronger." : "Try a longer sentence with a clear reason and a linking phrase next time.";
  const result = `${timedOut ? "Time is up. " : ""}Your response earned ${points} points. Opponent earned ${rivalPoints} points. ${positive}`;
  renderArenaRound(result);
}

function advanceArena() {
  if (arenaState.round === 2) {
    renderArenaFinish();
    return;
  }
  arenaState.round += 1;
  arenaState.seconds = 60;
  arenaState.submitted = false;
  renderArenaRound();
}

function renderArenaFinish() {
  stopTimers();
  const mvpIndex = arenaState.roleScores.indexOf(Math.max(...arenaState.roleScores));
  const mvp = arenaRounds[mvpIndex].role;
  const won = arenaState.team >= arenaState.rival;
  gameContent.innerHTML = `
    <div class="game-heading"><span class="game-kicker">DEBATE ARENA · FINAL CLASH COMPLETE</span><h2 id="modal-title">${won ? "🏆 Trận đấu thuộc về D3!" : "⚡ Đội D3 đã chiến đấu hết mình!"}</h2><p>Một trận đấu được quyết định bởi lập luận rõ ràng và sự phối hợp của cả đội.</p></div>
    <div class="arena-scoreboard"><div class="score-side team"><span>ĐỘI D3</span><strong>${arenaState.team}</strong></div><div class="score-side rival"><span>ĐỐI THỦ</span><strong>${arenaState.rival}</strong></div></div>
    <div class="result-banner"><h3>🌟 MVP: ${mvp}</h3><p>Điểm từng vai — Vanguard: ${arenaState.roleScores[0]} · Counter: ${arenaState.roleScores[1]} · Closer: ${arenaState.roleScores[2]}. ${won ? "Excellent teamwork and strong English!" : "Practice connectors and examples to improve your next score."}</p></div>
    <div class="question-actions"><button class="secondary-button" id="replay-arena">↺ Đấu lại</button><button class="primary-action" id="arena-close">HOÀN TẤT</button></div>`;
  gameContent.querySelector("#replay-arena").addEventListener("click", openArena);
  gameContent.querySelector("#arena-close").addEventListener("click", closeModal);
}

document.querySelector("#start-rally").addEventListener("click", openRally);
document.querySelector("#start-arena").addEventListener("click", openArena);
closeModalButton.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
});
