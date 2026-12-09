"use strict";

// The dialogue controls, continuous recognition, and scorer extend the approved player.
const $ = id => document.getElementById(id);
const hero = $("practice");

// ---- Live video (KALIMA) ----
// One silent video per dialogue (each dialogue has its own scene picture).
// The video sits above the dialogue, never autoplays, and only moves while the
// dialogue audio plays. Per-dialogue segment map: [A start, B start] in seconds,
// so the clip seeks to the part where the speaking character is visibly talking.
// A segment that starts at 5s or later does not loop past the end.
const livePageMatch = window.location.pathname.match(/(03-\d\d)\.html/);
const livePageId = livePageMatch ? livePageMatch[1]
  : (document.querySelector(".dialogue-line")?.id || "").replace(/-S\d+$/, "");
const liveSegments = {
  "03-01": [5, 0],
  "03-02": [0, 5],
  "03-03": [0, 4],
  "03-04": [0, 5],
  "03-05": [0, 7],
  "03-06": [0, 3],
  "03-07": [5, 0],
  "03-08": [0, 2],
  "03-09": [0, 5],
  "03-10": [0, 2],
  "03-11": [4, 0],
  "03-12": [2, 0],
  "03-13": [4, 0],
  "03-14": [0, 5],
  "03-15": [3, 0],
  "03-16": [6, 0],
  "03-17": [5, 0],
  "03-18": [7, 0],
  "03-19": [0, 3],
  "03-20": [6, 0],
};
const liveGenders = {
  "03-02": { B: "female" },
  "03-05": { A: "female" },
  // 2026-12-09 gender-swap fix: voices now match the people on screen
  // (03-11/03-19 swapped; 03-18 A re-voiced female). The HTML pages'
  // data-voice-gender carries the same values; this is belt-and-braces.
  "03-11": { A: "male", B: "female" },
  "03-18": { A: "female" },
  "03-19": { A: "male", B: "female" },
  // 2026-12-09 LIKELY fix: 03-17 swapped — A Rana (female receiver) checks
  // the slip/cartons on screen; B Ali (male driver). Video unchanged.
  "03-17": { A: "female", B: "male" },
};
let liveVideo = null;
if (liveSegments[livePageId]) {
  liveVideo = document.createElement("video");
  liveVideo.muted = true;
  liveVideo.loop = true;
  liveVideo.playsInline = true;
  liveVideo.preload = "auto";
  liveVideo.className = "live-video";
  liveVideo.setAttribute("aria-label", "Characters from this dialogue");
  liveVideo.style.cssText = "width:100%;max-width:640px;display:block;margin:0 auto 16px;border-radius:12px;";
  try {
    liveVideo.src = new URL(`${livePageId}.mp4`, document.currentScript.src).href;
  } catch {
    liveVideo.src = `${livePageId}.mp4`;
  }
  const dialogueList = $("liveDialogue");
  if (dialogueList && dialogueList.parentNode) dialogueList.parentNode.insertBefore(liveVideo, dialogueList);
  else hero.prepend(liveVideo);
}
function liveSpeakerLetter(turn) {
  return String(turn.speaker || "").slice(-1);
}
function liveSegmentStart(turn) {
  const seg = liveSegments[livePageId];
  if (!seg) return 0;
  const letter = liveSpeakerLetter(turn);
  if (letter === "A") return seg[0];
  if (letter === "B") return seg[1];
  return seg[2] ?? seg[1];
}
function liveSeek(start) {
  if (!liveVideo) return;
  const apply = () => { try { liveVideo.currentTime = start; } catch {} };
  if (liveVideo.readyState >= 1) apply();
  else liveVideo.addEventListener("loadedmetadata", apply, { once: true });
}
function startLiveVideo(turn) {
  if (!liveVideo) return;
  const start = liveSegmentStart(turn);
  liveVideo.loop = start < 5;
  liveSeek(start);
  liveVideo.play().catch(() => {});
}
function pauseLiveVideo() {
  if (!liveVideo) return;
  liveVideo.pause();
}
function stopLiveVideo() {
  if (!liveVideo) return;
  liveVideo.pause();
  try { liveVideo.currentTime = 0; } catch {}
}
document.addEventListener("visibilitychange", () => { if (document.hidden) stopLiveVideo(); });
window.addEventListener("pagehide", () => stopLiveVideo());

const turns = Array.from($("liveDialogue").children, row => {
  const speakerLetter = String(row.dataset.speaker || "").slice(-1);
  const genderOverride = liveGenders[livePageId]?.[speakerLetter];
  return {
    row,
    button: row.querySelector(".turn-button"),
    english: row.querySelector(".english").textContent,
    speaker: row.dataset.speaker,
    voiceGender: genderOverride ?? row.dataset.voiceGender,
    sentenceId: row.id,
  };
});
const modeButtons = { listen: $("all"), single: $("single"), full: $("full") };
const indices = turns.map((_, index) => index);
const singleScores = turns.map(() => null);
const fullScores = turns.map(() => null);
const bundledAudio = hero.dataset.bundledAudio === "true";
const audio = bundledAudio ? new Audio() : null;
const selectedVoiceIDs = new Map();
const synthesis = window.speechSynthesis;
const speechReady = import(new URL('../speech/recognition.js', document.currentScript.src))
  .then(module => module.Recognition, () => window.SpeechRecognition || window.webkitSpeechRecognition);

let mode = "listen";
let selected = 0;
let cursor = null;
let task = null;

function status(english = "", arabic = "") {
  $("status-en").textContent = english;
  $("status-ar").textContent = arabic;
}

function nextFullTurn() {
  return fullScores.findIndex(score => score === null);
}

function activeTurn() {
  if (cursor !== null) return cursor;
  if (mode === "single") return selected;
  if (mode === "full") return nextFullTurn();
  return -1;
}

function showActiveTurn() {
  turns[activeTurn()]?.row.scrollIntoView({ block: "nearest" });
}

function addArabic(parent, english, arabic) {
  parent.append(document.createTextNode(english + " | "));
  const translated = document.createElement("span");
  translated.lang = "ar";
  translated.dir = "rtl";
  translated.textContent = arabic;
  parent.append(translated);
}

function scoreExplanation(edit) {
  switch (edit.kind) {
    case "missing": return ["Missing", "كلمة ناقصة", edit.expected];
    case "extra": return ["Extra", "كلمة زائدة", edit.actual];
    case "substitution": return ["Different", "كلمة مختلفة", `${edit.expected} → ${edit.actual}`];
    default: return null;
  }
}

function renderFeedback() {
  const fullDone = mode === "full" && nextFullTurn() === -1;
  const singleDone = mode === "single" && singleScores[selected] !== null;
  const feedback = $("feedback");
  $("finalResults").hidden = !!task || !(fullDone || singleDone);
  if ($("finalResults").hidden) {
    feedback.replaceChildren();
    return;
  }

  const scoreIndices = fullDone ? indices : [selected];
  const scores = fullDone ? fullScores : singleScores;
  feedback.replaceChildren();
  for (const index of scoreIndices) {
    const item = document.createElement("li");
    item.value = index + 1;
    const line = document.createElement("strong");
    const result = scores[index];
    line.textContent = `${turns[index].english} — ${result.score}%`;
    const recognised = document.createElement("p");
    recognised.className = "recognised";
    addArabic(recognised, "Recognised words", "الكلمات التي تعرّف عليها المتصفح");
    recognised.append(document.createTextNode(` · ${result.actual}`));
    item.append(line, recognised);
    for (const edit of result.edits) {
      const explanation = scoreExplanation(edit);
      if (!explanation) continue;
      const editLine = document.createElement("p");
      editLine.className = "edits";
      addArabic(editLine, explanation[0], explanation[1]);
      editLine.append(document.createTextNode(` · ${explanation[2]}`));
      item.append(editLine);
    }
    feedback.append(item);
  }
  $("overall-result").hidden = !fullDone;
  if (fullDone) {
    const average = Math.round(scores.reduce((sum, result) => sum + result.score, 0) / scores.length);
    $("overall").textContent = `${average}%`;
  }
}

function render() {
  const active = activeTurn();
  for (const [index, turn] of turns.entries()) {
    turn.row.classList.toggle("active", index === active);
    turn.button.hidden = mode !== "single";
    turn.button.disabled = !!task;
    turn.button.setAttribute("aria-pressed", String(index === selected));
    if (index === active) turn.row.setAttribute("aria-current", "true");
    else turn.row.removeAttribute("aria-current");
  }
  for (const [key, button] of Object.entries(modeButtons)) {
    button.setAttribute("aria-pressed", String(mode === key));
  }
  $("count").textContent = active >= 0 ? `${active + 1} / ${turns.length}` : "";
  for (const id of ["listen", "record", "reset"]) {
    $(id).hidden = mode === "listen";
    $(id).disabled = !!task;
  }
  $("end").disabled = !task;
  $("accent").disabled = !!task;
  $("speed").disabled = !!task;
  renderFeedback();
}

function finish(current) {
  if (task !== current) return false;
  task = null;
  cursor = null;
  stopLiveVideo();
  render();
  return true;
}

function stop() {
  if (!task) { stopLiveVideo(); return; }
  const previous = task;
  task = null;
  cursor = null;
  previous.cancel();
  stopLiveVideo();
  render();
  status("Stopped.", "تم الإيقاف.");
}

function availableVoices(accent) {
  return synthesis.getVoices().filter(voice => (
    voice.lang.replace("_", "-").toLowerCase() === accent.toLowerCase()
    && !/child|kid|junior|baby|whisper/i.test(voice.name)
  )).sort((left, right) => left.name.localeCompare(right.name));
}

function assignVoices(accent) {
  const voices = availableVoices(accent);
  const assignments = new Map();
  const speakers = [...new Map(turns.map(turn => [turn.speaker, turn])).values()];
  for (const speaker of speakers) {
    const key = `${accent}/${speaker.speaker}`;
    const unused = voices.filter(voice => ![...assignments.values()].includes(voice));
    const saved = unused.find(voice => voice.voiceURI === selectedVoiceIDs.get(key));
    const pattern = speaker.voiceGender === "female"
      ? /female|samantha|susan|hazel|victoria|zira|serena|kate|emily/i
      : /\bmale\b|daniel|alex|fred|tom|david|george|oliver|aaron/i;
    const choice = saved ?? unused.find(voice => pattern.test(voice.name)) ?? unused[0] ?? voices[0];
    if (choice) {
      selectedVoiceIDs.set(key, choice.voiceURI);
      assignments.set(speaker.speaker, choice);
    }
  }
  return assignments;
}

