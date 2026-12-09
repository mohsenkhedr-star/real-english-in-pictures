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
  "V01-01-01": [0, 4], "V01-01-02": [4, 0], "V01-01-03": [0, 5],
  "V01-02-01": [0, 4], "V01-02-02": [0, 4],
  "V01-03-01": [0, 5], "V01-03-02": [0, 5],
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
  "V01-16-01": [0, 5], "V01-16-02": [0, 5], "V01-16-03": [0, 6],
  "V01-17-01": [7, 0], "V01-17-02": [7, 0], "V01-17-03": [7, 0],
  "V01-18-01": [0, 5], "V01-18-02": [0, 5],
  "V01-19-01": [2, 0], "V01-19-02": [2, 0],
  "V01-20-01": [2, 0], "V01-20-02": [0, 2], "V01-20-03": [0, 2],
  "V01-21-01": [0, 5], "V01-21-02": [0, 5],
  "V01-22-01": [1, 4], "V01-22-02": [1, 0],
  "V01-23-01": [3, 0], "V01-23-02": [3, 0],
  "V01-24-01": [4, 0], "V01-24-02": [0, 4],
  "V01-25-01": [0, 4], "V01-25-02": [4, 0],
  "V01-26-01": [4, 0], "V01-26-02": [0, 5], "V01-26-03": [4, 0],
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
  "V01-37-01": [0, 5], "V01-37-02": [0, 5],
  "V01-38-01": [2, 0], "V01-38-02": [2, 0],
  "V01-39-01": [0, 5], "V01-39-02": [0, 5],
  "V01-40-01": [0, 5], "V01-40-02": [5, 2],
};
// Voice-gender corrections: the page's data-voice-gender is wrong for these
// speakers (the book's pictures show a female server in V01-04 and two women
// in V01-05, but the pages mark them male). The TTS fallback must use the
// picture's genders so a woman never gets a male voice.
const liveGenders = {
  "V01-04-01": { A: "female", B: "male" },
  "V01-05-01": { A: "female", B: "female" },
  "V01-05-02": { A: "female", B: "female" },
  "V01-06-02": { A: "male", B: "male" },
  "V01-07-01": { A: "female", B: "male" },
  "V01-07-02": { A: "female", B: "male" },
  "V01-08-01": { A: "female", B: "male", C: "male" },
  "V01-09-01": { A: "male", B: "female" },
  "V01-10-02": { A: "male", B: "male" },
  "V01-10-03": { A: "male", B: "male" },
  "V01-11-01": { A: "male", B: "male", C: "female" },
  "V01-12-01": { A: "female", B: "male" },
  "V01-13-01": { B: "female" },
  "V01-14-01": { B: "female" },
  "V01-15-01": { A: "male", B: "female" },
  "V01-16-01": { B: "female" },
  "V01-19-01": { A: "male", B: "female" },
  "V01-19-02": { A: "male", B: "female" },
  "V01-20-01": { A: "male", B: "female" },
  "V01-23-01": { A: "male", B: "female" },
  "V01-24-01": { A: "female", B: "male" },
  "V01-25-01": { A: "female", B: "male" },
  "V01-26-01": { A: "female", B: "male" },
  "V01-26-02": { A: "male", B: "female" },
  "V01-27-01": { A: "female", B: "male" },
  "V01-30-01": { A: "female", B: "male" },
  "V01-30-02": { A: "female", B: "female" },
  "V01-33-01": { A: "male", B: "female" },
  "V01-33-02": { A: "male", B: "female" },
  "V01-33-03": { A: "male", B: "female" },
  "V01-34-01": { A: "female", B: "male" },
  "V01-34-02": { A: "female", B: "female" },
  "V01-35-01": { A: "female", B: "male" },
  "V01-35-02": { A: "female", B: "male" },
  "V01-36-01": { A: "male", B: "female" },
  "V01-36-02": { A: "male", B: "female" },
  "V01-37-01": { B: "female" },
  "V01-37-02": { A: "female" },
  "V01-38-01": { A: "male", B: "female" },
  "V01-38-02": { A: "male", B: "female" },
  "V01-39-01": { A: "male", B: "female" },
  "V01-39-02": { A: "male", B: "female" },
  "V01-40-01": { B: "female" },
  "V01-40-02": { A: "male", B: "female" },
};
// Per-dialogue video overrides (LIKELY round): these dialogues have their own
// 10 s pan video because the chapter video shows the wrong scene/people.
// Any dialogue not listed here keeps using the chapter video.
const liveVideoOverrides = {
  "V01-01-03": "V01-01-03.mp4",
  "V01-03-01": "V01-03-01.mp4",
  "V01-03-02": "V01-03-02.mp4",
  "V01-04-02": "V01-04-02.mp4",
  "V01-14-01": "V01-14-01.mp4",
  "V01-14-02": "V01-14-01.mp4",
  "V01-16-01": "V01-16-01.mp4",
  "V01-16-02": "V01-16-01.mp4",
  "V01-21-01": "V01-21-01.mp4",
  "V01-21-02": "V01-21-01.mp4",
  "V01-26-02": "V01-26-02.mp4",
  "V01-37-01": "V01-37-01.mp4",
  "V01-37-02": "V01-37-02.mp4",
  "V01-40-01": "V01-40-01.mp4",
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
    liveVideo.src = new URL(liveVideoOverrides[livePageId] ?? `${liveChapterId}.mp4`, document.currentScript.src).href;
  } catch {
    liveVideo.src = liveVideoOverrides[livePageId] ?? `${liveChapterId}.mp4`;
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

/* ============================================================================
   KALIMA enhancements — Volume 01 (added 2026-12-03, approved preview items)
   ----------------------------------------------------------------------------
   ADDITIVE ONLY. Nothing above this block is changed: the live-video wiring,
   the Listen/TTS player and the Speech check all keep their original code
   and behaviour. Everything below only *adds* UI and features:

   (a) Arabic-script transliteration under every dialogue line
       (data: KX_TRANSLIT, keyed by page id, one string per line).
   (b) "Try the situation": Q1 clickable MCQ + Q2 fill-in-the-blank +
       NEW Question 4 clickable MCQ (data: KX_TRY, keyed by chapter id).
   (c) "Make it your own": editable box + Submit + rule-based check +
       corrections + assessment report % + Try again (prompt = book Q3).
   (d) Recording: a prominent red "Record the whole dialogue" button
       (in the controls row AND as a large button above the first line)
       plus a red "Record" button per line; pulsing "Speak now…"
       indicator; a Submit-recording button; a pop-up pronunciation
       report (missed words underlined red, matched words green,
       corrections, overall %). Uses SpeechRecognition where available,
       otherwise a clearly-labelled DEMO report.

   The original stop() is wrapped (not replaced): starting playback or
   pressing Stop also stops any in-progress recording, and the video
   still only moves while audio/recording is active.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------- data (injected by the build script) ---------------- */
  var KX_TRANSLIT = {"V01-01-01": ["هاوْز إتْ جوينج؟ آي هافِنت سين يو إن إيجِز.", "بريتي جود، ثانكس. آيف جاست ستارتِد أ نيو جوب.", "أوه، نايس! هاوز ذا نيو جوب جوينج؟", "إتس بِزي، بَت آيم إنجوينج إت. وات هاف يو بِين أب تو؟", "موستلي تايد أب وِذ وورك. وي شود كاتش أب سامتايم.", "ديفينِتلي. آيد بِتِر جِت جوينج، بَت آيل دروب يو أ مِسِج."], "V01-01-02": ["وات دو يو دو إن يور سبِر تايم؟", "آيم رِلي إنتو ريدنج. هاو أباوت يو؟", "آي إنجوي ووكنج. وي شود كاتش أب سامتايم.", "آيد لايك ذات. لِت مي جِف يو ماي نَمبِر."], "V01-02-01": ["ذَ دِلِفِري إز بوكت فور فرايدي أت فِفتين ثيردي.", "سوري، آي دِيدِنْت كاتش ذات. كود يو ساي ذات أجين؟", "فرايدي. ثري ثيردي إن ذَ آفتِرنون.", "جاست تو بي كلِر، دو يو مين ذِس فرايدي؟", "يِس، ذِس فرايدي. آيل سِند يو أ مِسِج أز وِل.", "جرايت، ثانكس. ذاتس كلِر ناو."], "V01-02-02": ["كود يو ساي ذات أجِين، بليز؟", "بليز فِل إن ذَ فورم أند برنج إت باك تو مي.", "جاست تو بي كلِر، دو يو مين ذِس فورم؟", "يِس، ذاتس ذَ وَن."], "V01-03-01": ["آر يو فري آن ساتِردي إيڤنينج؟", "آيم أفرايد آي كانت مايك إت. آيف جات أ لايت شِفت.", "نو برابلَم. شال وي جِت تَجِذِر آن سَندي إنستِد؟", "ذات وركس فور مي. أراوند سِكس؟", "بِرفِكت. آيل بوك أ تايبَل أند جِت باك تو يو.", "جرايت. ثانكس فور سورتنج إت اوت."], "V01-03-02": ["سَمثنز كَم أب. كود وي موف دِنِر تو فرايدي؟", "فرايدي وركس فور مي. وات تايم؟", "آيل تشِك وِذ ذَ رِستِرانت أند جِت باك تو يو.", "ثانكس فور لِتنج مي نو."], "V01-04-01": ["آر يو رِدي تو أوردِر؟", "يِس. كود آي هاف بوتشت إجز آن توست، بليز؟", "أُف كورس. إنيثينج إلس؟", "دَز ذَ سوس كَنتاين نَتس؟ آيم أليرجِك تو بينَتس.", "آيل تشِك وِذ ذَ كِتشَن بِفور آي تايك يور أوردِر.", "ثانك يو. كود آي هاف أ كافي أز وِل؟"], "V01-04-02": ["كود آي جِت ذِس تو تايك أواي؟", "أُف كورس. وود يو لايك أ باج؟", "يِس، بليز. أند كود يو ليف ذَ أنيَنز اوت؟", "آيل تشِك وِذِر ذَ كِتشَن كان دو ذات."], "V01-05-01": ["كان آي هِلب يو فايند إنيثينج؟", "يِس، دو يو هاف ذِس جاكَت إن أ سمولِر سايز؟", "آيل هاف أ لوك إن ذَ ستاكروم.", "ثانكس. كود آي تراي إت آن إف يو فايند وَن؟", "أُف كورس. ذَ فِتنج رومز آر أوفِر ذير.", "جرايت. أند كان آي باي باي كارد؟"], "V01-05-02": ["كود آي هاف هاف أ كِلو أُف تَمايتوز، بليز؟", "سيرتَنلي. إنيثينج إلس؟", "سَم سبِنَتش أز وِل. هاو مَتش دَز إت كَم تو أولتَجِذِر؟", "آيل واي ذِم أند تشِك ذَ توتَل فور يو."], "V01-06-01": ["كود يو دروب مي أوف أت ذَ ستايشَن؟", "شور. وِتش إنترَنس دو يو نيد؟", "ذَ ماين إنترَنس، بليز. هاو لونج دَز إت تايك؟", "يوجَوَلي فِفتين مِنَتس، بَت ترافِكس هِفي توداي.", "آيل لِت ماي فرِند نو آيم رَننج لايت.", "جود آيديَ. آيل ستاب أز كلوس تو ذَ إنترَنس أز آي كان."], "V01-06-02": ["آيم آوتسايد ذَ ماين إنترَنس. كود يو بِك مي أب هير؟", "يِس، بَت آيم رَننج أباوت تِن مِنَتس لايت.", "نو برابلَم. لِت مي نو وِن يور كلوس.", "وِل دو. ثانكس فور وايتنج."], "V01-07-01": ["هاي، ذَ كِتشَن تاب كيبس درِبنج.", "ثانكس فور لِتنج مي نو. وِن دِد إت ستارت؟", "يِستِرداي. كود يو سِند سَموَن تو هاف أ لوك؟", "آي كان أراينج أ بلَمِر فور تومورو آفتِرنون.", "ذات وركس فور مي. آيل بي هوم آفتِر فايف.", "آيل كَنفيرم ذَ تايم وِذ يو بِفور ذاي كَم راوند."], "V01-07-02": ["ثانكس فور كَمنج راوند. ذَ كِتشَن تاب كيبس درِبنج.", "كود يو شو مي وير ذَ ووتِر إز كَمنج فرَم؟", "هير. كود يو هاف أ لوك؟", "يِس. آيل إكسبلاين وات آي فايند بِفور ستارتنج إني وورك."], "V01-08-01": ["لِتس جِت ذَ بول رولنج. كود يو برنج أس أب تو سبيد؟", "ذَ درافت إز رِدي، بَت آيم وايتنج فور ذَ سَبلايِرز فِجيِرز.", "كود يو جِف مي أ هاند وِذ ذَ سَمِري أفتِروِردز؟", "يِس. آيل جِت رايت آن إت وَنس ذَ فِجيِرز أرايف.", "جود. بليز فالو أب وِذ ذَ سَبلايِر أند كيب مي بوستِد.", "وِل دو. آيل سِند أن أبدايت باي ثري."], "V01-08-02": ["كود يو فالو أب وِذ ذَ سَبلايِر توداي؟", "يِس. آيل جِت رايت آن إت.", "جرايت. بليز كيب مي بوستِد.", "آيل سِند أ سَمِري باي ذَ إند أُف ذَ داي."], "V01-09-01": ["كود يو تايك آن أنَذِر ريبورت ذِس ويك؟", "آيف جات أ لات آن ماي بلايت. كود وي أجري آن ذَ برايورَتيز فيرست؟", "ذَ كلايَنت أبدايت إز ذَ موست إيرجَنت.", "ذِن آي كان فِنِش ذات فيرست أند ستارت ذَ نو ريبورت تومورو.", "ذات ساوندز ريزَنَبَل. لِتس برايك إت داون إنتو سمولِر ستِبس.", "ثانكس. آيل سِند يو أ ريَلِستِك تايملاين ذِس آفتِرنون."], "V01-09-02": ["دو يو وانت تو أكسِبت ذَ أوفِر؟", "لِت مي سليب آن إت. ذيرز أ لات أت ستايك.", "فِر إنَف. وي شودِنت جَمب تو كَنكلوجَنز.", "آيل كَمبِر ذَ دِتايلز أند جِف يو أن أنسِر تومورو."], "V01-10-01": ["آي نيد تو جِت سَمثينج أوف ماي تشِست.", "أُف كورس. دو يو وانت تو توك أباوت إت؟", "آي سنابت أت أ كاليج، أند ناو آي فيل آفَل.", "ذات ساوندز دِفَكَلت. كود يو سبيك تو ذِم تومورو؟", "يِس. آي ثنك آي شود أبالَجايز برابِرلي.", "يو كان كاونت آن مي إف يو وانت تو براكتِس وات تو ساي."], "V01-10-02": ["آيم سوري آي سنابت أت يو إيرليِر.", "ثانكس فور ساينج ذات. آيد لايك تو إكسبلاين هاو آي فِلت.", "أُف كورس. آيل هير يو اوت.", "آي أبريشيايت ذات. لِتس تايك آوِر تايم."], "V01-11-01": ["هاو كان آي هِلب يو؟", "آيد لايك تو بوك أن أبوينتمَنت. ماي رِست هاز بِين سور سِنس يِستِرداي.", "وود تومورو مورنينج بي سوتَبَل؟", "يِس. كود يو رايت ذَ تايم داون فور مي؟", "كود يو شو مي وير إت هيرتس؟", "هير، نِر ماي ثَم. إت هيرتس وِن آي بِند ماي فنجِرز."], "V01-11-02": ["آي كَت ماي ثَم وايل آي واز كوكنج.", "كان يو شو مي وِتش بارت هيرتس؟", "هير، نِر ماي فنجِرنايل. ماي إندِكس فنجِر إز فاين.", "بليز إكسبلاين ذات تو ذَ كلِنِشَن وِن ذاي سي يو."], "V01-12-01": ["ذَ وِندز بِكنج أب. هاف يو تشِكت ذَ فوركاست؟", "يِس. إت لوكس لايك إتس جوينج تو راين لايتِر.", "شال وي تايك أ دِفِرَنت روت؟", "جود آيديَ. ذَ باث باي ذَ بيتش إز ستيبِر ذان آي إكسبِكتَد.", "وي كان ستِل مايك ذَ موست أُف ذَ مورنينج.", "إجزاكتلي. لِتس هِد باك بِفور ذَ راين ستارتس."], "V01-12-02": ["إت لوكس لايك إتس جوينج تو راين.", "شال وي جو تو ذَ جالِري إنستِد؟", "جود آيديَ. وي كان جو فور أ هايك أنَذِر داي.", "إجزاكتلي. لِتس تشِك وِن إت أوبَنز."], "V01-13-01": ["وات دو يو لايك دونج آوتسايد وورك؟", "آيم مور أُف أن آوتدورز بيرسَن. آي لايك ووكنج باي ذَ كوست.", "سايم هير. ماي سِستِر إز رِلي إنتو هورَسكوبس، ذو.", "آيم نات رِلي إنتو ذِم، بَت وي أول هاف دِفِرَنت إنترَستس.", "أبسَلوتلي. وود يو لايك سَم مور تي؟", "يِس، بليز. أند ثانكس فور هافنج أس."], "V01-13-02": ["ذات رِسَبي هاز بِين باست داون ثرو ذَ فامَلي.", "آيد نِفِر هاف جِست! هو توت يو تو مايك إت؟", "ماي جراندمَذِر. كوكنج هِلبس أس كيب إن تَتش.", "ذاتس لَفلي. ثانكس فور شِرنج إت."], "V01-14-01": ["أكوردنج تو ذِس ريبورت، ذَ مِنَستِر هاز ستِبت داون.", "هاز ذات بِين كَنفيرمد باي أنَذِر سورس؟", "ذَ آرتَكَل كووتس أ ستايتمَنت، بَت سَم دِتايلز آر ستِل أنكلِر.", "ذِن لِتس دِستنجوِش ذَ كَنفيرمد فاكتس فرَم ذَ أبِنيَنز.", "أجريد. ذَ برَبوزَل سيمز تو هاف درون مِكست رياكشَنز.", "آيد لايك تو رِد ذَ فول ستايتمَنت بِفور فورمنج أن أبِنيَن."], "V01-14-02": ["ذَ هِدلاين ساوندز سيرتَن، بَت ذَ آرتَكَل إز مور كوشَس.", "هاز ذَ كلايم بِين إندِبِندَنتلي فِرَفايد؟", "نات يِت، أكوردنج تو ذَ ريبورت.", "ذِن لِتس وايت فور مور إنفِرمايشَن بِفور فورمنج أن أبِنيَن."], "V01-15-01": ["كود يو ووك مي ثرو ذَ ماين فايندنز؟", "ذَ سِستَم إزِنت وركنج أز إكسبِكتَد. وي نيد أ فيرذِر إنسبِكشَن.", "وِل ذات أفِكت ذَ بروجرام؟", "باسَبلي. وير ريفيونج ذَ سكوب بِفور وي برَسيد.", "بليز فلاج إني إشوز أز سون أز يو آيدِنتَفاي ذِم.", "أُف كورس. آيل كَنفيرم ذَ دِتايلز إن رايتنج ذِس آفتِرنون."], "V01-15-02": ["كود يو سِند ثرو ذَ رِفايزد درونز؟", "يِس. آيل فلاج ذَ تشاينجَز إن ماي إيميل.", "بليز إكسبلاين وات ذِس مينز فور ذَ سكِجول.", "آيل ريفيو ذَ دِتايلز أند كَنفيرم ذِم إن رايتنج."], "V01-16-01": ["برودلي سبيكنج، ذَ بلان مايكس سِنس.", "آي أجري وِذ يو أب تو أ بوينت، بَت آيم نات إنتايِرلي كَنفِنست.", "وات مايكس يو ساي ذات؟", "وي هافِنت تايكَن ذَ إكسترَ كاستس إنتو أكاونت.", "ذاتس أ فِر بوينت. وي نيد مور إنفِرمايشَن.", "إجزاكتلي. لِتس كَمبِر ذَ فِجيِرز بِفور درونج أ كَنكلوجَن."], "V01-16-02": ["ذَ فيرست آبشَن إز تشيبِر، بَت ذَ سِكَند ماي لاست لونجِر.", "ذاتس أ فِر بوينت. وي شود تايك ذات إنتو أكاونت.", "وي ستِل نيد إفَدَنس أباوت ذَ ماينتَنَنس كاستس.", "أجريد. لِتس تشِك ذَ دِتايلز بِفور درونج أ كَنكلوجَن."], "V01-17-01": ["وات ماتِرز موست تو يو إن ذِس إلِكشَن؟", "بَبلِك ترانسبورت. آيد لايك تو نو هاو ذاي بلان تو فَند إت.", "آي سي يور بوينت، بَت هاوزنج إز ماي ماين كَنسيرن.", "هاو وود ذِر برَبوزَل أفِكت بيبَل إن آوِر إريَ؟", "آيم نات شور. وي شود رِد ذَ دِتايلد بلان.", "أجريد. لِتس فوكَس آن ذَ بالَسي راذِر ذان ذَ بيرسَن."], "V01-17-02": ["وات دَز ذَ بارتي ستاند فور؟", "ذَ ليفلَت دِسكرايبز إتس برايورَتيز، بَت آي ستِل هاف كوِستشَنز.", "آيم ستِل مايكنج أب ماي مايند.", "وي كان كَمبِر ذَ برَبوزَلز وِثاوت أجرينج آن إفريثينج."], "V01-18-01": ["آوِر بِلز هاف جون أب أجِين.", "ذَ كاست أُف لِفنج إز بوتينج برِشِر آن آوِر بَجِت.", "كود وي كَت باك آن نان إسِنشَل سبِندنج؟", "يِس، بَت لِتس كَمبِر ذَ توتَل كاستس فيرست.", "وي شود أولسو سِت سَم مَني أسايد فور أنِكسبِكتِد بِلز.", "أجريد. لِتس جو ثرو ذَ فِجيِرز تَجِذِر."], "V01-18-02": ["بِزنَس هاز سلود داون ذِس مَنث.", "إز ذات بايست آن سايلز أور إنكوايريز؟", "سايلز. إنكوايريز سيم تو بي بِكنج أب.", "لِتس كَمبِر بوث بِفور درونج كَنكلوجَنز."], "V01-19-01": ["هاو إز ماي تشايلد جِتنج آن إن كلاس؟", "شيز مايكنج ستِدي براجرِس إن ريدنج.", "وات وود يو سَجِست وي وورك آن أت هوم؟", "أ لِتَل ريدنج إيتش داي وود سَبورت ذَ كلاس وورك.", "كود وي سِت أ سمول جول فور ذَ نِكست فيو ويكس؟", "يِس. لِتس أجري أ جول أند ريفيو هاو إتس جوينج."], "V01-19-02": ["كود يو إكسبلاين وات ذَ أساينمَنت إنفالفز؟", "رِد ذَ شورت آرتَكَل أند رايت أ رِسبانس.", "وِن دَز إت نيد تو بي هاندَد إن؟", "تشِك ذَ دايت آن ذَ تاسك شيت، أند أسك إف إتس أنكلِر."], "V01-20-01": ["كود يو كلِرَفاي ذَ أسِسمَنت كرايتِريَ؟", "يو نيد أ كلِر آرجيَمَنت سَبورتِد باي إفَدَنس.", "آيم تراينج تو نِرو داون ماي تابِك.", "تشوز وَن كوِستشَن يو كان إكسبلور إن إنَف دِتايل.", "كود وي جو ثرو وَن إجزامبَل تَجِذِر؟", "يِس. لِتس لوك أت هاو ذَ كلايم كَنِكتس تو ذَ إفَدَنس."], "V01-20-02": ["آيف فالَن أ لِتَل بِهايند وِذ ذَ ريدنج.", "شال وي جو ثرو ذَ ماين بوينتس تَجِذِر؟", "يِس. آيد لايك تو أندِرستاند ذَ ريزَننج.", "لِتس وورك ثرو وَن إجزامبَل فيرست."], "V01-21-01": ["كود وي توك أباوت هاو تو شِر ذَ تشورز؟", "يِس. آي دِدِنت مين تو ليف إت أول تو يو.", "آيل دو ذَ واشنج أب إف يو بوت ذَ فود أواي.", "ذات وركس. شال وي تايك تيرنز كوكنج ذِس ويك؟", "جود آيديَ. لِتس بلان أهِد فور ذَ بِزي إيفننز.", "أجريد. وي كان ريفيو ذَ روتين نِكست ويك إند."], "V01-21-02": ["كود يو بِك ذَ تشِلدرَن أب آفتِر سكول؟", "يِس. وات تايم شود آي بي ذير؟", "آيل سِند يو ذَ دِتايلز. ثانكس فور ستِبنج إن.", "نو برابلَم. لِتس كَنفيرم هوز كَلِكتنج ذِم تومورو تو."], "V01-22-01": ["آي دونت ثنك ويف مِت برابِرلي. آيم سام.", "آيم هانا. آيم ستِل فايندنج ماي فيت إن ذَ إريَ.", "وير بوتينج تَجِذِر أ سمول إفِنت. وود يو لايك تو جوين أس؟", "آيد لَف تو. لِت مي نو إف آي كان هِلب وِذ إنيثينج.", "ثانكس. وي كود يوس أ هاند سِتنج أب ذَ تايبَلز.", "آيد بي هابي تو لِند أ هاند."], "V01-22-02": ["كود وي كيب ذَ نويز داون آفتِر تِن؟", "أُف كورس. آي دِدِنت ريَلايز إت واز كارينج ثرو ذَ وول.", "ثانكس. آي أبريشيايت إت.", "نو برابلَم. لِت مي نو إف إت هابَنز أجِين."], "V01-23-01": ["كود يو تِل مي وِتش فورم آي نيد؟", "وات آر يو تراينج تو أبدايت؟", "ماي كانتاكت دِتايلز. آيم نات شور وِتش سِكشَن أبلايز تو مي.", "آي كان شو يو ذَ رِلَفَنت سِكشَن.", "ثانكس. هاو كان آي تشِك ذَ براجرِس أفتِروِردز؟", "كيب ذَ رِفِرَنس نَمبِر أند يوس ذَ ستاتَس بايج."], "V01-23-02": ["آي سَبمِتِد إت لاست ويك بَت هافِنت هيرد باك.", "دو يو هاف أ رِفِرَنس نَمبِر؟", "يِس. كود يو بوت مي ثرو تو ذَ رايت دِبارتمَنت؟", "آيل تشِك وِتش تيم هاندَلز ذات رِكوِست."], "V01-24-01": ["آيد لايك تو أسك أباوت أ تشارج آن ماي ستايتمَنت.", "وِتش ترانزاكشَن آر يو رِفيرنج تو؟", "ذِس وَن. آي دونت رِكَجنايز إت.", "آي كان إكسبلاين ذَ دِسكرِبشَن أند ذَ دايت شون هير.", "كود يو سِند مي أ برايكداون أُف ذَ تشارجَز؟", "يِس. آيل أولسو إكسبلاين هاو يو كان فالو إت أب."], "V01-24-02": ["وات دَز ذَ بالَسي كَفِر؟", "لِتس جو ثرو ذَ كَفِر أند إكسكلوجَنز.", "كود يو سِند مي رِتَن كانفِرمايشَن أُف ذَ تشاينج؟", "آيل إكسبلاين وات كان بي كَنفيرمد إن رايتنج."], "V01-25-01": ["آيم هافنج ترَبَل سايننج إن.", "وات هابَنز وِن يو تراي؟", "ذَ بايج كيبس فريزنج. آيف ترايد ريستارتنج إت.", "كود يو دِسكرايب ذَ إرِر مِسِج وِثاوت شِرنج يور باسوِرد؟", "يِس. كود يو توك مي ثرو ذَ نِكست ستِبس؟", "أُف كورس. لِتس تشِك وَن ثنج أت أ تايم."], "V01-25-02": ["ذَ فايل إز تو لارج تو أبلود.", "كود يو تشِك ذَ ألاود فايل سايز؟", "آيل تشِك. كود يو أولسو كَنفيرم ذات ذَ لنك وركس؟", "يِس. آيل لِت يو نو وات آي سي."], "V01-26-01": ["كود يو تِل مي أباوت يور إكسبِريَنس؟", "ماي إكسبِريَنس هاز ماينلي بِين إن براجِكت دِلِفِري.", "كود يو جِف مي أ ريسَنت إجزامبَل؟", "آيد بي هابي تو توك يو ثرو وَن. آي وركت كلوسلي وِذ ذَ تيم تو ريزالف أن إشو.", "وات دِد يو ليرن فرَم ذات؟", "ذَ إمبورتَنس أُف كلِر ريسبانسَبِلَتيز أند تايملي كَميونَكايشَن."], "V01-26-02": ["آيم فالونج أب آن آوِر كانفِرسايشَن لاست ويك.", "ثانكس فور جِتنج إن تَتش. وات وود يو لايك تو نو؟", "آيد لايك تو أندِرستاند ذَ نِكست ستِبس إن ذَ براسِس.", "آي كان إكسبلاين ذَ كيرَنت ستايج أند هاو وييل أبدايت يو."], "V01-27-01": ["آيد لايك تو إكسبلاين أ برابلَم وِذ ماي أوردِر.", "كود يو تِل مي وات هابَند؟", "ذَ آيتَم أرايفد دامَجد. وات آبشَنز آر أفايلَبَل؟", "آيل لوك إنتو إت أند إكسبلاين ذَ نِكست ستِبس.", "ثانكس. آيد برَفير أ رِبلايسمَنت إف ذاتس باسَبَل.", "آيل تشِك ذات أند كَنفيرم ذَ أفايلَبَل آبشَنز إن رايتنج."], "V01-27-02": ["آيف أولرِدي كانتاكتِد سَبورت توايس.", "دو يو هاف يور رِفِرَنس نَمبِر؟", "يِس. كود ذِس بي إسكَلايتِد تو ذَ أبروبريَت تيم؟", "آيل تشِك ذَ كايس أند إكسبلاين ذَ ريفيو براسِس."], "V01-28-01": ["إز ناو أ جود تايم تو توك؟", "آيم جاست هِدنج إنتو أ ميتنج. كود يو إيميل مي؟", "أُف كورس. آيل سِند يو ذَ دِتايلز.", "ثانكس. إز ذير أ دِدلاين؟", "كود يو لِت مي نو باي ثيرزدي؟", "يِس. آيل كول يو باك إف آي هاف إني كوِستشَنز."], "V01-28-02": ["آيم جِتنج إن تَتش أباوت آوِر أبوينتمَنت.", "ثانكس. هاف يو سِنت ذَ داكيَمِنت؟", "آي سِنْت ذا فايل وي ديسكَسْت.", "ثانكس. آيل ريفيو إتْ بيفور وي ميت."], "V01-29-01": ["دو يو فانسي جوينج فور أ ووك آفتِر وورك؟", "يِس. آيم تراينج تو جِت باك إنتو أ روتين.", "لِتس ستارت سلولي أند سي هاو وي جو.", "جود آيديَ. آيم أ بِت اوت أُف برِث أولرِدي.", "وي كان تايك أ شورت برايك. ذيرز نو رَش.", "ثانكس فور كيبنج مي كَمبَني."], "V01-29-02": ["ذات واز هاردِر ذان آي إكسبِكتَد.", "لِتس نات أوفِردو إت توداي.", "آيد لايك تو مايك ذِس أ رِجيَلِر ثنج.", "مي تو. شال وي تشِك آوِر سكِجولز؟"], "V01-30-01": ["آي نيد هِلب وِذ أن إيرجَنت برابلَم.", "بليز تِل مي وير يو آر.", "وير نِر ذَ ماين إنترَنس. آي كان دِسكرايب ذَ لوكايشَن.", "تِل مي وات هابَند.", "ذيرز بِين أن أكسَدَنت. آيل إكسبلاين إجزاكتلي وات آي كان سي.", "بليز ستاي آن ذَ لاين أند لِسَن تو ذَ إنسترَكشَنز."], "V01-30-02": ["ذيرز ووتِر كَمنج ثرو ذَ سيلنج.", "وير إن ذَ بِلدنج إز إت هابَننج؟", "إن ذَ كِتشَن. كود يو سِند سَموَن تو هِلب؟", "آيل إكسبلاين ذَ نِكست ستِب فور ريبورتنج ذِس."], "V01-31-01": ["آيم لوكنج فور أ مور إنِرجي إفِشَنت آبشَن.", "وي نيد تو واي أب ذَ كاستس أند بِنَفِتس.", "ذَ لونج تيرم إمباكت ماتِرز أز وِل.", "كود يو إكسبلاين وات ذيز فِجيِرز آر بايست آن؟", "آيل فايند ذَ سورس سو وي كان كَمبِر إت برابِرلي.", "جود. آيد لايك تو سي أ براكتَكَل بلان."], "V01-31-02": ["وات كان وي ريَلِستِكلي دو أز أ كَميونَتي؟", "وي كود ستارت باي فايندنج وايز تو رييوس مَتِريَلز.", "كود وي مِجِر ذَ أماونت أُف وايست بِفور أند آفتِر؟", "يِس. ذات وود هِلب أس تشِك ذَ رِزَلت."], "V01-32-01": ["هاف يو سين إنيثينج جود لايتلي؟", "يِس، أ درامَ. ذَ ستوري رِلي درو مي إن.", "واتس إت أباوت؟", "أ فامَلي تراينج تو ستارت أجِين. آي دونت وانت تو جِف ذَ إندنج أواي.", "وود يو رِكَمِند إت؟", "يِس، إف يو إنجوي ثوتفَل درامَز."], "V01-32-02": ["إت توك مي أ وايل تو جِت إنتو إت.", "دِد يو فِنِش إت؟", "يِس. باي ذَ إند، آي كودِنت بوت إت داون.", "آيل أد إت تو ماي ريدنج لِست."], "V01-33-01": ["كود يو تشِك وِذِر ماي فلايت إز ستِل آن تايم؟", "ذيرز أ دِلاي. لِت مي تشِك ذَ لايتَست أبدايت.", "آي هاف أ كَنِكتنج فلايت. آيم وريد آي مايت مِس إت.", "كود آي سي يور بوكنج رِفِرَنس؟", "أُف كورس. كود يو توك مي ثرو ذَ آبشَنز؟", "آيل تشِك واتس أفايلَبَل أند إكسبلاين ذَ نِكست ستِبس."], "V01-33-02": ["ماي سوتكايس هازِنت أرايفد. وير كان آي ريبورت إت؟", "آي كان هِلب يو هير. دو يو هاف ذَ باجَج رِسيت؟", "يِس. كود يو جِف مي أ رِفِرَنس نَمبِر فور ذَ ريبورت؟", "سيرتَنلي. كيب أ كابي أُف ذَ دِتايلز."], "V01-34-01": ["إكسكيوز مي، وود يو مايند برننج يور سيت باك أبرايت، بليز؟", "إز إت مايكنج إت دِفَكَلت فور يو تو سِت؟", "يِس، إتس أ بِت كرامبت باك هير.", "أُف كورس. آيل موف إت أب أ لِتَل.", "ثانكس فور أجَستنج إت. ذات جِفز مي أ لِتَل مور روم.", "نو برابلَم. ثانكس فور لِتنج مي نو."], "V01-34-02": ["آيم هافنج ترَبَل سِتنج كَمفِرتَبلي. كود يو هِلب؟", "تِل مي وات ذَ دِفَكَلتي إز.", "ذيرز فيري لِتَل سبايس إن فرَنت أُف مي. آر ذير إني آبشَنز؟", "لِت مي سي وات آي كان دو."], "V01-35-01": ["آي ثنك ذِس هاز سكاند أت أ دِفِرَنت برايس فرَم ذَ شِلف لايبَل.", "وِتش برايس دِد يو سي؟", "ذَ لايبَل شود أ سبِشَل. دَز إت أبلاي تو ذِس سايز؟", "آيل تشِك ذَ شِلف لايبَل فور يو.", "ثانك يو. كود يو تشِك ذات بِفور آي باي؟", "سيرتَنلي. ثانكس فور يور بايشَنس."], "V01-35-02": ["دو يو هاف إني مور أُف ذيز اوت ذَ باك؟", "آيل تشِك. وود أنَذِر براند وورك فور يو؟", "باسَبلي. آيم لوكنج فور سَمثينج وِثاوت أدَد شوجِر.", "لِتس كَمبِر ذَ لايبَلز."], "V01-36-01": ["آي ماي هاف مِسَندِرستود ذَ مِسِج أباوت ذَ إكسكيرجَن.", "وات وود يو لايك تو تشِك؟", "إز ذير إنيثينج وي نيد تو سِند إن بِفور فرايدي؟", "لِت مي تشِك ذَ مِسِج وِذ يو.", "كود يو توك مي ثرو ذَ بِرمِشَن فورم أز وِل؟", "أُف كورس. وي كان جو ثرو إت تَجِذِر."], "V01-36-02": ["كود وي دِسكَس هاو شيز سِتَلنج إن؟", "سيرتَنلي. وات هاف يو نوتَست أت هوم؟", "شي سيمز رِلَكتَنت تو توك أباوت سكول.", "لِتس أراينج أ تايم وِن وي كان توك برابِرلي."], "V01-37-01": ["آر وي وركنج أوف ذَ لايتَست ريفِجَن أُف ذَ درونج؟", "لِتس تشِك ذَ ريفِجَن نَمبِر فيرست.", "ذِس دِتايل دَزِنت لاين أب وِذ واتس شون آن ذَ بلان.", "وي نيد كلِرَفَكايشَن بِفور وي جو إني فيرذِر.", "هوز تايكنج أونِرشِب أُف ذات فالو أب؟", "آيل رايز إت وِذ ذَ براجِكت تيم أند كَنفيرم ذَ رِسبانس."], "V01-37-02": ["وير وايتنج آن كانفِرمايشَن أُف ذَ دِلِفِري تايم.", "إف ذات سلِبس، وات دَز إت مين فور ذَ نِكست ترايد؟", "وييل نيد تو ريفيو ذَ سيكوَنس وِذ ذَ تيم.", "بليز فلاج ذات إن ذَ هاندوفِر نوتس."], "V01-38-01": ["كود يو إكسبلاين وات ذِس سِكشَن إز أسكنج فور؟", "وِتش بارت وود يو لايك تو جو ثرو؟", "ذِس بارت هير. دو يو نيد ذَ أرِجَنَل داكيَمِنت؟", "لِت مي تشِك ذَ رِكوايرمَنتس فور يور أبلَكايشَن.", "ثانك يو. إز ذير إنيثينج مِسنج ذات وود هولد إت أب؟", "وي كان تشِك ذَ لِست تَجِذِر."], "V01-38-02": ["آيد لايك تو تشِك آن ذَ براجرِس أُف ماي أبلَكايشَن.", "دو يو هاف أ رِفِرَنس نَمبِر؟", "يِس. كود يو تِل مي وِذِر إنيثينج إلس إز نيدَد؟", "آيل تشِك ذَ رَكورد أند إكسبلاين ذَ نِكست ستِب."], "V01-39-01": ["إز ذِس أ نو أبلَكايشَن، أور شود آي يوس ذَ رِنوَل فورم؟", "لِتس تشِك وِتش براسِس أبلايز تو يور سِتشوايشَن.", "كود يو بوينت مي تو ذَ كيرَنت رِكوايرمَنتس؟", "آيل شو يو وير تو فايند ذَ رِلَفَنت إنفِرمايشَن.", "أند دَز أن أكنالِجمَنت مين إتس أبروفد؟", "وي شود تشِك ذَ إجزاكت وردنج أُف ذَ نوتَس."], "V01-39-02": ["آي نيد تو ريسكِجول ماي درايفنج تِست.", "دو يو هاف يور بوكنج رِفِرَنس؟", "يِس. كود يو إكسبلاين ذَ أفايلَبَل آبشَنز أند إني أبلَكَبَل في؟", "لِت مي تشِك ذَ بوكنج دِتايلز فيرست."], "V01-40-01": ["آي دونت سَبوز يو كود جِف مي أ هاند وِذ ذِس، كود يو؟", "آيد بي هابي تو هِلب، بَت آي كانت كَمِت تو ذات توداي.", "وود ذير بي إني فلِكسَبِلَتي آن ذَ تايمنج؟", "تومورو آفتِرنون وود وورك بِتِر فور مي.", "ذات سوتس مي تو. آي دونت وانت تو بوت يو اوت.", "نو ترَبَل. لِتس كَنفيرم ذَ تايم تومورو مورنينج."], "V01-40-02": ["آيم أفرايد ذيرز بِين أ مِكس أب وِذ ذَ بوكنج.", "وات دَز ذا كونفيرميشِن ساي؟", "آي بوكت فور تومورو، بَت ذَ كانفِرمايشَن سِز توداي.", "لِتس جو ثرو ذَ دِتايلز أند سي وات وي كان دو."], "V01-01-03": ["إز ذيس يور فيرست تايم أت ذا بوك سواب تو؟", "آي واز هير لاست مانث، أند ناو آي هيلب ست ذا تيبلز أب.", "هاو ديد يو جت إنفولفد إن أورجانايزينج إت؟", "آي ليفت أ ريكومنديشن إنسايد أ بوك أند ذي أورجانايزر إنفايتد مي تو هيلب.", "آي فايند ذات راذر إنتريجينج، أز آيف نيفر سين أ سواب وذ ريدرز نوتس.", "هاف أ لوك أت ذا تيبل باي ذا ويندو أند لت مي نو وات يو فايند."], "V01-07-03": ["ثانكس فور ذَ سوِفت رِسبانس أباوت ذَ ليك أندِر ذَ باثروم بايسَن.", "ذَ بلَمِر كان كَم بِتوين تو أند فور تومورو.", "آيل بي أت وورك، سو كود ماي سِستِر لِت ذَ بلَمِر إن؟", "ذاتس فاين إف يو كَنفيرم هير نايم أند فون نَمبِر إن رايتنج.", "كود يو سِند هير أ هِدز أب وِن ذَ بلَمِر إز آن ذَ واي؟", "آيل أسك ذَ بلَمِر تو تِكست هير بِفور أرايفنج."], "V01-10-03": ["كان وي توك أباوت ذَ فوتو يو بوستِد إن ذَ جروب تشات؟", "آي ثوت إت واز فاين تو شِر، بَت آي شودَف تشِكت وِذ يو.", "إتس نَن أُف ماي بِزنَس وات يو بوست أباوت يِرسِلف، بَت بليز أسك بِفور شِرنج بِكتشِرز أُف مي.", "فِر إنَف، آيل تايك إت داون ناو.", "ثانكس، آي أبريشيايت يو هيرنج مي اوت.", "آيل تشِك وِذ يو فيرست نِكست تايم."], "V01-16-03": ["ذَ أفِرِج وايت فِل باي فور مِنَتس أت ذَ بايلَت سايت.", "دو يو ثنك وييد سي ذَ سايم رِزَلت إلسوِر؟", "ذات رِماينز تو بي سين.", "كود وي تِست إت أت أ بِزيِر سايت بِفور درونج أ وايدِر كَنكلوجَن؟", "يِس، ذات وود تِل أس وِذِر ذَ رِزَلت هولدز أب أندِر دِفِرَنت كَندِشَنز.", "لِتس دِسكرايب ذيز فايندنز أز برِلِمَنِري فور ناو."], "V01-17-03": ["كود وي بوت أكسِس تو ذَ هول آن ذَ أجِندَ فور ذَ نِكست كاونسَل ميتنج؟", "يِس، كود يو تِل مي وات يو نوتَست أت ذَ لاست ميتنج؟", "ذَ سايد إنترَنس هاد أ رامب، بَت سَم تشِرز ور بلاكنج إت.", "آيل أسك ذَ فِنيو تو كيب إت كلِر سو ذيرز أنِمبيدِد أكسِس تو ذَ هول.", "كود وي أولسو بوت أ نوت أباوت ذَ سايد إنترَنس آن ذَ ميتنج نوتَس؟", "جود آيديَ، آيل أد دِرِكشَنز تو ذَ نوتَس بِفور إت جوز اوت."], "V01-20-03": ["كود آي برنج أ شورت درافت تو يور أوفِس آوِرز نِكست ويك؟", "أُف كورس، وات كايند أُف فيدباك وود بي موست يوسفَل؟", "آيد لايك تو تشِك وِذِر ماي إنترَدَكشَن سِتس أب ذَ آرجيَمَنت كلِرلي.", "برنج ذَ إنترَدَكشَن أند وَن بارَجراف يور فايندنج دِفَكَلت.", "شود آي سبيك تو ماي توتِر أز وِل أباوت ذَ أساينمَنت رِكوايرمَنتس؟", "يِس، كَنفير وِذ يور توتِر إف يور أنشور وات ذَ أساينمَنت إكسبِكتس."], "V01-26-03": ["كان يو دِسكرايب أ رِزَلت يور تيم أتشيفد أندِر برِشِر؟", "وي كلِرد أ باكلاج أُف أوردِرز إن تو ويكس دورنج آوِر بِزيَست مَنث.", "وات دِد يو بيرسَنَلي كَنترِبيوت تو ذات رِزَلت؟", "آي كِبت أ شِرد لوج أُف أوردِرز آن هولد سو وي نو وات نيدَد أتِنشَن.", "هو إلس هِلبت مايك ذَ تشاينج وورك؟", "وي كودِنت هاف دَن إت وِثاوت ذَ وِرهاوس تيم تشِكنج ذَ ستاك إفري مورنينج."], "V01-33-03": ["ماي فلايت لاندَد لايت، أند ذَ جايت فور ماي كَنِكشَن كلوزِز إن هاف أن آوِر.", "ذَ كوِكِست روت إز ثرو ذَ ترانسفير كورَدِر آن يور لِفت.", "دو آي نيد تو بِك أب ماي سوتكايس بِفور آي جو تو ذَ جايت؟", "إتس تاجد ثرو تو داروِن، سو إتَل بي ترانسفيرد تو يور نِكست فلايت.", "وير كان آي تشِك ذَ جايت نَمبِر وَنس آيم ثرو؟", "ذيرز أ دِبارتشِرز سكرين جاست بِفور يو ريتش ذَ جايتس."]};
  var KX_TRY = {"V01-01": {"q1": "You want to greet a neighbour informally. Which question fits?", "opts": ["How’s it going?", "That sounds like a lot of fun.", "It was good talking to you."], "correct": 0, "q2": "What have you _____ lately?", "q2ans": ["been up to"], "q3": "You meet an old colleague outside a café. Ask about their recent activities, react to the answer, and finish the conversation politely.", "q4": "You bump into an old friend you haven’t seen for ages. What do you say first?", "q4ar": "قابلت صديقًا قديمًا لم تره منذ زمن طويل. ماذا تقول أولًا؟", "q4opts": ["How’s it going? Long time no see!", "It was good talking to you.", "Please call me Mohsen."], "q4correct": 0}, "V01-02": {"q1": "A colleague speaks, but you miss the final word. What should you say?", "opts": ["Just to be clear, do you mean Friday?", "Sorry, that came out wrong.", "Sorry, I didn’t catch the last word."], "correct": 2, "q2": "Your voice is _____.", "q2ans": ["breaking up"], "q3": "A caller gives you an appointment time, but you cannot hear it clearly. Ask them to repeat it, check the time, and confirm the date.", "q4": "Someone on the phone speaks too fast. What do you say?", "q4ar": "يتحدث شخص على الهاتف بسرعة كبيرة. ماذا تقول؟", "q4opts": ["That sounds like a lot of fun.", "Could you say that again, please?", "It was good talking to you."], "q4correct": 1}, "V01-03": {"q1": "You need to check your schedule before answering an invitation. Which sentence promises a later reply?", "opts": ["I’m afraid I can’t make it tonight.", "I’ll get back to you this afternoon.", "Are you free on Saturday evening?"], "correct": 1, "q2": "I’ll _____ this afternoon.", "q2ans": ["get back to you"], "q3": "Invite a friend out. They cannot make the first date. Offer a different time and agree who will confirm the booking.", "q4": "You want to delay a meeting until Monday. What do you say?", "q4ar": "تريد تأجيل اجتماع إلى يوم الاثنين. ماذا تقول؟", "q4opts": ["Could we put it off until Monday?", "I’ll get back to you this afternoon.", "Are you free on Saturday evening?"], "q4correct": 0}, "V01-04": {"q1": "You want the sauce served separately. Which sentence makes this request?", "opts": ["Could we have the dressing on the side?", "Could I get this to take away?", "Could I have poached eggs on toast?"], "correct": 0, "q2": "Could we have the dressing _____?", "q2ans": ["on the side"], "q3": "Order a main dish, ask about one ingredient, request a change, and ask for the bill. Swap roles and repeat.", "q4": "You want your coffee without sugar. What do you say?", "q4ar": "تريد قهوتك بدون سكر. ماذا تقول؟", "q4opts": ["Could I have it without sugar, please?", "Could I get this to take away?", "Could I have poached eggs on toast?"], "q4correct": 0}, "V01-05": {"q1": "You need a larger total income to cover basic bills. Which sentence describes the problem?", "opts": ["Do you have this in a smaller size?", "Could I have a receipt, please?", "I’m finding it hard to make ends meet."], "correct": 2, "q2": "I’m finding it hard to _____.", "q2ans": ["make ends meet"], "q3": "Ask about a size, try an item on, ask for a cheaper alternative, and complete the purchase politely.", "q4": "A jacket costs more than you planned to spend. What do you say?", "q4ar": "سعر الجاكيت أعلى مما خططت لإنفاقه. ماذا تقول؟", "q4opts": ["Do you have a cheaper alternative?", "Could I have a receipt, please?", "I’m finding it hard to make ends meet."], "q4correct": 0}, "V01-06": {"q1": "You are offering to collect a friend by car. Which sentence is suitable?", "opts": ["Shall we take the car for a spin?", "I’ll pick you up outside the entrance.", "We got held up in traffic."], "correct": 1, "q2": "I’ll _____ outside the entrance.", "q2ans": ["pick you up"], "q3": "Arrange a lift, specify where to meet, explain a traffic delay, and give an updated arrival time.", "q4": "Your passenger is waiting outside, but you are running late. What do you say?", "q4ar": "راكبك ينتظرك بالخارج، لكنك متأخر. ماذا تقول؟", "q4opts": ["We got held up in traffic.", "I’m running a bit late — I’ll be there in ten minutes.", "Shall we take the car for a spin?"], "q4correct": 1}, "V01-07": {"q1": "You want an agent to explain each part of a rental document. Which sentence should you use?", "opts": ["Could you go through the agreement with me?", "When would be a good time to come round?", "Thanks for sorting that out so quickly."], "correct": 0, "q2": "The kitchen tap _____.", "q2ans": ["keeps dripping"], "q3": "Report one household fault. Explain when it started and agree a time for someone to inspect it.", "q4": "The bathroom tap is dripping again. What do you tell the agent?", "q4ar": "صنبور الحمام يقطر مرة أخرى. ماذا تقول للوكيل؟", "q4opts": ["The kitchen tap keeps dripping.", "Thanks for sorting that out so quickly.", "When would be a good time to come round?"], "q4correct": 0}, "V01-08": {"q1": "You have missed a project update and want the current information. Which sentence fits?", "opts": ["I’ll get right on it.", "We’re a bit short-staffed this week.", "Could you bring me up to speed?"], "correct": 2, "q2": "Please _____.", "q2ans": ["bring me up to speed"], "q3": "Open a short meeting, ask for an update, offer help, and agree one action with a deadline.", "q4": "Your manager asks if you can finish the report today. You are not sure. What do you say?", "q4ar": "سألتك مديرتك إن كنت تستطيع إنهاء التقرير اليوم، وأنت غير متأكد. ماذا تقول؟", "q4opts": ["I’ll get right on it.", "Let me check my workload first.", "Could you bring me up to speed?"], "q4correct": 1}, "V01-09": {"q1": "You need until tomorrow before making a decision. Which phrase should you use?", "opts": ["Could we break the task down into smaller steps?", "Let me sleep on it.", "We need to look into what went wrong."], "correct": 1, "q2": "I’ve _____.", "q2ans": ["slept on it", "got a lot on my plate"], "q3": "Explain that you are busy, ask which task matters most, and offer a realistic schedule for the remaining work.", "q4": "A colleague offers you extra work, but you already have too much. What do you say?", "q4ar": "عرض عليك زميل عملًا إضافيًا، لكن لديك الكثير بالفعل. ماذا تقول؟", "q4opts": ["Let me sleep on it.", "I’ve got a lot on my plate at the moment.", "We need to look into what went wrong."], "q4correct": 1}, "V01-10": {"q1": "A friend wants reassurance that you will support them. Which sentence fits?", "opts": ["You can count on me.", "Let’s take a breather.", "I’m sorry I snapped at you."], "correct": 0, "q2": "You can _____.", "q2ans": ["count on me"], "q3": "Tell a friend about a difficult day. The listener offers support. Practise one polite boundary and one specific apology.", "q4": "You spoke sharply to a friend and want to apologise. What do you say?", "q4ar": "تحدثت بحدة مع صديق وتريد الاعتذار. ماذا تقول؟", "q4opts": ["You can count on me.", "Let’s take a breather.", "I’m sorry I snapped at you."], "q4correct": 2}, "V01-11": {"q1": "You want instructions written so that you can remember them. Which sentence fits?", "opts": ["I’d like to book an appointment.", "I’ve got a small cut on my palm.", "Could you write that down for me?"], "correct": 2, "q2": "Could you _____ for me?", "q2ans": ["write that down"], "q3": "Book an appointment, describe a body part and a symptom, say when it started, and request written instructions.", "q4": "You need to see a doctor about a sore throat. What do you say when you call?", "q4ar": "تحتاج إلى رؤية طبيب بسبب التهاب في الحلق. ماذا تقول عند الاتصال؟", "q4opts": ["I’d like to book an appointment.", "Could you write that down for me?", "I’ve got a small cut on my palm."], "q4correct": 0}, "V01-12": {"q1": "The wind is getting stronger. Which sentence expresses that change?", "opts": ["Could we cut down on single-use plastic?", "The wind’s picking up.", "We need a break from the hustle and bustle."], "correct": 1, "q2": "The wind’s _____.", "q2ans": ["picking up"], "q3": "Discuss the weather, suggest an outdoor plan, change the route, and explain why.", "q4": "You are planning a picnic, but dark clouds are gathering. What do you say?", "q4ar": "تخطط لنزهة، لكن الغيوم الداكنة تتجمع. ماذا تقول؟", "q4opts": ["The wind’s picking up.", "Could we cut down on single-use plastic?", "We need a break from the hustle and bustle."], "q4correct": 0}, "V01-13": {"q1": "You want to say politely that an activity is not your preference. Which sentence fits?", "opts": ["That’s not really my cup of tea.", "What do you like doing outside work?", "That tradition has been passed down through the family."], "correct": 0, "q2": "That tradition has been _____ through the family.", "q2ans": ["passed down"], "q3": "Ask about a hobby, describe one family tradition, disagree gently about a preference, and thank the host.", "q4": "A friend invites you to a karaoke night, but singing is not your thing. What do you say?", "q4ar": "دعاك صديق إلى ليلة كاريوكي، لكن الغناء ليس من اهتماماتك. ماذا تقول؟", "q4opts": ["That’s not really my cup of tea.", "What do you like doing outside work?", "That tradition has been passed down through the family."], "q4correct": 0}, "V01-14": {"q1": "You need to state that a claim is not independently confirmed. Which sentence fits?", "opts": ["The statement drew attention to the main concerns.", "The proposal has drawn mixed reactions.", "That claim hasn’t been independently verified."], "correct": 2, "q2": "According to the report, the minister has _____.", "q2ans": ["stepped down"], "q3": "Discuss a fictional news story. Attribute the claim, identify one unknown detail, and ask for another source.", "q4": "A headline sounds dramatic, but you have not seen proof. What do you say?", "q4ar": "يبدو عنوان خبر مثيرًا، لكنك لم ترَ دليلًا. ماذا تقول؟", "q4opts": ["The statement drew attention to the main concerns.", "That claim hasn’t been independently verified.", "The proposal has drawn mixed reactions."], "q4correct": 1}, "V01-15": {"q1": "You want someone to explain a technical report step by step. Which sentence fits?", "opts": ["The two systems need to work in tandem.", "Could you walk me through the main findings?", "The tender closes at noon on Friday."], "correct": 1, "q2": "Could you _____ the main findings?", "q2ans": ["walk me through"], "q3": "Explain one observed issue to a client, state what is still uncertain, and agree the next written update.", "q4": "A client sends a long technical report. What do you ask?", "q4ar": "أرسل إليك عميل تقريرًا فنيًا طويلًا. ماذا تسأل؟", "q4opts": ["The two systems need to work in tandem.", "Could you walk me through the main findings?", "The tender closes at noon on Friday."], "q4correct": 1}, "V01-16": {"q1": "You agree with only part of a suggestion. Which sentence introduces that position?", "opts": ["I agree with you up to a point.", "What makes you say that?", "There’s more to it than meets the eye."], "correct": 0, "q2": "I agree with you _____.", "q2ans": ["up to a point"], "q3": "Compare two options. Give partial agreement, ask for a reason, mention one missing detail, and suggest the next step.", "q4": "You partly agree with a colleague’s idea, but not fully. What do you say?", "q4ar": "توافق جزئيًا على فكرة زميل، لكن ليس تمامًا. ماذا تقول؟", "q4opts": ["I agree with you up to a point.", "What makes you say that?", "There’s more to it than meets the eye."], "q4correct": 0}, "V01-17": {"q1": "You want to ask about a party’s principles. Which sentence fits?", "opts": ["Let’s focus on the policy rather than the person.", "The result was closer than expected.", "What does the party stand for?"], "correct": 2, "q2": "What does the party _____?", "q2ans": ["stand for"], "q3": "Compare two fictional policies. Ask about funding, express one priority, and disagree respectfully.", "q4": "You want to know what a candidate believes in. What do you ask?", "q4ar": "تريد أن تعرف ما يؤمن به المرشح. ماذا تسأل؟", "q4opts": ["Let’s focus on the policy rather than the person.", "The result was closer than expected.", "What does the party stand for?"], "q4correct": 2}, "V01-18": {"q1": "You want to describe reducing optional spending. Which sentence fits?", "opts": ["There’s a gap between the forecast and the actual figures.", "We’re trying to cut back on non-essential spending.", "We need to set some money aside for unexpected bills."], "correct": 1, "q2": "We’re trying to _____ non-essential spending.", "q2ans": ["cut back on"], "q3": "Discuss a fictional household budget. Describe one change, compare a cost, and propose one adjustment.", "q4": "Prices keep rising and your budget is tight. What do you say?", "q4ar": "الأسعار تستمر في الارتفاع وميزانيتك ضيقة. ماذا تقول؟", "q4opts": ["There’s a gap between the forecast and the actual figures.", "We’re trying to cut back on non-essential spending.", "We need to set some money aside for unexpected bills."], "q4correct": 1}, "V01-19": {"q1": "You need to know the homework submission time. Which sentence fits?", "opts": ["When does the homework need to be handed in?", "He’s starting to take part more confidently.", "What would you suggest we work on at home?"], "correct": 0, "q2": "When does the homework need to be _____?", "q2ans": ["handed in"], "q3": "Meet a teacher, ask about progress, raise one concern, and agree one next step.", "q4": "Your child’s teacher asks how things are going at home. What do you ask?", "q4ar": "سألتك معلمة طفلك عن سير الأمور في المنزل. ماذا تسأل؟", "q4opts": ["When does the homework need to be handed in?", "He’s starting to take part more confidently.", "What would you suggest we work on at home?"], "q4correct": 2}, "V01-20": {"q1": "You want a smaller, more focused research topic. Which sentence fits?", "opts": ["The feedback helped me see where I went wrong.", "Could you clarify the assessment criteria?", "I’m trying to narrow down my topic."], "correct": 2, "q2": "I’m trying to _____ my topic.", "q2ans": ["narrow down"], "q3": "Ask a tutor about a task, explain one uncertainty, and request an example or source.", "q4": "Your essay topic is too broad. What do you tell your tutor?", "q4ar": "موضوع مقالك واسع جدًا. ماذا تقول لمعلمتك؟", "q4opts": ["The feedback helped me see where I went wrong.", "Could you clarify the assessment criteria?", "I’m trying to narrow down my topic."], "q4correct": 2}, "V01-21": {"q1": "You want to alternate a household job. Which sentence fits?", "opts": ["We don’t have to solve everything tonight.", "Let’s take turns cooking this week.", "Let’s agree on a routine that works for everyone."], "correct": 1, "q2": "Let’s _____ cooking this week.", "q2ans": ["take turns"], "q3": "Agree on two household responsibilities, ask for help with one task, and thank the other person.", "q4": "You want to share the cooking fairly this week. What do you suggest?", "q4ar": "تريد تقاسم الطهي بعدل هذا الأسبوع. ماذا تقترح؟", "q4opts": ["We don’t have to solve everything tonight.", "Let’s take turns cooking this week.", "Let’s agree on a routine that works for everyone."], "q4correct": 1}, "V01-22": {"q1": "You want to volunteer to help. Which sentence fits?", "opts": ["I’d be happy to lend a hand.", "Thanks for looking out for us.", "It’s good to have people we can turn to."], "correct": 0, "q2": "We’re _____ a small event.", "q2ans": ["putting together"], "q3": "Introduce yourself to a neighbour, invite them to an event, and offer one specific task you can help with.", "q4": "You are organising a street party and need help with chairs. What do you say to a neighbour?", "q4ar": "تنظم حفلة في الشارع وتحتاج مساعدة في الكراسي. ماذا تقول لجارك؟", "q4opts": ["I’d be happy to lend a hand.", "Could you lend me a hand with the chairs?", "It’s good to have people we can turn to."], "q4correct": 1}, "V01-23": {"q1": "You need an update on a submitted request. Which sentence fits?", "opts": ["Thank you. I’ll keep a copy for my records.", "I’m not sure which section applies to me.", "How can I check the progress of my application?"], "correct": 2, "q2": "I submitted it last week but haven’t _____.", "q2ans": ["heard back"], "q3": "Explain a service request, ask about the form, confirm the next step, and request a reference number.", "q4": "You submitted a form two weeks ago and heard nothing. What do you ask?", "q4ar": "قدمت نموذجًا قبل أسبوعين ولم تسمع شيئًا. ماذا تسأل؟", "q4opts": ["Thank you. I’ll keep a copy for my records.", "How can I check the progress of my application?", "I’m not sure which section applies to me."], "q4correct": 1}, "V01-24": {"q1": "You need a detailed list of fees. Which sentence fits?", "opts": ["Could I set up a direct debit?", "Could you send me a breakdown of the charges?", "I’d like to ask about a charge on my statement."], "correct": 1, "q2": "Could you send me _____ of the charges?", "q2ans": ["a breakdown"], "q3": "Query a charge, ask for a clear explanation, request written details, and confirm a follow-up contact.", "q4": "An unknown charge appears on your bank statement. What do you ask?", "q4ar": "ظهرت رسوم غير معروفة في كشف حسابك البنكي. ماذا تسأل؟", "q4opts": ["Could I set up a direct debit?", "I’d like to ask about a charge on my statement.", "Could you send me a breakdown of the charges?"], "q4correct": 1}, "V01-25": {"q1": "You want spoken guidance through a process. Which sentence fits?", "opts": ["Could you talk me through the steps?", "Who can see the information I share here?", "I think I’ve clicked the wrong button."], "correct": 0, "q2": "I need to _____ my files before making changes.", "q2ans": ["back up"], "q3": "Describe a sign-in problem, state what you tried, ask for guidance, and confirm the result.", "q4": "Your computer keeps freezing when you open a large file. What do you tell support?", "q4ar": "جهاز الكمبيوتر يتجمد عند فتح ملف كبير. ماذا تقول للدعم الفني؟", "q4opts": ["Could you talk me through the steps?", "I think I’ve clicked the wrong button.", "My computer keeps freezing when I open large files."], "q4correct": 2}, "V01-26": {"q1": "You want to ask how performance will be judged early in a role. Which sentence fits?", "opts": ["Could you explain how the team is structured?", "I’d welcome the opportunity to discuss the role further.", "What would success look like in the first six months?"], "correct": 2, "q2": "I’m looking for a role where I can _____ more responsibility.", "q2ans": ["take on"], "q3": "Describe a real experience, explain one action and result, ask about the role, and close professionally.", "q4": "At the end of an interview, the interviewer asks if you have questions. What do you ask?", "q4ar": "في نهاية المقابلة، سألتك المحاوِرة إن كانت لديك أسئلة. ماذا تسأل؟", "q4opts": ["Could you explain how the team is structured?", "What would success look like in the first six months?", "I’d welcome the opportunity to discuss the role further."], "q4correct": 1}, "V01-27": {"q1": "You want a case reviewed by another team. Which sentence fits?", "opts": ["What options are available to resolve this?", "Could this be escalated to the appropriate team?", "I’d like to explain a problem with my order."], "correct": 1, "q2": "Could you _____ it for me?", "q2ans": ["look into"], "q3": "Report a problem, request an outcome, ask for an update time, and confirm the agreement.", "q4": "Support has not replied to your complaint for a week. What do you ask?", "q4ar": "لم يرد الدعم على شكواك منذ أسبوع. ماذا تسأل؟", "q4opts": ["What options are available to resolve this?", "Could this be escalated to the appropriate team?", "I’d like to explain a problem with my order."], "q4correct": 1}, "V01-28": {"q1": "You want someone to return your phone call. Which sentence fits?", "opts": ["Could you ask her to call me back?", "I’ve attached the file we discussed.", "Could you let me know by Thursday?"], "correct": 0, "q2": "Could you ask her to _____?", "q2ans": ["call me back"], "q3": "Make a short call, explain the purpose, agree an email follow-up, and state a deadline.", "q4": "You call a colleague, but she is in a meeting. What do you say?", "q4ar": "اتصلت بزميلة، لكنها في اجتماع. ماذا تقول؟", "q4opts": ["Could you ask her to call me back?", "I’ve sent the file we discussed.", "Could you let me know by Thursday?"], "q4correct": 0}, "V01-29": {"q1": "You want to ask someone to accompany you. Which sentence invites them?", "opts": ["Could we take a short break?", "I’d rather focus on consistency than speed.", "Do you fancy going for a walk after work?"], "correct": 2, "q2": "I’m trying to _____ a routine.", "q2ans": ["get back into"], "q3": "Invite a friend to an activity, explain your level, request a break, and suggest another session.", "q4": "After your first gym session your muscles ache. What do you say to the trainer?", "q4ar": "بعد أول جلسة في النادي الرياضي، عضلاتك تؤلمك. ماذا تقول للمدرب؟", "q4opts": ["Could we take a short break?", "I’d rather focus on consistency than speed.", "That was harder than I expected."], "q4correct": 2}, "V01-30": {"q1": "You do not know an exact detail. Which sentence avoids guessing?", "opts": ["Could you send someone to help?", "I’m not sure, so I don’t want to guess.", "I’ll explain exactly what I can see."], "correct": 1, "q2": "The power has _____ in the building.", "q2ans": ["gone out"], "q3": "Give a fictional location, describe an observed problem, ask for help, and request repetition of an instruction.", "q4": "You smell gas in the kitchen and need urgent help. What do you say on the phone?", "q4ar": "شممت رائحة غاز في المطبخ وتحتاج مساعدة عاجلة. ماذا تقول على الهاتف؟", "q4opts": ["Could you send someone to help?", "I’m not sure, so I don’t want to guess.", "I’ll explain exactly what I can see."], "q4correct": 0}, "V01-31": {"q1": "You want to compare advantages and costs carefully. Which sentence fits?", "opts": ["We need to weigh up the costs and benefits.", "Small changes can add up over time.", "We’re trying to reduce the amount of waste we produce."], "correct": 0, "q2": "We need to _____ the costs and benefits.", "q2ans": ["weigh up"], "q3": "Compare two fictional environmental options. Ask about evidence, mention a trade-off, and propose a practical next step.", "q4": "You are choosing between two energy plans. What do you say?", "q4ar": "تختار بين خطتي طاقة. ماذا تقول؟", "q4opts": ["We need to weigh up the costs and benefits.", "Small changes can add up over time.", "We’re trying to reduce the amount of waste we produce."], "q4correct": 0}, "V01-32": {"q1": "You want to avoid revealing how a story finishes. Which sentence fits?", "opts": ["The characters felt believable.", "Could we put the subtitles on?", "I don’t want to give the ending away."], "correct": 2, "q2": "I don’t want to _____.", "q2ans": ["give the ending away"], "q3": "Recommend a book or film, explain what you liked, mention one reservation, and avoid revealing the ending.", "q4": "A friend asks how a film ends, but you don’t want to spoil it. What do you say?", "q4ar": "سألك صديق عن نهاية فيلم، لكنك لا تريد إفسادها. ماذا تقول؟", "q4opts": ["The characters felt believable.", "Could we put the subtitles on?", "I don’t want to give the ending away."], "q4correct": 2}, "V01-33": {"q1": "You want staff to explain the alternatives step by step. Which sentence fits?", "opts": ["Is my luggage checked through to the final destination?", "Could you talk me through the options if I miss the connection?", "Could I have the updated itinerary in writing, please?"], "correct": 1, "q2": "I can’t _____ the announcement. Which flight was it for?", "q2ans": ["make out"], "q3": "Explain a delayed connection. Ask about baggage, the next option and written confirmation.", "q4": "Your flight is delayed and your connection is tight. What do you ask at the desk?", "q4ar": "تأخرت رحلتك ووقت الربط ضيق. ماذا تسأل عند المكتب؟", "q4opts": ["Is my luggage checked through to the final destination?", "Could you talk me through the options if I miss the connection?", "Could I have the updated itinerary in writing, please?"], "q4correct": 1}, "V01-34": {"q1": "You want the seat ahead returned to an upright position politely. Which sentence fits?", "opts": ["Excuse me, would you mind bringing your seat back upright, please?", "Could we keep the aisle clear for people coming through?", "Could I have some water when you have a moment, please?"], "correct": 0, "q2": "Could we _____ for people coming through?", "q2ans": ["keep the aisle clear"], "q3": "Ask a passenger to adjust a seat. Give a brief reason, acknowledge their help and practise a calm reply.", "q4": "The passenger in front reclines their seat suddenly. What do you say?", "q4ar": "أمال الراكب أمامك مقعده فجأة. ماذا تقول؟", "q4opts": ["Excuse me, would you mind bringing your seat back upright, please?", "Could we keep the aisle clear for people coming through?", "Could I have some water when you have a moment, please?"], "q4correct": 0}, "V01-35": {"q1": "You want to query a possible price mismatch politely. Which sentence fits?", "opts": ["Could I have a receipt in case I need to return anything?", "Does the special apply to this size as well?", "I think this has scanned at a different price from the shelf label."], "correct": 2, "q2": "If that brand is _____, what would you suggest instead?", "q2ans": ["out of stock"], "q3": "Find an unavailable product, ask for a substitute, then query a shelf-price difference.", "q4": "The price at the till is higher than the shelf label. What do you say?", "q4ar": "السعر عند الصندوق أعلى من سعر الرف. ماذا تقول؟", "q4opts": ["Could I have a receipt in case I need to return anything?", "Does the special apply to this size as well?", "I think this has scanned at a different price from the shelf label."], "q4correct": 2}, "V01-36": {"q1": "You want to ask about a child adapting to a new school. Which sentence fits?", "opts": ["Could you let me know if this becomes a pattern?", "Could we set up a time to discuss how she’s settling in?", "Who should I notify if our pickup arrangements change?"], "correct": 1, "q2": "Could we set up a time to discuss how she’s _____?", "q2ans": ["settling in"], "q3": "Explain an absence, clarify one school message and arrange a conversation about settling in.", "q4": "Your daughter is nervous about her first day at a new school. What do you ask the office?", "q4ar": "ابنتك متوترة بشأن أول يوم في مدرسة جديدة. ماذا تسأل مكتب المدرسة؟", "q4opts": ["Could you let me know if this becomes a pattern?", "Could we set up a time to discuss how she’s settling in?", "Who should I notify if our pickup arrangements change?"], "q4correct": 1}, "V01-37": {"q1": "You want to verify that the team is using the current drawing. Which sentence fits?", "opts": ["Are we working off the latest revision of the drawing?", "We’re waiting on confirmation of the delivery time.", "Who’s taking ownership of that follow-up?"], "correct": 0, "q2": "This detail doesn’t _____ what’s shown on the plan.", "q2ans": ["line up with"], "q3": "Raise a drawing discrepancy, ask who will follow up and confirm the handover message.", "q4": "The drawing on site shows a different measurement from the plan. What do you ask?", "q4ar": "الرسم في الموقع يعرض قياسًا مختلفًا عن المخطط. ماذا تسأل؟", "q4opts": ["Are we working off the latest revision of the drawing?", "We’re waiting on confirmation of the delivery time.", "Who’s taking ownership of that follow-up?"], "q4correct": 0}, "V01-38": {"q1": "You want a number that lets you track the request later. Which sentence fits?", "opts": ["Just so I’m clear, what do I need to do next?", "This is the document I was asked to bring in.", "Could I have a reference number so I can follow up later?"], "correct": 2, "q2": "Is there anything missing that would _____?", "q2ans": ["hold it up", "hold the application up"], "q3": "Clarify a document request, ask whether anything is missing and obtain a reference number.", "q4": "You are at the counter and the officer asks for one more document. What do you ask?", "q4ar": "أنت عند الشباك وطلبت منك الموظفة مستندًا آخر. ماذا تسأل؟", "q4opts": ["Just so I’m clear, what do I need to do next?", "This is the document I was asked to bring in.", "Could I have a reference number so I can follow up later?"], "q4correct": 0}, "V01-39": {"q1": "You want to distinguish an acknowledgement from an approval. Which sentence fits?", "opts": ["Could you point me to the current eligibility requirements?", "Does this mean it’s approved, or only that it’s been received?", "Could you explain the next steps if further information is requested?"], "correct": 1, "q2": "I’d like to _____ a licence. Where should I start?", "q2ans": ["apply for"], "q3": "Ask about a licence application, clarify receipt versus approval and confirm how to follow up.", "q4": "You want to renew your licence, but you are not sure of the steps. What do you ask?", "q4ar": "تريد تجديد رخصتك، لكنك غير متأكد من الخطوات. ماذا تسأل؟", "q4opts": ["Could you point me to the current eligibility requirements?", "Does this mean it’s approved, or only that it’s been received?", "Could you explain the next steps if further information is requested?"], "q4correct": 2}, "V01-40": {"q1": "You want to suggest a compromise that suits both people. Which sentence fits?", "opts": ["Could we meet halfway and choose a time that suits us both?", "I don’t want to put you out. Let me know if it’s inconvenient.", "I’d be happy to help, but I can’t commit to that today."], "correct": 0, "q2": "Could we _____ and choose a time that suits us both?", "q2ans": ["meet halfway"], "q3": "Decline a request politely, suggest an alternative and check that both people understand the agreement.", "q4": "Your friend wants Saturday, but you can only do Sunday. What do you suggest?", "q4ar": "صديقك يريد السبت، لكنك لا تستطيع إلا الأحد. ماذا تقترح؟", "q4opts": ["Could we meet halfway and choose a time that suits us both?", "I don’t want to put you out. Let me know if it’s inconvenient.", "I’d be happy to help, but I can’t commit to that today."], "q4correct": 0}};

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
    "li.dialogue-line.kx-rec-current{background:#fdecea;border-radius:8px}",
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
  topBtn.id = "kxRecordWholeTop";
  if (controls) controls.appendChild(topBtn);

  var banner = el("div", "kx-record-banner");
  banner.innerHTML =
    '<p class="kx-banner-title">● Record the whole dialogue · سجّل الحوار كاملًا</p>' +
    '<p class="kx-banner-sub">Read the whole dialogue aloud, line by line. You will get a pronunciation report for every line. · اقرأ الحوار كاملًا بصوت عالٍ، سطرًا بعد سطر، وستحصل على تقرير نطق لكل سطر.</p>';
  var wholeBtn = el("button", "kx-btn-record-whole", "● Record the whole dialogue · سجّل الحوار كاملًا");
  wholeBtn.type = "button";
  wholeBtn.id = "kxRecordWhole";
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

  var KX_FIX_TIPS = {
    "haven’t": "haven’t — say HAV-unt (the “t” is soft, don’t say “have not”).",
    "ages": "ages — say AY-jiz (long “a”, soft “g”).",
    "enjoying": "enjoying — stress the second part: en-JOY-ing.",
    "definitely": "definitely — say DEF-in-it-lee (the “t” is light).",
    "message": "message — say MESS-ij (the “a” is a short “i”).",
    "going": "going — say GO-ing (the “g” at the end is soft).",
    "through": "through — say THROO (the “gh” is silent).",
    "though": "though — say THOH (the “gh” is silent).",
    "thought": "thought — say THAWT (the “gh” is silent).",
    "enough": "enough — say in-NUFF (the “gh” sounds like “f”).",
    "schedule": "schedule — say SHED-yool (British) or SKED-yool (American).",
    "comfortable": "comfortable — say KUMF-tuh-bul (only 3 beats, not “com-for-ta-ble”)."
  };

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
  var chapterId = livePageId.split("-").slice(0, 2).join("-");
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

    kxBuildMcq(trySec, "1", tryData.q1, null, tryData.opts, tryData.correct);

    /* Q2 — complete the sentence (type the missing phrase, then check). */
    var q2Div = el("div", "kx-mcq");
    q2Div.appendChild(el("p", "kx-q", "2. Complete the sentence using the phrase you learned. · أكمل الجملة بالعبارة التي تعلّمتها."));
    var q2Stem = el("p", "kx-q", tryData.q2);
    q2Stem.style.fontWeight = "400";
    q2Div.appendChild(q2Stem);
    var fillRow = el("div", "kx-fill-row");
    var fillInput = el("input");
    fillInput.type = "text";
    fillInput.placeholder = "Type the missing words… · اكتب الكلمات الناقصة…";
    fillInput.setAttribute("aria-label", "Missing words");
    var fillCheck = el("button", "kx-mini-btn", "Check ✓ · تحقّق");
    fillCheck.type = "button";
    fillRow.appendChild(fillInput);
    fillRow.appendChild(fillCheck);
    q2Div.appendChild(fillRow);
    var q2Fb = el("p", "kx-fb");
    q2Fb.hidden = true;
    q2Div.appendChild(q2Fb);
    function kxNormAnswer(s) {
      return s.toLowerCase().replace(/[’‘]/g, "'").replace(/[.,?!"]/g, "").replace(/\s+/g, " ").trim();
    }
    fillCheck.addEventListener("click", function () {
      var given = kxNormAnswer(fillInput.value);
      var ok = !!given && tryData.q2ans.some(function (a) {
        var na = kxNormAnswer(a);
        return given === na || given.indexOf(na) >= 0;
      });
      q2Fb.hidden = false;
      if (ok) {
        q2Fb.className = "kx-fb kx-ok";
        q2Fb.innerHTML = "👍 Correct! " + esc(tryData.q2.replace("_____", tryData.q2ans[0])) + " · إجابة صحيحة، أحسنت!";
      } else {
        q2Fb.className = "kx-fb kx-no";
        q2Fb.innerHTML = "✗ Not quite — try again! Use the phrase you learned in this chapter. <span class=\"kx-tryagain\">ليست الإجابة الصحيحة — حاول مرة أخرى باستخدام العبارة التي تعلّمتها في هذا الفصل.</span>";
      }
    });
    fillInput.addEventListener("keydown", function (e) { if (e.key === "Enter") fillCheck.click(); });
    trySec.appendChild(q2Div);

    kxBuildMcq(trySec, "4", tryData.q4, tryData.q4ar, tryData.q4opts, tryData.q4correct);

    /* --- Make it your own section (prompt = book Question 3) --- */
    var ownSec = el("section", "kx-panel");
    ownSec.setAttribute("aria-label", "Make it your own");
    ownSec.innerHTML =
      "<h2>Make it your own <span class=\"ar\" lang=\"ar\" dir=\"rtl\">· استخدمها بأسلوبك</span></h2>" +
      "<p class=\"kx-hint\"><b>Your turn (Question 3):</b> " + esc(tryData.q3) + "</p>" +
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

    var KX_PHRASALS = /\b(catch up|get going|stop by|drop (you|me|him|her|them) a message|been up to|tied up|get back to|look into|sleep on it|count on|take turns|cut back on|pick (you|me|him|her|them) up|put (it|the|this|that) off|bring (me|you|him|her|us|them) up to speed|make ends meet|break down|work out|find out|look forward to|take part|hand in|narrow down|settle in|weigh up|meet halfway|apply for|call (me|you|him|her) back|hear back|back up|take on|stand for|pass(ed)? down|pick(ing)? up|write (that|it) down|walk (me|you) through|talk (me|you) through|step(ped)? down|get back into|hold (it|the application) up|give (the ending|it) away|make out|keep (the aisle|it) clear|out of stock|line up with|gone out)\b/i;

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
      var hasClose = /\b(catch up|good talking|see you|take care|drop you a message|message you|let'?s meet|talk soon|keep in touch|hope to see you)\b/i.test(t);
      if (hasClose) praise.push("Nice polite closing — you finished the conversation warmly.");
      else { issues.push({ msg: "Finish politely (e.g. “We should catch up sometime.” / “It was good talking to you.”).", msgAr: "اختم بأدب (مثال: We should catch up sometime.).", fix: "Add a polite closing line." }); score -= 15; }
      if (KX_PHRASALS.test(t)) praise.push("Great — you used an everyday phrasal verb.");
      else tips.push("Tip: try adding a phrasal verb you learned, e.g. “catch up” or “get going”. · نصيحة: أضف فعلًا مركبًا تعلّمته، مثل catch up أو get going.");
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
