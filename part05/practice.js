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
const livePageMatch = window.location.pathname.match(/(05-\d\d)\.html/);
const livePageId = livePageMatch ? livePageMatch[1]
  : (document.querySelector(".dialogue-line")?.id || "").replace(/-S\d+$/, "");
const liveSegments = {
  "05-01": [4, 0],
  "05-02": [0, 3],
  "05-03": [3, 0],
  "05-04": [3, 0],
  "05-05": [0, 5],
  "05-06": [0, 5],
  "05-07": [4, 0],
  "05-08": [4, 0],
  "05-09": [4, 0],
  "05-10": [0, 3],
  "05-11": [0, 5],
  "05-12": [5, 0],
  "05-13": [0, 2],
  "05-14": [0, 0],
  "05-15": [4, 0],
  "05-16": [0, 5],
  "05-17": [0, 4],
  "05-18": [0, 0],
  "05-19": [5, 1],
  "05-20": [0, 0],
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


// ---- KALIMA Part 05: extra lines + upgraded lines (added 2026-12-03) ----
// The enhanced edition adds 2 lines (S05/S06) to each main dialogue and
// upgrades ONE line per dialogue (item 9). The live HTML pages still have
// the original 4/6 lines, so this block (a) appends the new <li> rows to
// #liveDialogue and (b) rewrites the upgraded line's text -- BEFORE the
// `turns` array below is built, so Listen / Speech check / video segments
// pick the new rows up automatically (audio sentenceId -> audio/<accent>/
// 05-NN-S05.mp3, TTS fallback until the MP3s are uploaded).
var KX_EXTRA = {"05-01": [{"id": "05-01-S05", "speaker": "05-01-A", "gender": "male", "name_en": "Patient", "name_ar": "المريض", "en": "It’s been like this since yesterday — the pain comes and goes.", "ar": "هكذا منذ أمس — الألم يأتي ويختفي."}, {"id": "05-01-S06", "speaker": "05-01-B", "gender": "female", "name_en": "Receptionist", "name_ar": "موظفة الاستقبال", "en": "No problem. I can fit you in this afternoon — just bring a list of the medicines you take.", "ar": "لا مشكلة. يمكنني إدخالك في موعد بعد ظهر اليوم — فقط أحضر قائمة بالأدوية التي تتناولها."}], "05-02": [{"id": "05-02-S05", "speaker": "05-02-A", "gender": "male", "name_en": "Customer", "name_ar": "الزبون", "en": "The writing is tiny — I’m not sure what the repeat authorisation means.", "ar": "الكتابة صغيرة جدًّا — لست متأكدًا من معنى الإذن بصرف الدواء مجددًا."}, {"id": "05-02-S06", "speaker": "05-02-B", "gender": "female", "name_en": "Pharmacist", "name_ar": "الصيدلانية", "en": "Of course. I’ll go through it with you, line by line.", "ar": "بالطبع. سأراجعه معك، سطرًا سطرًا."}], "05-03": [{"id": "05-03-S05", "speaker": "05-03-A", "gender": "male", "name_en": "Gym member", "name_ar": "المشترك", "en": "I strained a muscle last week, so I need to take it easy.", "ar": "أصبت بشد عضلي الأسبوع الماضي، لذا عليّ أن أتعامل مع الأمر بهدوء."}, {"id": "05-03-S06", "speaker": "05-03-B", "gender": "female", "name_en": "Trainer", "name_ar": "المدرّبة", "en": "Of course. We’ll start with a light warm-up and build up slowly.", "ar": "بالطبع. سنبدأ بإحماء خفيف ثم نزيد الشدّة تدريجيًّا."}], "05-04": [{"id": "05-04-S05", "speaker": "05-04-A", "gender": "male", "name_en": "Customer", "name_ar": "الزبون", "en": "It also appears twice on my statement — could you look into that?", "ar": "وهي تظهر أيضًا مرتين في كشف حسابي — هل يمكنك التحقق من ذلك؟"}, {"id": "05-04-S06", "speaker": "05-04-B", "gender": "female", "name_en": "Bank employee", "name_ar": "موظّفة البنك", "en": "Of course. I’ll check whether the payment went through, and reverse the second charge if needed.", "ar": "بالطبع. سأتحقق مما إذا كانت عملية الدفع قد تمت، وسألغي الخصم الثاني إن لزم الأمر."}], "05-05": [{"id": "05-05-S05", "speaker": "05-05-A", "gender": "male", "name_en": "Housemate", "name_ar": "الشريك في السكن", "en": "The rent alone takes up half my pay — I need to set aside money for it first.", "ar": "الإيجار وحده يستهلك نصف راتبي — عليّ أن أخصص مالًا له أولاً."}, {"id": "05-05-S06", "speaker": "05-05-B", "gender": "female", "name_en": "Housemate", "name_ar": "الشريكة في السكن", "en": "Let’s compare the total cost before deciding what to cut back on.", "ar": "لنقارن التكلفة الإجمالية قبل أن نقرر ما الذي نقلّله."}], "05-06": [{"id": "05-06-S05", "speaker": "05-06-A", "gender": "male", "name_en": "Applicant", "name_ar": "مقدّم الطلب", "en": "Could you check whether my application is complete before I hand it in?", "ar": "هل يمكنك التحقق من اكتمال طلبي قبل أن أسلّمه؟"}, {"id": "05-06-S06", "speaker": "05-06-B", "gender": "female", "name_en": "Service officer", "name_ar": "موظّفة الخدمة", "en": "Of course — and I’ll give you a reference number once it’s lodged.", "ar": "بالطبع — وسأعطيك رقمًا مرجعيًّا بمجرد تسجيله."}], "05-07": [{"id": "05-07-S05", "speaker": "05-07-A", "gender": "male", "name_en": "Tenant", "name_ar": "المستأجر", "en": "Could we agree on a time? The water keeps dripping.", "ar": "هل يمكننا الاتفاق على موعد؟ الماء ما زال يقطر."}, {"id": "05-07-S06", "speaker": "05-07-B", "gender": "female", "name_en": "Property manager", "name_ar": "مديرة العقار", "en": "Of course. I’ll confirm the time in writing once the tradie calls back.", "ar": "بالطبع. سأؤكد الموعد كتابةً بمجرد أن يعاود الفنّي الاتصال."}], "05-08": [{"id": "05-08-S05", "speaker": "05-08-A", "gender": "male", "name_en": "Customer", "name_ar": "الزبون", "en": "It started this morning — the file won’t open, and the connection keeps dropping.", "ar": "بدأت هذا الصباح — الملف لا يفتح، والاتصال ينقطع باستمرار."}, {"id": "05-08-S06", "speaker": "05-08-B", "gender": "female", "name_en": "Support agent", "name_ar": "موظّفة الدعم", "en": "Let’s sort it out together. Could you send it in a different format?", "ar": "لنحلّ المشكلة معًا. هل يمكنك إرساله بصيغة أخرى؟"}], "05-09": [{"id": "05-09-S05", "speaker": "05-09-A", "gender": "male", "name_en": "Recipient", "name_ar": "مستلم الرسالة", "en": "It sounded too blunt — and I think the attachment is missing.", "ar": "بدت الرسالة فظة أكثر مما ينبغي — وأظن أن المرفق غير موجود."}, {"id": "05-09-S06", "speaker": "05-09-B", "gender": "female", "name_en": "Colleague", "name_ar": "الزميلة", "en": "Don’t open it. I’ll copy the school office in and we’ll check it together.", "ar": "لا تفتحها. سأضيف مكتب المدرسة إلى المستلمين وسنتحقق منها معًا."}], "05-10": [{"id": "05-10-S05", "speaker": "05-10-A", "gender": "male", "name_en": "Witness", "name_ar": "الشاهد", "en": "I don’t know the exact address, but the nearest landmark is the public library.", "ar": "لا أعرف العنوان الدقيق، لكن أقرب معلم بارز هو المكتبة العامة."}, {"id": "05-10-S06", "speaker": "05-10-B", "gender": "female", "name_en": "Police officer", "name_ar": "ضابطة الشرطة", "en": "Thank you. Please stay on the line while I pass this on.", "ar": "شكرًا. يُرجى البقاء على الخطّ ريثما أنقل هذه المعلومات."}]};
var KX_UPGRADE = {"05-01": {"idx": 2, "en": "My arm has gone numb, and I’d like to speak to a clinician.", "ar": "أصاب ذراعي خدر، وأود التحدث إلى مختص صحي."}, "05-11": {"idx": 3, "en": "Does it flare up after every meal, or just certain ones?", "ar": "هل يتفاقم بعد كلّ وجبة أم بعد وجبات معيّنة فقط؟"}, "05-02": {"idx": 3, "en": "Let me look into the prescription and talk you through it.", "ar": "دعني أتحقق من الوصفة وأشرحها لك خطوة خطوة."}, "05-12": {"idx": 3, "en": "I’ll check exactly what the prescriber has written down.", "ar": "سأتحقق بدقّة ممّا كُتب في الوصفة الطبية."}, "05-03": {"idx": 3, "en": "Let’s talk it through first, then ease back in gently.", "ar": "لنناقش الأمر أولاً، ثم نعود إلى التمارين بلطف وتدريجيًّا."}, "05-13": {"idx": 3, "en": "Of course. You can pay as you go for a single session at the front desk.", "ar": "بالطبع. يمكنك الدفع مقابل حصة واحدة عند مكتب الاستقبال."}, "05-04": {"idx": 3, "en": "Let’s go through the transaction details together.", "ar": "لنراجع تفاصيل العملية معًا."}, "05-14": {"idx": 3, "en": "I can reverse that charge for you — the money will go straight back to the card you paid with.", "ar": "يمكنني إلغاء عملية الخصم لك. سيُردّ المبلغ مباشرة إلى البطاقة التي دفعت بها."}, "05-05": {"idx": 3, "en": "Let’s jot down the regular expenses first.", "ar": "لنُدوّن المصروفات المنتظمة أولاً."}, "05-15": {"idx": 5, "en": "Right — let’s jot both down so we can compare them.", "ar": "حسنًا، لندوّن المبلغين حتى نتمكّن من المقارنة بينهما."}, "05-06": {"idx": 3, "en": "Let me walk you through what it asks for.", "ar": "دعني أوضح لك خطوة خطوة ما يطلبه النموذج."}, "05-16": {"idx": 4, "en": "Could I start the application now and bring the rest in later?", "ar": "هل يمكنني بدء تقديم الطلب الآن وإحضار باقي المستندات لاحقًا؟"}, "05-07": {"idx": 3, "en": "I’ll get someone out to fix it.", "ar": "سأرسل شخصًا لإصلاحه."}, "05-17": {"idx": 3, "en": "That should work — I’ll ask them to give you a call half an hour before they arrive.", "ar": "أظنّ أنّ ذلك ممكن. سأطلب منه الاتّصال بك قبل وصوله بنصف ساعة."}, "05-08": {"idx": 3, "en": "Could you tell me when it first started playing up?", "ar": "هل يمكنك إخباري متى بدأت المشكلة تظهر أول مرة؟"}, "05-18": {"idx": 2, "en": "It says the file exceeds the size limit for uploads.", "ar": "تظهر رسالة تفيد بأن حجم الملف يتجاوز الحدّ المسموح به للرفع."}, "05-09": {"idx": 3, "en": "Please run it past our support team before you open anything.", "ar": "يرجى استشارة فريق الدعم لدينا بشأنها قبل فتح أي شيء."}, "05-19": {"idx": 1, "en": "It’s been pushed back to Thursday at half past three.", "ar": "أُجّل الموعد إلى يوم الخميس في الثالثة والنصف."}, "05-10": {"idx": 3, "en": "Please walk me through what you saw.", "ar": "يرجى أن تشرح لي ما رأيته خطوة خطوة."}, "05-20": {"idx": 4, "en": "Yes — I’m standing by the doors, where the crew can spot me.", "ar": "نعم. أقف عند الأبواب في مكان يستطيع طاقم الإسعاف رؤيتي فيه."}};
(function kxInjectExtra() {
  var list = $("liveDialogue");
  if (!list) return;
  var up = KX_UPGRADE[livePageId];
  if (up) {
    var row = list.children[up.idx];
    if (row) {
      var e = row.querySelector(".english");
      if (e) e.textContent = up.en;
      var t = row.querySelector(".translation");
      if (t) t.textContent = up.ar;
    }
  }
  var lines = KX_EXTRA[livePageId];
  if (!lines) return;
  lines.forEach(function (ln, j) {
    if (document.getElementById(ln.id)) return;
    var li = document.createElement("li");
    li.className = "dialogue-line";
    li.id = ln.id;
    li.setAttribute("data-speaker", ln.speaker);
    li.setAttribute("data-voice-gender", ln.gender);
    var sp = document.createElement("p");
    sp.className = "speaker";
    sp.appendChild(document.createTextNode(ln.name_en + " "));
    var sep = document.createElement("span");
    sep.setAttribute("aria-hidden", "true");
    sep.textContent = "|";
    sp.appendChild(sep);
    sp.appendChild(document.createTextNode(" "));
    var nm = document.createElement("span");
    nm.lang = "ar"; nm.dir = "rtl"; nm.textContent = ln.name_ar;
    sp.appendChild(nm);
    var en = document.createElement("p");
    en.className = "english"; en.textContent = ln.en;
    var tr = document.createElement("p");
    tr.className = "translation"; tr.lang = "ar"; tr.dir = "rtl"; tr.textContent = ln.ar;
    var btn = document.createElement("button");
    btn.className = "turn-button"; btn.type = "button";
    btn.setAttribute("aria-label", "Select sentence " + (5 + j) + " \u00b7 " + ln.name_en + " | \u0627\u062e\u062a\u0631 \u0627\u0644\u062c\u0645\u0644\u0629 " + (5 + j));
    btn.setAttribute("aria-pressed", "false");
    btn.hidden = true;
    li.appendChild(sp); li.appendChild(en); li.appendChild(tr); li.appendChild(btn);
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
   KALIMA enhancements — Part 05 (added 2026-12-03, approved preview items)
   ----------------------------------------------------------------------------
   ADDITIVE ONLY. Nothing above this block is changed: the live-video wiring,
   the Listen/TTS player and the Speech check all keep their original code
   and behaviour. Everything below only *adds* UI and features:

   (a) Arabic-script transliteration under every dialogue line
       (data: KX_TRANSLIT, keyed by page id, one string per line).
   (b) "Try the situation": Q1 clickable MCQ + NEW Question 3 clickable MCQ
       (data: KX_TRY, keyed by page id; each new-conversation page shares
       its unit's data). Part 05 has no fill-in-the-blank Q2.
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
  var KX_TRANSLIT = {"05-01": ["آيد لايكْ تو ميك أن أبوينتمِنْت وِذ أ دوكتُرْ.", "وات سيمز تو بي ذا بروبلم؟", "ماي آرمْ هاز جونْ نَمْ، أند آيد لايكْ تو سبيكْ تو أ كلينيشِن.", "آيل بوتْ يو ثرو تو ذا نيرسْ.", "إتس بِين لايكْ ذيس سِنس يِستِرداي — ذا بينْ كَمزْ أند جوزْ.", "نو بروبلم. آي كان فِتْ يو إن ذيس أفترنونْ — جاست برينج أ لِستْ أوف ذا مِدِسِنزْ يو تيكْ."], "05-11": ["آيف بِين جيتينج أ بيرنينج فيلينج أفترْ ميلزْ فور أباوت تو ويكسْ.", "هاو سونْ أفترْ إيتينج دَز إتْ يوجوالّي كَمْ أون؟", "أباوت هافْ أن أورْ ليتِرْ. سبايسي ميلزْ سيمْ تو برينج إتْ أون.", "دَز إتْ فليرْ أب أفترْ إفري ميلْ، أور جاست سيرتِنْ وَنزْ؟", "أونلي أفترْ سيرتِنْ ميلزْ، أز فارْ أز آي كان تِلْ.", "آيل نوت وِين إتْ ستارتِدْ أند وات يوف نوتِست سو فارْ."], "05-02": ["كود يو إكسبلينْ ذا إنسترَكشِنز أون ذيس بِرِسكريبشِن؟", "وِتْش بارت وود يو لايكْ مي تو إكسبلينْ؟", "آيم نوت شور وات ذا ريبِيتْ أوثُرايزيشِن مينز.", "لِتْ مي لوكْ إنتو ذا بِرِسكريبشِن أند توكْ يو ثرو إتْ.", "ذا رايتينج إز تايني — آيم نوت شور وات ذا ريبِيتْ أوثُرايزيشِن مينز.", "أوف كورس. آيل جو ثرو إتْ وِذ يو، لاينْ باي لاينْ."], "05-12": ["ذا دايركشِنزْ أون ذيس بوكسْ لوكْ ديفِرِنْت فروم لاست تايم.", "كود آي سي ذا ليبِلْ؟ آيل كومبيرْ إتْ وِذ يور بِرِسكريبشِن.", "هير يو جو. كود يو تِلْ مي وِذِر ذا إنسترَكشِنز هاف تْشينجْدْ؟", "آيل تْشِكْ إجزاكتلي وات ذا بِرِسكرايبِرْ هاز ريتِن داونْ.", "ثانكس. كود آي هاف ذا دايركشِنزْ إن لارجِرْ برينتْ أز وِيل؟", "أوف كورس. آيل برينتْ أ كوبي أند جو ثرو إتْ وِذ يو."], "05-03": ["آيم ستيل ريكَفِرينج فروم أ شولدِرْ إنجِري.", "ثانكس فور لِتينج مي نو بيفورْ وي ستارتْ.", "كود وي ديسكَس أ سيشِن ذات سوتس ماي كَرِنْت أبيلِتي؟", "لِتس توكْ إتْ ثرو فيرست، ذِن إيزْ باك إن جِينتلي.", "آي سترينْدْ أ مَسِلْ لاست ويكْ، سو آي نيدْ تو تيكْ إتْ إيزي.", "أوف كورس. ويل ستارتْ وِذ أ لايتْ وورم أب أند بيلدْ أب سلولي."], "05-13": ["دو يو هاف أ بيجينِر كلاسْ أفترْ ناينْ؟ آي دو ذا سكولْ رَنْ إن ذا مورنينج.", "ذيرز أ دروب إن كلاسْ أت هافْ باست ناينْ أون وِنزديزْ.", "كان آي جاست تراي إتْ وَنْسْ؟ آيد لايكْ تو إيزْ باك إنتو إكسِرسايزْ.", "أوف كورس. يو كان باي أز يو جو فور أ سينجِل سيشِن أت ذا فرَنْت دِسكْ.", "جريت. وات شود آي برينج ألونج؟", "برينج أ ووتر بوتلْ. آيل شو يو وير ذا كلاسْ ميتس."], "05-04": ["ماي كاردْ جاست جوتْ ديكلايندْ.", "دِيد يو ريسيفْ أن إيرور مِسِجْ؟", "يِس، بات ذا بيمِنْت أولسو أبيرز أز بِندينج.", "لِتس جو ثرو ذا ترانزاكشِن ديتيلزْ توجيذرْ.", "إتْ أولسو أبيرز توايس أون ماي ستيتمِنْتْ — كود يو لوكْ إنتو ذات؟", "أوف كورس. آيل تْشِكْ وِذِر ذا بيمِنْت وِنتْ ثرو، أند ريفيرسْ ذا سيكِند تشارجْ إف نيدِدْ."], "05-14": ["آي كانسِلدْ ماي سَبسكريپشِن لاست مَنث، بات أنَذِر بيمِنْتزْ كَمْ أوت أوف ماي أكاونتْ.", "دو يو هاف ذا كانسِليشِن إيميلْ هاندي؟", "يِس. آي هاف إتْ هير، أند ذا تشارجْ إز أون يِستِردايزْ ستيتمِنْتْ.", "آي كان ريفيرسْ ذات تشارجْ فور يو — ذا مَني وِيل جو ستريتْ باك تو ذا كاردْ يو بيدْ وِذ.", "كود يو كونفيرمْ ذا ريفَندْ أند تْشِكْ ذات أوتو رينيوَلْ إز أوف؟", "يِس، آيل إيميلْ يو كونفيرميشِن أوف بوث."], "05-05": ["آيف بِين كَتينج باك أون ماي سبيندينج.", "هاز ذات هِلبْدْ وِذ ذا هاوسهولدْ بيلز؟", "أ لِتِل، بات آيم ستيل ستراجلينج تو ميك إندز ميت.", "لِتس جوتْ داونْ ذا ريجيولَر إكسبِنسِزْ فيرست.", "ذا رِنْتْ ألَون تيكسْ أب هافْ ماي باي — آي نيدْ تو سِتْ أسايدْ مَني فور إتْ فيرست.", "لِتس كومبيرْ ذا توتَلْ كوستْ بيفورْ ديسايدينج وات تو كَتْ باك أون."], "05-15": ["ذا هوم إنشورَنسْ إز أب فور رينيوَلْ نِكست مَنث.", "أولرِدي؟ بيتوين ذات أند ذا أذِر بيلز، آي فيل تْشينْدْ تو ذيس مورجِجْ.", "آي نو. لِتس بوتْ ذا ديو ديتسْ أون ذا كالِندِر سو وي كان سي واتس كومينج أب.", "وِيل ذا إنشورَنسْ بي أ وَن أوف بيمِنْت ذيس ييرْ؟", "ذا رينيوَلْ نوتِسْ شوزْ أ مَنثلي أماونت أند أن أنيوَلْ توتَلْ.", "رايت — لِتس جوتْ بوث داونْ سو وي كان كومبيرْ ذِم."], "05-06": ["آيم هير تو رينيو ماي لايسِنسْ.", "هاف يو فيلْدْ أوت ذا أبليكيشِن فورم؟", "موست أوف إتْ، بات آيم أن شور أباوت ذيس سِكشِن.", "لِتْ مي ووكْ يو ثرو وات إتْ أسكس فور.", "كود يو تْشِكْ وِذِر ماي أبليكيشِن إز كومبليتْ بيفورْ آي هاندْ إتْ إن؟", "أوف كورس — أند آيل جيفْ يو أ ريفِرِنسْ نامبر وَنْسْ إتس لوجْدْ."], "05-16": ["آيم هير تو أسكْ أباوت إنرولينج ماي دوتِرْ فور نِكست تيرمْ.", "دو يو هاف إني بروفْ أوف أدرِسْ وِذ يو؟", "آي هاف أ ريسِنْت كاونسلْ ريتسْ نوتِسْ أون ماي فونْ. وِيل أ ديجِتَلْ كوبي دو؟", "لِتْ مي تيكْ أ لوكْ. هيرز أوَر تْشِك لِستْ فور ذا أذِر دوكيومِنْتسْ.", "كود آي ستارتْ ذا أبليكيشِن ناو أند برينج ذا رِستْ إن ليتِرْ؟", "يِس. آيل جيفْ يو ذا فورم أند شو يو وير تو سَبمِتْ إتْ."], "05-07": ["ذيرز أ ليكْ أندِر ذا كِتْشِن سِينكْ.", "وِين دِيد يو فيرست نوتِسْ إتْ؟", "ذيس مورنينج، أند آيف سِنْتْ يو أ فوتو.", "آيل جِتْ سَم وَن أوت تو فيكسْ إتْ.", "كود وي أجري أون أ تايم؟ ذا ووتر كيبسْ دريبينج.", "أوف كورس. آيل كونفيرمْ ذا تايم إن رايتينج وَنْسْ ذا تريدي كولزْ باك."], "05-17": ["ذا فرَنْت دورْ لوكْ كيبسْ ستيكينج. كود سَم وَن كَمْ أند تيكْ أ لوكْ؟", "آيل سي وِذِر أ تريدي كان كَمْ باي أون ثيرزدي.", "كود ذاي كَمْ أفترْ فور؟ آيل بي أت ووركْ أنتِل ذِن.", "ذات شود ووركْ — آيل أسكْ ذِم تو جيفْ يو أ كولْ هافْ أن أورْ بيفورْ ذاي أرايفْ.", "ثانكس. دو يو نيدْ مي ذير تو لِتْ ذِم إن؟", "يِس، بليز. آيل كونفيرمْ ذا تايم إن رايتينج."], "05-08": ["ماي لاب توبْ كونيكتس تو واي فاي، بات ذا إنتِرنِتْ إزِنْت ووركينج.", "دَز ذا سيم ثينج هابِن أون يور فونْ؟", "يِس، أند ذا كونيكشِن كيبسْ دروبينج.", "كود يو تِلْ مي وِين إتْ فيرست ستارتِدْ بلايينج أب؟", "إتْ ستارتِدْ ذيس مورنينج — ذا فايلْ وونْت أوبِن، أند ذا كونيكشِن كيبسْ دروبينج.", "لِتس سورتْ إتْ أوت توجيذرْ. كود يو سِند إتْ إن أ ديفِرِنْت فورماتْ؟"], "05-18": ["آيف فيلْدْ إن ذا فورم، بات إتْ وونْت أكسِبت ماي سكانْدْ دوكيومِنْت.", "وات هابِنز وِين يو تراي تو أبلودْ إتْ؟", "إتْ سِزْ ذا فايلْ إكسيدزْ ذا سايز لِمِتْ فور أبلودزْ.", "ذا أبلودْ سكرين لِستسْ ذا فايلْ تايبسْ أند سايزِزْ ذا فورم أكسِبتس.", "آي سي ذا لِستْ ناو. إز ذير أنَذِر واي تو سَبمِتْ إتْ إف آي ستيل كانْت أبلودْ إتْ؟", "يِس. آي كان شو يو هاو تو بوكْ أن أبوينتمِنْت أت ذا سيرفِسْ كاونتِر."], "05-09": ["دِيد يو سِند مي أن إيميلْ وِذ أن أتاتشمِنْتْ؟", "نو، آي هافِنت إيميلدْ يو توداي.", "ذا مِسِجْ أسكس مي تو ساينْ إن وِذ ماي باس ووردْ.", "بليز رَنْ إتْ باست أوَر سبورت تيم بيفورْ يو أوبِن إني ثينج.", "إتْ ساوندِدْ تو بلَنتْ — أند آي ثينكْ ذا أتاتشمِنْتْ إز مِسينج.", "دونْت أوبِن إتْ. آيل كوبي ذا سكولْ أوفِسْ إن أند ويل تْشِكْ إتْ توجيذرْ."], "05-19": ["آيم تشيكينج ذا تايم أوف ماي بيرِنْتْ – تيتشرْ إنتِرفيو. ذا كالِندِر إنفايتْ ستيل سِزْ تيوزدي.", "إتس بِين بوشْدْ باك تو ثيرزدي أت هافْ باست ثري.", "ثانكس. إز ذا أولدْ فيديو لينكْ ستيل فالِدْ؟", "آيل سِند يو أن أبديتِدْ إنفايتْ وِذ أ فريشْ لينكْ فروم ماي سكولْ إيميلْ أدرِسْ.", "كود يو إنكلودْ ذا تيتشرْ وأولْل بي جوينينج أَس؟", "أوف كورس. آيل كوبي هِمْ إن سو يو كان ريبلاي تو أَس بوث."], "05-10": ["آيد لايكْ تو ريبورتْ أن إِنسِدِنْتْ.", "كان يو تِلْ مي وير إتْ هابِنْدْ؟", "إتْ هابِنْدْ أوتسايدْ ذا ستيشِن أباوت تِن مِنِتس أجو.", "بليز ووكْ مي ثرو وات يو صو.", "آي دونْت نو ذا إجزاكتْ أدرِسْ، بات ذا نيرِستْ لاند ماركْ إز ذا بابليكْ لايبرِري.", "ثانكْ يو. بليز ستاي أون ذا لاينْ وايل آي باسْ ذيس أون."], "05-20": ["وي نيدْ أن أمبيولَنسْ. سَم وَنزْ فولِن أوتسايدْ ذا شوبينج سِنتِر.", "واتس ذا ستريت أدرِسْ أور ذا نيرِستْ لاند ماركْ؟", "آيم باي ذا مين إنترَنس أون كينج ستريت، بيسايدْ ذا تاكسي رانكْ.", "إز ذات ذا إنترَنس أوبوزِتْ ذا لايبرِري؟", "يِس — آيم ستاندينج باي ذا دورزْ، وير ذا كرو كان سبوتْ مي.", "آيف باست ذات أون. بليز ستاي أون ذا لاينْ."]};
  var KX_TRY = {"05-01": {"q1prompt": "تريد موعدًا طبيًا؛ أي عبارة تناسب؟", "q1opts": ["I'd like to make an appointment.", "I'd like to cancel my card.", "I'd like to renew my licence."], "q1correct": 0, "q3title": "3. AT THE CLINIC", "q3": "The patient says: “My arm has gone numb.” What is the best reply?", "q3opts": ["I’ll cancel your appointment.", "I’ll put you through to the nurse.", "I’ll renew your licence."], "q3correct": 1, "miyo": "اطلب موعدًا واذكر منذ متى تشعر بالتوعك."}, "05-11": {"q1prompt": "تريد موعدًا طبيًا؛ أي عبارة تناسب؟", "q1opts": ["I'd like to make an appointment.", "I'd like to cancel my card.", "I'd like to renew my licence."], "q1correct": 0, "q3title": "3. AT THE CLINIC", "q3": "The patient says: “My arm has gone numb.” What is the best reply?", "q3opts": ["I’ll cancel your appointment.", "I’ll put you through to the nurse.", "I’ll renew your licence."], "q3correct": 1, "miyo": "اطلب موعدًا واذكر منذ متى تشعر بالتوعك."}, "05-02": {"q1prompt": "تحتاج إلى شرح مكتوب؛ ماذا تقول؟", "q1opts": ["Could you write the instructions down for me?", "Could you print my bank statement?", "Could you book the gym?"], "q1correct": 0, "q3title": "3. AT THE PHARMACY", "q3": "The customer cannot read the small writing. What does he say?", "q3opts": ["Could you print my bank statement?", "Could you book the gym for me?", "Could you write the instructions down for me?"], "q3correct": 2, "miyo": "اطلب من الصيدلي شرح كلمة غير مفهومة."}, "05-12": {"q1prompt": "تحتاج إلى شرح مكتوب؛ ماذا تقول؟", "q1opts": ["Could you write the instructions down for me?", "Could you print my bank statement?", "Could you book the gym?"], "q1correct": 0, "q3title": "3. AT THE PHARMACY", "q3": "The customer cannot read the small writing. What does he say?", "q3opts": ["Could you print my bank statement?", "Could you book the gym for me?", "Could you write the instructions down for me?"], "q3correct": 2, "miyo": "اطلب من الصيدلي شرح كلمة غير مفهومة."}, "05-03": {"q1prompt": "تريد إخبار المدرب بإصابة سابقة؛ ماذا تقول؟", "q1opts": ["I'm still recovering from a shoulder injury.", "My card has expired.", "The rent is overdue."], "q1correct": 0, "q3title": "3. AT THE GYM", "q3": "The gym member has a shoulder injury. What does he say?", "q3opts": ["I’d like to renew my licence.", "Could you print my bank statement?", "I’m still recovering from a shoulder injury."], "q3correct": 2, "miyo": "اذكر إصابة وتحدث عن حاجتك إلى مناقشة الحصة."}, "05-13": {"q1prompt": "تريد إخبار المدرب بإصابة سابقة؛ ماذا تقول؟", "q1opts": ["I'm still recovering from a shoulder injury.", "My card has expired.", "The rent is overdue."], "q1correct": 0, "q3title": "3. AT THE GYM", "q3": "The gym member has a shoulder injury. What does he say?", "q3opts": ["I’d like to renew my licence.", "Could you print my bank statement?", "I’m still recovering from a shoulder injury."], "q3correct": 2, "miyo": "اذكر إصابة وتحدث عن حاجتك إلى مناقشة الحصة."}, "05-04": {"q1prompt": "تريد التأكد من نجاح الدفع؛ ماذا تسأل؟", "q1opts": ["Did the payment go through?", "Did the class finish?", "Did the plumber arrive?"], "q1correct": 0, "q3title": "3. AT THE BANK", "q3": "The customer’s payment appears twice. What does he ask?", "q3opts": ["Did the class finish?", "Could you reverse the second charge, please?", "Did the plumber arrive?"], "q3correct": 1, "miyo": "اشرح أن عملية تظهر مرتين واطلب التحقق منها."}, "05-14": {"q1prompt": "تريد التأكد من نجاح الدفع؛ ماذا تسأل؟", "q1opts": ["Did the payment go through?", "Did the class finish?", "Did the plumber arrive?"], "q1correct": 0, "q3title": "3. AT THE BANK", "q3": "The customer’s payment appears twice. What does he ask?", "q3opts": ["Did the class finish?", "Could you reverse the second charge, please?", "Did the plumber arrive?"], "q3correct": 1, "miyo": "اشرح أن عملية تظهر مرتين واطلب التحقق منها."}, "05-05": {"q1prompt": "تريد تقليل نفقاتك؛ أي عبارة تعبّر عن ذلك؟", "q1opts": ["I'm cutting back on my spending.", "I'm filling out a form.", "I'm logging out."], "q1correct": 0, "q3title": "3. ABOUT MONEY", "q3": "One housemate wants to spend less. What does he say?", "q3opts": ["I’m filling out a form.", "I’m cutting back on my spending.", "I’m logging out."], "q3correct": 1, "miyo": "اذكر مصروفًا تريد تقليله وسبب ذلك."}, "05-15": {"q1prompt": "تريد تقليل نفقاتك؛ أي عبارة تعبّر عن ذلك؟", "q1opts": ["I'm cutting back on my spending.", "I'm filling out a form.", "I'm logging out."], "q1correct": 0, "q3title": "3. ABOUT MONEY", "q3": "One housemate wants to spend less. What does he say?", "q3opts": ["I’m filling out a form.", "I’m cutting back on my spending.", "I’m logging out."], "q3correct": 1, "miyo": "اذكر مصروفًا تريد تقليله وسبب ذلك."}, "05-06": {"q1prompt": "تريد معرفة مدى تقدم طلبك؛ ماذا تسأل؟", "q1opts": ["How can I check the status of my application?", "How can I spot you?", "How can I charge this phone?"], "q1correct": 0, "q3title": "3. AT THE COUNTER", "q3": "The applicant is unsure about a section of the form. What does he say?", "q3opts": ["How can I spot you?", "How can I charge this phone?", "Most of it, but I’m unsure about this section."], "q3correct": 2, "miyo": "اطلب التحقق من نموذجك واذكر القسم غير الواضح."}, "05-16": {"q1prompt": "تريد معرفة مدى تقدم طلبك؛ ماذا تسأل؟", "q1opts": ["How can I check the status of my application?", "How can I spot you?", "How can I charge this phone?"], "q1correct": 0, "q3title": "3. AT THE COUNTER", "q3": "The applicant is unsure about a section of the form. What does he say?", "q3opts": ["How can I spot you?", "How can I charge this phone?", "Most of it, but I’m unsure about this section."], "q3correct": 2, "miyo": "اطلب التحقق من نموذجك واذكر القسم غير الواضح."}, "05-07": {"q1prompt": "تريد الاتفاق على موعد لإجراء الإصلاح؛ أي سؤال يناسب ذلك؟", "q1opts": ["Could we agree on a time for the repair?", "Could we agree on a password?", "Could we agree on a prescription?"], "q1correct": 0, "q3title": "3. ABOUT THE REPAIR", "q3": "The tenant has a leak. What is the best reply from the manager?", "q3opts": ["Could we agree on a password?", "Could we agree on a prescription?", "Could we agree on a time for the repair?"], "q3correct": 2, "miyo": "أبلغ عن عطل واطلب تأكيد موعد الإصلاح."}, "05-17": {"q1prompt": "تريد الاتفاق على موعد لإجراء الإصلاح؛ أي سؤال يناسب ذلك؟", "q1opts": ["Could we agree on a time for the repair?", "Could we agree on a password?", "Could we agree on a prescription?"], "q1correct": 0, "q3title": "3. ABOUT THE REPAIR", "q3": "The tenant has a leak. What is the best reply from the manager?", "q3opts": ["Could we agree on a password?", "Could we agree on a prescription?", "Could we agree on a time for the repair?"], "q3correct": 2, "miyo": "أبلغ عن عطل واطلب تأكيد موعد الإصلاح."}, "05-08": {"q1prompt": "ملف لا يفتح لديك؛ ما الطلب المناسب؟", "q1opts": ["Could you send it in a different format?", "Could you prescribe a tablet?", "Could you renew the lease?"], "q1correct": 0, "q3title": "3. ABOUT THE CONNECTION", "q3": "The customer’s internet keeps dropping. What does he say?", "q3opts": ["Could you prescribe a tablet?", "My laptop connects to Wi-Fi, but the internet isn’t working.", "Could you renew the lease?"], "q3correct": 1, "miyo": "صف انقطاع الاتصال المتكرر واطلب المساعدة."}, "05-18": {"q1prompt": "ملف لا يفتح لديك؛ ما الطلب المناسب؟", "q1opts": ["Could you send it in a different format?", "Could you prescribe a tablet?", "Could you renew the lease?"], "q1correct": 0, "q3title": "3. ABOUT THE CONNECTION", "q3": "The customer’s internet keeps dropping. What does he say?", "q3opts": ["Could you prescribe a tablet?", "My laptop connects to Wi-Fi, but the internet isn’t working.", "Could you renew the lease?"], "q3correct": 1, "miyo": "صف انقطاع الاتصال المتكرر واطلب المساعدة."}, "05-09": {"q1prompt": "تريد التأكد من وصول بريدك؛ ماذا تقول؟", "q1opts": ["Could you confirm that you've received my email?", "Could you confirm my shoe size?", "Could you confirm the rent increase?"], "q1correct": 0, "q3title": "3. ABOUT THE EMAIL", "q3": "The recipient got a strange email with an attachment. What should he do?", "q3opts": ["Could you confirm my shoe size?", "Could you confirm the rent increase?", "Check with the support team about that message."], "q3correct": 2, "miyo": "اطلب إعادة إرسال مرفق مفقود."}, "05-19": {"q1prompt": "تريد التأكد من وصول بريدك؛ ماذا تقول؟", "q1opts": ["Could you confirm that you've received my email?", "Could you confirm my shoe size?", "Could you confirm the rent increase?"], "q1correct": 0, "q3title": "3. ABOUT THE EMAIL", "q3": "The recipient got a strange email with an attachment. What should he do?", "q3opts": ["Could you confirm my shoe size?", "Could you confirm the rent increase?", "Check with the support team about that message."], "q3correct": 2, "miyo": "اطلب إعادة إرسال مرفق مفقود."}, "05-10": {"q1prompt": "تريد رقم البلاغ للمتابعة؛ ماذا تسأل؟", "q1opts": ["Could you give me the report number?", "Could you give me the Wi-Fi password?", "Could you give me the menu?"], "q1correct": 0, "q3title": "3. REPORTING IT", "q3": "The witness wants to report an incident. What does he say?", "q3opts": ["Could you give me the Wi-Fi password?", "I’d like to report an incident.", "Could you give me the menu?"], "q3correct": 1, "miyo": "أبلغ عن واقعة مع ذكر مكانها ووقتها."}, "05-20": {"q1prompt": "تريد رقم البلاغ للمتابعة؛ ماذا تسأل؟", "q1opts": ["Could you give me the report number?", "Could you give me the Wi-Fi password?", "Could you give me the menu?"], "q1correct": 0, "q3title": "3. REPORTING IT", "q3": "The witness wants to report an incident. What does he say?", "q3opts": ["Could you give me the Wi-Fi password?", "I’d like to report an incident.", "Could you give me the menu?"], "q3correct": 1, "miyo": "أبلغ عن واقعة مع ذكر مكانها ووقتها."}};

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

  var KX_FIX_TIPS = {"appointment": "appointment — say uh-POYNT-munt (the first “t” is soft).", "prescription": "prescription — say pri-SKRIP-shun (stress the second part).", "clinician": "clinician — say kli-NISH-un (stress the second part).", "numb": "numb — say NUM (the “b” is silent).", "through": "through — say THROO (the “gh” is silent).", "though": "though — say THOH (the “gh” is silent).", "thought": "thought — say THAWT (the “gh” is silent).", "enough": "enough — say in-NUFF (the “gh” sounds like “f”).", "schedule": "schedule — say SHED-yool (British) or SKED-yool (American).", "comfortable": "comfortable — say KUMF-tuh-bul (only 3 beats, not “com-for-ta-ble”).", "definitely": "definitely — say DEF-in-it-lee (the “t” is light).", "message": "message — say MESS-ij (the “a” is a short “i”).", "going": "going — say GO-ing (the “g” at the end is soft).", "government": "government — say GUV-un-munt (the “n” is soft).", "insurance": "insurance — say in-SHUR-unss (stress the second part).", "licence": "licence — say LY-sunss (the “c” sounds like “s”).", "receipt": "receipt — say ri-SEET (the “p” is silent).", "reference": "reference — say REF-runss (stress the first part).", "symptom": "symptom — say SIMP-tum (the “p” is soft).", "burning": "burning — say BUR-ning (the “r” is soft in British English).", "shoulder": "shoulder — say SHOHL-der (the “u” is silent).", "probably": "probably — say PROB-ub-lee (the “a” is very short).", "usually": "usually — say YOO-zhoo-uh-lee (the “s” sounds like “zh”)."};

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

    kxBuildMcq(trySec, "1", "Choose the right reply", tryData.q1prompt, tryData.q1opts, tryData.q1correct);


    kxBuildMcq(trySec, "3", tryData.q3title + ": " + tryData.q3, null, tryData.q3opts, tryData.q3correct);

    /* --- Make it your own section (prompt = book Question 3) --- */
    var ownSec = el("section", "kx-panel");
    ownSec.setAttribute("aria-label", "Make it your own");
    ownSec.innerHTML =
      "<h2>Make it your own <span class=\"ar\" lang=\"ar\" dir=\"rtl\">· استخدمها بأسلوبك</span></h2>" +
      "<p class=\"kx-hint\"><b>Your turn (Question 2):</b> <span lang=\"ar\" dir=\"rtl\">" + esc(tryData.miyo) + "</span></p>" +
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

    var KX_PHRASALS = /\b(bring (?:you|me|him|her|them|it|us )?in|bring (?:you|me|him|her|them|it|us )?on|build (?:you|me|him|her|them|it|us )?up|call (?:you|me|him|her|them|it|us )?back|check (?:you|me|him|her|them|it|us )?on|come (?:you|me|him|her|them|it|us )?by|come (?:you|me|him|her|them|it|us )?up|come\s+and\s+go|come\s+out\s+of|cool (?:you|me|him|her|them|it|us )?down|copy (?:you|me|him|her|them|it|us )?in|cut\s+back\s+on|drop (?:you|me|him|her|them|it|us )?out|ease\s+back\s+into|fill (?:you|me|him|her|them|it|us )?in|fill (?:you|me|him|her|them|it|us )?out|fit (?:you|me|him|her|them|it|us )?in|get (?:you|me|him|her|them|it|us )?out|go (?:you|me|him|her|them|it|us )?through|hand (?:you|me|him|her|them|it|us )?in|jot (?:you|me|him|her|them|it|us )?down|let (?:you|me|him|her|them|it|us )?in|log (?:you|me|him|her|them|it|us )?out|look (?:you|me|him|her|them|it|us )?different|look (?:you|me|him|her|them|it|us )?into|note (?:you|me|him|her|them|it|us )?down|pass (?:you|me|him|her|them|it|us )?on|pay (?:you|me|him|her|them|it|us )?back|pick (?:you|me|him|her|them|it|us )?up|play (?:you|me|him|her|them|it|us )?up|put (?:you|me|him|her|them|it|us )?through|run (?:you|me|him|her|them|it|us )?past|send (?:you|me|him|her|them|it|us )?back|set (?:you|me|him|her|them|it|us )?aside|sign (?:you|me|him|her|them|it|us )?in|sign (?:you|me|him|her|them|it|us )?out|sort (?:you|me|him|her|them|it|us )?out|stay (?:you|me|him|her|them|it|us )?on|take\s+a\s+look|walk (?:you|me|him|her|them|it|us )?through|warm (?:you|me|him|her|them|it|us )?up|work (?:you|me|him|her|them|it|us )?out|write (?:you|me|him|her|them|it|us )?down)\b/i;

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
      var hasQ = /\?/.test(t) || /\b(how|what|where|when|why|have you|can you|could you|would you)\b/i.test(t);
      if (hasQ) praise.push("Good — you asked about the other person.");
      else { issues.push({ msg: "Ask a follow-up question (e.g. “Could you check that for me?” / “What should I do next?”).", msgAr: "أضف سؤال متابعة (مثال: What should I do next؟).", fix: "Add a question such as “What should I do next?”" }); score -= 15; }
      var hasClose = /\b(thank you|thanks|appreciate|that helps|that would be great|please let me know|that'?s all|that'?s everything)\b/i.test(t);
      if (hasClose) praise.push("Nice polite closing — you finished the conversation warmly.");
      else { issues.push({ msg: "Finish politely (e.g. “Thank you for your help.” / “I appreciate it.”).", msgAr: "اختم بأدب (مثال: Thank you for your help.).", fix: "Add a polite closing line." }); score -= 15; }
      if (KX_PHRASALS.test(t)) praise.push("Great — you used an everyday phrasal verb.");
      else tips.push("Tip: try adding a phrasal verb you learned, e.g. “look into” or “sort out”. · نصيحة: أضف فعلًا مركبًا تعلّمته، مثل look into أو sort out.");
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
