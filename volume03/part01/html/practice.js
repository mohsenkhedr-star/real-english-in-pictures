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
const livePageMatch = window.location.pathname.match(/(V3-\d\d)\.html/);
const livePageId = livePageMatch ? livePageMatch[1]
  : (document.querySelector(".dialogue-line")?.id || "").replace(/-S\d+$/, "");
const liveSegments = {
  "V3-01": [0, 3],
  "V3-02": [0, 2],
  "V3-03": [0, 1],
  "V3-04": [0, 2],
  "V3-05": [0, 2],
  "V3-06": [0, 5],
  "V3-07": [0, 5],
  "V3-08": [0, 5],
  "V3-09": [0, 5],
  "V3-10": [0, 5],
  "V3-11": [0, 5],
  "V3-12": [0, 5],
  "V3-13": [0, 5],
  "V3-14": [0, 5],
  "V3-15": [0, 5],
  "V3-16": [0, 5],
  "V3-17": [0, 5],
  "V3-18": [0, 5],
  "V3-19": [0, 5],
  "V3-20": [0, 5],
  "V3-21": [0, 5],
  "V3-22": [0, 5],
  "V3-23": [0, 5],
  "V3-24": [0, 5],
  "V3-25": [0, 5],
  "V3-26": [0, 5],
  "V3-27": [0, 5],
  "V3-28": [0, 5],
  "V3-29": [0, 5],
  "V3-30": [0, 5],
  "V3-31": [0, 5],
};
const liveGenders = {};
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
    && !/child|kid|junior|baby|whisper|\bana\b|\bnicky\b/i.test(voice.name)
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
      ? /female|samantha|susan|hazel|victoria|zira|serena|kate|emily|aria|jenny|michelle|emma|ava|sonia|libby|karen|moira|tessa|veena|fiona|natasha|amber|sara|jane/i
      : /\bmale\b|daniel|alex|fred|tom|david|george|oliver|aaron|christopher|eric|guy|roger|andrew|brian|steffan|ryan|mark|kevin|jason|tony|davis/i;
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


