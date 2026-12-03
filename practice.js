const $=id=>document.getElementById(id);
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

/* KALIMA Part 01 enhancement: the book dialogue now has 6 lines — append
   the two new lines to the page's `lines` before results/rows are built. */
(function () {
  var KX_NEW = {"01-01": ["That’s really kind of you — I’m still getting settled in, to be honest.", "We’ve all been there. Pop round for a coffee sometime and I’ll fill you in."], "01-02": ["Perfect, thanks — I’ll head straight over there.", "You’re welcome. Do mind the gap when you board."], "01-03": ["There we go — I’ll hold the door while you get a proper grip.", "Thanks a million — I really appreciate you lending a hand."], "01-04": ["Will do — and I’ll bring dessert if you’re up for it.", "Sounds lovely! Let’s play it by ear after lunch and see how we feel."], "01-05": ["By the way, I’m running a few errands tomorrow — anything you need?", "Could you pick up some coffee? We’ve run out, I’m afraid."], "01-06": ["Of course — and I’ll make it up to you with coffee on Friday.", "No need at all — but coffee sounds lovely, so I won’t say no!"], "01-07": ["Shall we aim for half seven, just in case the traffic’s bad?", "Good thinking — I’ll let you know once the booking’s sorted."], "01-08": ["Fancy catching up again this arvo, or are you flat out?", "I’m free as a bird this arvo — same time tomorrow, mate?"]};
  var add = KX_NEW[typeof liveNo !== "undefined" ? liveNo : ""];
  if (add) add.forEach(function (l) { lines.push(l); });
})();

let selected=0,mode='listen',results=lines.map(()=>null),busy=false,recognition,token=0,rec,stream,url;const voiceCache={};
const speechReady = import(new URL('speech/recognition.js', document.currentScript.src))
  .then(module => module.Recognition, () => window.SpeechRecognition || window.webkitSpeechRecognition);
