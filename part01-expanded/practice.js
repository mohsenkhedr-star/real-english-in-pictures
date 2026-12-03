"use strict";

/* KALIMA Part 01 enhancement: 01-09 line 2 wording fix (book + PDF) —
   applied to the DOM before `turns` is built, so the player, the
   transliteration and the audio all use the new line. */
(function () {
  var r = document.getElementById("01-09-S02");
  if (r) {
    var e = r.querySelector(".english");
    if (e && e.textContent.trim() === "Yeah, good, thanks.") {
      e.textContent = "Yeah, all good, thanks.";
    }
  }
})();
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
function setLiveSpeaker(side){liveSide=side;}
function playLiveVideo(){if(!liveVideo.src)return;const seg=liveSegments[liveNo]||[0,5];const from=seg[liveSide==='right'?1:0];liveVideo.loop=from<5;try{liveVideo.currentTime=from;}catch(e){}liveVideo.play().catch(()=>{});}
function pauseLiveVideo(){liveVideo.pause();}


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

/* ============================================================================
   KALIMA enhancements — Part 01 (added 2026-12-03, approved preview items)
   ----------------------------------------------------------------------------
   ADDITIVE ONLY. Nothing above this block is changed: the live-video wiring,
   the Listen player and the Speech check keep their original code and
   behaviour. Everything below only *adds* UI and features:

   (a) Arabic-script transliteration under every dialogue line.
   (b) "Try the situation": Q1 + Q3 clickable MCQs (chapter-specific).
   (c) "Make it your own": editable box + Submit (rule-based check:
       capital, punctuation, "I", follow-up question, length) +
       corrections + % + Try again.
   (d) Recording: a prominent red "Record the whole dialogue" button
       (id recordAllBtn in the controls row, and recordAllBtn2 directly
       above the first line) plus a red "Record" button per line;
       pulsing "Speak now..." indicator; a pop-up pronunciation report
       (missed words underlined red, matched words green, corrections,
       overall %). Uses the player's Speech check where available,
       otherwise a clearly-labelled DEMO report.
   (root only) the amber-glow active-line rule, injected at runtime
   (the root pages have no player.css).
   ========================================================================== */