function showPlaybackFailure(current) {
  if (finish(current)) {
    status(
      "Playback is unavailable for this accent. Try the other accent or reopen the page.",
      "التشغيل غير متاح لهذه اللهجة. جرّب اللهجة الأخرى أو أعد فتح الصفحة."
    );
  }
}

function playInBrowser(current, turn, next) {
  if (!synthesis || !window.SpeechSynthesisUtterance) {
    showPlaybackFailure(current);
    startLiveVideo(turn);
    return;
  }
  current.voices ??= assignVoices(current.accent);
  const voice = current.voices.get(turn.speaker);
  if (!voice) {
    showPlaybackFailure(current);
    startLiveVideo(turn);
    return;
  }
  const utterance = new SpeechSynthesisUtterance(turn.english);
  current.utterance = utterance;
  utterance.voice = voice;
  utterance.lang = current.accent;
  utterance.rate = current.speed;
  utterance.onstart = () => startLiveVideo(turn);
  utterance.onend = () => { pauseLiveVideo(); next(); };
  utterance.onerror = () => showPlaybackFailure(current);
  try {
    synthesis.speak(utterance);
  } catch {
    showPlaybackFailure(current);
    startLiveVideo(turn);
  }
}

function play(sequence) {
  stop();
  const current = {
    accent: $("accent").value,
    speed: Number($("speed").value),
    cancel() {
      if (audio) {
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
      }
      synthesis?.cancel();
    },
  };
  task = current;
  status("Playing…", "جارٍ التشغيل…");

  function step(position) {
    if (task !== current) return;
    if (position === sequence.length) {
      finish(current);
      status("Playback complete.", "انتهى التشغيل.");
      return;
    }

    cursor = sequence[position];
    const turn = turns[cursor];
    render();
    showActiveTurn();
    const next = () => { pauseLiveVideo(); step(position + 1); };
    if (!audio) {
      playInBrowser(current, turn, next);
      return;
    }

    let settled = false;
    const fallback = () => {
      if (settled || task !== current) return;
      settled = true;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      playInBrowser(current, turn, next);
    };
    audio.onplaying = () => startLiveVideo(turn);
    audio.onended = () => {
      if (settled || task !== current) return;
      settled = true;
      pauseLiveVideo();
      next();
    };
    audio.onerror = fallback;
    audio.src = `audio/${current.accent}/${turn.sentenceId}.mp3`;
    audio.playbackRate = current.speed;
    audio.preservesPitch = true;
    audio.play().catch(fallback);
  }

  step(0);
}

function choose(nextMode) {
  stop();
  mode = nextMode;
  render();
  if (mode === "listen") {
    play(indices);
  } else if (mode === "single") {
    status("Select a sentence to listen or practise.", "اختر جملة للاستماع إليها أو التدرّب عليها.");
  } else {
    status(
      "Practise both speakers in order. Pause briefly after each sentence.",
      "تدرّب على جمل المتحدثين بالترتيب، وتوقّف قليلًا بعد كل جملة."
    );
  }
}

function recognitionError(reason) {
  const messages = {
    "unsupported": [
      "Speech check is unavailable in this browser. Try opening the page in Chrome or Edge.",
      "اختبار النطق غير متاح في هذا المتصفح. جرّب فتح الصفحة في كروم أو إيدج.",
    ],
    "local-unavailable": [
      "Speech recognition could not start on this device. Check your connection and try again.",
      "تعذّر بدء التعرّف على الكلام على هذا الجهاز. تحقّق من الاتصال وحاول مرة أخرى.",
    ],
    "not-allowed": [
      "Allow microphone access to try again.",
      "اسمح باستخدام الميكروفون ثم حاول مرة أخرى.",
    ],
    "service-not-allowed": [
      "This browser blocked speech recognition.",
      "حظر هذا المتصفح خدمة التعرّف على الكلام.",
    ],
    "audio-capture": [
      "The microphone is unavailable. Check that it is connected.",
      "الميكروفون غير متاح. تأكّد من توصيله.",
    ],
    "network": [
      "The speech recognition service could not connect. Try again.",
      "تعذّر الاتصال بخدمة التعرّف على الكلام. حاول مرة أخرى.",
    ],
    "no-speech": [
      "No speech was recognised. Try again.",
      "لم يتعرّف المتصفح على أي كلام. حاول مرة أخرى.",
    ],
    "language-not-supported": [
      "The browser does not support recognition for this accent.",
      "لا يدعم المتصفح التعرّف على الكلام بهذه اللهجة.",
    ],
  };
  status(...(messages[reason] ?? [
    "Speech recognition stopped. Try again.",
    "توقّف التعرّف على الكلام. حاول مرة أخرى.",
  ]));
}

async function checkSpeech() {
  if (task || mode === "listen") return;

  const full = mode === "full";
  const scores = full ? fullScores : singleScores;
  if (full && nextFullTurn() === -1) scores.fill(null);
  let index = full ? nextFullTurn() : selected;
  if (!full) scores[index] = null;

  let recogniser;
  let consumed = 0;
  const current = {
    cancel() {
      try { recogniser?.abort(); } catch {}
    },
  };
  task = current;
  cursor = index;
  render();
  showActiveTurn();
  status("Starting the microphone…", "جارٍ تشغيل الميكروفون…");

  try {
    const Recognition = await speechReady;
    if (task !== current) return;
    if (!Recognition) {
      finish(current);
      recognitionError("unsupported");
      return;
    }
    recogniser = new Recognition();
    recogniser.onlocalstart = () => status(
      "Loading speech recognition on this device. First use can take a moment…",
      "جارٍ تحميل التعرّف على الكلام على هذا الجهاز. قد يستغرق الاستخدام الأول بعض الوقت…"
    );
    recogniser.lang = $("accent").value;
    recogniser.continuous = full;
    recogniser.interimResults = false;
    recogniser.maxAlternatives = 1;
    const pauseEnglish = full
      ? "Say the highlighted sentence, then pause briefly."
      : "Say the highlighted sentence.";
    const pauseArabic = full
      ? "انطق الجملة المظلّلة، ثم توقّف قليلًا."
      : "انطق الجملة المظلّلة.";
    recogniser.onstart = () => {
      if (task === current) status(pauseEnglish, pauseArabic);
    };
    recogniser.onresult = event => {
      if (task !== current) return;
      for (let position = Math.max(consumed, event.resultIndex); position < event.results.length; position++) {
        const segment = event.results[position];
        if (!segment.isFinal) break;
        consumed = position + 1;
        const result = assess(turns[index].english, segment[0]?.transcript ?? "");
        if (!result) {
          status("No words were recognised. Say the same sentence again.", "لم يتعرّف المتصفح على كلمات. أعد نطق الجملة نفسها.");
          continue;
        }

        scores[index] = result;
        index = full ? nextFullTurn() : -1;
        if (index === -1) {
          finish(current);
          try { recogniser.stop(); } catch {}
          if (full) status("Full dialogue assessed.", "اكتمل تقييم الحوار.");
          else status(`Sentence score ${result.score}%.`, `درجة الجملة ${result.score}٪.`);
          return;
        }
        cursor = index;
        render();
        showActiveTurn();
        status(pauseEnglish, pauseArabic);
      }
    };
    recogniser.onerror = event => {
      if (finish(current)) recognitionError(event.error);
    };
    recogniser.onend = () => {
      if (!finish(current)) return;
      if (full) {
        status(
          "Microphone session ended. Press Speech check to continue.",
          "انتهت جلسة الميكروفون. اضغط على «اختبر نطقك» للمتابعة."
        );
      } else {
        status("No speech was recognised. Try again.", "لم يتعرّف المتصفح على أي كلام. حاول مرة أخرى.");
      }
    };
    recogniser.start();
  } catch (error) {
    if (finish(current)) recognitionError(error.name === "NotAllowedError" ? "not-allowed" : "");
  }
}

for (const [index, turn] of turns.entries()) {
  turn.button.addEventListener("click", () => {
    selected = index;
    render();
    status();
  });
}
for (const [key, button] of Object.entries(modeButtons)) {
  button.addEventListener("click", () => choose(key));
}
$("listen").addEventListener("click", () => play(mode === "full" ? indices : [selected]));
$("record").addEventListener("click", checkSpeech);
$("end").addEventListener("click", stop);
$("reset").addEventListener("click", () => {
  if (mode === "full") fullScores.fill(null);
  if (mode === "single") singleScores[selected] = null;
  render();
  status("Scores reset.", "أُعيد ضبط النتائج.");
});
window.addEventListener("pagehide", stop);

render();

