"use strict";
// Live dialogue video: silent clip of this dialogue's book characters, shown
// above the dialogue. It never autoplays: it starts only when Listen playback
// starts and pauses when playback stops or finishes, looping while the
// dialogue audio plays. On every highlighted line the camera focuses on the
// speaker (Speaker A on the left, Speaker B on the right) and the clip
// restarts, so the movement lines up with the highlighted line.
const liveVideoWrap=document.createElement('div');
liveVideoWrap.style.cssText='width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:12px;display:block;background:#000';
const liveVideo=document.createElement('video');
liveVideo.muted=true;liveVideo.loop=true;liveVideo.playsInline=true;liveVideo.preload='metadata';
liveVideo.style.cssText='display:block;position:relative;width:100%;max-width:none;transition:transform .45s ease,width .45s ease';
liveVideo.setAttribute('aria-label','Live dialogue video');
liveVideoWrap.append(liveVideo);
const liveNo=(location.pathname.match(/(01-\d{2})\.html/)||[])[1];
if(liveNo){liveVideo.src=new URL(liveNo+'.mp4',location.href).href;const liveSection=document.querySelector('section');if(liveSection)liveSection.prepend(liveVideoWrap);}
// Where each speaker is visibly talking in this dialogue's 10-second clip,
// watched frame by frame (seconds): [Speaker A start, Speaker B start].
// Most clips run A first then B; 01-02, 01-07 and 01-08 run the other way round.
const liveSegments={'01-01':[0,6],'01-02':[1,0],'01-03':[0,7],'01-04':[0,6],'01-05':[0,2],'01-06':[0,7],'01-07':[5,0],'01-08':[7,0],'01-09':[0,5],'01-10':[1,6],'01-11':[0,4],'01-12':[0,5],'01-13':[0,6],'01-14':[2,0],'01-15':[0,2],'01-16':[0,6]};
let liveSide='left';
function setLiveSpeaker(side){liveSide=side;liveVideo.style.width='200%';liveVideo.style.transform=side==='right'?'translateX(-50%)':'translateX(0)';}
function playLiveVideo(){if(!liveVideo.src)return;const seg=liveSegments[liveNo]||[0,5];const from=seg[liveSide==='right'?1:0];liveVideo.loop=from<5;try{liveVideo.currentTime=from;}catch(e){}liveVideo.play().catch(()=>{});}
function pauseLiveVideo(){liveVideo.pause();liveVideo.style.width='100%';liveVideo.style.transform='translateX(0)';}


// The dialogue controls, continuous recognition, and scorer extend the approved player.
const $ = id => document.getElementById(id);
const hero = $("practice");
const turns = Array.from($("liveDialogue").children, row => ({
  row,
  button: row.querySelector(".turn-button"),
  english: row.querySelector(".english").textContent,
  speaker: row.dataset.speaker,
  voiceGender: row.dataset.voiceGender,
  sentenceId: row.id,
}));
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
  pauseLiveVideo();
  render();
  return true;
}

function stop() {
  if (!task) return;
  const previous = task;
  task = null;
  cursor = null;
  pauseLiveVideo();
  previous.cancel();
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
  if (task !== current) return;
  playLiveVideo();
  status(
    "Playback is unavailable for this accent. Try the other accent or reopen the page.",
    "التشغيل غير متاح لهذه اللهجة. جرّب اللهجة الأخرى أو أعد فتح الصفحة."
  );
}

function playInBrowser(current, turn, next) {
  if (!synthesis || !window.SpeechSynthesisUtterance) return showPlaybackFailure(current);
  current.voices ??= assignVoices(current.accent);
  const voice = current.voices.get(turn.speaker);
  if (!voice) return showPlaybackFailure(current);
  const utterance = new SpeechSynthesisUtterance(turn.english);
  current.utterance = utterance;
  utterance.voice = voice;
  utterance.lang = current.accent;
  utterance.rate = current.speed;
  utterance.onstart = () => { if (task === current) { setLiveSpeaker(turn.speaker.endsWith('-B') ? 'right' : 'left'); playLiveVideo(); } };
  utterance.onend = () => { pauseLiveVideo(); next(); };
  utterance.onerror = () => showPlaybackFailure(current);
  try {
    synthesis.speak(utterance);
  } catch {
    showPlaybackFailure(current);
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
        audio.onplaying = null;
        audio.onpause = null;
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
    setLiveSpeaker(turn.speaker.endsWith('-B') ? 'right' : 'left');
    showActiveTurn();
    const next = () => step(position + 1);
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
    audio.onplaying = () => { if (task !== current) return; setLiveSpeaker(turn.speaker.endsWith('-B') ? 'right' : 'left'); playLiveVideo(); };
    audio.onpause = () => { if (task === current) pauseLiveVideo(); };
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
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });

render();
