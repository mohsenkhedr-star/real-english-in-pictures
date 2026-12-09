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
const livePageMatch = window.location.pathname.match(/(02-\d\d)\.html/);
const livePageId = livePageMatch ? livePageMatch[1]
  : (document.querySelector(".dialogue-line")?.id || "").replace(/-S\d+$/, "");
const liveSegments = {
  "02-01": [0, 5],
  "02-02": [0, 3],
  "02-03": [0, 4],
  "02-04": [0, 5],
  "02-05": [0, 0],
  "02-06": [0, 4],
  "02-07": [0, 1],
  "02-08": [0, 5],
  "02-09": [0, 5],
  "02-10": [0, 3],
  "02-11": [0, 1],
  "02-12": [0, 4],
  "02-13": [0, 4],
  "02-14": [0, 0],
  "02-15": [0, 3],
  "02-16": [1, 5],
  "02-17": [0, 7],
  "02-18": [0, 3],
};
// 2026-12-09 script-vs-picture fix: the liveGenders overrides for 02-07
// (B = female shop assistant) and 02-09 (B = female in the old picnic
// video) are gone — 02-07 B is female in the script data now (KX_REGENDER
// below carries it onto the live rows) and 02-09's new video shows two men,
// matching the data (B male). No override remains.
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


/* ---- KALIMA Volume 02 expansion (Part 02) ------------------------------
   Runs BEFORE the base player builds `turns` from #liveDialogue, so the
   expanded/changed lines are picked up by Listen, audio (sentenceId),
   video segments and recording exactly like the original lines.
   - 02-01..02-09: lines 1-4 rewritten where the enhanced edition
     changed them; lines 5-6 appended (new dialogue lines).
   - 02-10..02-18: lines rewritten where the enhanced edition changed
     them (these dialogues already have 6 lines).
   - 02-01: the second speaker is the check-in agent, not "Speaker B".
   ---------------------------------------------------------------------- */
