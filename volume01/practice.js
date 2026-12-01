"use strict";

// The dialogue controls, continuous recognition, and scorer extend the approved player.
const $ = id => document.getElementById(id);
const hero = $("practice");

// ---- Live video (KALIMA) ----
// One silent video per chapter (the book has one scene picture per chapter).
// The video sits above the dialogue, never autoplays, and only moves while the
// dialogue audio plays. Per-page segment map: [A start, B start] in seconds,
// so the clip seeks to the part where the speaking character is visibly talking.
// A segment that starts at 5s or later does not loop past the end.
const livePageMatch = window.location.pathname.match(/(V01-\d\d-\d\d)\.html/);
const livePageId = livePageMatch ? livePageMatch[1]
  : (document.querySelector(".dialogue-line")?.id || "").replace(/-S\d+$/, "");
const liveChapterId = livePageId.split("-").slice(0, 2).join("-");
const liveSegments = {
  "V01-01-01": [0, 4], "V01-01-02": [4, 0], "V01-01-03": [0, 4],
  "V01-02-01": [0, 4], "V01-02-02": [0, 4],
  "V01-03-01": [3, 7], "V01-03-02": [7, 3],
  "V01-04-01": [5, 0], "V01-04-02": [0, 5],
  "V01-05-01": [5, 1], "V01-05-02": [5, 1],
  "V01-06-01": [3, 6], "V01-06-02": [3, 6],
  "V01-07-01": [0, 4], "V01-07-02": [4, 0], "V01-07-03": [0, 4],
  "V01-08-01": [0, 5, 3], "V01-08-02": [3, 0],
  "V01-09-01": [2, 5], "V01-09-02": [2, 5],
  "V01-10-01": [2, 4], "V01-10-02": [2, 4], "V01-10-03": [2, 4],
  "V01-11-01": [4, 0, 4], "V01-11-02": [0, 4],
  "V01-12-01": [3, 6], "V01-12-02": [6, 3],
  "V01-13-01": [5, 4], "V01-13-02": [5, 4],
  "V01-14-01": [0, 5], "V01-14-02": [0, 5],
  "V01-15-01": [4, 0], "V01-15-02": [4, 0],
  "V01-16-01": [6, 0], "V01-16-02": [6, 0], "V01-16-03": [0, 6],
  "V01-17-01": [7, 0], "V01-17-02": [7, 0], "V01-17-03": [7, 0],
  "V01-18-01": [0, 5], "V01-18-02": [0, 5],
  "V01-19-01": [2, 0], "V01-19-02": [2, 0],
  "V01-20-01": [2, 0], "V01-20-02": [0, 2], "V01-20-03": [0, 2],
  "V01-21-01": [7, 4], "V01-21-02": [7, 4],
  "V01-22-01": [1, 4], "V01-22-02": [1, 0],
  "V01-23-01": [3, 0], "V01-23-02": [3, 0],
  "V01-24-01": [4, 0], "V01-24-02": [0, 4],
  "V01-25-01": [0, 4], "V01-25-02": [4, 0],
  "V01-26-01": [4, 0], "V01-26-02": [0, 4], "V01-26-03": [4, 0],
  "V01-27-01": [0, 4], "V01-27-02": [4, 0],
  "V01-28-01": [0, 0], "V01-28-02": [0, 0],
  "V01-29-01": [0, 4], "V01-29-02": [0, 4],
  "V01-30-01": [0, 0], "V01-30-02": [0, 0],
  "V01-31-01": [0, 4], "V01-31-02": [0, 4],
  "V01-32-01": [0, 3], "V01-32-02": [0, 3],
  "V01-33-01": [0, 5], "V01-33-02": [0, 5], "V01-33-03": [5, 0],
  "V01-34-01": [0, 3], "V01-34-02": [3, 4],
  "V01-35-01": [0, 1], "V01-35-02": [0, 1],
  "V01-36-01": [2, 1], "V01-36-02": [2, 1],
  "V01-37-01": [0, 5], "V01-37-02": [5, 0],
  "V01-38-01": [2, 0], "V01-38-02": [2, 0],
  "V01-39-01": [0, 5], "V01-39-02": [0, 5],
  "V01-40-01": [5, 2], "V01-40-02": [5, 2],
};
// Voice-gender corrections: the page's data-voice-gender is wrong for these
// speakers (the book's pictures show a female server in V01-04 and two women
// in V01-05, but the pages mark them male). The TTS fallback must use the
// picture's genders so a woman never gets a male voice.
const liveGenders = {
  "V01-04-01": { A: "female" },
  "V01-05-01": { A: "female", B: "female" },
  "V01-07-01": { A: "female" },
  "V01-09-01": { B: "female" },
  "V01-11-01": { C: "female" },
  "V01-12-01": { A: "female" },
  "V01-13-01": { B: "female" },
  "V01-14-01": { B: "female" },
  "V01-15-01": { B: "female" },
  "V01-16-01": { B: "female" },
  "V01-19-01": { B: "female" },
  "V01-19-02": { B: "female" },
  "V01-20-01": { A: "female" },
  "V01-23-01": { B: "female" },
  "V01-24-01": { A: "female" },
  "V01-25-01": { A: "female" },
  "V01-26-01": { A: "female" },
  "V01-26-02": { B: "female" },
  "V01-27-01": { A: "female" },
  "V01-30-01": { A: "female" },
  "V01-30-02": { A: "female" },
  "V01-33-01": { B: "female" },
  "V01-33-02": { B: "female" },
  "V01-34-01": { A: "female" },
  "V01-34-02": { B: "female" },
  "V01-35-01": { A: "female" },
  "V01-35-02": { A: "female" },
  "V01-36-01": { B: "female" },
  "V01-36-02": { B: "female" },
  "V01-37-01": { B: "female" },
  "V01-37-02": { A: "female" },
  "V01-38-01": { B: "female" },
  "V01-38-02": { B: "female" },
  "V01-39-01": { B: "female" },
  "V01-39-02": { B: "female" },
  "V01-40-01": { B: "female" },
  "V01-40-02": { B: "female" },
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
    liveVideo.src = new URL(`${liveChapterId}.mp4`, document.currentScript.src).href;
  } catch {
    liveVideo.src = `${liveChapterId}.mp4`;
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
