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
const livePageMatch = window.location.pathname.match(/(06-\d\d)\.html/);
const livePageId = livePageMatch ? livePageMatch[1]
  : (document.querySelector(".dialogue-line")?.id || "").replace(/-S\d+$/, "");
const liveSegments = {
  "06-01": [0, 5],
  "06-02": [3, 0],
  "06-03": [0, 5],
  "06-04": [0, 5],
  "06-05": [0, 5],
  "06-06": [0, 5],
  "06-07": [0, 5],
  "06-08": [0, 5],
  "06-09": [0, 5],
  "06-10": [0, 5],
  "06-11": [0, 5],
  "06-12": [4, 0],
  "06-13": [0, 5],
  "06-14": [4, 0],
  "06-15": [5, 0],
  "06-16": [5, 0],
  "06-17": [0, 4],
  "06-18": [0, 3],
  "06-19": [4, 0],
  "06-20": [4, 0],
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


// ---- Part 06 enhanced edition: new dialogue lines 5-6 -------------------
// The book's main dialogues were expanded from 4 to 6 lines. The two new
// lines are injected here, BEFORE `turns` is built from the DOM, so the
// player, the live-video segments and the recording all see 6 lines.
// New dialogues (06-11..06-20) already have 6 lines in their HTML pages.
// Audio for S05/S06 does not exist yet: the base player's onerror fallback
// to browser TTS handles those lines until the MP3s are uploaded.
const KX_NEW_LINES = {"06-01": [{"speaker": "A", "gender": "male", "en": "Good idea. I might even pop along to the next meeting to hear it first-hand.", "ar": "فكرة جيدة. وقد أحضر الاجتماع المقبل بنفسي لأسمع ما يدور فيه مباشرة."}, {"speaker": "B", "gender": "female", "en": "Do — and let me know how it goes. We can catch up over coffee afterwards.", "ar": "افعل ذلك، وأخبرني كيف سارت الأمور. ويمكننا أن نلتقي لتبادل الأخبار على فنجان قهوة بعد ذلك."}], "06-02": [{"speaker": "A", "gender": "male", "en": "A clearer breakdown would really help — especially on delivery costs.", "ar": "تفصيل أوضح سيساعدنا كثيرًا — ولا سيّما بشأن تكاليف التوصيل."}, {"speaker": "B", "gender": "male", "en": "I'll bring it up at the next meeting and let you know what they say.", "ar": "سأطرح الأمر في الاجتماع المقبل وأخبرك بما يقولونه."}], "06-03": [{"speaker": "A", "gender": "female", "en": "Exactly — and we should follow up with the people who couldn't make it tonight.", "ar": "بالضبط — وينبغي أن نتابع مع الأشخاص الذين لم يتمكّنوا من الحضور الليلة."}, {"speaker": "B", "gender": "male", "en": "Good thinking. I'll put together a short note and send it round tomorrow.", "ar": "تفكير سليم. سأعدّ ملاحظة قصيرة وأرسلها إلى الجميع غدًا."}], "06-04": [{"speaker": "A", "gender": "male", "en": "I'll keep that in mind — I don't want to put my foot in it on the day.", "ar": "سأضع ذلك في اعتباري — لا أريد أن أقع في حرج بقول محرج في ذلك اليوم."}, {"speaker": "B", "gender": "female", "en": "You won't. Just ask if you're unsure — people appreciate it when you check first.", "ar": "لن يحدث ذلك. فقط اسأل إن كنت غير متأكد — فالناس يقدّرون أن تتحقق أولًا."}], "06-05": [{"speaker": "A", "gender": "female", "en": "Good idea — they might want to rope off the worst part of the path.", "ar": "فكرة جيّدة — فقد يرغبون في إغلاق أسوأ جزء في المسار بحبل."}, {"speaker": "B", "gender": "male", "en": "Let's do that. I'll drop them a message when we get back.", "ar": "لنفعل ذلك. سأرسل لهم رسالة عندما نعود."}], "06-06": [{"speaker": "A", "gender": "female", "en": "Fair enough. Let's jot down what we've seen so far before we forget.", "ar": "معك حق. لندوّن ما رأيناه حتى الآن قبل أن ننساه."}, {"speaker": "B", "gender": "male", "en": "Good call — and we can look into it properly back at the workshop.", "ar": "قرار سليم — ويمكننا التحقيق فيه جيدًا عند عودتنا إلى الورشة."}], "06-07": [{"speaker": "A", "gender": "female", "en": "The story really grew on me, though — I'd watch it again.", "ar": "غير أنّ القصة أعجبتني تدريجيًا — وأودّ مشاهدته مجدّدًا."}, {"speaker": "B", "gender": "male", "en": "Same here. Let's keep an eye out for their next film.", "ar": "وأنا أيضًا. لنترقّب فيلمهم المقبل."}], "06-08": [{"speaker": "A", "gender": "male", "en": "Agreed. We should point out what's missing before we take it at face value.", "ar": "أتفق معك. ينبغي أن نبيّن ما هو ناقص قبل أن نأخذ الأمر على ظاهره."}, {"speaker": "B", "gender": "female", "en": "Exactly — one comparison doesn't prove the whole argument.", "ar": "بالضبط — فمقارنة واحدة لا تثبت الحجّة كلّها."}], "06-09": [{"speaker": "A", "gender": "male", "en": "That sounds workable. Shall we run it past the committee first?", "ar": "يبدو ذلك ممكنًا. ألنعرضه على اللجنة أولًا؟"}, {"speaker": "B", "gender": "female", "en": "Good idea — and let's spell out exactly what the smaller version covers.", "ar": "فكرة جيّدة — ولنحدّد بدقّة ما الذي يغطيه الإصدار الأصغر."}], "06-10": [{"speaker": "A", "gender": "female", "en": "Good plan. I'll look through the old programmes once more while you check the shelves.", "ar": "خطة جيّدة. سأتصفّح البرامج القديمة مجدّدًا بينما تفتّش الرفوف."}, {"speaker": "B", "gender": "male", "en": "Perfect — and if it turns up, I'll let you know straight away.", "ar": "ممتاز — وإن ظهرت، سأخبرك على الفور."}]};
(function () {
  var extra = KX_NEW_LINES[livePageId];
  var list = $("liveDialogue");
  if (!extra || !list) return;
  extra.forEach(function (ln, k) {
    var num = 5 + k;
    var li = document.createElement("li");
    li.className = "dialogue-line";
    li.id = livePageId + "-S0" + num;
    li.dataset.speaker = livePageId + "-" + ln.speaker;
    li.dataset.voiceGender = ln.gender;
    var spk = document.createElement("p");
    spk.className = "speaker";
    spk.appendChild(document.createTextNode("Speaker " + ln.speaker + " "));
    var sep = document.createElement("span");
    sep.setAttribute("aria-hidden", "true");
    sep.textContent = "|";
    spk.appendChild(sep);
    spk.appendChild(document.createTextNode(" "));
    var spkAr = document.createElement("span");
    spkAr.lang = "ar";
    spkAr.dir = "rtl";
    spkAr.textContent = (ln.gender === "female" ? "المتحدثة " : "المتحدث ") + (ln.speaker === "A" ? "أ" : "ب");
    spk.appendChild(spkAr);
    var eng = document.createElement("p");
    eng.className = "english";
    eng.textContent = ln.en;
    var tr = document.createElement("p");
    tr.className = "translation";
    tr.lang = "ar";
    tr.dir = "rtl";
    tr.textContent = ln.ar;
    var btn = document.createElement("button");
    btn.className = "turn-button";
    btn.type = "button";
    btn.setAttribute("aria-label", "Select sentence " + num + " · Speaker " + ln.speaker + " | اختر الجملة " + num);
    btn.setAttribute("aria-pressed", "false");
    btn.hidden = true;
    li.appendChild(spk);
    li.appendChild(eng);
    li.appendChild(tr);
    li.appendChild(btn);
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
KALIMA enhancements — Part 06 (added 2026-12-03, approved Volume 2 items)
   ----------------------------------------------------------------------------
   ADDITIVE ONLY. Nothing above this block is changed: the live-video wiring,
   the Listen/TTS player and the Speech check all keep their original code
   and behaviour. Everything below only *adds* UI and features:

   (a) Arabic-script transliteration under every dialogue line
       (data: KX_TRANSLIT, keyed by page id, one string per line).
   (b) "Try the situation": Q1 clickable MCQ + NEW Question 3 clickable
       MCQ (data: KX_TRY, keyed by unit id; pages 06-11..06-20 use
       their parent unit's data). Part 06 has no Q2 fill-in-the-blank.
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
   still only moves while audio/recording is active.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------- data (injected by the build script) ---------------- */
  var KX_TRANSLIT = {"06-01": ["هاف يو رِد ذا كاونسِلز بروبوزَل؟", "أونلي ذا سَمَري، سو آي ماي هاف مِست آوت أون سَم أُف ذا دِتايل.", "ذا كَمِتي ماي هاف رِيتشَت أ دِدلوك.", "ذِن لِتس هِير بوث سايدز بيفور وي جَج.", "جود آيديا. آي مايت إيفِن بوب أَلونج تو ذا نِكست مِيتينج تو هِير إت فِيرست هاند.", "دو — أند لِت مي نو هاو إت جوز. وي كان كاتش أب أوفَر كوفي آفتر ووردز."], "06-02": ["ذا كَمبَنيز تِيرن أوفَر إز إكسبِكتِد تو إِنكرِيس ذِس كوورتَر.", "دَز ذات مِين إتس بروفِت وِل إِنكرِيس تو؟", "نوت نِسِسَرِلي؛ وي ستِل نِيد تو كونسِدَر كوستس.", "ذِن لِتس آسك ذِم تو برايك إت داون مور كلِيرلي فور أَس.", "أ كلِيرَر برايك داون وود رِيلي هِلب — إِسبِشَلي أون دِلِفَري كوستس.", "آيل برينج إت أب أت ذا نِكست مِيتينج أند لِت يو نو وات ذاي ساي."], "06-03": ["هاو كان وي مايك ذي إِفِنت مور وِلكَمِينج؟", "لِتس آسك بِيبَل وات برِفِنتس ذِم فروم تايكينج بارت.", "سَم رِزِدَنتس فِلت ذا برِيفيَس دِسِجَن واز أَنفير.", "وي شود لِسِن وِذآوت مايكينج أَزَمبشَنز أَباوت ذِم.", "إجزاكتلي — أند وي شود فولو أب وِذ ذا بِيبَل هو كودِنت مايك إت تونايت.", "جود ثِينكينج. آيل بوت تَجِذَر أ شورت نوت أند سِند إت راوند تومورو."], "06-04": ["إز ذير إنيثينج آي شود نو بيفور ذا سِرِمَني؟", "كَستَمز فاري، سو إت إز فاين تو آسك ذا هوستس.", "آي وود لايك تو شو رِسبِكت وِذآوت مايكينج أَزَمبشَنز.", "أ ثوتفُل كويستشَن إز أ جود واي تو كِك ثينجز أوف.", "آيل كِيب ذات إن مايند — آي دونت وونت تو بوت ماي فوت إن إت أون ذا داي.", "يو وونت. جَست آسك إف يور أَنشور — بِيبَل أَبريشِييت إت وِن يو تشِك فِيرست."], "06-05": ["ذا باث لُكس دِفِرَنت آفتَر ذا راين.", "بارتس أُف ذا سويل وِير ووشت أَواي إنتو ذا كرِيك.", "شال وي تشوز أَنَذَر روت فور آور ووك؟", "يِس، أند وي كان فِل ذا بارك تِيم إن أون وات وي سو.", "جود آيديا — ذاي مايت وونت تو روب أوف ذا وورست بارت أُف ذا باث.", "لِتس دو ذات. آيل دروب ذِم أ مِسِج وِن وي جِت باك."], "06-06": ["دِد يو سي ذا فْلَفي كات بِسايد ذا جايت؟", "يِس، بَت آي واز ترايينج تو فوتوجراف ذا فلاوَرز.", "آر ذِيس ماركس إِنَف تو آيدِنتِفاي ذي إِنسِكت؟", "نوت أون ذِير أون؛ وي نِيد تو تايك أ كلوسَر لُك.", "فير إِنَف. لِتس جوت داون وات وِيف سِين سو فار بيفور وي فورجِت.", "جود كول — أند وي كان لوك إِنتو إت بروبَرلي باك أت ذا ووركشوب."], "06-07": ["وُت دِد يو ثينك أُف ذا فاينَل سِين؟", "ذا ماونتِن فيو واز أبسولوتلي ستَنينج.", "آي لايكت إت تو، أولذو ذا ميوزِك واز أ بِت تو لاود.", "بَرهابس ذاي كُد فاين تيون ذا ساوند بيفور ذا نِكست سكرِينينج.", "ذا ستوري رِيلي جرو أون مي، ذو — آيد ووتش إت أَجين.", "سايم هِير. لِتس كِيب أَن آي آوت فور ذير نِكست فِلم."], "06-08": ["ذا رايتَر سايز ذا نيو تايمتايبَل كوزد فيوَر دِلايز.", "وُت إِفِدَنس سَبورتس ذات كَنكلوجَن؟", "ذِير إز أ كَمبارِسَن، بَت سِفِرَل دِتايلز آر مِسِينج.", "ذِن لِتس نوت جَمب تو كَنكلوجَنز.", "أَجريد. وي شود بوينت آوت واتس مِسِينج بيفور وي تايك إت أت فايس فاليو.", "إجزاكتلي — وَن كومبِرِسَن دَزِنت بروف ذا هول أرجومَنت."], "06-09": ["ذا بروبوزَل إز أمبِشَس، بَت ذا بَجِت إز لِمِتِد.", "نَنذَلِس، وي كُد ستارت وِذ أ سمولَر فِيرجَن.", "وُد ذات ستل سِيرف ذا ماين بِيربَس؟", "يِس، بروفايديد ذات وي إِكسبلاين ذا لِمِتس كلِيرلي.", "ذات ساوندز ووركَبَل. شال وي رَن إت باست ذا كَمِتي فِيرست؟", "جود آيديا — أند لِتس سبيِل آوت إِجزاكتلي وات ذا سمولَر فِيرجَن كَفَرز."], "06-10": ["هاف يو مانِجد تو تراك داون ذا مِسِينج ستوري؟", "نوت يِت، بَت آي كايم أَكروس أَن أولد بروجرام.", "إِف آي هاد نون أَباوت إت إيرلِيَر، آي وُد هاف كِبت أ كوبي.", "لِتس سورت ذِس آوت بيفور ذا جِستس أَرايف.", "جود بلان. آيل لوك ثرو ذي أولد بروجرامز وَنس مور وايل يو تشِك ذا شِلْفز.", "بِيرفِكت — أند إف إت تِيرنز أب، آيل لِت يو نو سترايت أَواي."], "06-11": ["ذا درافت كولز فور أ سِستر سِتي أَجريمَنت. إز ذا كاونسِل فوتينج أون إت تونايت؟", "تونايت إز فور بابليك كونسَلتايشَن. ذا فوت إز سكِجولد فور نِكست مَنث.", "وود ذا أَجريمَنت جِف آيذَر كاونسِل ذا باوَر تو إِناكت لوز إن ذي أَذَر سِتي؟", "ذا درافت أونلي سِتس آوت أ ستيودَنت إكستشاينج أند سَم جوينت كالتشَرَل إِفِنتس.", "أ لِتَر إن ذا لوكَل بايبَر دِكرايد ذا كوست. إز ذير أَن أَفِشَل إستِمَت؟", "يِس، إتس أَتاشت تو ذا درافت. وي كان سِند كومِنتس أَنتِل فرايدي."], "06-12": ["إنفلايشَن إز سكوِيزِينج آور كَستَمَرز بِيرتشَسِينج باوَر. أَنَذَر برايس رايز مايت بي هارد تو جَستِفاي.", "وي كود أبزورب بارت أُف ذا كوست إِنكرِيس، بَت ذات وود نارو آور بروفِت مارجِن.", "وود وي هاف تو بوت ذا تراينِي هايَر أون هولد؟", "بوسَبلي. أ فايزد برايس إِنكرِيس مايت لِيف أَس إِنَف روم إن ذا بَجِت.", "لِتس كومبِير هاو إيتش أوبشَن مايت أَفِكت سايلز أند رِكروتمَنت.", "آيل برِبِير تو فوركاستس أند فلاج ذي أَزَمبشَنز بِهايند إيتش وَن."], "06-13": ["آور داي تايم كلاس ووركس فور سَم لِيرنَرز، بَت بِيبَل أون شِفتس كِيب آسكينج فور أَنَذَر تايم.", "كود وي رَن تو شورت إيفنينج سِشَنز تو أَدرِس ذات جاب؟", "يِس، أند أ لابتوب لون كود رِموف أَنَذَر باريَر تو بارتِسِبايشَن.", "كان وي سِت أَسايد أ فيو بلايسِز فور بِيبَل هو هافِنت تايكَن أ كورس هِير بيفور؟", "لِتس تراي ذات فور وَن تِيرم أند آسك لِيرنَرز وات مايد إت إيزِيَر فور ذِم تو أَتِند.", "ذِن وِيل نو وِتش تشاينجِز تو كِيب وِن وي بلان ذا نِكست كورس."], "06-14": ["ذا تِكستايلز آر أون لون فور ذا تورِينج إِكزبِشَن. هاف وي هِرد باك أَباوت ذا لايبَلز؟", "يِس. ذا لِندينج ميوزِيَم آسكَت أَس تو إكسبلاين هاو ذا شولز آر يوزد أت وِدينجز.", "ذات كالتشَرَل كونتِكست مايت جِت لوست إن ترانزلايشَن إف وي جَست لِست ذا مَتِيرِيَلز.", "كود وي دِسكرايب وَن فامليز كَستَم أند ساي وِير ذات أَكاونت كَمز فروم؟", "جود آيديا. وي كان آسك آور بارتنَرز تو رِفيو ذا ووردينج إن بوث لانجوجِز.", "آيل سِند ذِم أ درافت وِذ سبايس فور ذير كومِنتس."], "06-15": ["ذي إِنِرجي أودِت سَجِستس روفتوب سولَر كُد رِدْيوس هاو مَتش إِلِكترِسِتي وي باي فروم ذا جِرِد.", "هاو وُد وي كِيب ذا ماين هول كولَر دْيورينج هِيتوايفز؟", "وي كُد شايد ذا وِست فايسينج وِندوز تو رِدْيوس ذا نِيد فور كولينج.", "كُد وي كَمبِير ذي أبفرَنت كوستس أند إِكسبِكتِد إِميشَنز رِدَكشَنز فور بوث أوبشَنز؟", "يِس. وي كان سِت آوت وُت إيتش إِستِمِت أَزومز أَباوت ذا وِذَر أند هاو وي يوز ذا هول.", "ذات جِفز ذا كَمِتي أ كلِير بايسِس فور إِتس دِسِجَن."], "06-16": ["ذا ووتَر إز كلاودِيَر هِير ذان إت واز لاست وِيك.", "إت رايند أوفَرنايت، سو ذا تو رِيدينجز ماي نوت بي دايريكتلي كَمبَرَبَل.", "شُد وي تايك أ سِكِند سامبَل داونستريم؟", "يِس. لوج ذا دِبث أند ذا تايم سو وي كان رِبِيت ذا مِثَد أون آور نِكست فِزِت.", "إِف ذا باتَرن شوز أب أَكروس سِفِرَل فِزِتس، وي كان إِنفِستِجايت وُتس درايفينج إت.", "إن ذا مِينتايم، لِتس رِبورت وُت وي أوبزِيرفد أند ساي وِن إت واز مِجَرد."], "06-17": ["أ بوبيولَر بوست سايز ذا فوتو شوز تودايز فْلَد، بَت ذا كابشَن لُكس فَمِليَر.", "كان يو فِيرِفاي وِير إت فِيرست أَبِيرْد؟", "آي تشِكت ذي آركايف أند سبوك تو ذا فوتوجرَفَر. بوث بُت إت إن لاست يِيرز كَفَرِج.", "لِتس بابليش أ كَرِكشَن أند لينك تو ذي أوريجِنَل كابشَن.", "شُد وي رِبِيت ذا سِنسايشَنَل هِد لاين سو رِيدَرز رِكوجنايز ذا بوست؟", "جِف ذِم إِنَف تو آيدِنتِفاي إت، أند لِيد وِذ وُت يوف فِيرِفايد."], "06-18": ["ذا ترايَل لُكس برومِسينج، بَت وي أونلي تِستِد أ سمول سامبَل أُف سِيرتشِز.", "وِير ذِير إِنَف كوِيرِيز إن لانجوجِز أَذَر ذان إنجليش؟", "ذوز كوِيرِيز وِير أَندَررِبرِزِنتِد. وي نِيد أ مور بالَنست سامبَل.", "وَن آنسَر واز دِسكونسِيرتينج. إت رِكَمِندِد أ بُك ذات إزنت إن آور كَلِكشَن.", "لِتس كَمبِير ذي آنسَرز أَجِنست ذا كاتَلوج أند نوت وِير ذاي دايفِيرج.", "ذِن وي كان رِبورت سِبرِت رِزَلتس فور إيتش جروب أُف سِيرتشِز."], "06-19": ["وي كُد فَند ترافَل إِف يور تِيم كَفَرز أَكَومَديشَن.", "ذاتس أ كونسِكوِنشَل كَمِتمَنت فور أ سمول إِنتِستيوشَن. كُد وي ستارت وِذ فيوَر ستيودَنتس؟", "وي كُد رَن أ بايلَت فور فور ستيودَنتس فروم إيتش سايد أند أَسِس إت أت ذي إند.", "ذات ساوندز ووركَبَل، سَبجِكت تو أَبروفَل فروم بوث كَمِتيز.", "إت لُكس أز ذو وي هاف سَم كومَن جراوند. شال وي درافت ذا بروبوزَل توجِذَر؟", "يِس. لِتس جِف بوث كَمِتيز تايم تو رِفيو ذا كوستس أند رِسبونسِبِلِتيز."], "06-20": ["ذا نيو بروبوزَل دِفَرز إن بوث فورم أند سَبستانس.", "ذا ماب لُكس سِمبلَر. وُت هاز تشاينجد أَباوت ذا روت إِتسِلف؟", "وِيف موفد ذا بروبوزد كروسينج، أند وي بلان تو فايز إن ذا تشاينجِز أوفَر تو مَنثز.", "كُد وي بِرينج فورورد ذي إِنتالايشَن أُف ذا ساينز باي ذا سكول؟", "يِس. ذات وُد جِف درايفَرز أدفانس نوتِس بيفور ذا كروسينج موفز.", "لِتس سبل آوت ذا تو ستايجِز إن ذا نِكست بابليك أبدايت."]};
  var KX_TRY = {"06-01": {"q1": "You want to hold off judging until you hear both sides. Which reply fits?", "opts": ["Let's hear both sides before we judge.", "The headline is the whole story.", "I have no proposal."], "correct": 0, "q3": "Ask for clarification about a general proposal without declaring a final position. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "A neighbour says the committee has reached a deadlock. What is the best reply?", "q4ar": "قال جار إن اللجنة وصلت إلى طريق مسدود. ما أفضل رد؟", "q4opts": ["The headline is the whole story.", "Let's hear what both sides have to say before we decide.", "I have no proposal at all."], "q4correct": 1}, "06-02": {"q1": "You heard sales went up and want to know what that means for profit. What do you say?", "opts": ["That proves costs are zero.", "Does that mean profit will increase too?", "I have lost the ballot."], "correct": 1, "q3": "Ask about a cost that was not mentioned in the report. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "Turnover is up, but costs are up too. What do you say?", "q4ar": "الإيرادات ارتفعت، لكن التكاليف ارتفعت أيضًا. ماذا تقول؟", "q4opts": ["Then profit may not be up as well.", "That proves costs are zero.", "I have lost the ballot."], "q4correct": 0}, "06-03": {"q1": "You want to find out what stops people taking part before suggesting a fix. What do you say?", "opts": ["Everyone has the same needs.", "There is no need to listen.", "What prevents people from taking part?"], "correct": 2, "q3": "Suggest a way to involve people who could not come to the meeting. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "You want people to listen without judging first. What do you say?", "q4ar": "تريد أن يستمع الناس دون أن يحكموا أولًا. ماذا تقول؟", "q4opts": ["Let's listen first and hold off on judging.", "Everyone has the same needs.", "There is no need to listen."], "q4correct": 0}, "06-04": {"q1": "You want to ask about a custom at a host family's home, respectfully. What do you say?", "opts": ["Could you explain what guests usually do?", "Every family does the same thing.", "Your custom needs no explanation."], "correct": 0, "q3": "Thank a host for explaining what an occasion means to them. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "You want to ask about a custom without causing offence. What do you say?", "q4ar": "تريد أن تسأل عن عادة دون أن تسبب إساءة. ماذا تقول؟", "q4opts": ["Your custom needs no explanation.", "Every family does the same thing.", "Could you tell me what guests usually do?"], "q4correct": 2}, "06-05": {"q1": "You want to describe a plan that depends on the weather improving. What do you say?", "opts": ["The weather never changes.", "If the weather improves, we will meet outside.", "We met outside yesterday."], "correct": 1, "q3": "Describe a change you saw in a place without being certain about its cause. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "The path is damaged after the rain. What do you suggest?", "q4ar": "تضرر الطريق بعد المطر. ماذا تقترح؟", "q4opts": ["The weather never changes.", "We met outside yesterday.", "Let's choose another route for our walk."], "q4correct": 2}, "06-06": {"q1": "You need more information before deciding what the insect is. What do you say?", "opts": ["One mark proves everything.", "I never observe anything.", "We need to take a closer look."], "correct": 2, "q3": "Suggest a question that helps check an explanation instead of accepting it at once. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "You want to record what you saw before you forget it. What do you say?", "q4ar": "تريد تسجيل ما رأيت قبل أن تنساه. ماذا تقول؟", "q4opts": ["Let's jot it down in the notebook.", "One mark proves everything.", "I never observe anything."], "q4correct": 0}, "06-07": {"q1": "You want to suggest a small adjustment to the sound. What do you say?", "opts": ["Could we fine-tune the sound?", "The sound has no volume.", "The ballot is stunning."], "correct": 0, "q3": "Write an opinion that mentions one good point and one thing to improve about a film. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "You liked the film but the ending felt rushed. What do you say?", "q4ar": "أعجبك الفيلم لكن النهاية بدت متعجلة. ماذا تقول؟", "q4opts": ["The acting was convincing, although the ending felt rushed.", "The sound has no volume.", "The ballot is stunning."], "q4correct": 0}, "06-08": {"q1": "You think a possibility is still open. What do you say?", "opts": ["I have proved it impossible.", "I would not rule it out.", "There are no possibilities."], "correct": 1, "q3": "Ask for evidence for an opinion while respecting the person who holds it. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "A claim has no evidence behind it. What do you say?", "q4ar": "ادعاء ما لا دليل عليه. ماذا تقول؟", "q4opts": ["That seems a bit of a stretch to me.", "I have proved it impossible.", "There are no possibilities."], "q4correct": 0}, "06-09": {"q1": "You want to admit the difficulty but say you can still try. What do you say?", "opts": ["The difficulty explains nothing.", "The proposal has no purpose.", "It is difficult; nonetheless, we can try."], "correct": 2, "q3": "Suggest a small project with a clear condition. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "The proposal is ambitious but the budget is tight. What do you suggest?", "q4ar": "المقترح طموح لكن الميزانية ضيقة. ماذا تقترح؟", "q4opts": ["The difficulty explains nothing.", "Let's start with a smaller version.", "The proposal has no purpose."], "q4correct": 1}, "06-10": {"q1": "You missed some information in the past and imagine a different result. What do you say?", "opts": ["If I had known, I would have kept a copy.", "If I know, I kept a copy yesterday.", "I will knew it."], "correct": 0, "q3": "Express a hypothetical help you cannot give now. Reply in your own words, ask a follow-up question, and finish politely.", "q4": "You found an old programme while looking for the story. What do you say?", "q4ar": "وجدت برنامجًا قديمًا أثناء البحث عن القصة. ماذا تقول؟", "q4opts": ["If I know, I kept a copy yesterday.", "I will knew it.", "I came across an old programme."], "q4correct": 2}};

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
    "li.dialogue-line.kx-rec-current{background:#ffd34d;border-color:#c79242;border-left-color:#b97f1f;box-shadow:0 0 0 2px #c79242,0 0 18px 4px rgba(247,183,49,.55)}",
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
  var _kxNum = parseInt(livePageId.split("-")[1], 10);
  var chapterId = "06-" + String(_kxNum > 10 ? _kxNum - 10 : _kxNum).padStart(2, "0");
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


    kxBuildMcq(trySec, "3", tryData.q4, tryData.q4ar, tryData.q4opts, tryData.q4correct);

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

    var KX_PHRASALS = /(get\ lost\ in\ translation|bark\ up\ the\ wrong\ tree|put\ \(my\|your\|his\|her\|its\|our\|their\)\ foot\ in\ it|jump\ to\ conclusions|keep\ an\ eye\ out\ for|take\ at\ face\ value|find\ common\ ground|take\ a\ closer\ look|verify\ the\ source|make\ assumptions|get\ carried\ away|reach\ a\ deadlock|kick\ things\ off|hear\ both\ sides|keep\ an\ eye\ on|log\ a\ reading|keep\ track\ of|absorb\ a\ cost|look\ through|put\ together|reach\ out\ to|set\ the\ tone|talk\ through|hold\ off\ on|nonetheless|check\ first|put\ on\ hold|came\ across|miss\ out\ on|break\ down|track\ down|scale\ down|take\ part|set\ aside|pop\ along|look\ into|wash\ away|spell\ out|I\ believe|follow\ up|hear\ back|a\ bit\ too|point\ out|fine\-tune|workable|catch\ up|weigh\ up|bring\ up|build\ on|sort\ out|jot\ down|run\ past|turnover|rope\ off|rule\ out|draw\ up|grow\ on|turn\ up|fill\ in)/i;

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
