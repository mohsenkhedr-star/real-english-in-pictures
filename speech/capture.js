const FRAME_SAMPLES = 2048;

class MicrophoneCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Float32Array(FRAME_SAMPLES);
    this.length = 0;
  }

  process(inputs) {
    const samples = inputs[0]?.[0];
    if (!samples) return true;

    // Deliver short batches to the recognizer. The worklet output remains silent.
    for (let start = 0; start < samples.length;) {
      const end = Math.min(samples.length, start + FRAME_SAMPLES - this.length);
      this.frame.set(samples.subarray(start, end), this.length);
      this.length += end - start;
      start = end;
      if (this.length === FRAME_SAMPLES) {
        this.port.postMessage(this.frame, [this.frame.buffer]);
        this.frame = new Float32Array(FRAME_SAMPLES);
        this.length = 0;
      }
    }

    return true;
  }
}

registerProcessor('kalima-microphone', MicrophoneCapture);