var KX_EXPAND = {"02-01": {"rewrite": {"4": {"en": "Let me look into what’s still available.", "ar": "دعيني أتحقق مما ما زال متاحًا."}}, "add": [{"sp": "A", "en": "Lovely, thanks. Could you let me know if the flight is on time?", "ar": "رائع، شكرًا. هل يمكنك إخباري إن كانت الرحلة في موعدها؟", "gender": "female", "spName": "Lina", "spAr": "لينا"}, {"sp": "B", "en": "It certainly is. You’re all set — just keep an eye on the departures board.", "ar": "بالتأكيد. تم تسجيل سفرك — فقط تابعي لوحة المغادرة.", "gender": "male", "spName": "Agent", "spAr": "الموظف"}], "renameB": ["Agent", "الموظف"]}, "02-02": {"rewrite": {"3": {"en": "Yes, thank you. I was having trouble getting the tray table down.", "ar": "نعم، شكرًا لك. كنت أجد صعوبة في إنزال الطاولة القابلة للطي."}}, "add": [{"sp": "A", "en": "That's much better, thank you. I can finally use my tray table properly.", "ar": "أفضل بكثير، شكرًا لك. أستطيع أخيرًا استخدام الطاولة القابلة للطي بشكل صحيح.", "gender": "male", "spName": "Omar", "spAr": "عمر"}, {"sp": "B", "en": "Glad to help — just give me a nudge if you need anything else.", "ar": "سعيد بمساعدتك — نبّهني فقط إن احتجت إلى أي شيء آخر.", "gender": "male", "spName": "Speaker B", "spAr": "المتحدث ب"}]}, "02-03": {"rewrite": {"4": {"en": "Let me look into availability and any change in the price.", "ar": "دعيني أتحقق من التوافر وأي تغيير في السعر."}}, "add": [{"sp": "A", "en": "Perfect, thanks. Could you send me the updated confirmation by email?", "ar": "ممتاز، شكرًا. هل يمكنك إرسال التأكيد المحدّث إليّ بالبريد الإلكتروني؟", "gender": "female", "spName": "Nadia", "spAr": "نادية"}, {"sp": "B", "en": "Of course — I'll send it straight over, and you're all set for the new dates.", "ar": "بالطبع — سأرسله إليك فورًا، وكل شيء جاهز للمواعيد الجديدة.", "gender": "male", "spName": "Speaker B", "spAr": "المتحدث ب"}]}, "02-04": {"rewrite": {"4": {"en": "Platform three — and the museum is just opposite the last stop.", "ar": "الرصيف الثالث. المتحف مقابل المحطة الأخيرة."}}, "add": [{"sp": "A", "en": "Lovely, thanks. Is the museum open late on Fridays?", "ar": "رائع، شكرًا. هل المتحف مفتوح حتى وقت متأخر أيام الجمعة؟", "gender": "female", "spName": "Salma", "spAr": "سلمى"}, {"sp": "B", "en": "It certainly is — it stays open till eight, so take your time.", "ar": "بالتأكيد — يبقى مفتوحًا حتى الثامنة، فخذي وقتك.", "gender": "male", "spName": "Speaker B", "spAr": "المتحدث ب"}]}, "02-05": {"rewrite": {"4": {"en": "Sure. I'll meet you by the entrance when you get here.", "ar": "بالتأكيد. سأقابلك عند المدخل عندما تصل."}}, "add": [{"sp": "A", "en": "Brilliant — I'll head straight over. Could you wait for me by the entrance?", "ar": "رائع — سأتوجه إلى هناك مباشرة. هل يمكنك انتظاري عند المدخل؟", "gender": "male", "spName": "Kareem", "spAr": "كريم"}, {"sp": "B", "en": "Will do. Give me a ring when you're round the corner.", "ar": "سأفعل. اتصل بي عندما تكون قرب المنعطف.", "gender": "male", "spName": "Speaker B", "spAr": "المتحدث ب"}]}, "02-06": {"rewrite": {"4": {"en": "There's an offer on the larger bottles at the moment.", "ar": "يوجد عرض على العبوات الأكبر حاليًا."}}, "add": [{"sp": "A", "en": "Lovely, thanks. Could you point me to the bread aisle as well?", "ar": "رائع، شكرًا. هل يمكنك إرشادي إلى ممر الخبز أيضًا؟", "gender": "female", "spName": "Maya", "spAr": "مايا"}, {"sp": "B", "en": "Of course — it's just round the corner, past the fruit and veg.", "ar": "بالطبع — إنه بعد المنعطف مباشرة، بعد قسم الخضار والفواكه.", "gender": "male", "spName": "Speaker B", "spAr": "المتحدث ب"}]}, "02-07": {"rewrite": {"3": {"en": "Yes, please. Could you talk me through your exchange policy?", "ar": "نعم، من فضلك. هل يمكنك توضيح سياسة الاستبدال لديكم؟"}, "4": {"en": "Of course. Let me check your receipt first.", "ar": "بالطبع. دعيني أتحقق من إيصالك أولًا."}}, "add": [{"sp": "A", "en": "That's really helpful, thanks. Could I try the next size up, please?", "ar": "هذا مفيد جدًا، شكرًا. هل يمكنني تجربة المقاس الأكبر مباشرة، من فضلك؟", "gender": "male", "spName": "Hassan", "spAr": "حسن"}, {"sp": "B", "en": "Of course — the fitting rooms are just over there, on your left.", "ar": "بالطبع — غرف قياس الملابس هناك مباشرة، على يسارك.", "gender": "female", "spName": "Speaker B", "spAr": "المتحدث ب"}]}, "02-08": {"rewrite": {"4": {"en": "Of course. I'll bring the menus over as well.", "ar": "بالطبع. سأحضر قائمتي الطعام أيضًا."}}, "add": [{"sp": "A", "en": "Lovely, thanks. Could we have the bill when we're ready?", "ar": "رائع، شكرًا. هل يمكننا الحصول على الحساب عندما نكون مستعدتين؟", "gender": "female", "spName": "Farah", "spAr": "فرح"}, {"sp": "B", "en": "Of course — just give me a wave when you'd like it.", "ar": "بالطبع — لوّحي لي فقط عندما تريدينه.", "gender": "male", "spName": "Speaker B", "spAr": "المتحدث ب"}]}, "02-09": {"rewrite": {"4": {"en": "Great. Let's check the forecast before we settle on a final plan.", "ar": "رائع. لنتحقق من توقعات الطقس قبل اعتماد الخطة النهائية."}}, "add": [{"sp": "A", "en": "Sounds perfect. I'll bring some sandwiches along too.", "ar": "يبدو ذلك مثاليًا. سأحضر بعض السندويشات معي أيضًا.", "gender": "male", "spName": "Speaker A", "spAr": "المتحدث أ"}, {"sp": "B", "en": "Great idea — and I'll sort out the drinks.", "ar": "فكرة رائعة — وسأتولى أنا أمر المشروبات.", "gender": "male", "spName": "Speaker B", "spAr": "المتحدث ب"}]}, "02-10": {"rewrite": {"4": {"en": "The gate changed a few minutes ago, so keep an eye on the departures screen for updates.", "ar": "تغيّرت البوابة قبل دقائق، فتابع شاشة الرحلات المغادرة لمعرفة آخر المستجدّات."}}, "add": []}, "02-11": {"rewrite": {"6": {"en": "Of course — I’ll pop back in a minute.", "ar": "بالطبع، سأعود بعد قليل."}}, "add": []}, "02-12": {"rewrite": {"6": {"en": "Just bring the ticket back here and I’ll fetch the suitcase for you.", "ar": "أعيدي الإيصال إلى هنا وسأحضر لكِ الحقيبة."}}, "add": []}, "02-13": {"rewrite": {}, "add": []}, "02-14": {"rewrite": {}, "add": []}, "02-15": {"rewrite": {"2": {"en": "Let me look into whether the offer applies to this size.", "ar": "دعيني أتحقّق ممّا إذا كان العرض يشمل هذا الحجم."}}, "add": []}, "02-16": {"rewrite": {"5": {"en": "Thanks — I’ll head straight over there.", "ar": "شكرًا، سأتوجّه إلى هناك."}}, "add": []}, "02-17": {"rewrite": {}, "add": []}, "02-18": {"rewrite": {"4": {"en": "We’d recommend booking ahead for weekend visits.", "ar": "ننصح بالحجز مسبقًا لزيارات عطلة نهاية الأسبوع."}}, "add": []}};
/* KX_REGENDER: speaker voice-gender corrections for the LIVE rows
   (data-voice-gender on the companion page is stale for these speakers).
   Applied before `turns` is built, so Listen/TTS/recording all use the
   corrected gender. 02-07 B = female shop assistant (script-vs-picture
   fix 2026-12-09; replaces the old liveGenders override). */
