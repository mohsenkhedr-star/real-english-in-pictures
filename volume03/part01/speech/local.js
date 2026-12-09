const SAMPLE_RATE = 16000;
const MODEL_TIMEOUT = 120000;
const CAPTURE_TIMEOUT = 45000;
const PROCESSOR = 'kalima-microphone';

let modelPromise;
let vendorAttempt = 0;

function loadVendor() {
  if (globalThis.Vosk?.Model) return Promise.resolve(globalThis.Vosk);
  const url = new URL('./vosk.js', import.meta.url);
  // A failed module fetch is cached by the browser for this document.
  if (vendorAttempt > 0) url.searchParams.set('retry', String(vendorAttempt));
  vendorAttempt += 1;
  return import(url.href).then(() => {
    if (!globalThis.Vosk?.Model) throw new Error('Speech recognizer is unavailable.');
    return globalThis.Vosk;
  });
}

function loadModel() {
  return new Promise((resolve, reject) => {
    let model;
    let settled = false;
    const timeout = setTimeout(() => finish(false), MODEL_TIMEOUT);

    function finish(ready) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      model?.removeEventListener('load', loaded);
      model?.removeEventListener('error', failed);
      if (ready) {
        resolve(model);
      } else {
        try { model?.terminate(); } catch {}
        reject(new Error('Speech model failed to load.'));
      }
    }

    function loaded(event) { finish(event.detail.result); }
    function failed() { finish(false); }

    loadVendor().then(vosk => {
      if (settled) return;
      model = new vosk.Model(new URL('./model.tar.gz', import.meta.url).href, -2);
      model.addEventListener('load', loaded);
      model.addEventListener('error', failed);
    }).catch(failed);
  });
}

function getModel() {
  if (!modelPromise) {
    modelPromise = loadModel().catch(error => {
      modelPromise = undefined;
      throw error;
    });
  }
  return modelPromise;
}

function captureReason(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') return 'not-allowed';
  return 'audio-capture';
}

export function openLocalRecognition({ start, result, error }) {
  let stopped = false;
  let timeout;
  let context;
  let stream;
  let input;
  let capture;
  let recognizer;

  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timeout);
    if (capture) {
      capture.port.onmessage = null;
      capture.onprocessorerror = null;
      capture.port.close();
      capture.disconnect();
    }
    input?.disconnect();
    stream?.getTracks().forEach(track => {
      track.removeEventListener('ended', captureEnded);
      track.stop();
    });
    try { recognizer?.remove(); } catch {}
    if (context && context.state !== 'closed') void context.close().catch(() => {});
  }

  function fail(reason) {
    if (stopped) return;
    stop();
    error(reason);
  }

  function captureEnded() { fail('audio-capture'); }

  async function initialize() {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContext || !globalThis.AudioWorkletNode || !navigator.mediaDevices?.getUserMedia) {
      await Promise.resolve();
      fail('service-not-allowed');
      return;
    }

    // Resume during the initiating click where possible. The graph stays silent until capture starts.
    let running;
    try {
      context = new AudioContext({ sampleRate: SAMPLE_RATE });
      running = context.resume().then(() => true, () => false);
    } catch {
      await Promise.resolve();
      fail('service-not-allowed');
      return;
    }

    let model;
    try { model = await getModel(); }
    catch { fail('local-unavailable'); return; }
    if (stopped) return;

    timeout = setTimeout(captureEnded, CAPTURE_TIMEOUT);
    try {
      const opened = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: { ideal: 1 }, echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      if (stopped) {
        opened.getTracks().forEach(track => track.stop());
        return;
      }
      stream = opened;
      const track = stream.getAudioTracks()[0];
      if (!track || track.readyState !== 'live') { captureEnded(); return; }
      track.addEventListener('ended', captureEnded);
    } catch (cause) {
      fail(captureReason(cause));
      return;
    }

    try {
      await context.audioWorklet.addModule(new URL('./capture.js', import.meta.url));
      if (stopped) return;
      if (!await running) { fail('service-not-allowed'); return; }
      if (stopped) return;

      recognizer = new model.KaldiRecognizer(context.sampleRate);
      recognizer.on('error', () => fail('service-not-allowed'));
      recognizer.on('result', message => {
        const text = message.result.text.trim();
        if (!stopped && text) result(text);
      });
      capture = new AudioWorkletNode(context, PROCESSOR, {
        channelCount: 1, channelCountMode: 'explicit', outputChannelCount: [1],
      });
      capture.onprocessorerror = captureEnded;
      capture.port.onmessage = ({ data }) => {
        if (stopped) return;
        try { recognizer.acceptWaveformFloat(data, context.sampleRate); }
        catch { fail('service-not-allowed'); }
      };
      input = context.createMediaStreamSource(stream);
      input.connect(capture);
      capture.connect(context.destination);
      clearTimeout(timeout);
      start();
    } catch {
      fail('service-not-allowed');
    }
  }

  void initialize();
  return stop;
}
