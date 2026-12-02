/* Zikirmatik ses karesi işlemcisi: mikrofondan gelen sesi 20 ms'lik
   parçalar hâlinde ana iş parçacığına gönderir. Zamanlayıcıya bağlı
   olmadığı için hiçbir ses parçası atlanmaz ya da iki kez işlenmez. */
class ZikirmatikFrames extends AudioWorkletProcessor {
  constructor() {
    super();
    this.hop = Math.round(sampleRate * 0.02);
    this.buffer = new Float32Array(this.hop);
    this.filled = 0;
  }

  process(inputs) {
    const input = inputs[0] && inputs[0][0];
    if (input) {
      let offset = 0;
      while (offset < input.length) {
        const take = Math.min(this.hop - this.filled, input.length - offset);
        this.buffer.set(input.subarray(offset, offset + take), this.filled);
        this.filled += take;
        offset += take;
        if (this.filled === this.hop) {
          this.port.postMessage(this.buffer.slice(0));
          this.filled = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor('zikirmatik-frames', ZikirmatikFrames);
