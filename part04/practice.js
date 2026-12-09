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
const livePageMatch = window.location.pathname.match(/(04-\d\d)\.html/);
const livePageId = livePageMatch ? livePageMatch[1]
  : (document.querySelector(".dialogue-line")?.id || "").replace(/-S\d+$/, "");
const liveSegments = {
  "04-01": [1, 0],
  "04-02": [0, 5],
  "04-03": [0, 3],
  "04-04": [0, 4],
  "04-05": [0, 5],
  "04-06": [0, 5],
  "04-07": [0, 5],
  "04-08": [0, 5],
  "04-09": [1, 6],
  "04-10": [0, 3],
  "04-11": [0, 3],
  "04-12": [0, 5],
  "04-13": [0, 3],
  "04-14": [0, 5],
  "04-15": [0, 5],
  "04-16": [0, 5],
};
const liveGenders = {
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


// ---- KALIMA enhanced edition: expanded dialogues (6 lines) + upgrades ----
// Runs BEFORE `turns` is built, so the new lines join playback, recording
// and scoring, and the upgraded lines are heard with their new wording.
// New rows use the exact markup of the live pages (speaker / english /
// translation / turn-button) and ids 04-0X-S05 / 04-0X-S06, so the audio
// file names (audio/<accent>/04-0X-S05.mp3) and video segments match.
const KX_NEW_LINES = {"04-01": {"upgrade": {"idx": 2, "en": "Would a short break help before we tackle the list together?", "ar": "هل تفيدك استراحة قصيرة قبل أن نتعامل مع القائمة معًا؟"}, "add": [{"en": "Take your time — there's no rush to sort it all out tonight.", "ar": "خذ وقتك — لا داعي لأن ترتب كل شيء الليلة.", "speaker": "A", "gender": "female"}, {"en": "Thanks — that already helps me wind down a little.", "ar": "شكرًا — هذا يساعدني على الاسترخاء قليلًا.", "speaker": "B", "gender": "male"}]}, "04-02": {"upgrade": {"idx": 1, "en": "You've put the work in, and I'm here if you want to run through it.", "ar": "لقد بذلت الجهد، وأنا هنا إن أردت أن نتدرب عليه معًا."}, "add": [{"en": "I'm really wound up about it, to be honest.", "ar": "أنا متوترة جدًا بشأنه، بصراحة.", "speaker": "A", "gender": "female"}, {"en": "That's completely normal — let's go over your introduction one more time.", "ar": "هذا طبيعي تمامًا — لنراجع مقدمتك مرة أخرى.", "speaker": "B", "gender": "female"}]}, "04-03": {"upgrade": {"idx": 1, "en": "I've missed our chats, but I never quite knew how to bring it up.", "ar": "افتقدت أحاديثنا، لكنني لم أعرف أبدًا كيف أفتح الموضوع."}, "add": [{"en": "Shall we set up a regular call, just the two of us?", "ar": "هل نرتب مكالمة منتظمة، نحن الاثنان فقط؟", "speaker": "A", "gender": "male"}, {"en": "I'd love that — let's pencil it in for Sunday evenings.", "ar": "أحب ذلك — لنحددها مساء كل أحد.", "speaker": "B", "gender": "male"}]}, "04-04": {"upgrade": {"idx": 3, "en": "Thanks for understanding — I'm happy to chat about the new neighbourhood instead.", "ar": "شكرًا لتفهمك — يسعدني أن نتحدث عن الحي الجديد بدلًا من ذلك."}, "add": [{"en": "I hope I haven't overstepped the mark — please say if I have.", "ar": "أرجو أنني لم أتجاوز حدودي — أخبرني إن فعلت.", "speaker": "A", "gender": "female"}, {"en": "Not at all — I appreciate you checking in, honestly.", "ar": "أبدًا — أقدّر سؤالك، بصدق.", "speaker": "B", "gender": "male"}]}, "04-05": {"upgrade": {"idx": 3, "en": "That's fair — let's work out a time that suits us both.", "ar": "هذا معقول — لنتوصل إلى وقت يناسبنا معًا."}, "add": [{"en": "I didn't mean to come across as difficult, you know.", "ar": "لم أقصد أن أبدو صعبًا، كما تعلم.", "speaker": "A", "gender": "male"}, {"en": "Not at all — I'm glad you brought it up instead of bottling it up.", "ar": "أبدًا — سعيد لأنك طرحت الأمر بدلًا من كتمانه.", "speaker": "B", "gender": "female"}]}, "04-06": {"upgrade": {"idx": 2, "en": "I appreciate the apology, but I need us to come up with a more reliable plan next time.", "ar": "أقدّر اعتذارك، لكنني أحتاج إلى أن نضع خطة أوثق في المرة القادمة."}, "add": [{"en": "I feel awful about it — I really dropped the ball.", "ar": "أشعر بالسوء حيال ذلك — لقد أخفقت فعلًا.", "speaker": "A", "gender": "male"}, {"en": "Let's put it behind us and sort out a plan that works.", "ar": "لنتجاوز الأمر ونرتب خطة تناسبنا.", "speaker": "B", "gender": "male"}]}, "04-07": {"upgrade": {"idx": 2, "en": "I'd love to come across as confident, even when I need a moment to think.", "ar": "أود أن أبدو واثقةً، حتى عندما أحتاج إلى لحظة للتفكير."}, "add": [{"en": "I keep beating myself up over every little mistake.", "ar": "أستمر في لوم نفسي على كل خطأ صغير.", "speaker": "A", "gender": "female"}, {"en": "Give yourself a break — you're further along than you think.", "ar": "ارحم نفسك قليلًا — أنت أبعد مما تظن.", "speaker": "B", "gender": "female"}]}, "04-08": {"upgrade": {"idx": 3, "en": "That gets your flexibility across without sounding hostile.", "ar": "هذا يوضح مرونتك دون أن يبدو كلامك عدائيًا."}, "add": [{"en": "I just want to get my point across without sounding rude.", "ar": "أريد فقط أن أوصل وجهة نظري دون أن أبدو وقحًا.", "speaker": "A", "gender": "male"}, {"en": "Exactly — say what you mean, but keep it light.", "ar": "بالضبط — قل ما تعنيه، لكن حافظ على نبرة خفيفة.", "speaker": "B", "gender": "female"}]}};
(function kxExpandDialogue() {
  const list = $("liveDialogue");
  if (!list) return;
  const data = KX_NEW_LINES[livePageId];
  if (!data) return;
  const rows = Array.from(list.children);
  if (data.upgrade) {
    const row = rows[data.upgrade.idx];
    if (row) {
      const eng = row.querySelector(".english");
      const tra = row.querySelector(".translation");
      if (eng) eng.textContent = data.upgrade.en;
      if (tra) tra.textContent = data.upgrade.ar;
    }
  }
  data.add.forEach(function (line, k) {
    const n = rows.length + k + 1;
    const li = document.createElement("li");
    li.className = "dialogue-line";
    li.id = livePageId + "-S0" + n;
    li.dataset.speaker = livePageId + "-" + line.speaker;
    li.dataset.voiceGender = line.gender;
    const sp = document.createElement("p");
    sp.className = "speaker";
    sp.append(document.createTextNode("Speaker " + line.speaker + " "));
    const bar = document.createElement("span");
    bar.setAttribute("aria-hidden", "true");
    bar.textContent = "|";
    sp.append(bar, document.createTextNode(" "));
    const ar = document.createElement("span");
    ar.lang = "ar";
    ar.dir = "rtl";
    ar.textContent = (line.gender === "female" ? "المتحدثة " : "المتحدث ") + (line.speaker === "A" ? "أ" : "ب");
    sp.append(ar);
    const en = document.createElement("p");
    en.className = "english";
    en.textContent = line.en;
    const tra = document.createElement("p");
    tra.className = "translation";
    tra.lang = "ar";
    tra.dir = "rtl";
    tra.textContent = line.ar;
    const btn = document.createElement("button");
    btn.className = "turn-button";
    btn.type = "button";
    btn.setAttribute("aria-label", "Select sentence " + n + " · Speaker " + line.speaker + " | اختر الجملة " + n);
    btn.setAttribute("aria-pressed", "false");
    btn.hidden = true;
    li.append(sp, en, tra, btn);
    list.appendChild(li);
  });
})();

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
   KALIMA enhancements — Part 04 (added 2026-12-03, approved preview items)
   ----------------------------------------------------------------------------
   ADDITIVE ONLY. Nothing above this block is changed: the live-video wiring,
   the Listen/TTS player and the Speech check all keep their original code
   and behaviour. Everything below only *adds* UI and features:

   (a) Arabic-script transliteration under every dialogue line
       (data: KX_TRANSLIT, keyed by page id, one string per line).
   (b) "Try the situation": Q1 clickable MCQ + Q3 clickable MCQ
       (data: KX_TRY, keyed by unit id; new-conversation pages use
       their parent unit's questions).
   (c) "Make it your own": editable box + Submit + rule-based check +
       corrections + assessment report % + Try again (prompt = book Q2).
   (d) Recording: a prominent red "Record the whole dialogue" button
       (in the controls row AND as a large button above the first line)
       plus a red "Record" button per line; pulsing "Speak now…"
       indicator; a Submit-recording button; a pop-up pronunciation
       report (missed words underlined red, matched words green,
       corrections, overall %). Uses SpeechRecognition where available,
       otherwise a clearly-labelled DEMO report.

   The original stop() is wrapped (not replaced): starting playback or
   pressing Stop also stops any in-progress recording, and the video
   still only moves while audio/recording is active. The active-line
   highlight is NOT styled here — it lives in player.css (amber
   #ffd34d). The whole-dialogue record buttons carry
   id="recordAllBtn" (in two places: controls row + banner).
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------- data (injected by the build script) ---------------- */
  var KX_TRANSLIT = {"04-01": ["يو سيمْ كوايَتْ؛ هاز إتْ بِين أ ديفِكَلت داي؟", "آيف بِين فيلينج أوفِروِلمدْ، أند آي دونْت نو وير تو ستارتْ.", "وود أ شورت بريكْ هِلب بيفور وي تاكِل ذا لِستْ توجيذر؟", "يِس، آي نيد أ مومِنْت تو جِت ماي هِد أراوْند إفريثينج.", "تيكْ يور تايم — ذيرز نو رَشْ تو سورت إتْ أول أوت تونايت.", "ثانكس — ذات أولرِدي هِلبس مي وايندْ داونْ أ لِتِل."], "04-02": ["آيم ووريد آيل فورجِتْ إفريثينج أز سون أز ذاي أسك أ كويستشِن.", "يوف بوت ذا ووركْ إن، أند آيم هير إف يو وونْت تو رَنْ ثرو إتْ.", "كود يو لِسِن تو ماي إنترو دَكشِن وِذاوتْ إنتيرابْتينج فيرستْ؟", "أوف كورسْ؛ يو كان كاونت أون مي.", "آيم ريلي واوندْ أب أباوت إتْ، تو بي أونِستْ.", "ذاتس كومبليتلي نورمَلْ — لِتس جو أوفِرْ يور إنترو دَكشِن وَن مور تايم."], "04-03": ["إتْ فيلز أز إف ويف دريفتِدْ أبارتْ ذيس يير.", "آيف مِسْتْ أوَر تشاتسْ، بات آي نيفِر كوايت نيو هاو تو برينج إتْ أب.", "آي ستيل تْشيرِشْ أوَر فريندشِب؛ آيف جاست هاد لِس تايم.", "ذِن لِتس فايند أ واي تو كيب إن تاتشْ ذات ووركس فور بوث أوف أَس.", "شال وي سِت أب أ ريجيولَر كول، جاست ذا تو أوف أَس؟", "آيد لاف ذات — لِتس بِنسِلْ إتْ إن فور سَندي إيفنينجزْ."], "04-04": ["آر يو كومفِرتَبِلْ تِلينج مي وي يو موفدْ؟", "آيد راذرْ كيب ذات برايفِتْ فور ناو.", "أوف كورسْ؛ آي دِيدِنْت مين تو بوت يو أون ذا سبوتْ.", "ثانكس فور أندِرستاندينج — آيم هابي تو تشات أباوت ذا نيو نيبَرهودْ إنستيد.", "آي هوبْ آي هافِنت أوفِرستِبتْ ذا ماركْ — بليزْ ساي إف آي هاف.", "نوت أت أول — آي أبريشِييتْ يو تشيكينج إن، أونِستلي."], "04-05": ["آيم أبسِتْ أباوت ذا نويزْ أفتر مِدنايتْ.", "آي سي وير يور كومينج فروم، بات آي دِيدِنْت ريلايزْ يو كود هير أَس.", "آي دونْت وونْت آن أرجيومِنْتْ؛ آي وونْت أَس تو أجري أون أ كوايَتِرْ تايم.", "ذاتس فيرْ — لِتس ووركْ أوت أ تايم ذات سوتس أَس بوث.", "آي دِيدِنْت مين تو كَم أكروسْ أز ديفِكَلت، يو نو.", "نوت أت أول — آيم جلادْ يو بروت إتْ أب إنستيد أوف بوتلينج إتْ أب."], "04-06": ["يو سايد يو وود برينج ذا مَتيريَلزْ، بات وي هاد تو ستارتْ وِذاوتْ ذِم.", "يور رايت؛ آي لِت يو داونْ، أند آيم سوري.", "آي أبريشِييتْ ذا أبولَجي، بات آي نيد أَس تو كَم أب وِذ أ مور ريلايَبِلْ بلان نِكست تايم.", "آيل كونفيرمْ ذا لِستْ ذا داي بيفور أند تِل يو يرلي إف إني ثينج تشينجِزْ.", "آي فيل أوفولْ أباوت إتْ — آي ريلي دروبتْ ذا بولْ.", "لِتس بوت إتْ بيهايندْ أَس أند سورت أوت أ بلان ذات ووركس."], "04-07": ["آي كيب كومبيرينج مايسِلفْ وِذ بيبول هو سبيكْ مور فلوإنتلي.", "يو كان أدمايرْ ذير بروجريس وِذاوتْ دِسمِسينج يور أون.", "آيد لاف تو كَم أكروسْ أز كونفِدِنْتْ، إيفِن وِين آي نيد أ مومِنْت تو ثينك.", "ذِن لِتس براكتِسْ أسكينج فور ذات تايم كليرلي.", "آي كيب بيتينج مايسِلفْ أب أوفِرْ إفري لِتِل مِستيكْ.", "جيف يورسِلفْ أ بريكْ — يور فيرذِرْ ألونج ذان يو ثينك."], "04-08": ["دَز إ دونْت جيف أ شِتْ ساوْند سترونجِرْ ذان إ دونْت مايند؟", "مَتْش سترونجِرْ؛ إتس فَلجِرْ أند كان ساوْند دِسمِسِفْ.", "ذِن آيل ساي، آيذِر أوبشِن ووركس فور مي.", "ذات جِتْس يور فليكسيبِلِتي أكروسْ وِذاوتْ ساوْندينج هوستايلْ.", "آي جاست وونْت تو جِت ماي بوينتْ أكروسْ وِذاوتْ ساوْندينج رودْ.", "إجزاكتلي — ساي وات يو مين، بات كيب إتْ لايتْ."], "04-09": ["آي كيب ريدينج ذا مِسِجِزْ أجينْ أند جيتينج مور أبسِتْ.", "يو دونْت هاف تو ريبلاي ستريتْ أواي. جيف يورسِلفْ أ مِنِتْ.", "آي وِشْ آي كود جاست سنابْ أوت أوف إتْ، بات آيم ستيل أبسِتْ.", "آي جِت وي إتْ بوذِردْ يو. دو يو وونْت تو توك أباوت إتْ؟", "يِس، بات آيد لايك يو تو لِسِن بيفور وي توك أباوت وات تو دو.", "أول رايت. بوت ذا فونْ أسايد أند تِل مي وات هابِندْ."], "04-10": ["ذيف أوفِردْ مي أ بليسْ أون ذا أرْتز كورسْ.", "ذاتس ووندِرفولْ، لينا. آي نو هاو مَتْش ذيس مِنْتْ تو يو.", "آي بيليفْ جودْ هاز أنسِردْ ماي بريرْ. آيد أولموستْ جيفِن أب هوبْ.", "آيم سو هابي فور يو. يو بوت أ لوت أوف ووركْ إنتو ذات بورتفوليو.", "ثانك يو فور لوكينج ثرو إتْ وِذ مي. آيم ستيل تيكينج إتْ أول إن.", "تيكْ يور تايم. وي كان سِلِبريتْ وِين يو فيل رِدي."], "04-11": ["آي تولدْ يو آي مايت ليفْ ذا تيم، أند آي آسْكْتْ يو تو كيب إتْ بيتوينْ أَس.", "آي تولدْ ذا كأوتْش بيفور ذا ترايَلْ. آي ثوتْ إتْ مايت هِلب ماي تشانسِزْ.", "إتْ فِلت لايك يو سولدْ مي أوت تو جِت أ بليسْ أون ذا تيم.", "آي دِيد بوت مايسِلفْ فيرستْ. آيم سوري آي بروكْ يور ترَستْ.", "آي وونْت تو سبيكْ تو ذا كأوتْش مايسِلفْ وِين آيم رِدي.", "أوف كورسْ. آي وونْت ساي إني ثينج إلس وِذاوتْ تشيكينج وِذ يو."], "04-12": ["كود يو تيكْ ذات فامِلي فوتو داونْ؟ آي دونْت وونْت إتْ أون يور بابليكْ بيجْ.", "آي ثوتْ آي كود بوست إتْ بيكوزْ إتْ واز أون ماي فونْ.", "يور فري تو دو أز يو بليزْ وِذ يور أون فوتوزْ. ذيس وَن إنكلودزْ مي.", "آي سي وات يو مين. آي شود هاف آسْكْتْ بيفور شيرينج إتْ.", "ثانكس. وود يو رَنْ إتْ باستْ مي نِكست تايم؟", "أوف كورسْ. آيل تيكْ إتْ داونْ ناو."], "04-13": ["آيم سوري آي واز ليتْ. ذا ترينْ واز كانسِلدْ، أند آي كودِنْت جِت أ تاكسي.", "آي جوت فرَستريتِدْ وِين آي كودِنْت ريتشْ يو. آيد أولرِدي ستارتِدْ كوكينج.", "آي نو يور فرَستريتِدْ، بات بليزْ دونْت تيكْ إتْ أوت أون مي.", "يور رايت. آيم سوري آي سنابتْ أت يو.", "كان وي سِت داونْ فيرستْ أند توك أباوت وات تو دو نِكست تايم؟", "يِس. لِتس أجري تو تِكست إيتش أذِر إف آيذِر أوف أَس إز رَنينج ليتْ."], "04-14": ["آيم سوري آي جوكتْ أباوت يو ألوايز تيرنينج أب ليتْ.", "آي واز هِلدْ أب أت ووركْ، أند إفري وَنْ هيردْ وات يو سايد.", "ذات كيمْ أوت رونجْ. آي شودِنْت هاف سايد إتْ إن فرَنتْ أوف إفري وَنْ.", "آي دونْت وونْت تو ساي “ فورجِتْ إتْ ” أند بريتِندْ إتْ دِيدِنْت بوذِرْ مي.", "آي أندِرستاند. آي وونْت بوت يو أون ذا سبوتْ لايك ذات أجينْ.", "ثانكس. آي أبريشِييتْ يو سيينج ذات."], "04-15": ["آيم ستيل فايندينج ماي فيتْ. إفري وَنْ إلس سيمزْ تو نو وات ذير دوينج.", "يور كَب ستاندزْ أب أون إتس أون توداي. ريميمبرْ هاو إتْ ليندْ لاست ويك؟", "يور رايت. آيف كَم أ لونج واي سِنسْ ذا فيرستْ كلاسْ.", "وات وود يو لايك تو ووركْ أون نِكست؟", "آيد لايك تو ميك ذا سايدز مور إيفِن. كود يو شو مي هاو؟", "شور. لِتس براكتِسْ أون ذيس سمولْ بيسْ أوف كلي فيرستْ."], "04-16": ["وِين يو سايد “ ذاتس رَبِشْ ”، دِيد يو مين ماي أنسِرْ أور ذا رولْ؟", "ذا رولْ. آي شود هاف سايد إتْ واز كونفيوزينج.", "آي دونْت مايند لوزينج. إتْ جاست ساوندِدْ لايك يو وير هافينج أ جو أت مي.", "آي سي. ماي جوكْ كيمْ أوت هارْشِر ذان آي مِنْتْ إتْ تو.", "ثانكس. نِكست تايم جاست تِل مي وات يو ثينك إز أنفيرْ.", "آي وِيل. يور أنسِرْ واز أكتشولي بريتي كلِفِرْ."]};
  var KX_TRY = {"04-01": {"q1": "You are tired and want to cancel tonight. What do you say?", "q1ar": "أنت مرهق وتريد الاعتذار عن الخروج الليلة. ماذا تقول؟", "opts": ["I'm not feeling up to going out tonight.", "I'm on the way to the restaurant.", "I've already invited everyone."], "correct": 0, "q3": "Your colleague looks stressed. What do you say?", "q3ar": "زميلك يبدو متوترًا. ماذا تقول؟", "q3opts": ["You should just get over it.", "Stop worrying about work.", "Would a short break help?"], "q3correct": 2, "miyo_en": "Describe a feeling you have and ask for a break — without blaming anyone.", "miyo_ar": "صف شعورًا لديك واطلب استراحة دون لوم أحد."}, "04-02": {"q1": "A friend wants to talk without instant solutions. Which reply fits best?", "q1ar": "صديق يريد أن يتكلم دون حلول فورية. أي رد أنسب؟", "opts": ["You should stop worrying immediately.", "I can listen if that's what you need.", "There is nothing to discuss."], "correct": 1, "q3": "Your friend is nervous before an interview. What do you say?", "q3ar": "صديقك متوتر قبل مقابلة عمل. ماذا تقول؟", "q3opts": ["You've put the work in — you've got this.", "You should stop worrying immediately.", "There is nothing to discuss."], "q3correct": 0, "miyo_en": "Offer a specific piece of support that you can really give.", "miyo_ar": "قدّم دعمًا محددًا تستطيع الوفاء به."}, "04-03": {"q1": "You want to describe slowly drifting apart from a friend, with no quarrel. Which sentence fits?", "q1ar": "تريد وصف ابتعاد تدريجي عن صديق بلا شجار. أي جملة تناسب؟", "opts": ["We fell out over the bill.", "We have drifted apart.", "We met for the first time."], "correct": 1, "q3": "You want to say you have slowly become less close to a friend. Which sentence fits?", "q3ar": "تريد أن تقول إنك ابتعدت تدريجيًا عن صديق. أي جملة تناسب؟", "q3opts": ["We met for the first time.", "We fell out over the bill.", "We have drifted apart."], "q3correct": 2, "miyo_en": "Ask to renew contact without accusing your friend of neglect.", "miyo_ar": "اطلب تجديد التواصل دون اتهام الصديق بالإهمال."}, "04-04": {"q1": "You are asked something very personal and want a calm refusal. What do you choose?", "q1ar": "سُئلت عن أمر شخصي وتريد رفضًا هادئًا. ماذا تختار؟", "opts": ["I'd rather keep that private.", "I'll tell everyone tomorrow.", "You already know the answer."], "correct": 0, "q3": "Someone asks you a very personal question. What is the calmest reply?", "q3ar": "سألك أحدهم سؤالًا شخصيًا جدًا. ما الرد الأهدأ؟", "q3opts": ["I'll tell everyone tomorrow.", "I'd rather keep that private.", "You already know the answer."], "q3correct": 1, "miyo_en": "Set a clear boundary about sharing a photo of you.", "miyo_ar": "ضع حدًا واضحًا لمشاركة صورة لك."}, "04-05": {"q1": "You want to understand a vague comment without accusing anyone. What fits best?", "q1ar": "تريد فهم تعليق غامض دون اتهام. ما الأنسب؟", "opts": ["What are you hiding?", "You always twist everything.", "Could you explain what you mean?"], "correct": 2, "q3": "You think your neighbour is hinting at something. What do you say?", "q3ar": "تظن أن جارك يلمّح إلى شيء ما. ماذا تقول؟", "q3opts": ["What are you insinuating?", "You always twist everything.", "What are you hiding?"], "q3correct": 0, "miyo_en": "Express your disagreement, then suggest continuing the discussion calmly.", "miyo_ar": "عبّر عن اختلافك ثم اقترح مواصلة النقاش بهدوء."}, "04-06": {"q1": "A colleague corrected a date you were sure about. Which reply fits admitting the mistake?", "q1ar": "صحح لك زميل موعدًا كنت واثقًا منه. أي رد يناسب الاعتراف بالخطأ؟", "opts": ["I stand corrected.", "You should know better.", "It doesn't concern you."], "correct": 0, "q3": "You forgot an agreed task. What do you say?", "q3ar": "نسيت مهمة متفقًا عليها. ماذا تقول؟", "q3opts": ["You should know better.", "It doesn't concern you.", "You're right; I let you down, and I'm sorry."], "q3correct": 2, "miyo_en": "Write a specific apology and add a step to put the mistake right.", "miyo_ar": "اكتب اعتذارًا محددًا وأضف خطوة لإصلاح الخطأ."}, "04-07": {"q1": "A friend plays down her progress despite all her practice. Which supportive reply?", "q1ar": "صديقة تقلل من تقدمها رغم التدريب. أي رد داعم؟", "opts": ["You've learned nothing.", "Don't underestimate the progress you've made.", "You must be perfect by now."], "correct": 1, "q3": "Your friend keeps comparing herself with fluent speakers. What do you say?", "q3ar": "صديقتك تقارن نفسها باستمرار بمتحدثين بطلاقة. ماذا تقول؟", "q3opts": ["Don't underestimate the progress you've made.", "You've learned nothing.", "You must be perfect by now."], "q3correct": 0, "miyo_en": "Mention progress you have made and a realistic next goal.", "miyo_ar": "اذكر تقدمًا أحرزته وهدفًا واقعيًا تاليًا."}, "04-08": {"q1": "You have no preference between two colours and want a polite reply. What do you say?", "q1ar": "لا تفضيل لديك بين لونين وتريد ردًا مهذبًا. ماذا تقول؟", "opts": ["Either option works for me.", "I don't give a shit.", "You're wasting my time."], "correct": 0, "q3": "You have no preference between two colours and want a polite reply. What do you say?", "q3ar": "لا تفضيل لديك بين لونين وتريد ردًا مهذبًا. ماذا تقول؟", "q3opts": ["You're wasting my time.", "Either option works for me.", "I don't give a shit."], "q3correct": 1, "miyo_en": "Replace a rude expression with a sentence that shows you are serious, respectfully.", "miyo_ar": "استبدل تعبيرًا بذيئًا بجملة تؤكد الجدية باحترام."}};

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
  topBtn.id = "recordAllBtn";
  if (controls) controls.appendChild(topBtn);

  var banner = el("div", "kx-record-banner");
  banner.innerHTML =
    '<p class="kx-banner-title">● Record the whole dialogue · سجّل الحوار كاملًا</p>' +
    '<p class="kx-banner-sub">Read the whole dialogue aloud, line by line. You will get a pronunciation report for every line. · اقرأ الحوار كاملًا بصوت عالٍ، سطرًا بعد سطر، وستحصل على تقرير نطق لكل سطر.</p>';
  var wholeBtn = el("button", "kx-btn-record-whole", "● Record the whole dialogue · سجّل الحوار كاملًا");
  wholeBtn.type = "button";
  wholeBtn.id = "recordAllBtn";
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
    "comfortable": "comfortable — say KUMF-tuh-bul (only 3 beats, not “com-for-ta-ble”).",
    "overwhelmed": "overwhelmed — say oh-ver-WELMD (stress the middle part).",
    "relieved": "relieved — say re-LEEVD (long “ee”).",
    "bottling": "bottling — say BOT-ling (the “t” is light, almost a “d”).",
    "insinuating": "insinuating — say in-SIN-yoo-ay-ting (stress the second part).",
    "sarcastic": "sarcastic — say sar-KAS-tik (stress the middle part).",
    "vulgar": "vulgar — say VUL-gar (short “u”, hard “g”).",
    "flexibility": "flexibility — say flex-uh-BIL-uh-tee (stress “bil”).",
    "neighbourhood": "neighbourhood — say NAY-buh-hood (the “gh” is silent).",
    "confident": "confident — say KON-fuh-dunt (stress the first part).",
    "determined": "determined — say de-TUR-mind (stress the middle part).",
    "setback": "setback — say SET-bak (two clear beats)."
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
  var KX_PARENT = {"04-09": "04-01", "04-10": "04-02", "04-11": "04-03", "04-12": "04-04", "04-13": "04-05", "04-14": "04-06", "04-15": "04-07", "04-16": "04-08"};
  var chapterId = KX_PARENT[livePageId] || livePageId;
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

    /* Q3 — a second chapter-specific question (same Try-the-situation
       pattern as the book's Practice page: Q1 + Q3 MCQs). */
    kxBuildMcq(trySec, "3", tryData.q3, tryData.q3ar, tryData.q3opts, tryData.q3correct);

    
    /* --- Make it your own section (prompt = book Question 3) --- */
    var ownSec = el("section", "kx-panel");
    ownSec.setAttribute("aria-label", "Make it your own");
    ownSec.innerHTML =
      "<h2>Make it your own <span class=\"ar\" lang=\"ar\" dir=\"rtl\">· استخدمها بأسلوبك</span></h2>" +
      "<p class=\"kx-hint\"><b>Your turn:</b> " + esc(tryData.miyo_en) + "</p>" +
      "<p class=\"kx-hint\" lang=\"ar\" dir=\"rtl\">" + esc(tryData.miyo_ar) + " اكتب ردّك بالإنجليزية ثم اضغط «إرسال» لتحصل على التصحيح وتقرير التقييم.</p>";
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

    var KX_PHRASALS = /\b(catch up|get going|stop by|drop (you|me|him|her|them) a message|been up to|tied up|get back to|look into|sleep on it|count on|take turns|cut back on|pick (you|me|him|her|them) up|put (it|the|this|that) off|bring (me|you|him|her|us|them) up to speed|make ends meet|break down|work out|find out|look forward to|take part|hand in|narrow down|settle in|weigh up|meet halfway|apply for|call (me|you|him|her) back|hear back|back up|take on|stand for|pass(ed)? down|pick(ing)? up|write (that|it) down|walk (me|you) through|talk (me|you) through|step(ped)? down|get back into|hold (it|the application) up|give (the ending|it) away|make out|keep (the aisle|it) clear|out of stock|line up with|gone out|wind down|open up|drift apart|get (my|your|his|her) head around|make amends|bottle (it|them) up|come across|sort (it|that|this) out|take it one step at a time|run through|root for|talk (it|that) through|keep in touch|pick up where we left off|go into detail|work (it|that|something) out|bring (it|that) up|put (it|that) behind|drop(ped)? the ball|come up with|beat (yourself|myself) up|make the most of|believe in|get (my|your) point across|have a go at|mess(ing)? around|keep it light)\b/i;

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
