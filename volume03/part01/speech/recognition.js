import { openLocalRecognition } from './local.js';

const BrowserRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const canCaptureLocally = !!(navigator.mediaDevices?.getUserMedia && window.AudioContext && window.AudioWorkletNode);
const retryLocally = new Set(['audio-capture', 'language-not-supported', 'network', 'service-not-allowed']);
let nativeRelease;
let preferLocal = false;

export class Recognition {
  #active = false;
  #native;
  #stopLocal;
  #timer;
  #results = [];

  start() {
    if (this.#active) throw new DOMException('Speech recognition has started.', 'InvalidStateError');
    this.#active = true;
    this.#results = [];
    const begin = () => {
      if (!this.#active) return;
      if (canCaptureLocally && (preferLocal || !BrowserRecognition)) this.#startLocal();
      else if (BrowserRecognition) this.#startNative();
      else this.#finish('unsupported');
    };
    if (nativeRelease) nativeRelease.then(begin);
    else begin();
  }

  stop() {
    this.#finish();
  }

  abort() {
    this.#finish();
  }

  #startNative() {
    try {
      const native = new BrowserRecognition();
      this.#native = native;
      native.lang = this.lang;
      native.continuous = this.continuous;
      native.interimResults = false;
      native.maxAlternatives = 1;
      let consumed = 0;
      native.onstart = () => this.onstart?.();
      native.onaudiostart = () => clearTimeout(this.#timer);
      native.onresult = event => {
        clearTimeout(this.#timer);
        for (let position = Math.max(consumed, event.resultIndex); position < event.results.length; position++) {
          const segment = event.results[position];
          if (!segment.isFinal || this.#native !== native) break;
          consumed = position + 1;
          this.#publish(segment);
        }
      };
      native.onerror = event => this.#nativeFailed(event.error);
      native.onend = () => {
        this.#native = undefined;
        this.#finish();
      };
      this.#timer = setTimeout(() => this.#nativeFailed('network'), 8000);
      native.start();
    } catch (error) {
      this.#nativeFailed(error.name === 'NotAllowedError' ? 'not-allowed' : 'service-not-allowed');
    }
  }

  #nativeFailed(reason) {
    if (canCaptureLocally && retryLocally.has(reason)) {
      const released = this.#releaseNative();
      if (released) released.then(() => this.#startLocal());
      else this.#startLocal();
    } else {
      this.#finish(reason);
    }
  }

  #releaseNative() {
    clearTimeout(this.#timer);
    const native = this.#native;
    if (!native) return;
    this.#native = undefined;
    native.onstart = native.onaudiostart = native.onerror = native.onresult = null;
    const release = new Promise(resolve => {
      const deadline = setTimeout(resolve, 1200);
      native.onend = () => {
        clearTimeout(deadline);
        resolve();
      };
      try { native.abort(); }
      catch {
        clearTimeout(deadline);
        resolve();
      }
    });
    nativeRelease = release;
    release.then(() => {
      if (nativeRelease === release) nativeRelease = undefined;
    });
    return release;
  }

  #startLocal() {
    if (!this.#active) return;
    this.onlocalstart?.();
    const waitForSpeech = () => {
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => this.#finish('no-speech'), 25000);
    };
    this.#stopLocal = openLocalRecognition({
      start: () => {
        if (!this.#active) return;
        preferLocal = true;
        waitForSpeech();
        this.onstart?.();
      },
      result: transcript => {
        if (!this.#active || !transcript.trim()) return;
        waitForSpeech();
        const segment = [{ transcript }];
        segment.isFinal = true;
        this.#publish(segment);
      },
      error: reason => this.#finish(reason),
    });
  }

  #publish(segment) {
    if (!this.#active) return;
    const resultIndex = this.#results.length;
    this.#results.push(segment);
    this.onresult?.({ resultIndex, results: this.#results });
  }

  #finish(reason) {
    if (!this.#active) return;
    this.#active = false;
    this.#releaseNative();
    this.#stopLocal?.();
    this.#stopLocal = undefined;
    if (reason) this.onerror?.({ error: reason });
    this.onend?.();
  }
}