/* =====================================================================
   KALIMA — Part 03 (Work and Study): enhanced companion pages
   Built by build_practice.py from the LIVE part03/practice.js, copied
   byte-for-byte, plus this appended IIFE. The live base is untouched,
   so Listen, the bundled audio, the video, and the base speech check
   keep working exactly as before.
   The IIFE adds:
   (a0) the enhanced lines: one upgraded line per dialogue, and the two
        new lines (S05/S06) appended to each main dialogue (the HTML
        pages still carry the original 4-line dialogues);
   (a) a transliteration line under every English dialogue line;
   (b) a "Try the situation" section (Q1 MCQ + NEW Q3 MCQ — chapter-
        specific, from the book) on every page;
   (c) a "Make it your own" section (the book's Question 2) with a
        rule-based check, corrections, a score, and Try again;
   (d) whole-dialogue recording (recordAllBtn in the controls row and
        recordAllBtn2 above the dialogue) plus per-line red buttons.
   The active-line highlight (recording-current) uses the same amber
   glow as part03/player.css (.dialogue-line.active):
   background #ffd34d, gold #c79242, deep-gold left bar #b97f1f.
   Names are namespaced with kx- / KX_ / kx to avoid collisions.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------------- data (injected by the build script) ---------------- */
  var KX_TRANSLIT = {"03-01": ["كود يو تِل مي أباوت يور ريسَنت إكسبِريَنس؟", "آي كووردَنايتِد أ سمول تيم أند كِبت تراك أُف آوِر براجرِس.", "وات وود يو لايك تو إمبروف؟", "آي أم ليرننج تو أسك فور هِلب إيرليِر.", "آيف أولسو هِلبت تراين تو نو ستارتِرز إن ماي لاست رول.", "ذات ساوندز برامَسنج. وييل بي إن تَتش إيرلي نِكست ويك."], "03-02": ["هاو آر يو جِتنج آن وِذ يور نو جوب؟", "آي أم ستِل فايندنج ماي فيت.", "هوز ووكنج يو ثرو ذَ هاندوفِر براسِس؟", "ماي سوبِرفايزِر إز تايكنج مي ثرو إت توداي.", "كود يو أولسو شو مي وير ذَ سايفتي نوتَسَز آر كِبت؟", "أُف كورس ذير آن ذَ بورد باي ذَ ستاف روم دور."], "03-03": ["كود يو جِف أس أ كوِك أبدايت؟", "ذَ درافت إز رِدي، بَت تو فِجيِرز ستِل نيد تشِكنج.", "كان وي ستِل ميت فرايديز دِدلاين؟", "أونلي إف وي أجري آن وات تو بوت آن ذَ باك بيرنِر.", "لِتس بوت ذَ رِفايزد دايتس إن رايتنج سو إفريوَن إز كلِر.", "جود آيديَ آيل سِند أ شورت سَمِري آفتِر ذِس ميتنج."], "03-04": ["وي هاف هِت أ بِت أُف أ سناج وِذ ذَ دِلِفِري.", "واتس ذَ ماين ستِكنج بوينت؟", "ذَ رِفايزد دايت وود ليف أس تو لِتَل تايم.", "لِتس فايند سَم كامَن جراوند بِفور وي رِبلاي.", "كود وي أسك ذَ سَبلايِر تو سبلِت ذَ دِلِفِري إنتو تو بارتس؟", "ذاتس ورث تراينج آيل درافت أ رِبلاي ذِس آفتِرنون."], "03-05": ["آي أم آفتِر أ سبَسِفِك تايب أُف دراينبايب.", "دو يو هاف ذَ رِفِرَنس فرَم ذَ درونج؟", "يِس، بَت آيد لايك ذَ سوبِرفايزِر تو ساين أوف آن إت فيرست.", "لِتس تشِك ذَ لايتَست ريفِجَن بِفور وي أوردِر.", "ذَ درونج أولسو لِستس أ دِفِرَنت سايز فور ذَ سايم بايب.", "ذِن وييد بِتِر دَبَل تشِك إت بِفور وي بلايس ذَ أوردِر."], "03-06": ["آي نوتَست أ دامَجد باريِر نِر ذَ إنترَنس.", "هاف يو فلاجد إت وِذ ذَ سوبِرفايزِر؟", "يِس، أند آي أم رايتنج داون وات آي أبزيرفد.", "بليز إنكلود ذَ تايم أند ذَ إجزاكت لوكايشَن.", "آيل أولسو نوت ذَ تايم آي فيرست سو ذَ دامَج.", "جود ذات وِل هِلب ذَ إنسبِكتِر فالو أب."], "03-07": ["هاز ذَ شِبمَنت أرايفد أت ذَ إنباوند داك؟", "أونلي بارت أُف إت وَن باكس هاز تيرند أب وِذ نو لايبَل.", "كود يو تشِك ذَ دِلِفِري رِفِرَنس؟", "آي وِل كَمبِر إت وِذ ذَ أوردِر أند كول يو باك.", "وَن كارتَن إز أولسو دِنتِد، سو آيل سِت إت أسايد فور ناو.", "ثانكس آيل تشايس أب ذَ سَبلايِر أند أبدايت ذَ رَكورد."], "03-08": ["هاو إز ماي دوتِر جِتنج آن إن كلاس؟", "شي أندِرستاندز ذَ تاسكس، بَت شي رِرلي سبيكس أب إن كلاس.", "وات كود وي براكتِس تَجِذِر أت هوم؟", "أ شورت كانفِرسايشَن أباوت هير ريدنج وود هِلب.", "كود وي تراي أ شورت ريدنج تاسك تَجِذِر إيتش إيڤنينج؟", "يِس إيفِن تِن مِنَتس أ داي وِل مايك أ ريل دِفِرَنس."], "03-09": ["وِتش إجزام دِد يو سِت يِستِرداي؟", "آي سات ذَ ستَتِستِكس إجزام، أند ناو آيف جات ماي بايبِر تو فِنِش.", "هاف يو تشِكت ذَ سَبمِشَن رِكوايرمَنتس؟", "يِس، بَت آي ستِل نيد تو تشِك تو رِفِرَنسِز.", "آيل أولسو دَبَل تشِك ذَ وورد كاونت بِفور آي هاند إت إن.", "جود بلان أند كيب أ كابي أُف إفريثينج يو سَبمِت."], "03-10": ["آي وانت تو برَش أب آن ماي نجلِش بِفور ذَ كورس.", "وِتش سِتشوايشَنز دو يو فايند موست دِفَكَلت؟", "آي كان فالو أ لِسَن، بَت آي كلام أب وِن آي هاف تو سبيك.", "لِتس براكتِس وَن شورت إكستشاينج أت أ تايم.", "كود وي أولسو براكتِس ذَ كوِستشَنز آي مايت بي أسكت؟", "أُف كورس وييل جو ثرو أ فيو تِبَكَل وَنز تَجِذِر."], "03-11": ["كود يو تِل مي وات هابَنز آفتِر ذِس إنتِرفيو؟", "وييل راب أب ذَ إنتِرفيوز آن ثيرزدي أند رَن رِفِرَنس تشِكس نِكست ويك.", "إز إت أول رايت تو بوت داون أ فورمِر تيم لِد أز أ رِفِري؟", "يِس، أز لونج أز ذاي كان سبيك أباوت يور ريسَنت وورك.", "آيل أسك فور ذِر بِرمِشَن أند إيميل يو ذِر كانتاكت دِتايلز.", "ثانكس، أ نايم أند أ وورك إيميل أدرِس وِل بي إنَف."], "03-12": ["هو شود آي سبيك تو أباوت سوابنج ماي ساتِردي شِفت؟", "أسك مي فيرست، أند آي كان تشِك هوز أفايلَبَل آن ذَ راستِر.", "سَموَن سِد يو هاد تو سَك أب تو ذَ مانَجِر تو جِت ذَ شِفتس يو وانت.", "يو جاست نيد سَموَن تو أجري تو ذَ سواب بِفور يو بوت ذَ رِكوِست إن.", "وود يو مايند شونج مي وير تو بوت إن ذَ رِكوِست؟", "شور، لِتس بول أب ذَ راستِر تَجِذِر."], "03-13": ["كان وي جو لايف وِذ ذَ نو بوكنج سِستَم آن مَندي؟", "سوِتشنج إفريوَن أوفِر أت وَنس كود كاز آبِرايشَنَل دِسرَبشَن.", "كود وي فايز إت إن، ستارتنج وِذ ذَ رِسِبشَن تيم؟", "ذات وود باي أس تايم تو سورت اوت إني برابلَمز بِفور ذَ أذِر تيمز سوِتش أوفِر.", "آيل سِند ذَ رِفايزد رولاوت بلان تو ذَ تيم فور ريفيو.", "جرايت، آيل كَنفيرم ذَ ترايننج دايتس باي فرايدي."], "03-14": ["آي ثنك وي شود بوش ذَ ريليس باك باي أ ويك.", "وِذ أول دو رِسبِكت، آي دونت ثنك موفنج ذَ دايت سالفز ذَ برابلَم.", "وات وود يو سَجِست إنستِد؟", "لِتس سكايل باك ذَ فيرست ريليس أند إنكلود أونلي ذَ إسِنشَل فيتشِرز.", "آي كان لايف وِذ ذات إف وي إكسبلاين ذَ تشاينج تو ذَ كلايَنت توداي.", "آيل درافت ذَ إيميل أند سِند إت تو يو بِفور إت جوز اوت."], "03-15": ["ذَ أوبَننج آن ذِس درونج دَزِنت ماتش ذَ أوبَننج لِستَد إن ذَ دور سكِجول.", "إز ذِس ذَ كيرَنت درونج أور أ سوبِرسيدِد كابي؟", "إتس ذَ كيرَنت ريفِجَن إن ذَ براجِكت فولدِر.", "لِتس رايز أ رِكوِست فور إنفِرمايشَن أند سِند بوث رِفِرَنسِز تو ذَ دِزاينِر.", "آيل سيركَل ذَ دِفِرَنس آن أ كابي سو إتس إيزي تو سبات.", "آيل لِت ذَ سوبِرفايزِر نو وير وايتنج فور كلِرَفَكايشَن."], "03-16": ["كان وي كلوز اوت ذَ إنسبِكشَن فايندنج أباوت ذَ مِسنج لايبَل؟", "آيف أتاتشت أ فوتو أند أبدايتِد ذَ رَكورد وِذ ذَ دايت.", "هو نيدز تو ساين أوف آن ذَ كِرِكتِف أكشَن؟", "ذَ كوالَتي لِد ستِل نيدز تو ريفيو ذَ إفَدَنس.", "آيل سِند ذَ رَكورد ثرو تو هير ذِس آفتِرنون.", "بليز كابي مي إن آن ذَ إيميل سو آي كان فالو أب تومورو."], "03-17": ["ذَ باكنج سلِب لِستس توِلف كارتَنز، بَت آي كان أونلي سي تِن.", "لِت مي رنج دِسباتش تو سي وِذِر ذَ أذِر تو آر آن أ سِبِرايت ترَك.", "كود يو نوت ذَ دِسكرِبَنسي آن ذَ دِلِفِري رَكورد؟", "يِس، آيل إنتِر ذَ كوانتَتي يو أكتشوَلي رَسيفد.", "كود يو سِند مي أ كابي باي إيميل وَنس يوف هاد أ وورد وِذ دِسباتش؟", "أُف كورس، أند آيل أسك ذِم تو كَنفيرم وِن ذَ أذِر تو وِل أرايف."], "03-18": ["كود يو ووك مي ثرو ذَ ماركنج جايد؟", "وييل لوك أت ذَ آرجيَمَنت، ذَ إفَدَنس أند هاو كلِرلي ذَ آيديَز آر أورجانايزد.", "دَز شي نيد تو هاند إن أن آوتلاين بِفور ذَ فول أساينمَنت؟", "أن آوتلاين إز آبشَنَل، بَت شي كان سِند مي وَن فور فيدباك باي فرايدي.", "واتس وَن كوِستشَن آي كان أسك هير أباوت هير درافت أت هوم؟", "أسك هير وِتش بيس أُف إفَدَنس سَبورتس هير ماين بوينت بِست."], "03-19": ["آيف درافتِد ماي إنتِرفيو كوِستشَنز، بَت آيم نات شور وِذِر ذايل جِف مي يوسفَل أنسِرز.", "كود يو رَن أ سمول بايلَت بِفور يو بِجِن ذَ ماين ستَدي؟", "آيد لايك تو كَنفير وِذ ماي سوبِرفايزِر أباوت ذَ رايت واي تو سِت ذات أب.", "برنج ذَ كوِستشَنز أند إكسبلاين وات إيتش وَن إز مِنت تو فايند اوت.", "شود آي إنكلود ذَ بايلَت إن ماي ريسيرتش برَبوزَل؟", "يِس، بريفلي إكسبلاين وات يوول تِست أند هاو يوول يوس وات يو ليرن."], "03-20": ["آيد لايك تو جِت بِتِر أت برِزِنتنج آوِر فايندنز تو كلايَنتس.", "هاو أباوت سِتنج أ دِفِلَبمَنت جول فور ذَ نِكست كوورتِر؟", "آي كود بيف أب ماي نِكست برِزَنتايشَن وِذ أنَذِر إجزامبَل.", "لِتس دو أ دراي رَن تَجِذِر بِفور ذَ كلايَنت ميتنج.", "كود يو جِف مي سَم بوينتِرز آن هاو آي هاندَل كوِستشَنز؟", "أُف كورس، أند وييل ريفيو يور براجرِس أت آوِر نِكست تشِك إن."]};
  var KX_TRY = {"03-01": {"q1": "Choose the right reply", "q1ar": "تريد معرفة طبيعة العمل اليومية أي سؤال يناسب؟", "opts": ["Could you describe a typical day in this role?", "Could you cancel my application?", "Have you lost my address?"], "correct": 0, "q3": "The interviewer asks about experience. What does the applicant say?", "q3ar": "يسأل المحاوِر عن الخبرة. ماذا يقول المتقدّم؟", "q3opts": ["I have never worked before.", "I coordinated a small team and kept track of our progress.", "I lost my address yesterday."], "q3correct": 1, "miyo": "اكتب جملتين عن خبرة لديك ومهارة تعمل على تحسينها."}, "03-02": {"q1": "Choose the right reply", "q1ar": "لم يتضح لك موعد الحضور غدًا ماذا تقول؟", "opts": ["I finished everything last year.", "Could you confirm when my shift starts?", "This interview is over."], "correct": 1, "q3": "A new colleague wants to know who explains the handover. What does he ask?", "q3ar": "يريد زميل جديد أن يعرف من يشرح له تسليم العمل. ماذا يسأل؟", "q3opts": ["Where is the interview?", "Can I cancel my shift?", "Who’s walking you through the handover process?"], "q3correct": 2, "miyo": "اطلب توضيح مسؤولية واحدة في مناوبتك الأولى."}, "03-03": {"q1": "Choose the right reply", "q1ar": "الموعد المتفق عليه غير قابل للتحقيق بالموارد الحالية أي جملة توضّح المشكلة؟", "opts": ["The office is on the left.", "I never read meeting notes.", "This deadline is no longer realistic."], "correct": 2, "q3": "The deadline is difficult. What do the team agree to do?", "q3ar": "الموعد النهائي صعب. ماذا يتفق الفريق على فعله؟", "q3opts": ["Agree on what to put on the back burner.", "Ignore the deadline completely.", "Cancel the meeting."], "q3correct": 0, "miyo": "اكتب تحديثًا قصيرًا يذكر ما اكتمل وما ينتظر المراجعة."}, "03-04": {"q1": "Choose the right reply", "q1ar": "تريد اقتراح حل وسط في التوريد ماذا تقول؟", "opts": ["Would a smaller first delivery be possible?", "Your desk is near the window.", "I have no questions about the exam."], "correct": 0, "q3": "What does the colleague suggest before replying to the supplier?", "q3ar": "ماذا يقترح الزميل قبل الرد على المورّد؟", "q3opts": ["Reply at once without thinking.", "Find some common ground first.", "Ask for a bigger discount."], "q3correct": 1, "miyo": "اقترح بديلًا يخفّف أثر تأخير دون أن تضمن نتيجة غير مؤكدة."}, "03-05": {"q1": "Choose the right reply", "q1ar": "تريد التأكّد من النسخة المعتمدة قبل طلب المواد ماذا تقول؟", "opts": ["I passed my exam yesterday.", "Which drawing revision are we working from?", "The interview starts at noon."], "correct": 1, "q3": "What does the coordinator want the supervisor to do?", "q3ar": "ماذا يريد المنسّق من المشرف أن يفعل؟", "q3opts": ["Order the pipes at once.", "Change the drawing.", "Sign off on the reference first."], "q3correct": 2, "miyo": "اكتب طلبًا لتأكيد مرجع مادة قبل إصدار الطلب."}, "03-06": {"q1": "Choose the right reply", "q1ar": "لم تشاهد بداية الواقعة أي عبارة تنقل حدود معلوماتك بدقة؟", "opts": ["It definitely started with the machine.", "Nothing can ever go wrong here.", "I did not see how the incident started."], "correct": 2, "q3": "What does the supervisor ask the worker to include in the report?", "q3ar": "ماذا يطلب المشرف من العامل أن يضمّنه في التقرير؟", "q3opts": ["The time and the exact location.", "A guess about the cause.", "The names of all visitors."], "q3correct": 0, "miyo": "اكتب بلاغًا قصيرًا يذكر ملاحظة ومكانها دون تخمين سببها."}, "03-07": {"q1": "Choose the right reply", "q1ar": "وصلت كمية أقل من المطلوبة ما العبارة المناسبة؟", "opts": ["The quantity received is lower than the quantity ordered.", "My essay is almost finished.", "Please tell me about your strengths."], "correct": 0, "q3": "What does the warehouse colleague promise to do?", "q3ar": "ماذا يعد زميل المستودع بفعله؟", "q3opts": ["Send the shipment back.", "Compare the reference with the order and call back.", "Close the dock for the day."], "q3correct": 1, "miyo": "اطلب موعدًا محدّثًا لشحنة واذكر مرجعها بصورة عامة."}, "03-08": {"q1": "Choose the right reply", "q1ar": "تريد مناقشة تقدّم ابنك في وقت مناسب ماذا تقول؟", "opts": ["The shipment has no label.", "Could we arrange a time to discuss his progress?", "The drawing needs a revision."], "correct": 1, "q3": "What does the teacher suggest for practice at home?", "q3ar": "ماذا تقترح المعلمة للتدريب في المنزل؟", "q3opts": ["A long essay every night.", "No homework at all.", "A short conversation about her reading."], "q3correct": 2, "miyo": "اكتب سؤالًا لمعلّم عن طريقة دعم التعلّم في المنزل."}, "03-09": {"q1": "Choose the right reply", "q1ar": "تريد تحديد المطلوب في تكليف جامعي أي سؤال مناسب؟", "opts": ["What time does your shift end?", "Where is the outbound dock?", "Could you clarify what the assignment requires?"], "correct": 2, "q3": "What does the student still need to do?", "q3ar": "ما الذي ما زال على الطالب فعله؟", "q3opts": ["Check two references.", "Cancel the exam.", "Change university."], "q3correct": 0, "miyo": "اكتب طلبًا لتوضيح ملاحظة على بحثك."}, "03-10": {"q1": "Choose the right reply", "q1ar": "تعرف لغة لكنك لم تستخدمها منذ مدة وتريد مراجعتها ماذا تقول؟", "opts": ["I want to brush up on my English.", "I want to cancel the delivery.", "I want to change my shift."], "correct": 0, "q3": "How does the tutor suggest they practise?", "q3ar": "كيف يقترح المشرف أن يتدربوا؟", "q3opts": ["A long test every day.", "One short exchange at a time.", "Only grammar rules."], "q3correct": 1, "miyo": "اطلب تصحيحًا يركّز على جانب واحد من لغتك."}};
  var KX_NEW_LINES = {"03-01": [{"spk": "A", "en": "I’ve also helped train two new starters in my last role.", "ar": "كما ساعدت في تدريب موظفين جديدين في وظيفتي الأخيرة."}, {"spk": "B", "en": "That sounds promising. We’ll be in touch early next week.", "ar": "هذا يبدو واعدًا. سنعاود التواصل معك في بداية الأسبوع المقبل."}], "03-02": [{"spk": "A", "en": "Could you also show me where the safety notices are kept?", "ar": "هل يمكنك أيضًا أن تريني أين تُحفظ إشعارات السلامة؟"}, {"spk": "B", "en": "Of course — they’re on the board by the staff room door.", "ar": "بالطبع، إنها على اللوحة بجانب باب غرفة الموظفين."}], "03-03": [{"spk": "A", "en": "Let’s put the revised dates in writing so everyone is clear.", "ar": "لنوثّق المواعيد المعدّلة كتابةً حتى يعرف الجميع ما هو مطلوب."}, {"spk": "B", "en": "Good idea — I’ll send a short summary after this meeting.", "ar": "فكرة جيدة، سأرسل ملخصًا قصيرًا بعد هذا الاجتماع."}], "03-04": [{"spk": "A", "en": "Could we ask the supplier to split the delivery into two parts?", "ar": "هل يمكننا أن نطلب من المورّد تقسيم التسليم إلى دفعتين؟"}, {"spk": "B", "en": "That’s worth trying — I’ll draft a reply this afternoon.", "ar": "هذا يستحق المحاولة، سأكتب مسوّدة الرد بعد ظهر اليوم."}], "03-05": [{"spk": "A", "en": "The drawing also lists a different size for the same pipe.", "ar": "كما يذكر الرسم مقاسًا مختلفًا لنفس الأنبوب."}, {"spk": "B", "en": "Then we’d better double-check it before we place the order.", "ar": "إذن من الأفضل أن نتحقّق منه مرتين قبل إصدار الطلب."}], "03-06": [{"spk": "A", "en": "I’ll also note the time I first saw the damage.", "ar": "سأدوّن أيضًا الوقت الذي رأيت فيه التلف لأول مرة."}, {"spk": "B", "en": "Good — that will help the inspector follow up.", "ar": "جيد، فهذا سيساعد المفتّش على المتابعة."}], "03-07": [{"spk": "A", "en": "One carton is also dented, so I’ll set it aside for now.", "ar": "كما أن أحد الصناديق مثني، لذا سأضعه جانبًا في الوقت الحالي."}, {"spk": "B", "en": "Thanks — I’ll chase up the supplier and update the record.", "ar": "شكرًا، سأتابع الأمر مع المورّد وأحدّث السجلّ."}], "03-08": [{"spk": "A", "en": "Could we try a short reading task together each evening?", "ar": "هل يمكننا أن نجرّب مهمة قراءة قصيرة معًا كل مساء؟"}, {"spk": "B", "en": "Yes — even ten minutes a day will make a real difference.", "ar": "نعم، حتى عشر دقائق يوميًا ستحدث فرقًا حقيقيًا."}], "03-09": [{"spk": "A", "en": "I’ll also double-check the word count before I hand it in.", "ar": "سأتحقّق أيضًا من عدد الكلمات قبل تسليمه."}, {"spk": "B", "en": "Good plan — and keep a copy of everything you submit.", "ar": "خطة جيدة، واحتفظ بنسخة من كل ما تسلّمه."}], "03-10": [{"spk": "A", "en": "Could we also practise the questions I might be asked?", "ar": "هل يمكننا أيضًا التدرّب على الأسئلة التي قد تُطرح عليّ؟"}, {"spk": "B", "en": "Of course — we’ll go through a few typical ones together.", "ar": "بالطبع، سنمرّ على بعض الأسئلة المعتادة معًا."}]};
  var KX_UPGRADES = {"03-01": {"1": {"en": "I coordinated a small team and kept track of our progress.", "ar": "نسّقت عمل فريق صغير وتابعت تقدّمنا."}}, "03-11": {"1": {"en": "We’ll wrap up the interviews on Thursday and run reference checks next week.", "ar": "سننهي المقابلات يوم الخميس ونتواصل مع المراجع المهنية الأسبوع المقبل."}}, "03-02": {"2": {"en": "Who’s walking you through the handover process?", "ar": "من يشرح لك إجراءات تسليم العمل؟"}}, "03-12": {"3": {"en": "You just need someone to agree to the swap before you put the request in.", "ar": "تحتاج فقط إلى موافقة شخص على التبديل قبل أن تقدّم الطلب."}}, "03-03": {"3": {"en": "Only if we agree on what to put on the back burner.", "ar": "فقط إذا اتفقنا على ما سنؤجّله مؤقتًا."}}, "03-13": {"3": {"en": "That would buy us time to sort out any problems before the other teams switch over.", "ar": "سيتيح لنا ذلك وقتًا لحلّ أيّ مشكلات قبل انتقال الفِرَق الأخرى إلى النظام الجديد."}}, "03-04": {"1": {"en": "What’s the main sticking point?", "ar": "ما هي نقطة الخلاف الأساسية؟"}}, "03-14": {"4": {"en": "I can live with that if we explain the change to the client today.", "ar": "يمكنني قبول ذلك إذا شرحنا التغيير للعميل اليوم."}}, "03-05": {"2": {"en": "Yes, but I’d like the supervisor to sign off on it first.", "ar": "نعم، لكنني أريد أن يعتمده المشرف أولًا."}}, "03-15": {"4": {"en": "I’ll circle the difference on a copy so it’s easy to spot.", "ar": "سأضع دائرة حول موضع الاختلاف على نسخة ليسهل العثور عليه."}}, "03-06": {"1": {"en": "Have you flagged it with the supervisor?", "ar": "هل أبلغت المشرف بذلك؟"}}, "03-16": {"5": {"en": "Please copy me in on the email so I can follow up tomorrow.", "ar": "يرجى إرسال نسخة من الرسالة إليّ لأتمكّن من المتابعة غدًا."}}, "03-07": {"1": {"en": "Only part of it — one box has turned up with no label.", "ar": "وصل جزء منها فقط، وقد وصل أحد الصناديق بلا ملصق."}}, "03-17": {"4": {"en": "Could you send me a copy by email once you’ve had a word with dispatch?", "ar": "هل يمكنك إرسال نسخة إليّ بالبريد الإلكتروني بعد التحدّث إلى قسم الشحن؟"}}, "03-08": {"1": {"en": "She understands the tasks, but she rarely speaks up in class.", "ar": "هي تفهم المهام، لكنها نادرًا ما تتكلّم في الصف."}}, "03-09": {"1": {"en": "I sat the statistics exam, and now I’ve got my paper to finish.", "ar": "أدّيت امتحان الإحصاء، وعليّ الآن إنهاء بحثي."}}, "03-10": {"2": {"en": "I can follow a lesson, but I clam up when I have to speak.", "ar": "أستطيع متابعة الدرس، لكنني أصمت تمامًا عندما أتكلّم."}}, "03-20": {"4": {"en": "Could you give me some pointers on how I handle questions?", "ar": "هل يمكنكِ إعطائي بعض النصائح حول طريقة تعاملي مع الأسئلة؟"}}};
  var KX_GENDER = {"03-01": {"A": "male", "B": "female"}, "03-02": {"A": "male", "B": "female"}, "03-03": {"A": "male", "B": "female"}, "03-04": {"A": "female", "B": "male"}, "03-05": {"A": "female", "B": "male"}, "03-06": {"A": "male", "B": "male"}, "03-07": {"A": "male", "B": "male"}, "03-08": {"A": "male", "B": "female"}, "03-09": {"A": "female", "B": "male"}, "03-10": {"A": "male", "B": "female"}};
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* ---------------- tiny helpers ---------------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* ---------------- styles (namespaced kx-, no clash with player.css) --- */
  var css = [
    ".kx-translit{font-size:13px;color:#8a8f88;margin:2px 0 0;direction:rtl;text-align:right}",
    ".kx-record-banner{border:2px solid #c62828;border-radius:12px;padding:12px 14px;margin:0 0 14px;background:#fff5f5}",
    ".kx-record-banner .kx-banner-title{font-weight:800;color:#c62828;font-size:15px;margin:0 0 4px}",
    ".kx-record-banner .kx-banner-sub{font-size:13px;color:#667360;margin:0 0 10px}",
    ".kx-btn-record-whole{display:block;width:100%;border:2px solid #c62828;background:#c62828;color:#fff;border-radius:10px;padding:13px 16px;font-size:16.5px;font-weight:800;cursor:pointer}",
    ".kx-btn-record-whole.recording{animation:kxpulse 1s infinite}",
    ".kx-btn-record-whole-top{border:2px solid #c62828;background:#c62828;color:#fff;border-radius:8px;padding:9px 16px;font-size:14px;font-weight:700;cursor:pointer}",
    ".kx-btn-record-whole-top.recording{animation:kxpulse 1s infinite}",
    ".kx-btn-submit-rec{display:block;width:100%;margin-top:8px;border:1px solid #174e4a;background:#174e4a;color:#fff;border-radius:10px;padding:10px 14px;font-size:14.5px;font-weight:700;cursor:pointer}",
    "@keyframes kxpulse{0%,100%{opacity:1}50%{opacity:.55}}",
    ".kx-rec-indicator{display:none;align-items:center;gap:8px;color:#c62828;font-weight:700;font-size:14px;margin:10px 0 0}",
    ".kx-rec-indicator.on{display:flex}",
    ".kx-rec-dot{width:12px;height:12px;border-radius:50%;background:#c62828;animation:kxpulse 1s infinite;flex:none}",
    ".kx-line-actions{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}",
    ".kx-rec-btn{border:1px solid #c62828;background:#fff;color:#c62828;border-radius:16px;padding:4px 12px;font-size:12.5px;cursor:pointer}",
    ".kx-rec-btn.recording{background:#c62828;color:#fff;animation:kxpulse 1s infinite}",
    "li.dialogue-line.kx-rec-current{background:#ffd34d;border-color:#c79242;border-left-color:#b97f1f;box-shadow:0 0 0 2px #c79242,0 0 18px 4px rgba(247,183,49,.55);border-radius:8px}",
    ".kx-panel{background:#fff;border:1px solid #d8ddd5;border-radius:12px;padding:16px;margin:16px 0}",
    ".kx-panel h2{font-size:17px;margin:0 0 4px;color:#174e4a}",
    ".kx-panel h2 .ar{font-size:14px;color:#667360;font-weight:400}",
    ".kx-hint{font-size:13px;color:#667360;margin:0 0 12px}",
    ".kx-mcq{border:1px solid #d8ddd5;border-radius:10px;padding:12px;margin:12px 0;background:#fff}",
    ".kx-mcq p.kx-q{font-weight:700;margin:0 0 8px}",
    ".kx-mcq p.kx-qar{font-weight:400;color:#667360;font-size:13px;margin:0 0 8px}",
    ".kx-mcq .kx-opt{display:block;width:100%;text-align:left;border:1px solid #d8ddd5;background:#fff;border-radius:8px;padding:9px 12px;margin:6px 0;font-size:14.5px;cursor:pointer;font-family:inherit}",
    ".kx-mcq .kx-opt:hover{border-color:#174e4a}",
    ".kx-mcq .kx-opt.kx-correct{background:#e6f4ea;border-color:#1e7d32;color:#1e7d32;font-weight:700}",
    ".kx-mcq .kx-opt.kx-wrong{background:#fdecea;border-color:#c62828;color:#c62828}",
    ".kx-mcq .kx-opt:disabled{cursor:default;opacity:.75}",
    ".kx-mcq .kx-fb{font-size:14px;margin:8px 0 0;font-weight:700}",
    ".kx-mcq .kx-fb.kx-ok{color:#1e7d32}",
    ".kx-mcq .kx-fb.kx-no{color:#c62828}",
    ".kx-mcq .kx-fb .kx-tryagain{font-weight:400;color:#667360;display:block;font-size:13px}",
    ".kx-fill-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}",
    ".kx-fill-row input{flex:1;min-width:160px;border:1px solid #d8ddd5;border-radius:8px;padding:9px 12px;font:inherit;font-size:14.5px}",
    ".kx-fill-row input:focus{outline:2px solid #237874}",
    ".kx-mini-btn{border:1px solid #174e4a;background:#174e4a;color:#fff;border-radius:8px;padding:9px 14px;font-size:14px;cursor:pointer;font-family:inherit}",
    ".kx-mini-btn.secondary{background:#fff;color:#174e4a}",
    ".kx-report{border:1px solid #d8ddd5;border-radius:10px;padding:12px;margin-top:12px;background:#fbfdfb}",
    ".kx-report h3{margin:0 0 6px;font-size:15px;color:#174e4a}",
    ".kx-report .kx-score{font-size:22px;font-weight:800;color:#174e4a}",
    ".kx-report ul{margin:6px 0;padding-left:20px;font-size:14px}",
    ".kx-report li{margin:4px 0}",
    ".kx-report .kx-corr{color:#1e7d32;font-weight:700}",
    ".kx-report .kx-note{font-size:13px;color:#667360}",
    ".kx-report textarea{width:100%;min-height:74px;border:1px solid #d8ddd5;border-radius:8px;padding:10px;font:inherit;font-size:15px;resize:vertical;background:#fff}",
    ".kx-report textarea:focus{outline:2px solid #237874}",
    ".kx-modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;z-index:50}",
    ".kx-modal{background:#fff;border-radius:14px;max-width:560px;width:100%;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.3);max-height:88vh;overflow:auto}",
    ".kx-modal h3{margin:0 0 4px;color:#174e4a;font-size:18px}",
    ".kx-modal .kx-sub{font-size:13px;color:#667360;margin:0 0 12px}",
    ".kx-modal .kx-score-big{font-size:30px;font-weight:800;color:#174e4a}",
    ".kx-modal .kx-score-big small{font-size:14px;color:#667360;font-weight:400}",
    ".kx-modal .kx-target{font-size:16px;line-height:1.9;background:#f7f9f7;border-radius:8px;padding:12px;margin:10px 0}",
    ".kx-modal .kx-target u{color:#c62828;text-decoration-color:#c62828;text-underline-offset:3px;text-decoration-thickness:2px}",
    ".kx-modal .kx-target .kx-ok{color:#1e7d32}",
    ".kx-modal ul.kx-fixes{margin:8px 0;padding-left:20px;font-size:14px}",
    ".kx-modal .kx-demo-note{background:#fff8e1;border:1px solid #ffe082;border-radius:8px;padding:8px 10px;font-size:13px;margin:8px 0}",
    ".kx-modal .kx-close-row{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}",
    ".kx-modal .kx-line-block{border-top:1px solid #d8ddd5;padding-top:10px;margin-top:12px}",
    ".kx-modal .kx-line-block:first-of-type{border-top:none;padding-top:0;margin-top:0}",
    ".kx-demo-label{display:inline-block;background:#fff3cd;color:#7a5b00;border:1px solid #ffe082;border-radius:6px;padding:1px 8px;font-size:11.5px;font-weight:700}",
    ".kx-heard{font-size:13px;color:#667360;margin:4px 0 0}"
  ].join("\n");
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);
  var modalRoot = el("div");
  modalRoot.id = "kxModalRoot";
  document.body.appendChild(modalRoot);


  /* ---------------- (a0) enhanced lines: upgrades + new lines ---------- */
  /* The book's enhanced edition changed one line per dialogue and added
     two lines to each main dialogue. The HTML pages still carry the
     original 4-line dialogues, so the changed lines are updated and the
     two new lines are appended here, before anything else reads `turns`. */
  (function kxApplyEnhancedLines() {
    var list = document.getElementById("liveDialogue");
    if (!list) return;
    var ups = KX_UPGRADES[livePageId];
    if (ups) {
      Object.keys(ups).forEach(function (k) {
        var i = parseInt(k, 10);
        var turn = turns[i];
        if (!turn) return;
        var u = ups[k];
        var engEl = turn.row.querySelector(".english");
        if (engEl) engEl.textContent = u.en;
        var trEl = turn.row.querySelector(".translation");
        if (trEl) trEl.textContent = u.ar;
        turn.english = u.en;
      });
    }
    var added = KX_NEW_LINES[livePageId];
    if (added) {
      added.forEach(function (nl) {
        var idx = turns.length;
        var li = document.createElement("li");
        li.className = "dialogue-line";
        li.id = livePageId + "-S" + String(idx + 1).padStart(2, "0");
        li.dataset.speaker = livePageId + "-" + nl.spk;
        var gender = (KX_GENDER[livePageId] || {})[nl.spk] || "male";
        li.dataset.voiceGender = gender;
        var spk = el("p", "speaker");
        var ref = null;
        turns.forEach(function (t) {
          if (!ref && t.speaker === li.dataset.speaker) ref = t.row.querySelector(".speaker");
        });
        spk.innerHTML = ref ? ref.innerHTML : ("Speaker " + nl.spk + ' <span aria-hidden="true">|</span> <span lang="ar" dir="rtl">' + (nl.spk === "A" ? "المتحدث أ" : "المتحدث ب") + "</span>");
        var eng = el("p", "english", nl.en);
        var tra = el("p", "translation", nl.ar);
        tra.lang = "ar"; tra.dir = "rtl";
        var btn = document.createElement("button");
        btn.className = "turn-button"; btn.type = "button";
        btn.setAttribute("aria-label", "Select sentence " + (idx + 1) + " · Speaker " + nl.spk + " | اختر الجملة " + (idx + 1));
        btn.setAttribute("aria-pressed", "false");
        btn.hidden = true;
        li.appendChild(spk); li.appendChild(eng); li.appendChild(tra); li.appendChild(btn);
        list.appendChild(li);
        var genderOverride = (typeof liveGenders !== "undefined" && liveGenders[livePageId]) ? liveGenders[livePageId][nl.spk] : undefined;
        var turn = { row: li, button: btn, english: nl.en, speaker: li.dataset.speaker, voiceGender: genderOverride || gender, sentenceId: li.id };
        turns.push(turn);
        indices.push(idx);
        singleScores.push(null);
        fullScores.push(null);
        btn.addEventListener("click", function () { selected = idx; render(); status(); });
      });
      render();
    }
  })();

  /* ---------------- (a) transliteration under every dialogue line ------- */
  var trLines = KX_TRANSLIT[livePageId];
  if (trLines) {
    turns.forEach(function (turn, i) {
      if (i >= trLines.length) return;
      var p = el("p", "kx-translit");
      p.lang = "ar";
      p.dir = "rtl";
      p.textContent = trLines[i];
      var eng = turn.row.querySelector(".english");
      if (eng && eng.parentNode) eng.parentNode.insertBefore(p, eng.nextSibling);
    });
  }

  /* ---------------- (d) recording -------------------------------------- */
  var kxRec = null; /* {lines:[turnIdx], pos, heard:[], btn, recog, single} */

  /* Big red whole-dialogue button: one in the controls row, one large
     banner button directly above the first dialogue line. Both are
     unmissable and both run the same recording. */
  var controls = hero.querySelector(".controls");
  var topBtn = el("button", "kx-btn-record-whole-top", "● Record the whole dialogue · سجّل الحوار كاملًا");
  topBtn.type = "button";
  topBtn.id = "recordAllBtn";
  if (controls) controls.appendChild(topBtn);

  var banner = el("div", "kx-record-banner");
  banner.innerHTML =
    '<p class="kx-banner-title">● Record the whole dialogue · سجّل الحوار كاملًا</p>' +
    '<p class="kx-banner-sub">Read the whole dialogue aloud, line by line. You will get a pronunciation report for every line. · اقرأ الحوار كاملًا بصوت عالٍ، سطرًا بعد سطر، وستحصل على تقرير نطق لكل سطر.</p>';
  var wholeBtn = el("button", "kx-btn-record-whole", "● Record the whole dialogue · سجّل الحوار كاملًا");
  wholeBtn.type = "button";
  wholeBtn.id = "recordAllBtn2";
  var submitRecBtn = el("button", "kx-btn-submit-rec", "Submit recording · إرسال التسجيل");
  submitRecBtn.type = "button";
  submitRecBtn.id = "kxSubmitRec";
  submitRecBtn.hidden = true;
  var recIndicator = el("div", "kx-rec-indicator");
  recIndicator.id = "kxRecIndicator";
  recIndicator.innerHTML = '<span class="kx-rec-dot"></span><span id="kxRecIndicatorText">Speak now… · تكلّم الآن…</span>';
  banner.appendChild(wholeBtn);
  banner.appendChild(submitRecBtn);
  banner.appendChild(recIndicator);
  var liveDialogue = $("liveDialogue");
  if (liveDialogue && liveDialogue.parentNode) liveDialogue.parentNode.insertBefore(banner, liveDialogue);

  /* Per-line red Record buttons. */
  turns.forEach(function (turn, i) {
    var actions = el("div", "kx-line-actions");
    var b = el("button", "kx-rec-btn", "● Record · سجّل");
    b.type = "button";
    b.dataset.kxLine = String(i);
    b.setAttribute("aria-label", "Record sentence " + (i + 1) + " · سجّل الجملة " + (i + 1));
    b.addEventListener("click", function () { kxToggleRecord(i, b); });
    actions.appendChild(b);
    turn.row.appendChild(actions);
    turn.kxRecBtn = b;
  });

  function kxSetIndicator(text) {
    var t = document.getElementById("kxRecIndicatorText");
    if (t) t.textContent = text;
    recIndicator.classList.add("on");
  }
  function kxHideIndicator() { recIndicator.classList.remove("on"); }

  function kxSetWholeButtons(recording) {
    [wholeBtn, topBtn].forEach(function (b) {
      b.classList.toggle("recording", recording);
      b.textContent = recording
        ? "● Stop & submit · أوقف وأرسل"
        : "● Record the whole dialogue · سجّل الحوار كاملًا";
    });
    submitRecBtn.hidden = !recording;
  }

  function kxCurrentLineLabel(state) {
    return state.single
      ? "Speak now — read the line aloud… · تكلّم الآن — اقرأ الجملة بصوت عالٍ…"
      : "Speak now — line " + (state.pos + 1) + " of " + state.lines.length + "… · تكلّم الآن — الجملة " + (state.pos + 1) + " من " + state.lines.length + "…";
  }

  function kxHighlightCurrent(state) {
    turns.forEach(function (turn, i) {
      turn.row.classList.toggle("kx-rec-current", !!state && state.lines[state.pos] === i);
    });
  }

  function kxStartRecord(lineIdx, btn) {
    if (kxRec) { kxSubmitRecord(); return; }
    if (task) {
      status("Please stop the playback first, then record. · أوقف التشغيل أولًا، ثم سجّل.");
      return;
    }
    var lines = lineIdx == null ? indices.slice() : [lineIdx];
    var state = { lines: lines, pos: 0, heard: lines.map(function () { return ""; }), btn: btn || null, recog: null, single: lineIdx != null };
    kxRec = state;
    if (btn) { btn.classList.add("recording"); btn.textContent = "● Stop & submit · أوقف وأرسل"; }
    if (!state.single) kxSetWholeButtons(true);
    kxSetIndicator(kxCurrentLineLabel(state));
    kxHighlightCurrent(state);
    var turn = turns[lines[0]];
    try { startLiveVideo(turn); } catch (e) {}
    if (SR) {
      try {
        var rec = new SR();
        rec.lang = $("accent").value;
        rec.interimResults = true;
        rec.continuous = true;
        rec.maxAlternatives = 1;
        rec.onresult = function (ev) {
          if (kxRec !== state) return;
          for (var i = ev.resultIndex; i < ev.results.length; i++) {
            var res = ev.results[i];
            if (!res.isFinal) continue;
            var txt = (res[0] && res[0].transcript) || "";
            state.heard[state.pos] = (state.heard[state.pos] + " " + txt).trim();
            if (state.pos < state.lines.length - 1) {
              state.pos++;
              kxSetIndicator(kxCurrentLineLabel(state));
              kxHighlightCurrent(state);
              try { startLiveVideo(turns[state.lines[state.pos]]); } catch (e) {}
            }
          }
        };
        rec.onerror = function () {};
        rec.onend = function () { if (kxRec === state) kxSubmitRecord(); };
        rec.start();
        state.recog = rec;
      } catch (e) { state.recog = null; }
    }
    status("Recording… tap the red button again (or Submit recording) when you finish. · يتم التسجيل… اضغط الزر الأحمر مرة أخرى (أو «إرسال التسجيل») عند الانتهاء.");
  }

  function kxToggleRecord(lineIdx, btn) {
    if (kxRec) { kxSubmitRecord(); return; }
    kxStartRecord(lineIdx, btn);
  }

  function kxSubmitRecord() {
    var state = kxRec;
    kxRec = null;
    if (!state) return;
    if (state.recog) { try { state.recog.stop(); } catch (e) {} }
    if (state.btn) { state.btn.classList.remove("recording"); state.btn.textContent = "● Record · سجّل"; }
    kxSetWholeButtons(false);
    kxHideIndicator();
    kxHighlightCurrent(null);
    try { stopLiveVideo(); } catch (e) {}
    status("");
    kxShowPronReport(state);
  }

  /* Word-by-word display from the live scorer (score.js assess): matched
     words green, substituted / missing words underlined red. */
  function kxWordsOf(s) {
    return s.replace(/[^A-Za-z'’\s]/g, "").split(/\s+/).filter(Boolean);
  }
  function kxScoreLine(expected, heard) {
    var display = kxWordsOf(expected);
    if (!heard || !heard.trim()) {
      return { pct: 0, heard: "", html: display.map(function (w) { return "<u>" + esc(w) + "</u>"; }).join(" "), missed: display.slice() };
    }
    if (typeof assess === "function") {
      var r = assess(expected, heard);
      if (!r) return { pct: 0, heard: heard, html: display.map(function (w) { return "<u>" + esc(w) + "</u>"; }).join(" "), missed: display.slice() };
      var out = [];
      var di = 0;
      var missed = [];
      r.edits.forEach(function (edit) {
        if (edit.kind === "extra") return;
        var w = display[di++] || edit.expected || "";
        if (edit.kind === "match") out.push('<span class="kx-ok">' + esc(w) + "</span>");
        else { out.push("<u>" + esc(w) + "</u>"); missed.push(w); }
      });
      return { pct: r.score, heard: heard, html: out.join(" "), missed: missed };
    }
    /* Fallback if score.js is unavailable: simple word matching. */
    var tw = expected.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
    var hw = heard.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
    var used = hw.map(function () { return false; });
    var good = 0;
    var html = display.map(function (w, i) {
      var j = hw.findIndex(function (h, k) { return !used[k] && h === tw[i]; });
      if (j >= 0) { used[j] = true; good++; return '<span class="kx-ok">' + esc(w) + "</span>"; }
      return "<u>" + esc(w) + "</u>";
    }).join(" ");
    return { pct: tw.length ? Math.round(good / tw.length * 100) : 0, heard: heard, html: html, missed: display.filter(function (w, i) { return html.indexOf("<u>" + esc(w)) >= 0; }) };
  }

  var KX_FIX_TIPS = {"coordinated": "coordinated — say koh-OR-din-ay-ted (4 beats: co-OR-di-NA-ted).", "responsibilities": "responsibilities — say re-spon-suh-BIL-uh-teez (stress on “bil”).", "application": "application — say ap-li-KAY-shun (stress on “KAY”).", "interview": "interview — say IN-ter-view (stress on the first word).", "referee": "referee — say ref-uh-REE (stress on “REE”).", "statistics": "statistics — say stuh-TIS-tiks (stress on “TIS”).", "submission": "submission — say sub-MISH-un (stress on “MISH”).", "requirements": "requirements — say re-KWYRE-ments (stress on “KWYRE”).", "opportunity": "opportunity — say op-er-TOO-nuh-tee (stress on “TOO”).", "syllables": "syllables — say SIL-uh-bulz (stress on “SIL”).", "register": "register — say REJ-is-ter (the “g” sounds like “j”).", "colleague": "colleague — say KOL-eeg (stress on “KOL”)."}

  function kxShowPronReport(state) {
    var isDemo = !SR;
    var blocks = [];
    var total = 0;
    var counted = 0;
    state.lines.forEach(function (lineIdx, k) {
      var turn = turns[lineIdx];
      var heard = state.heard[k] || "";
      if (isDemo) {
        var w = turn.english.split(/\s+/);
        heard = w.slice(0, Math.max(1, w.length - 2)).join(" ");
      }
      var sc = kxScoreLine(turn.english, heard);
      total += sc.pct;
      counted++;
      var fixes = "";
      sc.missed.slice(0, 4).forEach(function (mw) {
        var key = Object.keys(KX_FIX_TIPS).find(function (fk) {
          var a = mw.toLowerCase().replace(/’/g, "'");
          return a === fk || a.indexOf(fk) >= 0 || fk.indexOf(a) >= 0;
        });
        fixes += "<li><b>" + esc(mw) + "</b> — " + (key ? esc(KX_FIX_TIPS[key]) : "practise this word slowly, then say it in the full sentence.") + "</li>";
      });
      if (!fixes) fixes = "<li>No word stood out — keep practising the rhythm of the whole sentence.</li>";
      blocks.push(
        '<div class="kx-line-block">' +
        '<p class="kx-sub" style="margin-bottom:2px">' + esc(turn.row.querySelector(".speaker") ? turn.row.querySelector(".speaker").textContent : ("Line " + (lineIdx + 1))) + ' — “' + esc(turn.english) + "”</p>" +
        '<p><span class="kx-score-big">' + sc.pct + '%</span> <small>line assessment · تقييم الجملة</small></p>' +
        '<p class="kx-target">' + sc.html + "</p>" +
        (heard ? '<p class="kx-heard">Heard: “' + esc(heard) + "”</p>" : '<p class="kx-heard">Nothing was heard for this line — try again. · لم يُسمع شيء في هذه الجملة — حاول مرة أخرى.</p>') +
        '<p style="font-size:13px;color:#667360;margin:6px 0 0">Words underlined in red were not heard clearly. Green words matched. · الكلمات المسطرة بالأحمر لم تُسمع بوضوح، والخضراء طابقت.</p>' +
        '<p style="font-weight:700;margin:12px 0 4px">Corrections · التصحيحات:</p><ul class="kx-fixes">' + fixes + "</ul>" +
        "</div>"
      );
    });
    var overall = counted ? Math.round(total / counted) : 0;
    modalRoot.innerHTML =
      '<div class="kx-modal-backdrop" id="kxMbd"><div class="kx-modal" role="dialog" aria-label="Pronunciation report">' +
      "<h3>Pronunciation report · تقرير النطق</h3>" +
      '<p class="kx-sub">' + (state.single ? "One sentence · جملة واحدة" : "Whole dialogue · الحوار كاملًا") + (isDemo ? ' &nbsp;<span class="kx-demo-label">DEMO</span>' : "") + "</p>" +
      (isDemo ? '<p class="kx-demo-note">Demo report: this browser does not support live speech recognition, so the words below are a sample — in the full edition (or in Chrome) your real speech is compared word by word. · تقرير تجريبي: هذا المتصفح لا يدعم التعرّف على الكلام، لذا الكلمات أدناه عيّنة — في كروم تُقارن كلماتك الحقيقية كلمة بكلمة.</p>' : "") +
      '<p><span class="kx-score-big">' + overall + '%</span> <small>overall assessment · التقييم العام</small></p>' +
      blocks.join("") +
      '<p style="font-size:13px;color:#667360">Tip: listen to the line once more, then record it again — short, slow and clear beats fast. · نصيحة: استمع إلى الجملة مرة أخرى، ثم سجّلها من جديد — البطء والوضوح أفضل من السرعة.</p>' +
      '<div class="kx-close-row"><button class="kx-mini-btn secondary" id="kxTryAgainRec" type="button">Try again · حاول مرة أخرى</button>' +
      '<button class="kx-mini-btn" id="kxCloseRec" type="button">Done · تم</button></div>' +
      "</div></div>";
    document.getElementById("kxCloseRec").addEventListener("click", function () { modalRoot.innerHTML = ""; });
    document.getElementById("kxMbd").addEventListener("click", function (e) { if (e.target.id === "kxMbd") modalRoot.innerHTML = ""; });
    document.getElementById("kxTryAgainRec").addEventListener("click", function () {
      modalRoot.innerHTML = "";
      if (state.single) kxStartRecord(state.lines[0], state.btn);
      else kxStartRecord(null, null);
    });
  }

  wholeBtn.addEventListener("click", function () { kxStartRecord(null, null); });
  topBtn.addEventListener("click", function () { kxStartRecord(null, null); });
  submitRecBtn.addEventListener("click", function () { kxSubmitRecord(); });

  /* Stop / playback also stops a recording (wrap, do not replace). */
  var _kxOrigStop = stop;
  stop = function kxStop() {
    if (kxRec) { var s = kxRec; kxRec = null; if (s.recog) { try { s.recog.stop(); } catch (e) {} } if (s.btn) { s.btn.classList.remove("recording"); s.btn.textContent = "● Record · سجّل"; } kxSetWholeButtons(false); kxHideIndicator(); kxHighlightCurrent(null); }
    return _kxOrigStop();
  };

  /* ---------------- (b) Try the situation + (c) Make it your own ------ */
  /* Part 03: Try data is per unit (03-01..03-10). Pages 03-11..03-20
     are the unit's second dialogue, so they share their unit's data. */
  var _kxNum = parseInt(livePageId.split("-")[1], 10);
  var chapterId = "03-" + String(_kxNum <= 10 ? _kxNum : _kxNum - 10).padStart(2, "0");
  var tryData = KX_TRY[chapterId];
  if (tryData) {
    var main = hero.parentNode;

    /* --- Try the situation section --- */
    var trySec = el("section", "kx-panel");
    trySec.setAttribute("aria-label", "Try the situation");
    trySec.innerHTML =
      "<h2>Try the situation <span class=\"ar\" lang=\"ar\" dir=\"rtl\">· جرّب الموقف</span></h2>" +
      "<p class=\"kx-hint\">Tap an answer. A correct answer turns green 👍 — a wrong one turns red, and you can try again. <span lang=\"ar\" dir=\"rtl\">اضغط على إجابة: الصحيحة تصبح خضراء 👍، والخاطئة حمراء ويمكنك المحاولة مرة أخرى.</span></p>";
    main.insertBefore(trySec, hero.nextSibling);

    function kxBuildMcq(parent, num, q, qAr, opts, correct) {
      var div = el("div", "kx-mcq");
      var qEl = el("p", "kx-q", num + ". " + q);
      div.appendChild(qEl);
      if (qAr) { var qa = el("p", "kx-qar", qAr); qa.lang = "ar"; qa.dir = "rtl"; div.appendChild(qa); }
      var fb = el("p", "kx-fb");
      fb.hidden = true;
      div.appendChild(fb);
      opts.forEach(function (opt, idx) {
        var b = el("button", "kx-opt", String.fromCharCode(65 + idx) + "   " + opt);
        b.type = "button";
        b.addEventListener("click", function () {
          if (idx === correct) {
            b.classList.add("kx-correct");
            div.querySelectorAll(".kx-opt").forEach(function (o) { o.disabled = true; });
            fb.hidden = false;
            fb.className = "kx-fb kx-ok";
            fb.innerHTML = "👍 Correct! Well done. · إجابة صحيحة، أحسنت!";
          } else {
            b.classList.add("kx-wrong");
            b.disabled = true;
            fb.hidden = false;
            fb.className = "kx-fb kx-no";
            fb.innerHTML = "✗ Not quite — try again! <span class=\"kx-tryagain\">هذه ليست الإجابة المناسبة — حاول مرة أخرى.</span>";
          }
        });
        div.insertBefore(b, fb);
      });
      parent.appendChild(div);
    }

    kxBuildMcq(trySec, "1", tryData.q1, tryData.q1ar, tryData.opts, tryData.correct);



    kxBuildMcq(trySec, "3", tryData.q3, tryData.q3ar, tryData.q3opts, tryData.q3correct);

    /* --- Make it your own section (prompt = book Question 3) --- */
    var ownSec = el("section", "kx-panel");
    ownSec.setAttribute("aria-label", "Make it your own");
    ownSec.innerHTML =
      "<h2>Make it your own <span class=\"ar\" lang=\"ar\" dir=\"rtl\">· استخدمها بأسلوبك</span></h2>" +
      "<p class=\"kx-hint\"><b>Your turn (Question 2):</b> " + esc(tryData.miyo) + "</p>" +
      "<p class=\"kx-hint\" lang=\"ar\" dir=\"rtl\">اكتب ردّك بالإنجليزية ثم اضغط «إرسال» لتحصل على التصحيح وتقرير التقييم.</p>";
    var ownText = el("textarea");
    ownText.id = "kxOwnText";
    ownText.rows = 3;
    ownText.placeholder = "Write your reply here… / اكتب ردّك هنا…";
    ownSec.appendChild(ownText);
    var ownControls = el("div", "kx-line-actions");
    ownControls.style.marginTop = "10px";
    var submitOwn = el("button", "kx-mini-btn", "Submit ✓ · إرسال");
    submitOwn.type = "button";
    submitOwn.id = "kxSubmitOwn";
    var tryAgainOwn = el("button", "kx-mini-btn secondary", "Try again · حاول مرة أخرى");
    tryAgainOwn.type = "button";
    tryAgainOwn.id = "kxTryAgainOwn";
    tryAgainOwn.hidden = true;
    ownControls.appendChild(submitOwn);
    ownControls.appendChild(tryAgainOwn);
    ownSec.appendChild(ownControls);
    var ownReport = el("div", "kx-report");
    ownReport.id = "kxOwnReport";
    ownReport.hidden = true;
    ownSec.appendChild(ownReport);
    main.insertBefore(ownSec, trySec.nextSibling);

    var KX_PHRASALS = /\b(follow up|sign off|close out|flag(?:s|ged)? (?:it|this|that) up|write up|chase up|ring up|speak up|hand in|go over|brush up on|clam up|beef up|do a dry run|run a pilot|confer with|sit an exam|go back and forth|be after|double-?check|work from|near miss|short of|put on the back burner|bring forward|hit a snag|find common ground|sort out|scale back|get cold feet|ask for help|track (?:my|your|our|the|their) progress|be in touch|find my feet|flat out|walk (?:me|you|him|her|us|them) through|pull up|touch base|meet a deadline|wrap up|put the request in|buy us time|live with that|circle the difference|copy me in on|had a word with dispatch|keep track of|kept track of|get back to|look into|take turns|check in|check out|look up|come up|come in|call back|fill in|find out|bring up|pick up|set up|take up)\b/i

    function kxCheckOwn(text) {
      var issues = [];
      var praise = [];
      var tips = [];
      var score = 100;
      var t = text.trim();
      if (!t) return { score: 0, issues: [{ msg: "Write at least one sentence first.", msgAr: "اكتب جملة واحدة على الأقل أولًا.", fix: "" }], praise: [], tips: [] };
      var sentences = t.split(/(?<=[.?!])\s+/).filter(function (s) { return s.trim().length; });
      if (!/^[A-Z“"]/.test(t)) { issues.push({ msg: "Start your sentence with a capital letter.", msgAr: "ابدأ الجملة بحرف كبير.", fix: "Capitalise the first word." }); score -= 10; }
      if (!/[.?!]["”]?$/.test(t)) { issues.push({ msg: "Finish with a full stop, question mark or exclamation mark.", msgAr: "اختم بعلامة ترقيم (. ؟ !).", fix: "Add “.” or “?” at the end." }); score -= 10; }
      if (/\bi\b/.test(t)) { issues.push({ msg: "The pronoun “I” is always a capital letter.", msgAr: "الضمير I يُكتب دائمًا بحرف كبير.", fix: "Write “I” instead of “i”." }); score -= 8; }
      var hasQ = /\?/.test(t) || /\b(how|what|where|when|have you|been up to|how'?s|how is)\b/i.test(t);
      if (hasQ) praise.push("Good — you asked about the other person.");
      else { issues.push({ msg: "Ask a follow-up question (e.g. “How have you been?” / “What have you been up to?”).", msgAr: "أضف سؤال متابعة (مثال: How have you been؟).", fix: "Add a question such as “What have you been up to?”" }); score -= 15; }
      var hasClose = /\b(be in touch|keep you posted|keep you updated|let me know|get back to you|call you back|speak soon|talk soon|see you|take care|good talking|let'?s meet|catch up|keep in touch|hope to see you)\b/i.test(t);
      if (hasClose) praise.push("Nice polite closing — you finished the conversation warmly.");
      else { issues.push({ msg: "Finish politely (e.g. “We should catch up sometime.” / “It was good talking to you.”).", msgAr: "اختم بأدب (مثال: We should catch up sometime.).", fix: "Add a polite closing line." }); score -= 15; }
      if (KX_PHRASALS.test(t)) praise.push("Great — you used an everyday phrasal verb.");
      else tips.push("Tip: try adding a phrasal verb you learned, e.g. “follow up” or “sign off”. · نصيحة: أضف فعلًا مركبًا تعلّمته، مثل follow up أو sign off.");
      var words = t.split(/\s+/).length;
      if (words < 6) { issues.push({ msg: "Add a little more — a greeting, a question and a closing (aim for 2–3 short sentences).", msgAr: "أضف المزيد: تحية + سؤال + ختام (جملتان أو ثلاث).", fix: "Write 2–3 short sentences." }); score -= 12; }
      if (/  +/.test(t)) { issues.push({ msg: "Remove the extra spaces between words.", msgAr: "احذف المسافات الزائدة بين الكلمات.", fix: "Use one space between words." }); score -= 3; }
      score = Math.max(0, Math.min(100, score));
      return { score: score, issues: issues, praise: praise, tips: tips };
    }

    submitOwn.addEventListener("click", function () {
      var r = kxCheckOwn(ownText.value);
      var html = "<h3>Assessment report · تقرير التقييم</h3>";
      html += "<p><span class=\"kx-score\">" + r.score + "%</span> &nbsp;" + (r.score >= 80 ? "Excellent — your reply reads naturally. · ممتاز — ردّك يبدو طبيعيًا." : r.score >= 55 ? "Good start — a few fixes will make it sound natural. · بداية جيدة — بعض التصحيحات ستجعله طبيعيًا." : "Keep trying — fix the points below and submit again. · واصل المحاولة — صحّح النقاط أدناه وأرسل مرة أخرى.") + "</p>";
      if (r.praise.length) html += '<p style="color:#1e7d32;font-weight:700;margin:6px 0">✓ ' + r.praise.join("<br>✓ ") + "</p>";
      if (r.issues.length) {
        html += '<p style="margin:8px 0 4px;font-weight:700">Corrections · التصحيحات:</p><ul>';
        r.issues.forEach(function (it) { html += "<li>" + esc(it.msg) + ' <span style="color:#667360">(' + esc(it.msgAr) + ")</span>" + (it.fix ? '<br><span class="kx-corr">→ ' + esc(it.fix) + "</span>" : "") + "</li>"; });
        html += "</ul>";
      } else {
        html += '<p style="color:#1e7d32;font-weight:700">✓ No mistakes found — well done!</p>';
      }
      if (r.tips.length) html += '<p class="kx-note">' + r.tips.join("<br>") + "</p>";
      html += '<p class="kx-note">This is a rule-based check: it looks at capital letter, end punctuation, the pronoun “I”, follow-up question, polite closing and phrasal-verb use. · هذا فحص يعتمد على قواعد: يتحقق من الحرف الكبير وعلامة الترقيم والضمير I والسؤال والختام المهذب والفعل المركّب.</p>';
      ownReport.innerHTML = html;
      ownReport.hidden = false;
      tryAgainOwn.hidden = false;
      if (ownReport.scrollIntoView) ownReport.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    tryAgainOwn.addEventListener("click", function () {
      ownText.value = "";
      ownReport.hidden = true;
      tryAgainOwn.hidden = true;
      ownText.focus();
    });
  }
})();