(function () {
  "use strict";

  /* ---------------- data (injected by the build script) ---------------- */
  var KX_TRANSLIT = {"V3-01": ["رايت، إتس ساتِردي مورنينج، سو لِتس تايدي أب ذِس فلات بِفور وي دو إنيثينج فَن.", "جود آيديَ. آيل كلين أب ذَ كِتشَن إف يو ستارت آن ذَ لِفنج روم.", "ديل. أند لِتس تشَك اوت ذوز أولد ماجَزينز، نوبادي ريدز ذِم إني مور.", "آيل ثرو أواي ذَ بروكَن تشِر تو، إتس بِين إن ذَ هولواي فور ويكس.", "جرايت، أند بليز بوت أواي يور شوز وِن يو كَم إن، ذاي آر إفريوِر.", "فِر إنَف. وَنس وي تايدي أب، وي كان رِلاكس أند إنجوي ذَ رِست أُف ذَ داي."], "V3-02": ["هاي توم، آي واز جاست باسنج باي، سو آي ثوت آيد دروب إن فور أ كابا.", "كَم إن، سارا، لَفلي تو سي يو. وي كان هانج اوت فور أ وايل، آيف جات ذَ آفتِرنون فري.", "بِرفِكت. آي شود كَم أراوند مور أوفَن، آي أولوايز إنجوي آوِر تشاتس.", "إني تايم. مايك يِرسِلف أت هوم أند تشِل اوت، آيل بوت ذَ كِتِل آن.", "آي بِكت أب يور فايڤوريت بِسكِتس آن ذَ واي هير، سو وي كان شِر ذِم.", "لَفلي، ثانكس. لِتس تشِل اوت أند إنجوي أ كوايَت كابا تَجِذِر."], "V3-03": ["دِنِرز رِدي، ليام. تَك إن، ذَ فودز هات أند إت سمِلز لَفلي.", "إت لوكس جرايت. جِف مي أ مِنَت تو كول أوف، ذَ كِتشَن واز سو هات.", "نو رَش، بَت ستاب مِسنج أراوند وِذ يور فون أند كَم أند إيت.", "سوري، سوري. وي هاف نو برِد، بَت وي كان مايك دو وِذ رايس، كانت وي؟", "أُف كورس. أند فرَم تومورو، لِتس كَت اوت أول ذَ لايت نايت سناكس، وي إيت فار تو مِني.", "ديل. ناو تَك إن بِفور إت جِتس كولد، ذِس إز ذَ بِست دِنِر ويف كوكت أول ويك."], "V3-04": ["آفا، هيري أب، ذَ تاكسي وِل بي هير إن فايف مِنَتس.", "آيم نِرلي رِدي. كان يو تيرن أوف ذَ لايتس إن ذَ كِتشَن، بليز؟", "دَن. أند آيل تيرن آن ذَ هول لايت سو وي كان سي ذَ ستِرز.", "ثانكس. كان يو يِل اوت وِن ذَ تاكسي أرايفز، آي كانت هير ذَ دور فرَم هير؟", "أُف كورس. لِتس وايند أب أند جِت جوينج، وير أولرِدي لايت.", "يور رايت، آيم رِدي. هيري أب أند جراب يور كيز، لِتس جو!"], "V3-05": ["وات أ لونج داي. لِتس جاست تشِل اوت آن ذَ سوفا أند واتش أ فِلم.", "جود آيديَ. شال وي وايند أب ذَ داي وِذ أ كَب أُف تي فيرست؟", "يِس، بليز. آي نيد تو كول أوف آفتِر ذات بِزي آفتِرنون أت وورك.", "وي شود هانج اوت لايك ذِس مور أوفَن، جاست ذَ تو أُف أس، نو بلانز.", "آي أجري. أند نِكست ويك إند، لِتس أسك ميا أند جاك تو كَم أراوند فور دِنِر.", "بِرفِكت. لِتس تشِل اوت، بوت آوِر فيت أب، أند إنجوي ذَ كوايَت."], "V3-06": ["مورنينج، ديفيد. لِتس ستارت ذَ ميتنج. فيرست، آي وانت تو برنج أب ذَ نيو بَجِت.", "جود آيديَ. كان وي فِجيِر اوت ذَ نَمبِرز تَجِذِر بِفور وي توك تو ذَ باس؟", "يِس. آي وركت اوت ذَ كاستس لاست نايت، أند وي آر أوفِر بَجِت باي تو ثاوزَند باوندز.", "رايت. آيل لوك إنتو ذَ ترافَل كاستس، ذاي لوك تو هاي تو مي.", "ثانكس. أند كان يو سورت اوت ذَ ميتنج روم فور ثيرزدي، وي نيد أ بِجِر وَن.", "وِل دو. وَنس وي سورت اوت ذَ بَجِت، وي كان تِل ذَ تيم ذَ جود نوز."], "V3-07": ["ليام، ذَ دِدلاين إز فرايدي، أند وي ستِل هاف أ لات تو دو.", "آي نو. لِتس كاري آن أند فِنِش ذَ فيرست بارت توداي.", "جود بلان. بَت وي كانت بوت أوف ذَ ريبورت إني لونجِر، ذَ باس نيدز إت آن فرايدي.", "يور رايت. آيل هاند إن ماي بارت باي ثيرزدي، آي برامَس.", "ثانكس. كان يو تايك أوفِر ذَ فون كولز تو، آيم سنود أندِر وِذ إيمايلز؟", "أُف كورس. دونت وري، وي كان ديل وِذ ذَ رِست تَجِذِر."], "V3-08": ["آفا، باد نوز، ذَ باس جاست كولد أوف ذَ ترِب تو سِدنِي.", "أوه نو! آوِر فلايت واز جوينج تو تايك أوف أت ناين إن ذَ مورنينج.", "آي نو. آي ناكت باك ذَ هوتِلز أوفِر تو موف ذَ بوكنج، ذَ نيو دايتس دونت وورك فور أس.", "ذاتس أ شايم، بَت يو كان كاونت آن مي تو هِلب وِذ ذَ نيو بلان.", "ثانكس. لِتس سِت أب أ فِديو كول وِذ ذَ سِدنِي تيم إنستِد.", "جرايت آيديَ. آيل سِند ذَ إنفايتس توداي، أند وي كان ستارت أجِين آن مَندي."], "V3-09": ["إيثان، ثانكس فور هِلبنج. سام إز آن ليف، سو آي نيد يو تو فِل إن فور هير ذِس ويك.", "نو برابلَم. آيل فِل إن فور سام، بَت آي نيد تو كَت داون آن ماي أون ميتنز.", "أُف كورس. لِتس وايند أب ذَ بِج براجِكت فيرست، ذِن يو كان هِلب وِذ هير إيمايلز.", "جود آيديَ. أند كان يو فالو أب وِذ ذَ كلايَنت، آي سِنت ذِم ذَ ريبورت يِستِرداي؟", "وِل دو. أوه نو، ويف رَن اوت أُف كافي أجِين، آيل أوردِر مور توداي.", "دونت وري أباوت ذَ كافي، آيل مايك أ فرِش بات آفتِر لَنتش."], "V3-10": ["فرايدي أت لاست! وات أ ويك إت هاز بِين، جاك.", "تِل مي أباوت إت! آي وانت تو برنج أب وَن ثنج بِفور وي جو، ذَ نيو روتا.", "جود آيديَ. وي فِجيِرد اوت ذَ روتا آن مَندي، بَت ذَ لايت شِفتس آر ستِل أ برابلَم.", "آي نو. يو كان كاونت آن مي تو هِلب وِذ ذَ لايت شِفتس نِكست ويك.", "ثانكس. كان يو تايك آن ذَ مَندي ميتنج تو، آيم إن ترايننج أول مورنينج؟", "أُف كورس. أند لِتس كَم أب وِذ أ بِتِر بلان فور ذَ روتا أوفِر ذَ ويك إند."], "V3-11": ["سارا؟ إز ذات يو؟ آي كانت بِليف آي بَمبت إنتو يو هير، إتس بِين يِرز!", "توم! وات أ لَفلي سِربرايز. وي أولوايز جات ألونج سو وِل أت سكول، دِدِنت وي؟", "وي دِد. سِت داون، ماي شاوت، أند تِل مي إفريثينج، آيف مِست آوِر تشاتس.", "آيد لَف تو. آنَستلي، سينج يو هاز رِلي تشِرد مي أب آفتِر أ لونج ويك أت وورك.", "وِل، آي أولوايز بِلد يو أب تو ماي فرِندز، يو ور ذَ كلِفِرِست إن آوِر كلاس.", "يور تو كايند. لوك، آيم فري آن ساتِردي، كان آي أسك يو اوت فور لَنتش؟ ماي شاوت ذِس تايم."], "V3-12": ["ليام، وي نيد تو توك. آي كانت بوت أب وِذ ذِس إني مور، يو نِفِر لِسَن تو مي.", "أوه، هير وي جو أجِين. يو أولوايز هارب آن أباوت ذَ سايم ثنج، إتس سو بورنج.", "آي هارب آن أباوت إت بِكوز إت ماتِرز! ذاتس واي وي فِل اوت لاست مَنث تو.", "لوك، آيم سوري. آي واز رونج، أند آي شود هاف ستَك أب فور يو أت ذَ بارتي.", "ثانك يو. ذات مينز أ لات، أند آي نو يو دِدِنت مين تو هيرت مي.", "فرِندز أجِين؟ لِتس مايك أب أند فِرجِت إت، آي هايت إت وِن وي فايت."], "V3-13": ["نوح، ثانكس فور ميتنج مي. آي ثنك وي بوث نو واي وي بروك أب، دونت وي؟", "آي نو. وي جاست درِفتَد أبارت، أند آي دِدِنت إيفِن سي إت هابَننج.", "مي نيذِر. أند آفتِر وي سبلِت أب، آي كِبت ثنكنج أباوت وات وِنت رونج.", "إت توك مي أ وايل تو جِت أوفِر إت، بَت آيم فيلنج بِتِر ناو.", "آيم جلاد. كان آي بي آنَست؟ آي نِفِر رِلي أوبَند أب تو يو، أند ذات واز ماي فولت.", "إتس أوكيه. لِتس موف آن أز فرِندز، نو هارد فيلنز."], "V3-14": ["إيثان، وي نيد تو توك. يو ستود مي أب أجِين لاست فرايدي، أند آيم نات هابي.", "آيم رِلي سوري، لِف. وورك ران لايت، آي برامَس إت وونت هابَن أجِين.", "بَت يو كيب مِسنج مي أراوند وِذ فولس برامَسَز، أند آيم تايِرد أُف إت.", "آي نو، أند آيم سوري. لوك، آي رِلي لايك يو، ذاتس واي آي أسكت يو اوت إن ذَ فيرست بلايس.", "ذِن شو مي. أند فور ذَ رَكورد، آي تيرند داون تو أذِر جايز بِكوز آي لايكت يو.", "يو دِد؟ أوكيه، نو مور جايمز. هاو أباوت وي هوك أب فور دِنِر آن فرايدي، جاست أس تو، أند ستارت أجِين؟"], "V3-15": ["جاك! آي كانت بِليف وي بَمبت إنتو إيتش أذِر هير، آفتِر أول ذيز يِرز!", "ميا! ذِس إز برِليَنت. وي هاف سو مَتش تو كاتش أب آن، لِتس جراب أ كافي.", "يِس، لِتس. دو يو رِمِمبِر هاو يو أولوايز ستَك أب فور مي أت سكول؟", "أُف كورس آي دو. أند وي نِفِر ستايد أنجري فور لونج، وي أولوايز مايد أب باي لَنتش.", "ذاتس ترو. فرِندز لوك اوت فور إيتش أذِر، ذاتس وات وي أولوايز دِد.", "إجزاكتلي. لِتس دو ذِس إفري ساتِردي، أولد فرِند، آيف مِست يو."], "V3-16": ["آوِر فلايت وِل تايك أوف إن تو آوِرز، سو لِتس سِت أوف فور ذَ إربورت ناو.", "جود آيديَ. وي شود تشِك إن أونلاين فيرست، إت أونلي تايكس أ مِنَت.", "دَن. أند آي وانت تو تشِك اوت ذات لِتَل كافيه نِر جايت سِكس، إفريوَن سِز ذَ كافي إز جرايت.", "آفتِر كافي، وي كان لوك فور آوِر جايت، إت مَست بي أت ذَ فار إند.", "آي وِل لوك فور ذَ ساينز وايل يو واتش ذَ باجز، وي دونت وانت تو جِت لوست.", "ديل. لِتس سِت أوف ناو، ذَ بلاين وِل تايك أوف سون أند آي دونت وانت تو رَش."], "V3-17": ["كَم آن، سارا، لِتس جِت إن ذَ كار أند هِد أوف بِفور ذَ ترافِك جِتس باد.", "آيم رِدي. آي هوب ذَ كار دَزِنت برايك داون آن ذَ واي، إتس جِتنج أولد.", "دونت وري. وي كان بول أب أت ذَ نِكست تاون أند ستاب أوف فور كافي.", "جود بلان. أند وي كان جِت اوت أند سترِتش آوِر لِجز وِن وي ستاب.", "يِس، ذِن وي هِد أوف أجِين آفتِر لَنتش، وي ستِل هاف أ لونج واي تو جو.", "بِرفِكت. لِتس جِت إن، بوت سَم ميوزِك آن، أند إنجوي ذَ رود ترِب."], "V3-18": ["ليام، لوك أت ذِس لِتَل كافيه، آي ثنك وي ستَمبَلد أكروس أ هِدَن جِم.", "إت لوكس لَفلي. لِتس لوك أراوند إنسايد أند سي إف ذاي هاف أ فري تايبَل.", "يِس، أند وي شود كَم أوفِر أجِين تومورو فور برِكفَست، ذَ مِنيو لوكس وَندِرفَل.", "جود آيديَ. آي هوب وي رَن إنتو سارا هير، شي لَفز ذِس بارت أُف تاون.", "مي تو. آفتِر كافي، كان وي دروب أوف ذِس بوستكارد أت ذَ بوست أوفِس آن ذَ واي باك؟", "أُف كورس. لِتس لوك أراوند أ بِت مور فيرست، ذِس ستريت إز فول أُف لَفلي لِتَل شابس."], "V3-19": ["آفا، ذَ ألارم وِنت أوف أت فايف ذِس مورنينج، أند آي ستِل فيل هاف أسليب.", "تِل مي أباوت إت. آي هوب آوِر بَس دَزِنت برايك داون أجِين، إت ستابت توايس يِستِرداي.", "أت ليست وي آر هير ناو. لِتس نات بلو أب أباوت ذَ سمول ثنز، وي آر آن هالَداي.", "يور رايت. آي جاست وانت تو جِت أواي فرَم ذَ كراودز فور أ وايل أند سِت باي ذَ سي.", "جود بلان. مَم سِد شي وِل كَم تو سي أس أوف أت ذَ ستايشَن تومورو، إت وِل بي لَفلي تو سي هير.", "ذات واز سويت أُف هير. لِتس جِت أواي إيرلي تومورو، بِفور ذَ كراودز وايك أب."], "V3-20": ["وَن مور سليب، ذِن وي هِد باك هوم تومورو، آي كانت وايت تو سي إفريوَن.", "مي تو. آوِر بلاين وِل تايك أوف أت ناين، سو وي شود تشِك إن أونلاين تَنايت.", "جود آيديَ. أند لِتس أسك ميا أند جاك تو كَم أوفِر فور دِنِر آن آوِر فيرست نايت باك.", "ذاي وود لَف ذات. مَم سِد شي وِل كَم تو سي أس أوف أت ذَ إربورت تومورو.", "لَفلي. آي وِل تشِك إن وِذ هير إن ذَ مورنينج تو كَنفيرم ذَ تايم.", "بِرفِكت. لِتس هِد باك تو ذَ هوتِل ناو، باك آوِر باجز، أند جِت رِدي فور هوم."], "V3-21": ["وات أ بِرفِكت أرڤو فور ذَ بيتش، جاك، ذَ سَن إز اوت أند ذَ ووتِر لوكس لَفلي.", "فِر دينكوم، ميا، إت إز أ بيوتَفَل داي. لِتس هِد اوت ناو بِفور ذَ بيتش جِتس بِزي.", "جود آيديَ. آي بروت سَنسكرين أند ووتِر، بَت نو تِنت، سو وي وِل هاف تو رَف إت أ لِتَل.", "نو وريز، مايت. آي لَف أ سِمبَل داي أت ذَ بيتش، جاست ساند، سَن أند ذَ سي.", "هاف أ جو آن ماي سيرفبورد وِن وي جِت ذير، إت إز إيزي وَنس يو ستاند أب.", "آي وِل، آي برامَس. ذِس أرڤو إز جوينج تو بي أ فِر دينكوم أوسي داي."], "V3-22": ["توم، كان يو لِند أ هاند وِذ ذَ باربي؟ آي نيد هِلب وِذ ذَ سناجز أند ذَ سالَد.", "أُف كورس. لِتس كراك آن ناو، ذَ جِستس وِل راك أب سون أند آي وانت إفريثينج رِدي.", "جرايت. كان يو تشَك إن سَم آيس فور ذَ إسكي تو، ذَ درنكس نيد تو ستاي كولد.", "آي وِل ناك أوف أت فور توداي، سو وي كان ستارت ذَ باربي آن تايم.", "بِرفِكت. جاست كراك آن وِذ ذَ سالَد وايل آي لايت ذَ باربِكيو.", "نو وريز. وِن إفريوَن راكس أب، وي وِل هاف أ جرايت أرڤو تَجِذِر."], "V3-23": ["هاي، إتس إما. آي فيل تيرِبَل ذِس مورنِنج، سو آيل هاف تو ثرو أ سيكيِ أند ستاي إن بِد.", "سَس هير اوت فيرست. دَز شي ساوند سَسبِشَس، أور إز شي بايِنج إت؟", "شيز بايِنج إت. جاست دونت داب إن أون مي إف شي رنز يو، أوكي؟", "آي وونت، آي برامَس. آي مايت دَك اوت إيرلي مايسِلف. ذِس أوفِس إز سو كوايَت توداي.", "ذِن شوت ثرو أت لَنتش أند كَم ستريت هوم. وي كان واتش أ فِلم تَجِذِر.", "ديل. بَت إف ذَ باس سوسسِس اوت ذَ تروث، وي آر بوث إن ترَبَل!"], "V3-24": ["آفا، آفتِر تراڤلينج فور يِرز، آيم لوكنج تو سِتَل داون إن مِلبِرن.", "ذات إز أ بِج ستِب. لِتس هاف أ سكويز أت سَم فلاتس نِر ذَ سِتي ذِس ويك إند.", "جود آيديَ. وي كان بايل إن ذَ كار آن ساتِردي أند درايف داون تَجِذِر.", "آي لَف ذات بلان. آي هوب ذَ نايبِرز دونت بايل أب ذَ موفِرز وِذ لونج تشاتس آن ذَ داي.", "دونت وري. إف إنيوَن إز رود، جاست تِل ذِم تو راك أوف، وي هاف أ لات تو دو.", "ماي برَذِر سِد إت بِست، هيز دِسايدِد تو سِتَل داون أند ستارت أ فامَلي، أند سو هاف وي."], "V3-25": ["إيثان، وات أ فِر دينكوم أوسي داي، بلو سكاي، سَنشاين أند أ كول بريز.", "إت رِلي إز. لِتس تايك إت إيزي ذِس أرڤو، نو بلانز، جاست رِلاكس.", "جود آيديَ. فيرست، لِتس سَس اوت أ نايس سبات باي ذَ رِفِر فور أ بِكنِك.", "آي فاوند وَن لاست ويك. هاف أ كراك أت فِشنج وايل آي سِت أب ذَ بِكنِك.", "آي وِل، بَت آي أم نات جود أت فِشنج. ستِل، آي وِل هاف أ كراك، واي نات؟", "ذاتس ذَ سبِرَت. أ فِر دينكوم أوسي أرڤو، جود فود، جود فرِندز، أند نو رَش."], "V3-26": ["وات أ باد داي. ماي باس بلو أب أت مي إن فرَنت أُف إفريوَن، أند آي نِرلي بروك داون إن تِرز.", "أوه نو، ذاتس آفَل. كَم أند سِت داون، تايك أ مومَنت تو كول أوف بِفور يو ساي سَمثينج يو مايت رَجرِت.", "يور رايت. آي جاست نيد تو كام داون أند بريذ فور أ مِنَت.", "أُف كورس. دو يو فيل أب تو توكنج أباوت إت، أور شود وي جاست جِت أ كَب أُف تي؟", "تي فيرست، بليز. آي دونت فيل أب تو جوينج باك إن ذير توداي.", "جود آيديَ. لِتس كول أوف تَجِذِر، أند تومورو وِل فيل لايك أ فرِش ستارت."], "V3-27": ["رايت، فرَم توداي آي نيد تو كَت داون آن شوجِر إف آي وانت تو لوز وايت.", "سايم هير. آي شود كَت باك آن تِكاويز تو، آي إيت ذِم فار تو أوفَن.", "لِتس نات جِف أب ذِس تايم. دونت جِف أب، مايت، يوف جات ذِس!", "ديل. بَت آفتِر ذَ لونج هايك آن سَندي، وي كودِنت هِلب بَت بِج اوت آن سناكس!", "ذاتس فاين، وي إيرند إت. أند إيت أب، أور ذَ فود وِل جِت كولد!", "ها، يور رايت. لِتس إيت أب أند إنجوي أ هِلثي دِنِر تَجِذِر."], "V3-28": ["آي فيل آفَل توداي. آي جاست بِكت أت ماي برِكفَست، آي وَزِنت رِلي إن ذَ مود تو إيت.", "بور يو. إت توك مي أ وايل تو جِت أوفِر ماي كولد تو، سو رِست أند تايك إت إيزي.", "آي سلِبت إن ذِس مورنينج، بَت آي ستِل ووك أب فيلنج تايِرد.", "ذِن سليب إن أجِين تومورو، أند وايك أب سلولي، نو ألارم، نو رَش.", "ثانكس، ذات هِلبس. كان يو تشِر مي أب وِذ أ فَني فِلم تَنايت؟", "أُف كورس. آيل تشِر يو أب وِذ سوب، تي، أند يور فايڤوريت فِلم."], "V3-29": ["أ فرِش ستارت فرَم توداي. آي وانت تو سِتَل داون إنتو أ هِلثي روتين، إيرلي نايتس أند جود فود.", "جرايت آيديَ. أند وي شود وايند داون برابِرلي إفري إيڤنينج، نو سكرينز آفتِر ناين.", "يِس، أند أ مورنينج ووك أولوايز بيركس مي أب، إيفِن آن أ جراي داي.", "سايم. بَت دونت بوش تو هارد، أور يوول بيرن اوت باي ذَ إند أُف ذَ ويك.", "يور رايت. دو يو فيل أب تو أ ووك إن ذَ بارك ذِس مورنينج؟", "آي دو، لِتس جو. أ ووك وِل بيرك أس بوث أب بِفور برِكفَست."], "V3-30": ["وات أ لَفلي سلو سَندي. آي سلِبت إن ذِس مورنينج، أند آي فيل براند نو.", "سايم هير. لِتس سوِتش أوف آوِر فونز أند جاست إنجوي ذَ كوايَت.", "جود آيديَ. أ سلو داي أولوايز تشِرز مي أب آفتِر أ بِزي ويك.", "مي تو. وي شود كول أوف إن ذَ جاردَن ذِس آفتِرنون، إتس لَفلي أند وورم.", "يِس، أند لِتس وايند داون وِذ أ كَب أُف تي أند أ جود بوك تَنايت.", "بِرفِكت. لِتس سوِتش أوف، وايند داون، أند إنجوي آوِر كوايَت سَندي."], "V3-31": ["آيف بِين جرابلنج وِذ أ لات أُف سترِس أت وورك ريسَنتلي، أند آي دونت نو هاو تو هاندَل إت.", "آي نو ذَ فيلنج. يو كانت باتَل إت أول أب، أور إت وِل أونلي جِت ورس.", "يور رايت، بَت إتس هارد تو فايس أب تو إت وِن ذَ دِدلاينز نِفِر ستاب.", "ذِن لِتس جو فور أ رَن آفتِر وورك. إتس أ جرايت واي تو لِت أوف ستيم.", "جود آيديَ. أند مايبي آي نيد تو كَم تو تيرمز وِذ ذَ فاكت ذات آي كانت دو إفريثينج.", "إجزاكتلي. جرابَل وِذ وَن برابلَم أت أ تايم، أند أسك فور هِلب وِن يو نيد إت."]};
  var KX_TRY = {"V3-01": {"q1": "You want to suggest tidying the flat to your flatmate on Saturday morning. What do you say?", "q1ar": "تريد أن تقترح على زميلك في السكن ترتيب الشقة صباح السبت. ماذا تقول؟", "opts": ["Let's watch a film all day.", "Let's tidy up this flat before we do anything fun.", "Let's throw away the whole flat."], "correct": 1, "q2": "Let's _____ this flat before we do anything fun.", "q2ans": ["tidy up"], "q3": "Jack wants to get rid of the broken chair. What does he say?", "q3ar": "يريد جاك التخلص من الكرسي المكسور. ماذا يقول؟", "q3opts": ["I'll keep the broken chair for ever.", "I'll put the chair in the kitchen.", "I'll throw away the broken chair too."], "q3correct": 2, "miyo": "Tell your flatmate what you will tidy up, clean up, and chuck out this weekend. Use at least two phrasal verbs from this dialogue.", "miyoAr": "أخبر زميلك في السكن بما سترتّبه وتنظّفه وتتخلص منه في عطلة نهاية الأسبوع. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-02": {"q1": "You want to visit a friend without an appointment, for a cup of tea. What do you say?", "q1ar": "تريد زيارة صديقك من دون موعد مسبق لشرب الشاي. ماذا تقول؟", "opts": ["I'll never visit you again.", "I must clean your whole house.", "I thought I'd drop in for a cuppa."], "correct": 2, "q2": "I thought I'd _____ for a cuppa this afternoon.", "q2ans": ["drop in"], "q3": "Tom wants Sarah to relax in his home. What does he say?", "q3ar": "يريد توم أن تشعر سارة بالراحة في بيته. ماذا يقول؟", "q3opts": ["Make yourself at home and chill out.", "Please leave at once.", "Don't sit down."], "q3correct": 0, "miyo": "Invite a friend to drop in for a cuppa, and say what you will do when they come around. Use at least two phrasal verbs from this dialogue.", "miyoAr": "ادعُ صديقًا لزيارتك لشرب كوب من الشاي، وقل ما ستفعله عندما يأتي لزيارتك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-03": {"q1": "Dinner is ready and you want to invite your friend to eat. What do you say?", "q1ar": "العشاء جاهز وتريد أن تدعو صديقك للأكل. ماذا تقول؟", "opts": ["Tuck in, the food's ready!", "Please wash the whole kitchen now.", "Don't eat anything tonight."], "correct": 0, "q2": "Dinner's ready, so _____ and enjoy it while it's hot.", "q2ans": ["tuck in"], "q3": "Liam and Emma have no bread for dinner. What do they do?", "q3ar": "ليس لدى ليام وإيما خبز للعشاء. ماذا يفعلان؟", "q3opts": ["They throw the dinner away.", "They make do with rice.", "They stop cooking for ever."], "q3correct": 1, "miyo": "Describe a dinner you cooked with a friend. Say what you had to make do with, and what you will cut out next time. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف عشاءً طبخته مع صديق. قل ما الذي اضطررت للاكتفاء به، وما الذي ستتوقف عنه في المرة القادمة. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-04": {"q1": "The taxi is coming in five minutes and your friend is not ready yet. What do you say?", "q1ar": "سيارة الأجرة قادمة بعد خمس دقائق وصديقتك لم تجهز بعد. ماذا تقول؟", "opts": ["Take your time, we have all day.", "Hurry up, the taxi will be here in five minutes.", "Let's stay at home for ever."], "correct": 1, "q2": "_____, the taxi will be here in five minutes!", "q2ans": ["hurry up"], "q3": "Ava cannot hear the door from her room. What does she ask Noah to do?", "q3ar": "لا تستطيع آفا سماع الباب من غرفتها. ماذا تطلب من نوح أن يفعل؟", "q3opts": ["Turn off all the lights.", "Stay quiet when the taxi comes.", "Yell out when the taxi arrives."], "q3correct": 2, "miyo": "Describe a time you were running late. Say what you had to turn off, and how you wound up in a hurry. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف مرة تأخرت فيها عن موعد. قل ما الذي اضطررت لإطفائه، وكيف أنهيت استعدادك على عجل. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-05": {"q1": "After a long day, you want to suggest a quiet night in at home. What do you say?", "q1ar": "بعد يوم طويل، تريد أن تقترح ليلة هادئة في البيت. ماذا تقول؟", "opts": ["Let's run ten kilometres right now.", "Let's invite fifty people over.", "Let's just chill out on the sofa and watch a film."], "correct": 2, "q2": "Let's just _____ on the sofa and watch a film.", "q2ans": ["chill out"], "q3": "Ethan wants to finish the day with tea before the film. What does he suggest?", "q3ar": "يريد إيثان أن ينهي اليوم بكوب من الشاي قبل الفيلم. ماذا يقترح؟", "q3opts": ["Shall we wind up the day with a cup of tea first?", "Shall we go out dancing all night?", "Shall we clean the whole house now?"], "q3correct": 0, "miyo": "Describe your perfect quiet night in. Say who you hang out with, and how you chill out and cool off. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف ليلتك الهادئة المثالية في البيت. قل مع من تقضي الوقت، وكيف تسترخي وتهدأ. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-06": {"q1": "In the Monday meeting, you want to bring up the new budget. What do you say?", "q1ar": "في اجتماع يوم الاثنين، تريد أن تطرح موضوع الميزانية الجديدة. ماذا تقول؟", "opts": ["Let's never talk about money.", "First, I want to bring up the new budget.", "Let's cancel every meeting."], "correct": 1, "q2": "Let's _____ the new budget at the Monday meeting.", "q2ans": ["bring up"], "q3": "Sarah worked out the costs last night. What did she find?", "q3ar": "عملت سارة على حساب التكاليف الليلة الماضية. ماذا وجدت؟", "q3opts": ["The team is on holiday.", "The office is closed.", "We are over budget by two thousand pounds."], "q3correct": 2, "miyo": "Describe a meeting at work. Say what you brought up, what you figured out, and what you need to sort out. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف اجتماعًا في العمل. قل ما الذي طرحته، وما الذي فهمته، وما الذي تحتاج إلى ترتيبه. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-07": {"q1": "The deadline is Friday and you still have a lot of work to do. What do you say to your colleague?", "q1ar": "الموعد النهائي يوم الجمعة وما زال أمامك الكثير من العمل. ماذا تقول لزميلك؟", "opts": ["Let's carry on and finish the first part today.", "Let's forget the project completely.", "Let's take a week off work."], "correct": 0, "q2": "We can't _____ the report any longer.", "q2ans": ["put off"], "q3": "When will Liam hand in his part of the project?", "q3ar": "متى سيسلّم ليام جزأه من المشروع؟", "q3opts": ["Next month.", "By Thursday.", "Never."], "q3correct": 1, "miyo": "Describe a time you had a deadline at work or school. Say what you couldn't put off, and who helped you deal with the work. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف مرة كان لديك فيها موعد نهائي في العمل أو المدرسة. قل ما الذي لم تستطع تأجيله، ومن ساعدك في التعامل مع العمل. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-08": {"q1": "The boss cancelled the work trip to Sydney. What do you say to your colleague?", "q1ar": "ألغى المدير رحلة العمل إلى سيدني. ماذا تقول لزميلتك؟", "opts": ["The trip is great news, let's go today.", "We can still fly to Sydney tonight.", "The boss just called off the trip to Sydney."], "correct": 2, "q2": "The boss _____ the trip to Sydney.", "q2ans": ["call off", "called off"], "q3": "What does Noah want to set up instead of the trip?", "q3ar": "ماذا يريد نوح أن يرتّب بدلًا من الرحلة؟", "q3opts": ["A video call with the Sydney team.", "A new holiday in Sydney.", "A bigger office party."], "q3correct": 0, "miyo": "Describe a trip or plan that was cancelled. Say how you felt, and what you set up instead. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف رحلة أو خطة أُلغيت. قل كيف شعرت، وما الذي رتبته بدلًا منها. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-09": {"q1": "Your colleague is on leave and you need someone to fill in for her this week. What do you say to your colleague?", "q1ar": "زميلتك في إجازة وتحتاج إلى من يحلّ محلها هذا الأسبوع. ماذا تقول لزميلك؟", "opts": ["Please take a week off too.", "I need you to fill in for her this week.", "Let's close the office all week."], "correct": 1, "q2": "I had to _____ for my colleague while she was on leave.", "q2ans": ["fill in"], "q3": "What has run out in the office?", "q3ar": "ما الذي نفد في المكتب؟", "q3opts": ["The paper.", "The electricity.", "The coffee."], "q3correct": 2, "miyo": "Describe a time you covered for a colleague, or someone covered for you. Say what you had to fill in for, and what you cut down on. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف مرة غطّيت فيها عمل زميل، أو غطّى فيها شخص ما عملك. قل ما الذي حللت محله، وما الذي قللته. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-10": {"q1": "It's Friday and you want to bring up the new shift rota before you leave. What do you say?", "q1ar": "إنه يوم الجمعة وتريد أن تطرح موضوع جدول المناوبات الجديد قبل المغادرة. ماذا تقول؟", "opts": ["I want to bring up one thing before we go, the new rota.", "Let's never talk about work again.", "Let's work all weekend without a break."], "correct": 0, "q2": "Let's _____ the new rota before we go home.", "q2ans": ["bring up"], "q3": "Why can't Mia take the Monday meeting herself?", "q3ar": "لماذا لا تستطيع ميا إدارة اجتماع الاثنين بنفسها؟", "q3opts": ["She is on holiday.", "She is in training all morning.", "She is leaving the job."], "q3correct": 1, "miyo": "Describe your working week. Say what you figured out, who you could count on, and what new idea you came up with. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف أسبوع عملك. قل ما الذي فهمته، ومن الذي اعتمدت عليه، وما الفكرة الجديدة التي توصلت إليها. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-11": {"q1": "You bump into an old friend at a café and haven't seen him for years. What do you say?", "q1ar": "صادفت صديقًا قديمًا في مقهى ولم تره منذ سنوات. ماذا تقول؟", "opts": ["I don't know you, go away.", "I can't believe I bumped into you here, it's been years!", "Please leave me alone."], "correct": 1, "q2": "I _____ an old friend at the café yesterday.", "q2ans": ["bump into", "bumped into"], "q3": "Sarah wants to invite Tom to lunch on Saturday. What does she say?", "q3ar": "تريد سارة أن تدعو توم إلى الغداء يوم السبت. ماذا تقول؟", "q3opts": ["Let's never meet again.", "I don't like lunch.", "Can I ask you out for lunch?"], "q3correct": 2, "miyo": "Describe a time you bumped into an old friend. Say where it happened, how you got along, and what you did together. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف مرة صادفت فيها صديقًا قديمًا. قل أين حدث ذلك، وكيف كنتما تنسجمان، وماذا فعلتما معًا. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-12": {"q1": "Your friend never listens to you and you want to tell him you can't take it any more. What do you say?", "q1ar": "صديقك لا يستمع إليك أبدًا وتريد أن تخبره أنك لا تستطيع تحمّل ذلك. ماذا تقول؟", "opts": ["I can't put up with this any more, you never listen to me.", "I love it when you ignore me.", "Let's never talk about anything."], "correct": 0, "q2": "We _____ last month, but now we've made up.", "q2ans": ["fall out", "fell out"], "q3": "Liam is sorry about the party. What does he say to Emma?", "q3ar": "ليام آسف بشأن الحفلة. ماذا يقول لإيما؟", "q3opts": ["I don't care about you at all.", "I should have stuck up for you at the party.", "I will ignore you for ever."], "q3correct": 1, "miyo": "Describe a time you fell out with a friend. Say what happened, what you put up with, and how you made up. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف مرة تشاجرت فيها مع صديق. قل ما حدث، وما الذي تحمّلته، وكيف تصالحتما. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-13": {"q1": "After the break-up, you want to tell your ex-partner that you drifted apart slowly. What do you say?", "q1ar": "بعد الانفصال، تريد أن تقول لشريكك السابق إنكما ابتعدتما عن بعضكما تدريجيًا. ماذا تقول؟", "opts": ["We never had any problems at all.", "I want to go back to the first day.", "We just drifted apart, and I didn't even see it happening."], "correct": 2, "q2": "We just _____ after a few years.", "q2ans": ["drift apart", "drifted apart"], "q3": "Ava says she never really opened up to Noah. What was her fault?", "q3ar": "تقول آفا إنها لم تنفتح أبدًا على نوح. ما هو خطؤها؟", "q3opts": ["She never really opened up to him.", "She talked too much every day.", "She never met him at all."], "q3correct": 0, "miyo": "Describe a break-up you got over. Say how you drifted apart, how long it took to get over it, and how you moved on. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف انفصالًا تجاوزته. قل كيف ابتعدتما عن بعضكما، وكم استغرق الأمر لتتجاوزه، وكيف مضيت قدمًا. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-14": {"q1": "Your date stood you up again. What do you say to him?", "q1ar": "شريكك في المواعدة تخلّف عن موعدكما مرة أخرى. ماذا تقول له؟", "opts": ["Thank you for standing me up again.", "You stood me up again last Friday, and I'm not happy.", "I love waiting for hours alone."], "correct": 1, "q2": "You _____ again last night!", "q2ans": ["stand me up", "stood me up"], "q3": "Olivia turned down two other guys. Why did she do it?", "q3ar": "رفضت أوليفيا شابين آخرين. لماذا فعلت ذلك؟", "q3opts": ["Because she hates dating.", "Because she never met them.", "Because she liked Ethan."], "q3correct": 2, "miyo": "Describe a date that went wrong. Say who stood you up or messed you around, and what you did about it. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف موعدًا غراميًا ساءت الأمور فيه. قل من تخلّف عن موعدك أو تلاعب بك، وماذا فعلت حيال ذلك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-15": {"q1": "You bump into an old friend at the station after many years. What do you say?", "q1ar": "صادفت صديقًا قديمًا في المحطة بعد سنوات طويلة. ماذا تقول؟", "opts": ["I can't believe we bumped into each other here, after all these years!", "I have never seen you before in my life.", "Please go away, I'm in a hurry."], "correct": 0, "q2": "We _____ at the station after ten years.", "q2ans": ["bump into", "bumped into"], "q3": "Jack and Mia never stayed angry for long at school. What did they always do?", "q3ar": "لم يبقَ جاك وميا غاضبين طويلًا في المدرسة. ماذا كانا يفعلان دائمًا؟", "q3opts": ["They ignored each other for weeks.", "They always made up by lunch.", "They never spoke again."], "q3correct": 1, "miyo": "Describe a reunion with an old friend. Say where you bumped into each other, what you caught up on, and how you look out for each other. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف لقاءً مع صديق قديم. قل أين صادفتما بعضكما، وعن ماذا تحدثتما، وكيف تعتنيان ببعضكما. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-16": {"q1": "Your flight leaves in two hours and you want to set off for the airport now. What do you say?", "q1ar": "رحلتك ستقلع خلال ساعتين وتريد الانطلاق إلى المطار الآن. ماذا تقول؟", "opts": ["Let's stay at home all day.", "Our flight will take off in two hours, so let's set off for the airport now.", "Let's sleep for ten more hours."], "correct": 1, "q2": "Our plane will _____ in two hours.", "q2ans": ["take off"], "q3": "Mia wants to visit the little cafe near gate six. What does she say?", "q3ar": "تريد ميا زيارة المقهى الصغير قرب البوابة رقم ستة. ماذا تقول؟", "q3opts": ["I never want to drink coffee again.", "Let's stay at the gate all day.", "I want to check out that little cafe near gate six."], "q3correct": 2, "miyo": "Describe a trip to the airport. Say when your flight will take off, and what you will check in, check out, and look for. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف رحلة إلى المطار. قل متى ستقلع رحلتك، وما الذي ستنهي إجراءاته وما الذي ستتفقده وتبحث عنه. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-17": {"q1": "You want to suggest to your friend getting in the car and heading off before the traffic gets bad. What do you say?", "q1ar": "تريد أن تقترح على صديقتك ركوب السيارة والانطلاق قبل أن تسوء حركة المرور. ماذا تقول؟", "opts": ["Let's stay in the car park all day.", "Let's walk to Sydney, it is only a thousand kilometres.", "Let's get in the car and head off before the traffic gets bad."], "correct": 2, "q2": "Let's _____ before the traffic gets bad.", "q2ans": ["head off"], "q3": "Sarah is worried about the old car. What does she say?", "q3ar": "سارة قلقة بشأن السيارة القديمة. ماذا تقول؟", "q3opts": ["I hope the car doesn't break down on the way.", "I hope the car flies to the moon.", "I hope we never drive again."], "q3correct": 0, "miyo": "Describe a road trip you would love to take. Say where you will stop off, and what you will do if the car breaks down. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف رحلة بالسيارة تتمنى القيام بها. قل أين ستتوقف في الطريق، وماذا ستفعل إذا تعطلت السيارة. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-18": {"q1": "You found a lovely little café by chance in a new city and want to tell your friend. What do you say?", "q1ar": "وجدتَ مقهى صغيرًا جميلًا بالصدفة في مدينة جديدة وتريد أن تخبر صديقك. ماذا تقول؟", "opts": ["I think we stumbled across a hidden gem.", "I never want to see a cafe again.", "Let's go home and sleep all day."], "correct": 0, "q2": "We _____ a lovely little café in the old town.", "q2ans": ["stumble across", "stumbled across"], "q3": "Emma wants to send a postcard after coffee. What does she ask?", "q3ar": "تريد إيما إرسال بطاقة بريدية بعد القهوة. ماذا تطلب؟", "q3opts": ["Can we throw the postcard in the sea?", "Can we drop off this postcard at the post office on the way back?", "Can we eat the postcard for lunch?"], "q3correct": 1, "miyo": "Describe a place you stumbled across while travelling. Say what you saw when you looked around, and who you ran into there. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف مكانًا عثرت عليه بالصدفة أثناء السفر. قل ما رأيته عندما تجوّلت ونظرت حولك، ومن صادفت هناك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-19": {"q1": "The alarm went off at five in the morning and you're still sleepy. What do you say to your friend?", "q1ar": "رنّ المنبه في الخامسة صباحًا وما زلت تشعر بالنعاس. ماذا تقول لصديقتك؟", "opts": ["Let's sleep for a week and miss the holiday.", "The alarm went off at five this morning, and I still feel half asleep.", "I love waking up at five every day."], "correct": 1, "q2": "The alarm _____ at five in the morning.", "q2ans": ["go off", "went off"], "q3": "Ava wants some peace away from the crowds. What does she say?", "q3ar": "تريد آفا بعض الهدوء بعيدًا عن الزحام. ماذا تقول؟", "q3opts": ["I want to get away from the crowds for a while.", "I want to stay in the crowd all day.", "I want to shout at the sea."], "q3correct": 0, "miyo": "Describe a day when everything went wrong on a trip. Say what went off or broke down, and how you got away from it all. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف يومًا ساء فيه كل شيء أثناء رحلة. قل ما الذي رنّ أو تعطل، وكيف ابتعدت عن كل ذلك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-20": {"q1": "You're going home tomorrow and can't wait to see your family. What do you say?", "q1ar": "ستعود إلى البيت غدًا ولا تستطيع الانتظار لرؤية عائلتك. ماذا تقول؟", "opts": ["I never want to go home again.", "I want to stay here for ever and ever.", "We head back home tomorrow, I can't wait to see everyone."], "correct": 2, "q2": "We _____ home tomorrow morning.", "q2ans": ["head back"], "q3": "Ethan says the plane leaves at nine. What should they do tonight?", "q3ar": "يقول إيثان إن الطائرة تغادر في التاسعة. ماذا يجب أن يفعلا الليلة؟", "q3opts": ["They should sleep for a week.", "They should check in online tonight.", "They should throw away their passports."], "q3correct": 1, "miyo": "Describe your journey home after a holiday. Say when your plane will take off, who will come to see you off, and who you will ask to come over. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف رحلة عودتك إلى البيت بعد عطلة. قل متى ستقلع طائرتك، ومن سيأتي لتوديعك، ومن ستدعو لزيارتك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-21": {"q1": "You want to suggest to your friend going to the beach in the afternoon. What do you say?", "q1ar": "تريد أن تقترح على صديقك الذهاب إلى الشاطئ في العصر. ماذا تقول؟", "opts": ["Let's stay inside all day and watch the rain.", "What a perfect arvo for the beach, the sun is out.", "Let's never go to the beach again."], "correct": 1, "q2": "Let's spend the _____ at the beach.", "q2ans": ["arvo"], "q3": "Jack wants to leave for the beach before it gets busy. What does he say?", "q3ar": "يريد جاك المغادرة إلى الشاطئ قبل أن يزدحم. ماذا يقول؟", "q3opts": ["Let's head out now before the beach gets busy.", "Let's stay at home all day.", "Let's go to the beach next year."], "q3correct": 0, "miyo": "Describe your perfect arvo at the beach. Say what you will take with you, and what you will have a go at. Use at least two words or phrases from this dialogue.", "miyoAr": "صف عصرك المثالي على الشاطئ. قل ما الذي ستأخذه معك، وما الذي ستجرّبه. استخدم كلمتين أو عبارتين على الأقل من هذا الحوار."}, "V3-22": {"q1": "You want to ask your friend to help you with the barbecue. What do you say?", "q1ar": "تريد أن تطلب من صديقك مساعدتك في الشواء. ماذا تقول؟", "opts": ["Can you lend a hand with the barbie?", "Please never help me again.", "Go away and leave me alone."], "correct": 0, "q2": "Could you _____ with the barbecue?", "q2ans": ["lend a hand"], "q3": "Tom finished work early today. What does he say?", "q3ar": "أنهى توم العمل مبكرًا اليوم. ماذا يقول؟", "q3opts": ["I will work all night tonight.", "I will knock off at four today.", "I will never stop working."], "q3correct": 1, "miyo": "Describe a barbecue you had with friends. Say who rocked up, and what you chucked in. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف حفل شواء أقمته مع الأصدقاء. قل من حضر، وما الذي أضفته. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-23": {"q1": "You don't feel like working today and want to stay at home. What do you say to your boss?", "q1ar": "لا تشعر برغبة في العمل اليوم وتريد البقاء في البيت. ماذا تقول لمديرتك؟", "opts": ["I love work so much today.", "I might throw a sickie and stay in bed.", "I will work all night tonight."], "correct": 1, "q2": "I'm going to _____ today, I feel awful.", "q2ans": ["throw a sickie"], "q3": "Emma does not want Liam to tell the boss the truth. What does she ask him?", "q3ar": "لا تريد إيما أن يخبر ليام المدير بالحقيقة. ماذا تطلب منه؟", "q3opts": ["Please tell the boss I am at the beach.", "Please dob in and tell her everything.", "Please don't dob in, just say I sound really sick."], "q3correct": 2, "miyo": "Describe a day you wanted to stay home from work. Say what you did, and what your friend said. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف يومًا أردت فيه البقاء في البيت بدلًا من الذهاب إلى العمل. قل ما الذي فعلته، وما الذي قاله صديقك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-24": {"q1": "After years of travelling, you want to settle down in Melbourne. What do you say to your friend?", "q1ar": "بعد سنوات من السفر، تريد الاستقرار في ملبورن. ماذا تقول لصديقتك؟", "opts": ["After travelling for years, I'm looking to settle down in Melbourne.", "I want to travel for ever and never stop.", "I hate Melbourne and I will never live there."], "correct": 0, "q2": "After years of travelling, I'm looking to _____ in Melbourne.", "q2ans": ["settle down"], "q3": "Ava hopes the neighbours will not stop the movers for long chats. What does she say?", "q3ar": "تأمل آفا ألا يوقف الجيران عمال النقل للدردشة الطويلة. ماذا تقول؟", "q3opts": ["I hope the movers never arrive.", "I hope the neighbours bail up the movers with long chats.", "I hope the neighbours don't bail up the movers with long chats on the day."], "q3correct": 2, "miyo": "Describe a place where you would like to settle down. Say what you would have a squiz at first, and who would pile in the car with you. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف مكانًا تود الاستقرار فيه. قل ما الذي ستلقي عليه نظرة سريعة أولًا، ومن سيركب السيارة معك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-25": {"q1": "It's a beautiful Australian day and you want to suggest a quiet afternoon with no plans. What do you say?", "q1ar": "إنه يوم أسترالي جميل وتريد أن تقترح قضاء عصر هادئ بلا خطط. ماذا تقول؟", "opts": ["Let's work all afternoon without a break.", "Let's take it easy this arvo, no plans, just relax.", "Let's stay inside and worry all day."], "correct": 1, "q2": "Let's have a _____ Aussie day by the river.", "q2ans": ["fair dinkum"], "q3": "Olivia wants to find a nice picnic spot by the river. What does she suggest?", "q3ar": "تريد أوليفيا أن تجد مكانًا جميلًا للنزهة بجانب النهر. ماذا تقترح؟", "q3opts": ["Let's suss out a nice spot by the river for a picnic.", "Let's go home at once.", "Let's never eat outside."], "q3correct": 0, "miyo": "Describe your perfect fair dinkum Aussie day. Say where you would go, and what you would have a crack at. Use at least two phrases from this dialogue.", "miyoAr": "صف يومك الأسترالي الأصيل المثالي. قل إلى أين ستذهب، وما الذي ستجرّبه. استخدم عبارتين على الأقل من هذا الحوار."}, "V3-26": {"q1": "You had a bad day at work and want to tell your flatmate what happened. What do you say?", "q1ar": "كان يومك سيئًا في العمل وتريد أن تخبر زميلك في السكن بما حدث. ماذا تقول؟", "opts": ["My boss blew up at me today, and I nearly broke down in tears.", "Work was wonderful and I feel amazing.", "I never want to speak to you again."], "correct": 0, "q2": "I almost _____ when my boss shouted at me.", "q2ans": ["break down", "broke down"], "q3": "Mia is very upset after work. What does Jack suggest first?", "q3ar": "ميا منزعجة جدًا بعد العمل. ماذا يقترح جاك أولًا؟", "q3opts": ["Go back to work at once.", "Take a moment to cool off before you say something you might regret.", "Shout at your boss tomorrow."], "q3correct": 1, "miyo": "Describe a bad day at work. Say what happened, how you calmed down, and what you did to cool off. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف يومًا سيئًا في العمل. قل ما الذي حدث، وكيف هدأت، وماذا فعلت لتهدأ. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-27": {"q1": "You want to start a healthy routine and cut down on sugar. What do you say?", "q1ar": "تريد أن تبدأ نظامًا صحيًا وتقلل من السكر. ماذا تقول؟", "opts": ["I will eat ten cakes every day.", "I need to cut down on sugar if I want to lose weight.", "I never want to eat again."], "correct": 1, "q2": "I need to _____ sugar.", "q2ans": ["cut down on"], "q3": "Sarah wants to eat less sugar. What does she say?", "q3ar": "تريد سارة أن تأكل سكرًا أقل. ماذا تقول؟", "q3opts": ["I need to cut down on sugar if I want to lose weight.", "I will eat more sugar every day.", "I will never drink water again."], "q3correct": 0, "miyo": "Describe your plan to get healthy. Say what you will cut down on, cut back on, and give up. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف خطتك لتصبح أكثر صحة. قل ما الذي ستقلل منه، وما الذي ستتوقف عنه. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-28": {"q1": "You feel unwell and want to tell your friend you barely ate anything. What do you say?", "q1ar": "تشعر بالتوعك وتريد أن تخبر صديقك أنك لم تأكل شيئًا تقريبًا. ماذا تقول؟", "opts": ["I ate three big dinners today.", "I feel wonderful and full of energy.", "I just picked at my breakfast, I wasn't really in the mood to eat."], "correct": 2, "q2": "I just _____ my food all day.", "q2ans": ["pick at", "picked at"], "q3": "Emma woke up tired after sleeping in. What does Liam suggest?", "q3ar": "استيقظت إيما متعبة بعد أن نامت طويلًا. ماذا يقترح ليام؟", "q3opts": ["Sleep in again tomorrow, and wake up slowly, no alarm, no rush.", "Get up at five and run ten kilometres.", "Never sleep again."], "q3correct": 0, "miyo": "Describe a day you felt ill. Say what you picked at, how you slept in, and what cheered you up. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف يومًا شعرت فيه بالمرض. قل ماذا أكلت القليل منه، وكيف نمت حتى وقت متأخر، وما الذي رفع معنوياتك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-29": {"q1": "You want a fresh start with healthy habits. What do you say to your friend?", "q1ar": "تريد بداية جديدة مع عادات صحية. ماذا تقول لصديقك؟", "opts": ["I want to settle down into a healthy routine, early nights and good food.", "I will stay up all night every night.", "I will never walk again."], "correct": 0, "q2": "Let's _____ in the evening and get some rest.", "q2ans": ["wind down"], "q3": "Ava worries Noah will push too hard. What does she say?", "q3ar": "تقلق آفا من أن يضغط نوح على نفسه بشدة. ماذا تقول؟", "q3opts": ["Work all night, every night.", "Don't push too hard, or you'll burn out by the end of the week.", "Never take a break."], "q3correct": 1, "miyo": "Describe your fresh start. Say how you will settle down into a routine, wind down in the evening, and what perks you up. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف بدايتك الجديدة. قل كيف ستستقر على روتين، وكيف ستسترخي في المساء، وما الذي ينشطك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-30": {"q1": "It's a quiet Sunday and you want to switch off your phone and relax. What do you say?", "q1ar": "إنه يوم أحد هادئ وتريد إغلاق هاتفك والاسترخاء. ماذا تقول؟", "opts": ["Let's switch off our phones and just enjoy the quiet.", "Let's work all day without a break.", "Let's shout at everyone all day."], "correct": 0, "q2": "It's Sunday, so let's _____ and relax.", "q2ans": ["switch off"], "q3": "Olivia and Ethan want to relax in the garden. What do they do?", "q3ar": "يريد أوليفيا وإيثان الاسترخاء في الحديقة. ماذا يفعلان؟", "q3opts": ["They run ten kilometres in the heat.", "They cool off in the garden this afternoon.", "They clean the whole house."], "q3correct": 1, "miyo": "Describe your perfect quiet Sunday. Say how you sleep in, switch off, and wind down. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف يوم الأحد الهادئ المثالي لك. قل كيف تنام حتى وقت متأخر، وكيف تغلق هاتفك، وكيف تسترخي. استخدم فعلين مركّبين على الأقل من هذا الحوار."}, "V3-31": {"q1": "You feel stressed at work and want to tell your friend about it. What do you say?", "q1ar": "تشعر بتوتر شديد في العمل وتريد أن تخبر صديقك بما تشعر به. ماذا تقول؟", "opts": ["Work is easy and I never feel stressed.", "I've been grappling with a lot of stress at work recently.", "I will never speak to anyone again."], "correct": 1, "q2": "I've been _____ a lot of stress at work recently.", "q2ans": ["grapple with", "grappling with"], "q3": "Sophie thinks Daniel should not keep his feelings inside. What does she say?", "q3ar": "تعتقد صوفي أن دانيال لا ينبغي أن يكتم مشاعره في داخله. ماذا تقول؟", "q3opts": ["You can't bottle it all up, or it will only get worse.", "Never tell anyone how you feel.", "Work harder and sleep less."], "q3correct": 0, "miyo": "Describe a stressful time at work. Say what you grappled with, how you faced up to it, and what helped you let off steam. Use at least two phrasal verbs from this dialogue.", "miyoAr": "صف وقتًا مرهقًا في العمل. قل ما الذي تعاملت معه بصعوبة، وكيف واجهته، وما الذي ساعدك على تفريغ توترك. استخدم فعلين مركّبين على الأقل من هذا الحوار."}};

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
  topBtn.id = "recordAllBtnTop";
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
    "cuppa": "cuppa — say KUP-uh (a cup of tea)."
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

    kxBuildMcq(trySec, "1", tryData.q1, tryData.q1ar, tryData.opts, tryData.correct);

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

    kxBuildMcq(trySec, "3", tryData.q3, tryData.q3ar, tryData.q3opts, tryData.q3correct);

    /* --- Make it your own section (prompt = book Question 3) --- */
    var ownSec = el("section", "kx-panel");
    ownSec.setAttribute("aria-label", "Make it your own");
    ownSec.innerHTML =
      "<h2>Make it your own <span class=\"ar\" lang=\"ar\" dir=\"rtl\">· استخدمها بأسلوبك</span></h2>" +
      "<p class=\"kx-hint\"><b>Your turn:</b> " + esc(tryData.miyo) + "</p>" +
      "<p class=\"kx-hint\" lang=\"ar\" dir=\"rtl\">" + esc(tryData.miyoAr) + " اكتب ردّك بالإنجليزية ثم اضغط «إرسال» لتحصل على التصحيح وتقرير التقييم.</p>";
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

    var KX_PHRASALS = /\b(stand|\bstood\ (me|you|him|her|them|us)\ up|mess\ (you|me|him|her|them|us)\ around|turn\ (you|me|him|her|them|us)\ down|build\ (you|me|him|her|them|us)\ up|stand\ (you|me|him|her|them|us)\ up|come\ to\ terms\ with|bottle\ (it all )?up|stumble(d)?\ across|grappl(e|ing)\ with|mess(ing)?\ around|pick(ed|ing)?\ up|drift(ed)?\ apart|throw\ a\ sickie|fall|\bfell\ out|harp\ on\ about|stumble\ across|let\ off\ steam|bump(ed)?\ into|come\ up\ with|stick\ up\ for|look\ out\ for|shoot\ through|have\ a\ squiz|have\ a\ crack|take\ it\ easy|cut\ down\ on|put\ up\ with|get\ (in|out)|lend\ a\ hand|cut\ back\ on|grapple\ with|come\ around|mess\ around|run\ out\ of|drift\ apart|look\ around|fair\ dinkum|settle\ down|feel\ up\ to|face\ up\ to|throw\ away|figure\ out|knock\ back|break\ down|have\ a\ go|switch\ off|chuck\ out|chill\ out|look\ into|take\ over|deal\ with|follow\ up|bump\ into|get\ along|check\ out|come\ over|head\ back|knock\ off|calm\ down|wind\ down|bottle\ up|clean\ up|put\ away|hang\ out|cool\ off|hurry\ up|yell\ out|turn\ off|bring\ up|work\ out|sort\ out|carry\ on|call\ off|take\ off|count\ on|cheer\ up|fall\ out|break\ up|split\ up|get\ over|catch\ up|check\ in|look\ for|stop\ off|head\ off|run\ into|drop\ off|get\ away|rough\ it|head\ out|crack\ on|chuck\ in|suss\ out|duck\ out|rack\ off|sleep\ in|burn\ out|tidy\ up|drop\ in|pick\ up|tuck\ in|make\ do|cut\ out|wind\ up|turn\ on|put\ off|hand\ in|fill\ in|take\ on|ask\ out|make\ up|open\ up|hook\ up|set\ off|pull\ up|blow\ up|see\ off|rock\ up|bail\ up|pile\ in|give\ up|pig\ out|pick\ at|wake\ up|perk\ up|set\ up|go\ off|dob\ in|eat\ up|arvo)\b/i;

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
      else { issues.push({ msg: "Ask a follow-up question (e.g. “What do you think?” / “Could you help me?”).", msgAr: "أضف سؤال متابعة (مثال: What do you think؟).", fix: "Add a question such as “What do you think? been up to?”" }); score -= 15; }
      var hasClose = /\b(catch up|good talking|see you|take care|drop you a message|message you|let'?s meet|talk soon|keep in touch|hope to see you)\b/i.test(t);
      if (hasClose) praise.push("Nice polite closing — you finished the conversation warmly.");
      else { issues.push({ msg: "Finish politely (e.g. “We should catch up sometime.” / “It was good talking to you.”).", msgAr: "اختم بأدب (مثال: We should catch up sometime.).", fix: "Add a polite closing line." }); score -= 15; }
      if (KX_PHRASALS.test(t)) praise.push("Great — you used an everyday phrasal verb.");
      else tips.push("Tip: try adding a phrasal verb you learned, e.g. “tidy up” or “chill out”. · نصيحة: أضف فعلًا مركبًا تعلّمته، مثل tidy up أو chill out.");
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