(function () {
  "use strict";
  var KX_KIND = "expanded";   /* "root" | "expanded" */
  var KX_TRANSLIT = {"01-09": ["يو أول رايت، لايلى؟", "ياه، أول جود، ثانكس.", "هاف يو سين آدم إنيوير؟", "هيز باي ذا بيكنيك تايبلز إف يو وانت تو ساي هيلو.", "جريت، آيل كاتش أب وِذ هِم إن أ مينِت.", "كَم أند فايند أَس أفترووردز."], "01-10": ["وات أباوت بوتينج ذا نوتِسبورد باي ذا لِفت؟", "آيم أفرايد آي دونت كوايت أجري.", "وات مايكس يو ساي ذات؟", "بيبَل كيو ذير، سو إت وود بي هارد تو ستوب أند ريد.", "يوف جوت أ بوينت.", "واي نوت يوز ذا وول أبوزِت ذا إنترَنس؟"], "01-11": ["إكسكيوز مي، إز إنيوَن سِتينج هير؟", "نو، يور وِلْكَم تو سِت.", "كود يو موف أوفر أ لِتَل سو آي كان بوت ماي باج داون؟", "أوف كورس، آيل موف ماي كوت أز وِل.", "ثانكس فور مايكينج روم.", "نو برابلَم أت أوول."], "01-12": ["آر وي ستِل آن فور برَنش ذِس سَندي؟", "آي هاف تو وورك ذات مورنينج، سو كود آي تايك أ رين تشِك؟", "أوف كورس، هاو أباوت ذا فولوينج سَندي؟", "ذات ووركس فور مي إف وي كان مايك إت إلِفَن.", "آيل موف ذا بوكينج تو إلِفَن آن ذا فولوينج سَندي.", "ثانكس فور بِينج فلِكسِبَل."], "01-13": ["إز ذِس ماي مَج أور يورز؟", "إتس ماين، بَت ذيرز أ كلين وَن إن ذا كَبَرد.", "آي أونلي وانتِد أ سِب أوف ووتر.", "آي جِت جروست آوت وِن بيبَل درينك فرَم ماي مَج.", "فير إنَف، آيل يوز ذا بلو وَن.", "ثانكس، آيل بوت بوث مَجز آن ذا تايبَل."], "01-14": ["آيم سوري آي فورجوت تو تايك يور بايك إن يِستِردي.", "آي إندِد أب ووكينج تو وورك ذِس مورنينج.", "ماي مِستيك، أند آيد لايك أ تشانس تو رِديم مايسِلف.", "كود يو دروب إت أوف أت ذا شوب ذِس آفتِرنون؟", "آيل تايك إت إن آفتر لَنش أند تِكست يو وَنس آيف دروبت إت أوف.", "ذات وود هِلب أ لوت، ثانكس."], "01-15": ["ذِس بلانت إز فورتي دولَرز، بَت وي هافِنت كولِكتِد كوايت إنَف.", "هاو مَتش آر وي شورت؟", "وير فايف دولَرز شورت إف وي جِت ذِس وَن.", "لِتس نوت أوفركومبلِكيت ثينجز.", "ذا سمولَر وَن إز ثيرتي دولَرز، أند ذيرز إنَف لِفت فور أ كارد.", "ذاتس أ جود تشويس، سو لِتس جِت إت."], "01-16": ["دو يو رِكَن وي شود ستوب أت ذا نِكست سيرفو؟", "جود آيديَ، آيم جِتينج هَنجري.", "أ ساندوِتش إيتش شود تايد أَس أوفر أنتِل دِنر.", "كود يو جراب وَن فور مي وايل آي فِل أب ذا كار؟", "شور، أند آيل جِت أَس سَم ووتر فور ذا رود.", "ثانكس، ميت."]};
  var KX_MCQ = {"01-09": {"q1": {"q": "You meet a friend at a picnic and want to ask how she is. What do you say?", "qAr": "تقابل صديقًا في نزهة وتريد أن تسأله عن حاله؛ ماذا تقول؟", "opts": ["You all right?", "Could you say that again?", "It slipped my mind."], "correct": 0}, "q3": {"q": "Omar wants to find Adam. What does Leila say?", "qAr": "يريد عمر أن يجد آدم. ماذا تقول ليلى؟", "opts": ["Come and find us afterwards.", "He’s by the picnic tables if you want to say hello.", "Yeah, all good, thanks."], "correct": 1}}, "01-10": {"q1": {"q": "You want to suggest putting the noticeboard by the lift. What do you say?", "qAr": "تريد اقتراح وضع لوحة الإعلانات قرب المصعد؛ ماذا تقول؟", "opts": ["What about putting the noticeboard by the lift?", "I’m afraid I don’t quite agree.", "You’ve got a point."], "correct": 0}, "q3": {"q": "Maya disagrees politely. What does she say?", "qAr": "تعترض مايا بأدب. ماذا تقول؟", "opts": ["You’ve got a point.", "I’m afraid I don’t quite agree.", "Why not use the wall opposite the entrance?"], "correct": 1}}, "01-11": {"q1": {"q": "You want to sit on a busy bench. What do you say first?", "qAr": "تريد الجلوس على مقعد مزدحم؛ ماذا تقول أولًا؟", "opts": ["Excuse me, is anyone sitting here?", "No problem at all.", "Thanks for making room."], "correct": 0}, "q3": {"q": "Hana moves her coat so Samir can put his bag down. What does she say?", "qAr": "تزيح هناء معطفها ليضع سمير حقيبته. ماذا تقول؟", "opts": ["No, you’re welcome to sit.", "Of course, I’ll move my coat as well.", "Could you move over a little?"], "correct": 1}}, "01-12": {"q1": {"q": "You want to check if brunch is still on this Sunday. What do you say?", "qAr": "تريد التأكد مما إذا كان موعد وجبة الصباح ما زال قائمًا هذا الأحد؛ ماذا تقول؟", "opts": ["Are we still on for brunch this Sunday?", "Thanks for being flexible.", "That works for me if we can make it eleven."], "correct": 0}, "q3": {"q": "Sara has to work and wants to postpone. What does she say?", "qAr": "على سارة أن تعمل وتريد تأجيل الموعد. ماذا تقول؟", "opts": ["Of course, how about the following Sunday?", "I have to work that morning, so could I take a rain check?", "I’ll move the booking to eleven."], "correct": 1}}, "01-13": {"q1": {"q": "You are not sure whose mug is whose. What do you ask?", "qAr": "لست متأكدًا أي كوب لك وأي كوب لغيرك؛ ماذا تسأل؟", "opts": ["Is this my mug or yours?", "I only wanted a sip of water.", "Fair enough, I’ll use the blue one."], "correct": 0}, "q3": {"q": "Noor does not want people drinking from her mug. What does she say?", "qAr": "لا تريد نور أن يشرب أحد من كوبها. ماذا تقول؟", "opts": ["It’s mine, but there’s a clean one in the cupboard.", "I get grossed out when people drink from my mug.", "Thanks, I’ll put both mugs on the table."], "correct": 1}}, "01-14": {"q1": {"q": "You forgot to take a friend’s bike to the repair shop. What do you say?", "qAr": "نسيت أن تأخذ دراجة صديق إلى محل التصليح؛ ماذا تقول؟", "opts": ["I’m sorry I forgot to take your bike in yesterday.", "That would help a lot, thanks.", "Could you drop it off at the shop?"], "correct": 0}, "q3": {"q": "Amal wants Youssef to take the bike to the shop today. What does she say?", "qAr": "تريد أمل أن يأخذ يوسف الدراجة إلى المتجر اليوم. ماذا تقول؟", "opts": ["My mistake, and I’d like a chance to redeem myself.", "Could you drop it off at the shop this afternoon?", "I’ll take it in after lunch."], "correct": 1}}, "01-15": {"q1": {"q": "You want to know how much money you are short. What do you ask?", "qAr": "تريد معرفة كم ينقصكم من المال؛ ماذا تسأل؟", "opts": ["How much are we short?", "Let’s not overcomplicate things.", "That’s a good choice, so let’s get it."], "correct": 0}, "q3": {"q": "Dina wants a simpler plan. What does she say?", "qAr": "تريد دينا خطة أبسط. ماذا تقول؟", "opts": ["We’re five dollars short if we get this one.", "Let’s not overcomplicate things.", "The smaller one is thirty dollars."], "correct": 1}}, "01-16": {"q1": {"q": "You are on a road trip and getting hungry. What do you suggest?", "qAr": "أنت في رحلة بالسيارة وبدأت تشعر بالجوع؛ ماذا تقترح؟", "opts": ["Do you reckon we should stop at the next servo?", "Thanks, mate.", "Sure, and I’ll get us some water."], "correct": 0}, "q3": {"q": "Rana wants a sandwich while Ali fills up the car. What does she say?", "qAr": "تريد رنا شطيرة بينما يملأ علي السيارة بالوقود. ماذا تقول؟", "opts": ["A sandwich each should tide us over until dinner.", "Could you grab one for me while I fill up the car?", "Good idea, I’m getting hungry."], "correct": 1}}};
  var KX_MIO = {"01-09": {"en": "Greet a friend at a picnic, ask about a mutual friend, then invite them to join you later.", "ar": "حيّ صديقًا في نزهة، واسأل عن صديق مشترك، ثم ادعه للانضمام إليك لاحقًا.", "phrasals": ["move in", "catch up (with)", "drop by", "look for", "pop round"]}, "01-10": {"en": "Suggest a place for a noticeboard, then disagree politely and give a reason.", "ar": "اقترح مكانًا للوحة الإعلانات، ثم اعترض بلباقة واذكر السبب.", "phrasals": ["say that again", "look into", "hear out", "get on", "run by"]}, "01-11": {"en": "Ask politely to sit down, then thank someone for making room.", "ar": "اطلب بلباقة أن تجلس، ثم اشكر شخصًا على إفساح المكان لك.", "phrasals": ["hold the door", "lend a hand", "get past", "walk through", "turn down"]}, "01-12": {"en": "Rearrange a brunch plan and suggest a new day and time.", "ar": "أعد ترتيب موعد وجبة صباحية واقترح يومًا ووقتًا جديدين.", "phrasals": ["come over", "count in", "play by ear", "catch up", "drop a line"]}, "01-13": {"en": "Sort out whose cup is whose, then offer a clean one.", "ar": "حدد أي كوب لمن، ثم اعرض كوبًا نظيفًا.", "phrasals": ["run errands", "drop off", "take turns", "pick up", "get started"]}, "01-14": {"en": "Apologise for forgetting a favour, then offer to make up for it.", "ar": "اعتذر عن نسيان معروف، ثم اعرض تعويض ذلك.", "phrasals": ["make up to", "slip my mind", "have back", "lose track of", "drop round"]}, "01-15": {"en": "Check the money collected for a gift, then suggest a cheaper option.", "ar": "تحقق من المال المجموع لشراء هدية، ثم اقترح خيارًا أرخص.", "phrasals": ["come down to", "narrow down", "bear in mind", "call it a day", "sleep on it"]}, "01-16": {"en": "Ask to stop for a snack on a road trip, then thank your friend.", "ar": "اطلب التوقف لتناول وجبة خفيفة في رحلة بالسيارة، ثم اشكر صديقك.", "phrasals": ["break the ice", "stick with", "slow down", "do with", "flat out"]}};
  var KX_FIX_TIPS = {"haven't": "haven’t — say HAV-unt (the “t” is soft, don’t say “have not”).", "ages": "ages — say AY-jiz (long “a”, soft “g”).", "enjoying": "enjoying — stress the second part: en-JOY-ing.", "definitely": "definitely — say DEF-in-it-lee (the “t” is light).", "message": "message — say MESS-ij (the “a” is a short “i”).", "going": "going — say GO-ing (the “g” at the end is soft).", "through": "through — say THROO (the “gh” is silent).", "though": "though — say THOH (the “gh” is silent).", "thought": "thought — say THAWT (the “gh” is silent).", "enough": "enough — say in-NUFF (the “gh” sounds like “f”).", "schedule": "schedule — say SHED-yool (British) or SKED-yool (American).", "comfortable": "comfortable — say KUMF-tuh-bul (only 3 beats, not “com-for-ta-ble”).", "upstairs": "upstairs — say up-STAIRZ (stress the second part).", "building": "building — say BIL-ding (the “u” is a short “i”).", "settled": "settled — say SET-uld (the double “t” is one soft sound).", "honest": "honest — say ON-ist (the “h” is silent).", "sometime": "sometime — say SUM-time (stress the first part).", "welcome": "welcome — say WEL-kum (stress the first part).", "errands": "errands — say ERR-undz (the “a” is a short “u”).", "tomorrow": "tomorrow — say tuh-MORR-oh (stress the middle).", "afternoon": "afternoon — say af-ter-NOON (stress the last part).", "because": "because — say bi-KOZ (the “au” sounds like “o”)."};
  var KX_HIGHLIGHT = false;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* ---------------- player adapters (root vs expanded) ---------------- */
  function kxPageId() { return (typeof liveNo !== "undefined" && liveNo) || ""; }
  function kxLines() { return KX_KIND === "root" ? lines : turns.map(function (t) { return t.english; }); }
  function kxRows() { return KX_KIND === "root" ? rows : turns.map(function (t) { return t.row; }); }
  function kxSpeakerLabel(i) {
    if (KX_KIND === "root") return "Speaker " + (i % 2 ? "B" : "A");
    var s = turns[i].row.querySelector(".speaker");
    return s ? s.textContent.trim() : ("Line " + (i + 1));
  }
  function kxPlayLine(i) { if (KX_KIND === "root") speak([i]); else play([i]); }
  function kxBusy() { return KX_KIND === "root" ? busy : !!task; }
  function kxNoteBusy() {
    if (KX_KIND === "root") status("Please stop the playback first, then record. · أوقف التشغيل أولًا، ثم سجّل.");
    else status("Please stop the playback first, then record.", "أوقف التشغيل أولًا، ثم سجّل.");
  }
  function kxScores() {
    if (KX_KIND === "root") return results;
    return mode === "full" ? fullScores : singleScores;
  }
  function kxDone() {
    if (KX_KIND === "root") {
      return !busy && ((mode === "single" && results[selected] !== null) ||
        (mode === "full" && results.every(function (x) { return x !== null; })));
    }
    return !task && ((mode === "single" && singleScores[selected] !== null) ||
      (mode === "full" && nextFullTurn() === -1));
  }
  function kxDoneKey() {
    var sc = kxScores();
    return mode + "|" + sc.map(function (r) { return r ? r.score : ""; }).join(",");
  }

  /* ---------------- styles (namespaced kx-, no clash with the player) -- */
  var css = [
    ".kx-translit{font-size:13px;color:#8a8f88;margin:2px 0 0;direction:rtl;text-align:right}",
    ".kx-record-banner{border:2px solid #c62828;border-radius:12px;padding:12px 14px;margin:0 0 14px;background:#fff5f5}",
    ".kx-record-banner .kx-banner-title{font-weight:800;color:#c62828;font-size:15px;margin:0 0 4px}",
    ".kx-record-banner .kx-banner-sub{font-size:13px;color:#667360;margin:0 0 10px}",
    ".kx-btn-record-whole{display:block;width:100%;border:2px solid #c62828;background:#c62828;color:#fff;border-radius:10px;padding:13px 16px;font-size:16.5px;font-weight:800;cursor:pointer}",
    ".kx-btn-record-whole.recording{animation:kxpulse 1s infinite}",
    ".kx-btn-record-whole-top{border:2px solid #c62828;background:#c62828;color:#fff;border-radius:8px;padding:9px 16px;font-size:14px;font-weight:700;cursor:pointer}",
    ".kx-btn-record-whole-top.recording{animation:kxpulse 1s infinite}",
    "@keyframes kxpulse{0%,100%{opacity:1}50%{opacity:.55}}",
    ".kx-rec-indicator{display:none;align-items:center;gap:8px;color:#c62828;font-weight:700;font-size:14px;margin:10px 0 0}",
    ".kx-rec-indicator.on{display:flex}",
    ".kx-rec-dot{width:12px;height:12px;border-radius:50%;background:#c62828;animation:kxpulse 1s infinite;flex:none}",
    ".kx-line-actions{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}",
    ".kx-mini-listen{border:1px solid #174e4a;background:#fff;color:#174e4a;border-radius:16px;padding:4px 12px;font-size:12.5px;cursor:pointer}",
    ".kx-rec-btn{border:1px solid #c62828;background:#fff;color:#c62828;border-radius:16px;padding:4px 12px;font-size:12.5px;cursor:pointer}",
    ".kx-rec-btn.recording{background:#c62828;color:#fff;animation:kxpulse 1s infinite}",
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
  if (KX_HIGHLIGHT) css += "\n" + "";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);
  var modalRoot = el("div");
  modalRoot.id = "kxModalRoot";
  document.body.appendChild(modalRoot);

  /* ---------------- (a) transliteration under every dialogue line ------- */
  var trLines = KX_TRANSLIT[kxPageId()];
  if (trLines) {
    kxRows().forEach(function (row, i) {
      if (i >= trLines.length) return;
      var p = el("p", "kx-translit");
      p.lang = "ar";
      p.dir = "rtl";
      p.textContent = trLines[i];
      if (KX_KIND === "root") {
        var txt = row.querySelector("div");
        if (txt && txt.parentNode) txt.parentNode.insertBefore(p, txt.nextSibling);
        else row.appendChild(p);
      } else {
        var eng = row.querySelector(".english");
        if (eng && eng.parentNode) eng.parentNode.insertBefore(p, eng.nextSibling);
        else row.appendChild(p);
      }
    });
  }

  /* ---------------- (d) recording buttons + indicator ------------------- */
  var recIndicator = el("div", "kx-rec-indicator");
  recIndicator.id = "kxRecIndicator";
  recIndicator.innerHTML = '<span class="kx-rec-dot"></span><span id="kxRecIndicatorText">Speak now… · تكلّم الآن…</span>';

  var banner = el("div", "kx-record-banner");
  banner.innerHTML =
    '<p class="kx-banner-title">● Record the whole dialogue · سجّل الحوار كاملًا</p>' +
    '<p class="kx-banner-sub">Read the whole dialogue aloud, line by line. You will get a pronunciation report for every line. · اقرأ الحوار كاملًا بصوت عالٍ، سطرًا بعد سطر، وستحصل على تقرير نطق لكل سطر.</p>';
  var wholeBtn2 = el("button", "kx-btn-record-whole", "● Record the whole dialogue · سجّل الحوار كاملًا");
  wholeBtn2.type = "button";
  wholeBtn2.id = "recordAllBtn2";
  banner.appendChild(wholeBtn2);
  banner.appendChild(recIndicator);
  var liveDialogue = document.getElementById("liveDialogue");
  if (liveDialogue && liveDialogue.parentNode) liveDialogue.parentNode.insertBefore(banner, liveDialogue);

  var topBtn = el("button", "kx-btn-record-whole-top", "● Record the whole dialogue · سجّل الحوار كاملًا");
  topBtn.type = "button";
  topBtn.id = "recordAllBtn";
  if (KX_KIND === "root") {
    var recBtn = document.getElementById("record");
    if (recBtn && recBtn.parentNode) recBtn.parentNode.insertBefore(topBtn, recBtn.nextSibling);
  } else {
    var controls = document.querySelector(".controls");
    if (controls) controls.appendChild(topBtn);
  }

  /* Per-line Listen + red Record buttons. */
  kxRows().forEach(function (row, i) {
    var actions = el("div", "kx-line-actions");
    var lb = el("button", "kx-mini-listen", "▶ Listen · استمع");
    lb.type = "button";
    lb.setAttribute("aria-label", "Listen to sentence " + (i + 1));
    lb.addEventListener("click", function () { kxPlayLine(i); });
    var rb = el("button", "kx-rec-btn", "● Record · سجّل");
    rb.type = "button";
    rb.setAttribute("aria-label", "Record sentence " + (i + 1) + " · سجّل الجملة " + (i + 1));
    rb.addEventListener("click", function () { kxRecordLine(i); });
    actions.appendChild(lb);
    actions.appendChild(rb);
    row.appendChild(actions);
  });

  function kxShowIndicator(text) {
    var t = document.getElementById("kxRecIndicatorText");
    if (t && text) t.textContent = text;
    recIndicator.classList.add("on");
  }
  function kxHideIndicator() { recIndicator.classList.remove("on"); }

  /* Wrap status(): show the pulsing "Speak now…" indicator while the
     player is waiting for speech, hide it for every other status. */
  var _kxStatus = status;
  if (KX_KIND === "root") {
    status = function (s) {
      _kxStatus(s);
      if (/Speak the highlighted|Starting the microphone|Loading speech recognition/.test(s || "")) kxShowIndicator();
      else kxHideIndicator();
    };
  } else {
    status = function (en, ar) {
      _kxStatus(en, ar);
      if (/Say the highlighted|Starting the microphone|Loading speech recognition/.test(en || "")) kxShowIndicator();
      else kxHideIndicator();
    };
  }

  function kxRecordLine(i) {
    if (kxBusy()) { kxNoteBusy(); return; }
    if (!SR) { kxShowReport([{ lineIdx: i, heard: kxDemoHeard(i) }], true, { single: true, idx: i }); return; }
    choose("single");
    selected = i;
    render();
    checkSpeech();
  }
  function kxRecordAll() {
    if (kxBusy()) { kxNoteBusy(); return; }
    var idxs = kxLines().map(function (_, i) { return i; });
    if (!SR) { kxShowReport(idxs.map(function (i) { return { lineIdx: i, heard: kxDemoHeard(i) }; }), true, { single: false }); return; }
    choose("full");
    checkSpeech();
  }
  wholeBtn2.addEventListener("click", function () { kxRecordAll(); });
  topBtn.addEventListener("click", function () { kxRecordAll(); });

  /* ---------------- pronunciation report (modal) ------------------------ */
  function kxWordsOf(s) {
    return s.replace(/[^A-Za-z'’\s]/g, "").split(/\s+/).filter(Boolean);
  }
  function kxDemoHeard(i) {
    var w = kxLines()[i].split(/\s+/);
    return w.slice(0, Math.max(1, w.length - 2)).join(" ");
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
    var tw = expected.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
    var hw = heard.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
    var used = hw.map(function () { return false; });
    var good = 0;
    var html = display.map(function (w, i) {
      var j = hw.findIndex(function (h, k) { return !used[k] && h === tw[i]; });
      if (j >= 0) { used[j] = true; good++; return '<span class="kx-ok">' + esc(w) + "</span>"; }
      return "<u>" + esc(w) + "</u>";
    }).join(" ");
    return { pct: tw.length ? Math.round(good / tw.length * 100) : 0, heard: heard, html: html,
      missed: display.filter(function (w) { return html.indexOf("<u>" + esc(w)) >= 0; }) };
  }

  var kxLastScope = null;
  function kxShowReport(entries, isDemo, scope) {
    kxLastScope = scope || null;
    var blocks = [];
    var total = 0;
    entries.forEach(function (e) {
      var target = kxLines()[e.lineIdx];
      var heard = e.heard || "";
      if (isDemo) heard = kxDemoHeard(e.lineIdx);
      var sc = kxScoreLine(target, heard);
      total += sc.pct;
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
        '<p class="kx-sub" style="margin-bottom:2px">' + esc(kxSpeakerLabel(e.lineIdx)) + ' — “' + esc(target) + '”</p>' +
        '<p><span class="kx-score-big">' + sc.pct + '%</span> <small>line assessment · تقييم الجملة</small></p>' +
        '<p class="kx-target">' + sc.html + "</p>" +
        (heard ? '<p class="kx-heard">Heard: “' + esc(heard) + '”</p>' : '<p class="kx-heard">Nothing was heard for this line — try again. · لم يُسمع شيء في هذه الجملة — حاول مرة أخرى.</p>') +
        '<p style="font-size:13px;color:#667360;margin:6px 0 0">Words underlined in red were not heard clearly. Green words matched. · الكلمات المسطرة بالأحمر لم تُسمع بوضوح، والخضراء طابقت.</p>' +
        '<p style="font-weight:700;margin:12px 0 4px">Corrections · التصحيحات:</p><ul class="kx-fixes">' + fixes + "</ul>" +
        "</div>"
      );
    });
    var overall = entries.length ? Math.round(total / entries.length) : 0;
    var whole = entries.length > 1;
    modalRoot.innerHTML =
      '<div class="kx-modal-backdrop" id="kxMbd"><div class="kx-modal" role="dialog" aria-label="Pronunciation report">' +
      "<h3>Pronunciation report · تقرير النطق</h3>" +
      '<p class="kx-sub">' + (whole ? "Whole dialogue · الحوار كاملًا" : "One sentence · جملة واحدة") + (isDemo ? ' &nbsp;<span class="kx-demo-label">DEMO</span>' : "") + "</p>" +
      (isDemo ? '<p class="kx-demo-note">Demo report: this browser does not support live speech recognition, so the words below are a sample — in Chrome your real speech is compared word by word.</p>' : "") +
      '<p><span class="kx-score-big">' + overall + '%</span> <small>overall assessment · التقييم العام</small></p>' +
      blocks.join("") +
      '<div class="kx-close-row"><button class="kx-mini-btn secondary" id="kxTryAgainRec" type="button">Try again · حاول مرة أخرى</button>' +
      '<button class="kx-mini-btn" id="kxCloseRec" type="button">Done · تم</button></div>' +
      "</div></div>";
    document.getElementById("kxCloseRec").addEventListener("click", function () { modalRoot.innerHTML = ""; });
    document.getElementById("kxMbd").addEventListener("click", function (e) { if (e.target.id === "kxMbd") modalRoot.innerHTML = ""; });
    document.getElementById("kxTryAgainRec").addEventListener("click", function () {
      modalRoot.innerHTML = "";
      if (kxLastScope && kxLastScope.single) kxRecordLine(kxLastScope.idx);
      else kxRecordAll();
    });
  }

  /* Wrap render(): when the player's own Speech check finishes a single
     line or the whole dialogue, pop up the same report. */
  var _kxRender = render;
  var kxShownKey = "";
  render = function () {
    _kxRender();
    if (!kxDone()) return;
    var key = kxDoneKey();
    if (key === kxShownKey) return;
    kxShownKey = key;
    var sc = kxScores();
    var idxs = [];
    if (mode === "single") idxs = [selected];
    else kxLines().forEach(function (_, i) { idxs.push(i); });
    kxShowReport(idxs.map(function (i) {
      return { lineIdx: i, heard: (sc[i] && sc[i].actual) || "" };
    }), false, { single: mode === "single", idx: selected });
  };

  /* ---------------- (b) Try the situation + (c) Make it your own ------ */
  var kxPage = kxPageId();
  var mcqData = KX_MCQ[kxPage];
  var mioData = KX_MIO[kxPage];
  if (mcqData && mioData) {
    var practiceEl = KX_KIND === "root"
      ? (liveDialogue ? liveDialogue.closest("section") : null)
      : document.getElementById("practice");
    var anchorParent = practiceEl ? practiceEl.parentNode : document.body;
    var anchorNext = practiceEl ? practiceEl.nextSibling : null;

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

    var trySec = el("section", "kx-panel");
    trySec.setAttribute("aria-label", "Try the situation");
    trySec.innerHTML =
      "<h2>Try the situation <span class=\"ar\" lang=\"ar\" dir=\"rtl\">· جرّب الموقف</span></h2>" +
      "<p class=\"kx-hint\">Tap an answer. A correct answer turns green — a wrong one turns red, and you can try again. <span lang=\"ar\" dir=\"rtl\">اضغط على إجابة: الصحيحة تصبح خضراء، والخاطئة حمراء ويمكنك المحاولة مرة أخرى.</span></p>";
    anchorParent.insertBefore(trySec, anchorNext);
    kxBuildMcq(trySec, "1", mcqData.q1.q, mcqData.q1.qAr, mcqData.q1.opts, mcqData.q1.correct);
    kxBuildMcq(trySec, "3", mcqData.q3.q, mcqData.q3.qAr, mcqData.q3.opts, mcqData.q3.correct);

    var ownSec = el("section", "kx-panel");
    ownSec.setAttribute("aria-label", "Make it your own");
    ownSec.innerHTML =
      "<h2>Make it your own <span class=\"ar\" lang=\"ar\" dir=\"rtl\">· استخدمها بأسلوبك</span></h2>" +
      "<p class=\"kx-hint\"><b>Your turn:</b> " + esc(mioData.en) + "</p>" +
      "<p class=\"kx-hint\" lang=\"ar\" dir=\"rtl\">" + esc(mioData.ar) + " اكتب ردّك بالإنجليزية ثم اضغط «إرسال» لتحصل على التصحيح وتقرير التقييم.</p>";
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
    anchorParent.insertBefore(ownSec, trySec.nextSibling);

    /* Rule-based check — same five rules as the book's PDF:
       capital first letter, ends with punctuation, uses "I",
       asks a follow-up question, at least 6 words. */
    function kxCheckOwn(text) {
      var issues = [];
      var praise = [];
      var score = 100;
      var t = text.trim();
      if (!t) return { score: 0, issues: [{ msg: "Write at least one sentence first.", msgAr: "اكتب جملة واحدة على الأقل أولًا.", fix: "" }], praise: [], fixed: "" };
      if (!/^[A-Z“"]/.test(t)) { issues.push({ msg: "Start with a capital letter.", msgAr: "ابدأ الجملة بحرف كبير.", fix: "Capitalise the first word." }); score -= 15; }
      if (!/[.!?]$/.test(t)) { issues.push({ msg: "End with a full stop, question mark or exclamation mark.", msgAr: "اختم بعلامة ترقيم (. ؟ !).", fix: "Add “.” or “?” at the end." }); score -= 15; }
      if (!/\bI\b/.test(t)) { issues.push({ msg: "Use “I” to make it your own sentence.", msgAr: "استخدم الضمير I لتجعلها جملتك.", fix: "Add “I …” — e.g. “I’m …”." }); score -= 10; }
      else if (/\bi\b/.test(t)) { issues.push({ msg: "The pronoun “I” is always a capital letter.", msgAr: "الضمير I يُكتب دائمًا بحرف كبير.", fix: "Write “I” instead of “i”." }); score -= 8; }
      if (t.indexOf("?") < 0) { issues.push({ msg: "Add a follow-up question, e.g. “Could you …?”", msgAr: "أضف سؤال متابعة (مثال: Could you …؟).", fix: "Add a question such as “What have you been up to?”" }); score -= 15; }
      else praise.push("Good — you asked a follow-up question.");
      var words = t.split(/\s+/).length;
      if (words < 6) { issues.push({ msg: "Try a longer sentence (at least 6 words).", msgAr: "حاول جملة أطول (6 كلمات على الأقل).", fix: "Write 2–3 short sentences." }); score -= 10; }
      var pv = (mioData.phrasals || []).find(function (p) {
        return new RegExp("\\b" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(t);
      });
      if (pv) praise.push("Great — you used the phrasal verb “" + pv + "”.");
      score = Math.max(0, Math.min(100, score));
      var fixed = t.charAt(0).toUpperCase() + t.slice(1);
      if (!/[.!?]$/.test(fixed)) fixed += ".";
      return { score: score, issues: issues, praise: praise, fixed: fixed };
    }

    submitOwn.addEventListener("click", function () {
      var r = kxCheckOwn(ownText.value);
      var html = "<h3>Assessment report · تقرير التقييم</h3>";
      html += '<p><span class="kx-score">' + r.score + '%</span> &nbsp;' + (r.score >= 80 ? "Excellent — your reply reads naturally. · ممتاز — ردّك يبدو طبيعيًا." : r.score >= 55 ? "Good start — a few fixes will make it sound natural. · بداية جيدة — بعض التصحيحات ستجعله طبيعيًا." : "Keep trying — fix the points below and submit again. · واصل المحاولة — صحّح النقاط أدناه وأرسل مرة أخرى.") + "</p>";
      if (r.praise.length) html += '<p style="color:#1e7d32;font-weight:700;margin:6px 0">✓ ' + r.praise.join("<br>✓ ") + "</p>";
      if (r.issues.length) {
        html += '<p style="margin:8px 0 4px;font-weight:700">Corrections · التصحيحات:</p><ul>';
        r.issues.forEach(function (it) { html += "<li>" + esc(it.msg) + ' <span style="color:#667360">(' + esc(it.msgAr) + ")</span>" + (it.fix ? '<br><span class="kx-corr">→ ' + esc(it.fix) + "</span>" : "") + "</li>"; });
        html += "</ul>";
      } else {
        html += '<p style="color:#1e7d32;font-weight:700">✓ No mistakes found — well done!</p>';
      }
      if (r.fixed) html += '<p class="kx-note">Try this version: <b>' + esc(r.fixed) + "</b></p>";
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

    window.__kxTest = window.__kxTest || {};
    window.__kxTest.checkOwn = kxCheckOwn;
    window.__kxTest.scoreLine = kxScoreLine;
    window.__kxTest.showReport = kxShowReport;
    window.__kxTest.recordAll = kxRecordAll;
    window.__kxTest.recordLine = kxRecordLine;
    window.__kxTest.kind = KX_KIND;
  }
})();