function status(s){$('status').textContent=s}function render(){rows.forEach((r,j)=>{r.classList.toggle('active',j===selected);r.querySelector('.score').textContent='';r.querySelector('button').disabled=busy||mode!=='single'});$('sentence').textContent=lines[selected];$('count').textContent=`${selected+1} / ${lines.length}`;for(const [id,m] of [['all','listen'],['single','single'],['full','full']]){$(id).setAttribute('aria-pressed',String(mode===m));$(id).classList.toggle('chosen',mode===m)}$('record').hidden=mode==='listen';$('listen').hidden=mode==='listen';$('reset').hidden=mode==='listen';for(const id of ['listen','record','reset','accent','speed'])$(id).disabled=busy;$('end').disabled=!busy;const done=!busy&&(mode==='single'?results[selected]!==null:mode==='full'&&results.every(x=>x!==null));$('finalResults').hidden=!done;$('feedback').replaceChildren();if(done){const indices=mode==='single'?[selected]:lines.map((_,i)=>i);for(const j of indices){const r=results[j],p=document.createElement('p');p.textContent=`${j+1}. ${lines[j]} — ${r.score}%`;p.className=r.score>=80?'good':r.score>=50?'warn':'bad';$('feedback').append(p);const q=document.createElement('p');q.textContent='Recognised | النص المتعرف عليه: '+r.actual;$('feedback').append(q);for(const e of r.edits){if(e.kind==='match')continue;const t=document.createElement('span');t.className='bad';t.textContent=e.kind==='missing'?'[missing: '+e.expected+'] ':e.kind==='extra'?'[extra: '+e.actual+'] ':'['+e.expected+' → '+e.actual+'] ';$('feedback').append(t)}}$('overall').textContent=Math.round(indices.reduce((sum,j)=>sum+results[j].score,0)/indices.length)+'%'}}
const rows=lines.map((line,j)=>{const r=document.createElement('div');r.className='dialogue-line';const b=document.createElement('button');b.textContent=`${j+1} · Speaker ${j%2?'B':'A'} | اختر`;b.onclick=()=>{selected=j;render()};const t=document.createElement('div');t.textContent=line;const s=document.createElement('strong');s.className='score';r.append(b,s,t);$('liveDialogue').append(r);return r});
function voices(){return window.speechSynthesis?speechSynthesis.getVoices().filter(v=>v.lang.replace('_','-').toLowerCase()===$('accent').value.toLowerCase()&&!/child|kid|junior|baby/i.test(v.name)):[]}
const liveGenders={'01-01':['male','female'],'01-02':['male','female'],'01-03':['male','female'],'01-04':['female','female'],'01-05':['male','female'],'01-06':['male','female'],'01-07':['male','female'],'01-08':['male','female']};
const liveGender=(liveGenders[liveNo]||['male','female']);
function voiceGender(v){if(/female|samantha|susan|hazel|victoria|zira|serena|kate|emily|karen|moira|tessa|fiona|veena|allison|ava|lucy|mia/i.test(v.name))return 'female';if(/\bmale\b|daniel|alex|fred|tom|david|george|oliver|aaron|james|john|michael|robert|william|richard|thomas|charles|arthur/i.test(v.name))return 'male';return '';}
function populate(){const vs=voices();const used=[];for(const [i,id] of ['voiceA','voiceB'].entries()){const el=$(id),old=el.value;el.replaceChildren();vs.forEach(v=>{const o=document.createElement('option');o.value=v.voiceURI;o.textContent=v.name;el.append(o)});if(vs.some(v=>v.voiceURI===old)){el.value=old;used.push(old);continue;}const pick=vs.find(v=>!used.includes(v.voiceURI)&&voiceGender(v)===liveGender[i])||vs.find(v=>!used.includes(v.voiceURI));if(pick){el.value=pick.voiceURI;used.push(pick.voiceURI);}else if(vs.length)el.selectedIndex=Math.min(i,vs.length-1)}$('voiceNote').textContent=vs.length<2?'Fewer than two matching voices available; install/select adult voices in your device. No random fallback.':'Choose two adult voices; assignments stay fixed throughout playback. Adult age is not guaranteed by browser metadata.'}
if(window.speechSynthesis){speechSynthesis.onvoiceschanged=populate;populate()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);$('accent').onchange=populate;
function stop(){pauseLiveVideo();token++;if(window.speechSynthesis)speechSynthesis.cancel();if(recognition){try{recognition.abort()}catch{}recognition=null}busy=false;render()}
function speak(seq){if(!window.speechSynthesis)return status('Speech playback unavailable');const vs=voices(),chosen=['voiceA','voiceB'].map(id=>vs.find(v=>v.voiceURI===$(id).value));stop();const t=token;busy=true;render();if(chosen.some(v=>!v)){playLiveVideo();return status('No matching voice available. Choose another accent or install voices.');}function step(k){if(t!==token)return;if(k===seq.length){pauseLiveVideo();busy=false;render();return status('Playback complete | انتهى الاستماع')}selected=seq[k];render();const u=new SpeechSynthesisUtterance(lines[selected]);u.voice=chosen[selected%2];u.lang=$('accent').value;u.rate=Number($('speed').value);u.onstart=()=>{if(t!==token)return;setLiveSpeaker(selected%2?'right':'left');playLiveVideo();};u.onend=()=>{pauseLiveVideo();step(k+1);};u.onerror=e=>{if(t===token){pauseLiveVideo();busy=false;render();status(e.error)}};status('Listening | استمع');speechSynthesis.speak(u)}step(0)}
function choose(m){stop();mode=m;results=lines.map(()=>null);selected=0;render();status(m==='single'?'Select a sentence | اختر جملة':m==='full'?'Speak each highlighted sentence | تحدث بالجملة المحددة':'Listening mode | الاستماع')}
$('listen').onclick=()=>speak(mode==='full'?lines.map((_,j)=>j):[selected]);$('all').onclick=()=>{choose('listen');speak(lines.map((_,j)=>j))};$('end').onclick=stop;$('single').onclick=()=>choose('single');$('full').onclick=()=>choose('full');$('reset').onclick=()=>{stop();if(mode==='single')results[selected]=null;else{results=lines.map(()=>null);selected=0}render();status('Scores reset | تمت إعادة التقييم')};
async function checkSpeech() {
  if (busy || mode === 'listen') return;
  const attempt = ++token;
  busy = true;
  render();
  status('Starting the microphone… | جارٍ تشغيل الميكروفون…');
  const Recognition = await speechReady;
  if (attempt !== token) return;
  if (!Recognition) {
    busy = false;
    render();
    status('Speech recognition unavailable. Try Chrome or Edge.');
    return;
  }
  const full = mode === 'full';
  let index = full ? results.findIndex(result => result === null) : selected;
  if (index < 0) {
    busy = false;
    render();
    return;
  }
  selected = index;
  results[index] = null;
  let consumed = 0;
  let complete = false;
  let failed = false;
  try {
    const recogniser = new Recognition();
    recognition = recogniser;
    recogniser.lang = $('accent').value;
    recogniser.continuous = full;
    recogniser.interimResults = false;
    recogniser.onlocalstart = () => status('Loading speech recognition on this device… | جارٍ تحميل التعرّف على الكلام على هذا الجهاز…');
    recogniser.onstart = () => status('Speak the highlighted sentence, then pause | تحدث بالجملة المحددة ثم توقف قليلاً');
    recogniser.onresult = event => {
      if (recognition !== recogniser || complete || failed) return;
      for (let position = Math.max(consumed, event.resultIndex); position < event.results.length; position++) {
        const segment = event.results[position];
        if (!segment.isFinal) break;
        consumed = position + 1;
        const result = assess(lines[index], segment[0]?.transcript ?? '');
        if (!result) {
          status('No recognised words. Try again. | أعد المحاولة');
          continue;
        }
        results[index] = result;
        index = full ? results.findIndex(item => item === null) : -1;
        if (index < 0) {
          complete = true;
          try { recogniser.stop(); } catch {}
          return;
        }
        selected = index;
        render();
        status('Next sentence. Speak, then pause. | الجملة التالية');
      }
    };
    recogniser.onerror = event => {
      if (recognition !== recogniser) return;
      failed = true;
      status('Recognition error (' + event.error + '). Try again. | أعد المحاولة');
    };
    recogniser.onend = () => {
      if (recognition !== recogniser) return;
      recognition = null;
      busy = false;
      render();
      if (complete) status(full ? 'Full dialogue assessed | اكتمل تقييم الحوار' : 'Assessment complete | تم التقييم');
      else if (!failed) status('Microphone session ended. Press Speech check to resume. | اضغط لاختبار النطق للمتابعة');
    };
    render();
    recogniser.start();
  } catch (error) {
    recognition = null;
    busy = false;
    render();
    status(error.message);
  }
}
$('record').onclick=()=>{if(mode==='full'&&results.every(x=>x!==null)){results=lines.map(()=>null);selected=0}checkSpeech()};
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
  var KX_KIND = "root";   /* "root" | "expanded" */
  var KX_TRANSLIT = {"01-01": ["هاي، آيم سامي؛ آيف جاست موفد إن أبستيرز.", "وِلْكَم تو ذا بِلدينج؛ آيم ناديا.", "إتس نايس تو ميت يو؛ هاف يو بِين ليفينج هير لونج؟", "فور أباوت ثري ييرز ناو. دو لِت مي نو إف يو نيد أ هاند وِذ إنيثينج.", "ذاتس رِيلي كايند أوف يو — آيم ستِل جِتينج سِتِلد إن، تو بي أونِست.", "ويف أوول بِين ذير. بوب راوند فور أ كوفي سامتايم أند آيل فِل يو إن."], "01-02": ["إكسكيوز مي، وِتش بلاتفورم إز ذا ترين تو ذا سيتي سِنتر؟", "بلاتفورم تو، باي ذا كافيه. دو يو مين ذا فاست ترين أور ذا سلو وَن؟", "ذا فاست وَن، بليز. كود يو ساي ذات أجِين أ لِتَل مور سلولي؟", "أوف كورس. بلاتفورم تو، نِكست تو ذا كافيه. إت ليفز إن فايف مِنِتس.", "بِرفِكت، ثانكس — آيل هِد ستريت أوفر ذير.", "يور وِلْكَم. دو مايند ذا جاب وِن يو بورد."], "01-03": ["إكسكيوز مي، كود يو هولد ذا دور فور أ مومِنت؟", "شور ثينج؛ وود يو لايك أ هاند وِذ ذات بوكس؟", "يِس، بليز — إتس أ لوت هِفيَر ذان آي إكسبِكتِد.", "لِتس بوب إت داون هير، وير إت وونت بلوك ذا دورواي.", "ذير وي جو — آيل هولد ذا دور وايل يو جِت أ بروبَر جريب.", "ثانكس أ مِليَن — آي رِيلي أبريشيايت يو لِندينج أ هاند."], "01-04": ["واي دونت يو كَم أوفر فور لَنش آن ساتِردي؟", "آيد لَف تو؛ وات تايم ووركس فور يو؟", "أراوند وَن، بَت لِت مي دَبَل تشِك ماي دايَري فيرست.", "ذات ووركس فور مي — جاست دروب مي أ مِسِج وَنس يور شور.", "وِل دو — أند آيل برينج دِزيرت إف يور أب فور إت.", "ساوندز لَفلي! لِتس بلاي إت باي إير آفتر لَنش أند سي هاو وي فيل."], "01-05": ["كود يو جراب سَم مِلك آن يور واي هوم؟", "أوف كورس؛ دو وي نيد إنيثينج إلس؟", "جاست برِد — أند آيل جِت دِنر جوينج وايل يور آوت.", "جريت — آيل دو ذا واشينج أب آفترووردز، سو يو كان بوت يور فيت أب.", "باي ذا واي، آيم رَنينج أ فيو إرَندز تومورو — إنيثينج يو نيد؟", "كود يو بِك أب سَم كوفي؟ ويف رَن آوت، آيم أفرايد."], "01-06": ["آيم سوري آي دِدنت برينج يور بوك؛ إت سلِبت ماي مايند.", "ذاتس أوول رايت؛ آي دونت نيد إت أنتِل فرايدي.", "ثانكس فور أندرستاندينج — آيل دروب إت راوند تومورو.", "كود يو جِف مي أ هِدز أب بِفور يو سِت أوف؟", "أوف كورس — أند آيل مايك إت أب تو يو وِذ كوفي آن فرايدي.", "نو نيد أت أوول — بَت كوفي ساوندز لَفلي، سو آي وونت ساي نو!"], "01-07": ["آيم تورن بِتوين ذا إيرلي فِلم أند دِنر أت إيت.", "إت كَمز داون تو هاو مَتش تايم وي وانت أت ذا رِستورَنت.", "لِتس هاف دِنر فيرست — وي كان كاتش ذا فِلم أنَذَر داي.", "ذات ساوندز سِنسِبَل — آيل بوك أَس أ تايبَل فور إيت.", "شال وي إيم فور هاف سِفَن، جاست إن كيس ذا ترافِك إز باد؟", "جود ثينكينج — آيل لِت يو نو وَنس ذا بوكينج إز سورتِد."], "01-08": ["فانسي أ كَبا ذِس آرفو؟", "ساوندز جود، ميت؛ آي كود دو وِذ أ بريك.", "يو فِنِشت ذات لونج كورس، دِدنت يو؟ جود آن يو!", "تشيرز — آيم رِيلي جلاد آي ستَك وِذ إت تو ذا إند.", "فانسي كاتشينج أب أجِين ذِس آرفو، أور آر يو فلات آوت؟", "آيم فري أز أ بيرد ذِس آرفو — سيم تايم تومورو، ميت؟"]};
  var KX_MCQ = {"01-01": {"q1": {"q": "You meet a colleague you haven’t seen for months and want to catch up. What do you say?", "qAr": "تقابل زميلًا لم تره منذ أشهر وتريد معرفة أخباره؛ ماذا تقول؟", "opts": ["What have you been up to?", "Could you let me through?", "I’ll make it up to you."], "correct": 0}, "q3": {"q": "Sami says: “Hi, I’m Sami; I’ve just moved in upstairs.” What is the best reply?", "qAr": "يقول سامي: «مرحبًا، أنا سامي؛ انتقلت للتو إلى الشقة في الطابق العلوي.» ما أفضل رد؟", "opts": ["It was lovely talking to you.", "Welcome to the building; I’m Nadia.", "Could you say that again a little more slowly?"], "correct": 1}}, "01-02": {"q1": {"q": "You didn’t understand whether it’s the fast train or the slow one. Choose the best question.", "qAr": "لم تفهم هل القطار السريع أم البطيء؛ اختر السؤال الأنسب", "opts": ["Do you mean the fast train or the slow one?", "Good on you, mate.", "It slipped my mind."], "correct": 0}, "q3": {"q": "The staff member says: “Do you mean the fast train or the slow one?” What is the best reply?", "qAr": "تقول الموظفة: «هل تقصد القطار السريع أم البطيء؟» ما أفضل رد؟", "opts": ["Good on you, mate.", "The fast one, please.", "It slipped my mind."], "correct": 1}}, "01-03": {"q1": {"q": "You want to get past someone in a narrow corridor. Which sentence fits best?", "qAr": "تريد المرور في ممر ضيق؛ أي جملة أنسب؟", "opts": ["Could you spare me the embarrassment?", "Excuse me, could I get past, please?", "Let’s call it a day."], "correct": 1}, "q3": {"q": "You want to get past someone in a narrow corridor. What do you say?", "qAr": "تريد المرور بجانب شخص في ممر ضيق؛ ماذا تقول؟", "opts": ["Could you spare me the embarrassment?", "Let’s call it a day.", "Excuse me, could I get past, please?"], "correct": 2}}, "01-04": {"q1": {"q": "You want to accept an invitation and confirm the time suits you. What do you say?", "qAr": "تريد قبول دعوة مع التأكيد أن الموعد مناسب؛ ماذا تقول؟", "opts": ["That works for me.", "That’s beside the point.", "I owe you an apology."], "correct": 0}, "q3": {"q": "Your friend invites you for lunch on Saturday and the time suits you. What do you say?", "qAr": "يدعوك صديق للغداء يوم السبت والوقت يناسبك؛ ماذا تقول؟", "opts": ["That’s beside the point.", "I owe you an apology.", "That works for me."], "correct": 2}}, "01-05": {"q1": {"q": "You are out and want to describe several short jobs, like buying bread and collecting a parcel. What do you say?", "qAr": "أنت خارج المنزل وتريد وصف عدة مهام قصيرة كشراء الخبز واستلام طرد؛ ماذا تقول؟", "opts": ["I’m running a few errands.", "I’m running out of patience.", "I’m on the same page."], "correct": 0}, "q3": {"q": "You are out and about doing short jobs like buying bread. How do you describe it?", "qAr": "أنت خارج المنزل وتقوم بمهام قصيرة كشراء الخبز؛ كيف تصف ذلك؟", "opts": ["I’m on the same page.", "I’m running a few errands.", "I’m running out of patience."], "correct": 1}}, "01-06": {"q1": {"q": "You forgot a call and want to apologise with a clear promise. What do you say?", "qAr": "نسيت موعد اتصال وتريد الاعتذار مع وعد واضح؛ ماذا تقول؟", "opts": ["I’m sorry; it slipped my mind. I’ll call you at six.", "You’re spot on.", "Count me in."], "correct": 0}, "q3": {"q": "You forgot a call and want to apologise with a clear promise. What do you say?", "qAr": "نسيت مكالمة وتريد الاعتذار مع وعد واضح؛ ماذا تقول؟", "opts": ["You’re spot on.", "I’m sorry; it slipped my mind. I’ll call you at six.", "Count me in."], "correct": 1}}, "01-07": {"q1": {"q": "You like two options and find it hard to choose. Which phrase fits?", "qAr": "لديك خياران يعجبانك وتجد صعوبة في الاختيار؛ أي عبارة مناسبة؟", "opts": ["I’m torn between the two.", "I’ll be right back.", "Say hello for me."], "correct": 0}, "q3": {"q": "You have two good options and find it hard to choose. What do you say?", "qAr": "لديك خياران جيدان وتجد صعوبة في الاختيار؛ ماذا تقول؟", "opts": ["I’ll be right back.", "I’m torn between the two.", "Say hello for me."], "correct": 1}}, "01-08": {"q1": {"q": "An Australian friend says he will visit you “this arvo”. What does he mean?", "qAr": "قال صديق أسترالي إنه سيزورك this arvo؛ متى يقصد؟", "opts": ["This morning.", "This afternoon.", "Next month."], "correct": 1}, "q3": {"q": "An Australian friend says he will visit you “this arvo”. When does he mean?", "qAr": "يقول صديق أسترالي إنه سيزورك «this arvo»؛ متى يقصد؟", "opts": ["This morning.", "Next month.", "This afternoon."], "correct": 2}}};
  var KX_MIO = {"01-01": {"en": "Introduce yourself to a new neighbour, then ask a friendly question.", "ar": "عرّف بنفسك لجار جديد، ثم اطرح سؤالًا ودودًا.", "phrasals": ["move in", "catch up (with)", "drop by", "look for", "pop round"]}, "01-02": {"en": "Ask someone to explain the last point in simpler words.", "ar": "اطلب من شخص توضيح آخر نقطة بكلمات أبسط.", "phrasals": ["say that again", "look into", "hear out", "get on", "run by"]}, "01-03": {"en": "Ask for a short favour and explain what you need.", "ar": "اطلب مساعدة قصيرة، مع توضيح ما تحتاج إليه.", "phrasals": ["hold the door", "lend a hand", "get past", "walk through", "turn down"]}, "01-04": {"en": "Suggest meeting up, giving the day and time, and leave room to change it.", "ar": "اقترح لقاءً مع ذكر اليوم والوقت، ثم اترك مجالًا للتعديل.", "phrasals": ["come over", "count in", "play by ear", "catch up", "drop a line"]}, "01-05": {"en": "Suggest sharing two household jobs between you and someone else.", "ar": "اقترح تقسيم عملين منزليين بينك وبين شخص آخر.", "phrasals": ["run errands", "drop off", "take turns", "pick up", "get started"]}, "01-06": {"en": "Apologise for being late, then say what you will do to put it right.", "ar": "اعتذر عن تأخير، ثم حدّد خطوة لتصحيحه.", "phrasals": ["make up to", "slip my mind", "have back", "lose track of", "drop round"]}, "01-07": {"en": "Compare two options and say what will help you decide.", "ar": "قارن بين خيارين واذكر العامل الذي سيساعدك على الحسم.", "phrasals": ["come down to", "narrow down", "bear in mind", "call it a day", "sleep on it"]}, "01-08": {"en": "Reply warmly to a small request using “No worries”, then add a sentence to explain.", "ar": "أجب بود على طلب بسيط باستعمال No worries، ثم أضف جملة توضيحية.", "phrasals": ["break the ice", "stick with", "slow down", "do with", "flat out"]}};
  var KX_FIX_TIPS = {"haven't": "haven’t — say HAV-unt (the “t” is soft, don’t say “have not”).", "ages": "ages — say AY-jiz (long “a”, soft “g”).", "enjoying": "enjoying — stress the second part: en-JOY-ing.", "definitely": "definitely — say DEF-in-it-lee (the “t” is light).", "message": "message — say MESS-ij (the “a” is a short “i”).", "going": "going — say GO-ing (the “g” at the end is soft).", "through": "through — say THROO (the “gh” is silent).", "though": "though — say THOH (the “gh” is silent).", "thought": "thought — say THAWT (the “gh” is silent).", "enough": "enough — say in-NUFF (the “gh” sounds like “f”).", "schedule": "schedule — say SHED-yool (British) or SKED-yool (American).", "comfortable": "comfortable — say KUMF-tuh-bul (only 3 beats, not “com-for-ta-ble”).", "upstairs": "upstairs — say up-STAIRZ (stress the second part).", "building": "building — say BIL-ding (the “u” is a short “i”).", "settled": "settled — say SET-uld (the double “t” is one soft sound).", "honest": "honest — say ON-ist (the “h” is silent).", "sometime": "sometime — say SUM-time (stress the first part).", "welcome": "welcome — say WEL-kum (stress the first part).", "errands": "errands — say ERR-undz (the “a” is a short “u”).", "tomorrow": "tomorrow — say tuh-MORR-oh (stress the middle).", "afternoon": "afternoon — say af-ter-NOON (stress the last part).", "because": "because — say bi-KOZ (the “au” sounds like “o”)."};
  var KX_HIGHLIGHT = true;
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
  if (KX_HIGHLIGHT) css += "\n" + ".dialogue-line.active{background:#ffd34d;border-color:#c79242;border-left-color:#b97f1f;box-shadow:0 0 0 2px #c79242,0 0 18px 4px rgba(247,183,49,.55);}";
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
