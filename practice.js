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
function setLiveSpeaker(side){liveSide=side;liveVideo.style.width='200%';liveVideo.style.transform=side==='right'?'translateX(-50%)':'translateX(0)';}
function playLiveVideo(){if(!liveVideo.src)return;const seg=liveSegments[liveNo]||[0,5];const from=seg[liveSide==='right'?1:0];liveVideo.loop=from<5;try{liveVideo.currentTime=from;}catch(e){}liveVideo.play().catch(()=>{});}
function pauseLiveVideo(){liveVideo.pause();liveVideo.style.width='100%';liveVideo.style.transform='translateX(0)';}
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