var KX_REGENDER = {"02-07": {"B": "female"}};
(function () {
  var list = document.getElementById("liveDialogue");
  if (!list) return;
  var rg = KX_REGENDER[livePageId];
  if (rg) {
    Array.prototype.forEach.call(list.children, function (row) {
      var letter = String(row.dataset.speaker || "").slice(-1);
      if (rg[letter]) row.dataset.voiceGender = rg[letter];
    });
  }
  var data = KX_EXPAND[livePageId];
  if (!data) return;
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  Object.keys(data.rewrite || {}).forEach(function (n) {
    var row = document.getElementById(livePageId + "-S" + pad(Number(n)));
    if (!row) return;
    var r = data.rewrite[n];
    var e = row.querySelector(".english");
    if (e) e.textContent = r.en;
    var t = row.querySelector(".translation");
    if (t) t.textContent = r.ar;
  });
  if (data.renameB) {
    Array.prototype.forEach.call(list.children, function (row) {
      if (String(row.dataset.speaker || "").slice(-1) !== "B") return;
      var sp = row.querySelector(".speaker");
      if (sp) sp.innerHTML = data.renameB[0] +
        ' <span aria-hidden="true">|</span> <span lang="ar" dir="rtl">' +
        data.renameB[1] + "</span>";
      var btn = row.querySelector(".turn-button");
      if (btn && btn.getAttribute("aria-label"))
        btn.setAttribute("aria-label",
          btn.getAttribute("aria-label").replace(/Speaker B/g, data.renameB[0]));
    });
  }
  (data.add || []).forEach(function (line, k) {
    var n = 5 + k;
    var li = document.createElement("li");
    li.className = "dialogue-line";
    li.id = livePageId + "-S" + pad(n);
    li.dataset.speaker = livePageId + "-" + line.sp;
    li.dataset.voiceGender = line.gender;
    var sp = document.createElement("p");
    sp.className = "speaker";
    sp.innerHTML = line.spName +
      ' <span aria-hidden="true">|</span> <span lang="ar" dir="rtl">' +
      line.spAr + "</span>";
    var en = document.createElement("p");
    en.className = "english";
    en.textContent = line.en;
    var tr = document.createElement("p");
    tr.className = "translation";
    tr.lang = "ar";
    tr.dir = "rtl";
    tr.textContent = line.ar;
    var btn = document.createElement("button");
    btn.className = "turn-button";
    btn.type = "button";
    btn.setAttribute("aria-label", "Select sentence " + n + " \u00b7 " + line.spName);
    btn.setAttribute("aria-pressed", "false");
    btn.hidden = true;
    li.appendChild(sp);
    li.appendChild(en);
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


(function () {
  "use strict";

  /* ---------------- data (injected by the build script) ---------------- */
  var KX_TRANSLIT = {"02-01": ["جود مورنينج. إز ذِس ذا تشِك إن دِسك فور ذا مورنينج فلايت؟", "يِس. ماي آي سي يور باسبورت أند بوكينج كونفيرميشن؟", "هِير يو آر. كود آي هاف آن آيل سِيت، بلِيز؟", "لِت مِي لوك إنتو واتس سِتِل أَفِيلابل.", "لافلي، ثانكس. كود يو لِت مِي نُو إف ذا فلايت إز أون تايم؟", "إت سِيرتِنلي إز. يور أول سِت — جاست كِيب آن آي أون ذا ديبَارتشِرز بورد."], "02-02": ["إكسكيوز مي. وود يو مايند بوتينج يور سيت أبرايت فور أ مومَنت؟", "أُف كورس. إز ذات بِتِر؟", "يِس، ثانك يو. آي واز هافنج ترَبَل جِتنج ذَ تراي تايبَل داون.", "نو برابلَم. جاست لِت مي نو إف يو نيد مور روم.", "ذاتس مَتش بِتِر، ثانك يو. آي كان فاينَلي يوس ماي تراي تايبَل برابِرلي.", "جلاد تو هِلب جاست جِف مي أ نَج إف يو نيد إنيثينج إلس."], "02-03": ["آي هاف أ رِزِرفايشَن فور تو نايتس أندِر ذَ نايم ناديا.", "وِلكَم. آر يو تشِكنج إن توداي؟", "أكتشوَلي، كود آي موف ماي بوكنج باك باي وَن داي؟", "لِت مي لوك إنتو أفايلَبِلَتي أند إني تشاينج إن ذَ برايس.", "بِرفِكت، ثانكس. كود يو سِند مي ذَ أبدايتِد كانفِرمايشَن باي إيميل؟", "أُف كورس آيل سِند إت سترايت أوفِر، أند يور أول سِت فور ذَ نو دايتس."], "02-04": ["دَز ذِس تراين ستاب نِر ذَ ميوزيَم؟", "يِس، بَت يو نيد تو تشاينج أت سِنترَل.", "وِتش بلاتفورم شود آي جو تو؟", "بلاتفورم ثري أند ذَ ميوزيَم إز جاست آبَزَت ذَ لاست ستاب.", "لَفلي، ثانكس. إز ذَ ميوزيَم أوبَن لايت آن فرايديز؟", "إت سيرتَنلي إز إت ستايز أوبَن تِل إيت، سو تايك يور تايم."], "02-05": ["آي أم رَننج لايت. ذَ كار بارك إز فول.", "ذير إز أنَذِر كار بارك إن ذَ نِكست ستريت.", "ثانكس. كود يو سِند مي إتس لوكايشَن؟", "شور. آيل ميت يو باي ذَ إنترَنس وِن يو جِت هير.", "برِليَنت آيل هِد سترايت أوفِر. كود يو وايت فور مي باي ذَ إنترَنس؟", "وِل دو. جِف مي أ رنج وِن يور راوند ذَ كورنِر."], "02-06": ["إكسكيوز مي. وِتش آيل إز ذَ شامبو إن؟", "آيل سِكس، نِكست تو ذَ سوب.", "إز ذير أ سايل آن شامبو توداي؟", "ذيرز أن أوفِر آن ذَ لارجِر باتَلز أت ذَ مومَنت.", "لَفلي، ثانكس. كود يو بوينت مي تو ذَ برِد آيل أز وِل؟", "أُف كورس إتس جاست راوند ذَ كورنِر، باست ذَ فروت أند فِج."], "02-07": ["آي بات ذِس شيرت يِستِرداي، بَت إت إز تو تايت.", "وود يو لايك تو تراي أ لارجِر سايز؟", "يِس، بليز. كود يو توك مي ثرو يور إكستشاينج بالَسي؟", "أُف كورس. لِت مي تشِك يور رِسيت فيرست.", "ذاتس رِلي هِلبفَل، ثانكس. كود آي تراي ذَ نِكست سايز أب، بليز؟", "أُف كورس ذَ فِتنج رومز آر جاست أوفِر ذير، آن يور لِفت."], "02-08": ["كود وي هاف أ تايبَل آوتسايد، بليز؟", "سيرتَنلي. وود يو لايك إنيثينج تو درنك فيرست؟", "لِت أس ستارت وِذ سَم ووتِر، بليز.", "أُف كورس. آيل برنج ذَ مِنيوز أوفِر أز وِل.", "لَفلي، ثانكس. كود وي هاف ذَ بِل وِن وير رِدي؟", "أُف كورس جاست جِف مي أ وايف وِن يوود لايك إت."], "02-09": ["آر يو أب فور أ ووك إن ذَ وودز آن ساتِردي؟", "ذات ساوندز لَفلي. شال وي إنفايت دينا تو؟", "يِس. وي كود هاف لَنتش تَجِذِر أفتِروِردز.", "جرايت. لِتس تشِك ذَ فوركاست بِفور وي سِتَل آن أ فاينَل بلان.", "ساوندز بِرفِكت. آيل برنج سَم ساندوِتشِز ألونج تو.", "جرايت آيديَ أند آيل سورت اوت ذَ درنكس."], "02-10": ["إكسكيوز مي، إز ذِس وِير ذا بيرث فلايت إز بوردينج؟", "إتس بِين موفد تو جِيت إيتين، جاست باست ذا كافيه.", "آيف كَم ثرو سِكيورِتي، بَت ماي بوردينج باس سِتِل سِيز جِيت تويلف.", "ذا جِيت تشينجد أ فيو مِنِتس أجو، سو كِيب آن آي أون ذا ديبَارتشِرز سكرين فور أبديتس.", "هاف ذاي ستارتِد بوردينج يِت؟", "يوف سِتِل جوت فِفتين مِنِتس بيفور بوردينج ستارتس."], "02-11": ["إكسكيوز مي، ذَ أوفِرهِد لاكِر أبَف ماي سيت إز فول.", "وِل يور باكباك فِت أندِر ذَ سيت إن فرَنت أُف يو؟", "إت شود فِت إف آي تايك ماي ووتِر باتَل اوت.", "ذاتس فاين، أز لونج أز ذَ هول باج فِتس أندِر ذَ سيت.", "كود يو جِف مي أ مومَنت تو جِت ماي هِدفونز اوت تو؟", "أُف كورس آيل باب باك إن أ مِنَت."], "02-12": ["آيف تشِكت اوت، بَت ماي تراين دَزِنت ليف أنتِل فور.", "وود يو لايك أس تو هولد يور سوتكايس أنتِل ذِن؟", "ذات وود بي جرايت، أز آيد لايك تو سي أ بِت مور أُف ذَ سِتي.", "آيل بوت أ لَجَج تاج آن إت أند جِف يو ذَ ماتشنج تِكَت.", "وير دو آي كَلِكت إت لايتِر؟", "جاست برنج ذَ تِكَت باك هير أند آيل فِتش ذَ سوتكايس فور يو."], "02-13": ["إكسكيوز مي، دَز ذِس ترام هاف ستِب فري أكسِس؟", "يِس، يوس ذَ مِدَل دورز وير ذَ بلاتفورم إز لِفَل وِذ ذَ فلور.", "كان آي جِت أوف أت ذَ لايبرِري وِثاوت يوزنج إني ستِبس؟", "يِس، ذات ستاب هاز أ لِفَل بلاتفورم أند أ رامب تو ذَ فوتباث.", "وِتش واي إز ذَ إنترَنس فرَم ذَ ستاب؟", "تيرن لِفت أت ذَ باتَم أُف ذَ رامب أند كيب سترايت آن."], "02-14": ["آي جات هِلد أب آن ذَ موتورواي بِكوز أ فان بروك داون.", "ذَ ترافِك إز تِرَبَل راوند هير تو.", "كان آي بِك يو أب آوتسايد ذَ ماين إنترَنس؟", "ذَ ساين سِز نو ستابنج ذير، سو بليز دونت دَبَل بارك.", "آيل يوس ذَ بِك أب باي راوند ذَ كورنِر.", "جرايت، آيل ميت يو ذير إن فايف مِنَتس."], "02-15": ["ذيز سكاند أت سِكس دالِرز إيتش، بَت ذَ شِلف لايبَل سِد تو فور تِن.", "لِت مي لوك إنتو وِذِر ذَ أوفِر أبلايز تو ذِس سايز.", "آي توك بوث فرَم ذَ شِلف أندِر ذَ يِلو لايبَل.", "يور رايت، أند ذَ دِسكاونت كَمز أوف أت ذَ إند.", "وِل آي سي ذَ دِسكاونت آن ذَ رِسيت؟", "يِس، يوول سي إت جاست بِلو ذَ تو آيتَمز."], "02-16": ["إكسكيوز مي، إز ذِس ذَ كيو فور كَلِكتنج أونلاين أوردِرز؟", "ذِس وَن إز فور رِتيرنز، أند ذَ إند أُف ذَ كيو إز جاست بِهايند مي.", "سوري، آي دِدِنت مين تو كَت إن لاين.", "نو وريز، ذَ كَلِكشَن كاونتِر إز جاست باي ذَ لِفت.", "ثانكس آيل هِد سترايت أوفِر ذير.", "هاف يور أوردِر نَمبِر رِدي أند ذايل لوك إت أب فور يو."], "02-17": ["كود آي جِت ذَ تشِكَن راب تو تايك أواي؟", "أُف كورس، وود يو لايك تشيللي سوس وِذ إت؟", "سبايسي فود جِفز مي أسَد ريفلَكس، سو كود يو ليف ذَ سوس أوف؟", "شور، آيل مايك أ نوت سو ذَ كِتشَن ليفز إت أوف.", "ثانكس، وير شود آي وايت فور ماي أوردِر؟", "باي ذَ وِندو إز فاين، أند آيل كول يور نايم وِن إتس رِدي."], "02-18": ["ذَ جالِري واز كراودَد أند نويزي لاست ساتِردي، سو وِن إز إت يوجَوَلي كوايَتِر؟", "إتس يوجَوَلي كوايَتَست جاست آفتِر وي أوبَن آن سَندي.", "دو آي نيد تو بوك أ تايم سلات؟", "وييد رِكَمِند بوكنج أهِد فور ويك إند فِزِتس.", "آر ذير إني سبايسَز لِفت فور ذَ فيرست سِشَن؟", "يِس، آي كان بوك تو بلايسَز فور تِن أكلاك إف يوود لايك."]};
  var KX_TRY = {"02-01": {"q1": "You want to know the departure terminal. What do you say?", "q1ar": "تريد معرفة مبنى المغادرة. ماذا تقول؟", "opts": ["Which terminal does this flight leave from?", "Could I have extra napkins?", "Is this shirt available?"], "correct": 0, "q3": "Lina wants an aisle seat. What does she say?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Could I have extra napkins?", "Could I have an aisle seat, please?", "Is this the queue for boarding?"], "q3correct": 1, "miyo": "Ask politely for a window seat.", "miyoAr": "اطلب مقعدًا بجانب النافذة بأدب."}, "02-02": {"q1": "Omar wants more space. What does he say?", "q1ar": "ظهر المقعد أمامك يضيّق المساحة. اختر طلبًا مهذبًا.", "opts": ["You are bothering me!", "Would you mind putting your seat upright for a moment?", "This is the departure gate."], "correct": 1, "q3": "Omar wants to get past the passenger. What does he say?", "q3ar": "فكّر مرة أخرى", "q3opts": ["You are bothering me!", "This is the departure gate.", "Would you mind letting me past?"], "q3correct": 2, "miyo": "Ask the passenger to let you pass.", "miyoAr": "اطلب من الراكب السماح لك بالمرور."}, "02-03": {"q1": "Nadia wants to move her booking. What does she say?", "q1ar": "تريد موعدًا أبكر لحجزك. اختر العبارة المناسبة.", "opts": ["Could I bring my reservation forward?", "Could I push my reservation back?", "Could I check this bag in?"], "correct": 0, "q3": "The receptionist asks Nadia to confirm the new dates. What is the best reply?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Yes, Friday suits me — please send the updated confirmation.", "Could I have a blanket, please?", "Is breakfast included in the room rate?"], "q3correct": 0, "miyo": "Ask to move your booking to Friday.", "miyoAr": "اطلب تأجيل حجزك إلى الجمعة."}, "02-04": {"q1": "Salma wants to get to the station. What does she ask?", "q1ar": "تعرض إيصال صديق للمحطة. ماذا تقول؟", "opts": ["Have we missed our stop?", "I will drop you off at the station.", "Could I have a room key?"], "correct": 1, "q3": "Salma is at Central and needs the right platform. What does she ask?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Have we missed our stop?", "Could you let me know when we get there?", "Which platform should I go to?"], "q3correct": 2, "miyo": "Ask if you have to change buses.", "miyoAr": "اسأل إن كان عليك تبديل الحافلة."}, "02-05": {"q1": "Kareem is running late. What does he say?", "q1ar": "تريد إبلاغ صديقك أنك ستتأخر. اختر الأنسب.", "opts": ["I am running late.", "I am checking out.", "I am partial to coffee."], "correct": 0, "q3": "Kareem wants the car park's location. What does he say?", "q3ar": "فكّر مرة أخرى", "q3opts": ["I am checking out.", "Could you send me its location, please?", "The car park is full."], "q3correct": 1, "miyo": "Ask how much two hours of parking costs.", "miyoAr": "اسأل عن تكلفة الوقوف ساعتين."}, "02-06": {"q1": "Maya wants to find the shampoo. What does she ask?", "q1ar": "تريد السؤال عن تخفيض على الشامبو. ماذا تقول؟", "opts": ["Is there a sale on shampoo today?", "Could I bring my booking forward?", "Is the platform full?"], "correct": 0, "q3": "Maya wants a smaller packet. What does she say?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Could I have the receipt, please?", "Is there a sale on shampoo today?", "Do you have a smaller packet?"], "q3correct": 2, "miyo": "Tell the assistant the item was scanned twice.", "miyoAr": "أخبر الموظف أن المنتج سُجّل مرتين."}, "02-07": {"q1": "Hassan wants a bigger size. What does he say?", "q1ar": "تريد تجربة القميص قبل شرائه. اختر المناسب.", "opts": ["May I try it on?", "May I drop you off?", "May I check in?"], "correct": 0, "q3": "Hassan's shirt is too tight. What does he ask for?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Could I speak to the manager?", "Would you like to try a larger size?", "May I check in?"], "q3correct": 1, "miyo": "Ask politely for the next size up.", "miyoAr": "اطلب المقاس الأكبر بأدب."}, "02-08": {"q1": "Farah wants a table. What does she say?", "q1ar": "تريد مناديل إضافية. ماذا تقول؟", "opts": ["Could I have some extra napkins, please?", "Could I have an aisle seat?", "Could I try a medium?"], "correct": 0, "q3": "Farah wants a table for two outside. What does she say?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Could I have an aisle seat?", "Could we have a table outside, please?", "Could I try a medium?"], "q3correct": 1, "miyo": "Ask for a table for two outside.", "miyoAr": "اطلب طاولة لشخصين في الخارج."}, "02-09": {"q1": "You want to invite a friend for a walk. What do you say?", "q1ar": "تريد رفض دعوة بلطف مع إبداء الرغبة في فرصة لاحقة. اختر الأنسب.", "opts": ["I will have to take a rain check this time.", "The car park is full.", "The shirt is wrinkled."], "correct": 0, "q3": "Your friend suggests a walk in the woods. What is a good reply?", "q3ar": "فكّر مرة أخرى", "q3opts": ["The car park is full.", "Could we have the bill, please?", "That sounds lovely — what time shall we meet?"], "q3correct": 2, "miyo": "Suggest visiting a museum on Sunday.", "miyoAr": "اقترح زيارة متحف يوم الأحد."}, "02-10": {"q1": "Nabil asks where the Perth flight is boarding. What does Leila say?", "q1ar": null, "opts": ["It’s been moved to Gate Eighteen, just past the café.", "Your flight leaves tomorrow.", "Please wait at the desk."], "correct": 0, "q3": "Your gate has changed. What do you ask?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Have they started boarding yet?", "Where is the café?", "Can I have a window seat?"], "q3correct": 0, "miyo": "Ask where your new gate is.", "miyoAr": "اسأل عن بوابتك الجديدة."}, "02-11": {"q1": "Karim’s overhead locker is full. What does Maya ask?", "q1ar": null, "opts": ["Will your backpack fit under the seat in front of you?", "Would you like a window seat?", "Is your flight delayed?"], "correct": 0, "q3": "Your bag doesn’t fit in the overhead locker. What do you say?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Could you give me a moment to get my headphones out too?", "I want a refund.", "My flight is tomorrow."], "q3correct": 0, "miyo": "Ask for a moment to take something out of your bag.", "miyoAr": "اطلب لحظة لتُخرج شيئًا من حقيبتك."}, "02-12": {"q1": "Salma’s train leaves at four. What does Adam offer?", "q1ar": null, "opts": ["Would you like us to hold your suitcase until then?", "Your train is cancelled.", "Please come back tomorrow."], "correct": 0, "q3": "You want to collect your suitcase later. What do you ask?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Where do I collect it later?", "Can I have a refund?", "Where is the café?"], "q3correct": 0, "miyo": "Ask where to collect your suitcase later.", "miyoAr": "اسأل من أين تستلم حقيبتك لاحقًا."}, "02-13": {"q1": "Hana asks about step-free access. What does Hassan say?", "q1ar": null, "opts": ["Yes, use the middle doors where the platform is level with the floor.", "The tram is full.", "Please buy a ticket first."], "correct": 0, "q3": "You want to get off at the library without steps. What do you ask?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Can I get off at the library without using any steps?", "Where is the café?", "Is this tram late?"], "q3correct": 0, "miyo": "Ask which way the entrance is from the stop.", "miyoAr": "اسأل عن اتجاه مدخل المكتبة من المحطة."}, "02-14": {"q1": "Omar is held up on the motorway. What does he say?", "q1ar": null, "opts": ["I got held up on the motorway because a van broke down.", "The traffic is fine.", "I’ll be there in five minutes."], "correct": 0, "q3": "The sign says no stopping at the entrance. What do you do?", "q3ar": "فكّر مرة أخرى", "q3opts": ["I’ll use the pick-up bay round the corner.", "I’ll double-park.", "I’ll wait at the entrance."], "q3correct": 0, "miyo": "Say you are running late and where you will meet.", "miyoAr": "قل إنك متأخر وأين ستلتقي."}, "02-15": {"q1": "The items scanned at a higher price than the shelf label. What does Noor say?", "q1ar": null, "opts": ["These scanned at six dollars each, but the shelf label said two for ten.", "The shop is closed.", "I want a refund."], "correct": 0, "q3": "You want to know if the discount shows on the receipt. What do you ask?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Will I see the discount on the receipt?", "Where is the café?", "Can I pay by card?"], "q3correct": 0, "miyo": "Ask whether the offer applies to this size.", "miyoAr": "اسأل عمّا إذا كان العرض يشمل هذا الحجم."}, "02-16": {"q1": "Dina asks about the queue. What does Tariq say?", "q1ar": null, "opts": ["This one is for returns, and the end of the queue is just behind me.", "The shop is closed.", "Please wait outside."], "correct": 0, "q3": "You are in the wrong queue. What do you say?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Sorry, I didn’t mean to cut in line.", "I want a refund.", "Where is the café?"], "q3correct": 0, "miyo": "Ask where the collection counter is.", "miyoAr": "اسأل عن مكان مكتب الاستلام."}, "02-17": {"q1": "Youssef orders a chicken wrap. What does Farah ask?", "q1ar": null, "opts": ["Of course, would you like chilli sauce with it?", "The café is closed.", "Would you like a table?"], "correct": 0, "q3": "Spicy food gives you acid reflux. What do you say?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Could you leave the sauce off?", "I want extra chilli.", "Where is the toilet?"], "q3correct": 0, "miyo": "Order food to take away and say what to leave off.", "miyoAr": "اطلب طعامًا لآخذه معي وقل ما الذي تريد عدم إضافته."}, "02-18": {"q1": "Rana asks when the gallery is quieter. What does Ali say?", "q1ar": null, "opts": ["It’s usually quietest just after we open on Sunday.", "The gallery is closed.", "Please book online."], "correct": 0, "q3": "You want to visit at the weekend. What do you ask?", "q3ar": "فكّر مرة أخرى", "q3opts": ["Do I need to book a time slot?", "Where is the café?", "Is the gallery free?"], "q3correct": 0, "miyo": "Ask if there are any spaces left for a session.", "miyoAr": "اسأل عمّا إذا كانت هناك أماكن متاحة في فترة الزيارة."}};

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
    "aisle": "aisle — say AYL (the “s” is silent).",
    "receipt": "receipt — say ri-SEET (the “p” is silent).",
    "queue": "queue — say KYOO."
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

    var KX_PHRASALS = /\b(give\ (you|me|him|her|them|us)\ a\ nudge|give\ (you|me|him|her|them|us)\ a\ ring|talk\ (you|me|him|her|them|us)\ through|let\ (you|me|him|her|them|us)\ know|drop\ (you|me|him|her|them|us)\ off|point\ (you|me|him|her|them|us)\ to|pick\ (you|me|him|her|them|us)\ up|meet\ (you|me|him|her|them|us)\ by|leave\ (it|them|that|this)\ off|look\ (it|them|that|this)\ up|put\ (it|them|that|this)\ up|try\ (it|them|that|this)\ on|have\ trouble\ \(with\)|take\ a\ rain\ check|check\ the\ forecast|keep\ an\ eye\ on|cut\ in\ \(line\)|bring\ forward|come\ through|check\ first|start\ with|be\ up\ for|look\ into|push\ back|move\ back|send\ over|change\ at|head\ over|pull\ over|take\ away|cool\ down|settle\ on|check\ in|drop\ off|get\ past|check\ in|head\ for|run\ late|run\ into|come\ off|head\ out|get\ off|scan\ at|pick\ up|go\ for)\b/i;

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
      else tips.push("Tip: try adding a phrasal verb you learned, e.g. “check in” or “look into”. · نصيحة: أضف فعلًا مركبًا تعلّمته، مثل check in أو look into.");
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
