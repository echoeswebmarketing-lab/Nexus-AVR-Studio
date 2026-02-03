import { AudioAnalysisData } from '../types';

class AudioEngine {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private dataArray: Uint8Array | null = null;
  private timeArray: Uint8Array | null = null;
  private previousEnergy: number = 0;
  
  // Buffers for smoothing
  private bassBuffer: number[] = [];
  private midBuffer: number[] = [];
  private highBuffer: number[] = [];

  constructor() {
    // Singleton-ish pattern usage in React
  }

  public initialize(audioElement: HTMLAudioElement) {
    if (this.audioContext) return;

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.audioContext = new AudioContextClass();
    
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 2048; // High resolution for detail
    this.analyser.smoothingTimeConstant = 0.8;

    this.source = this.audioContext.createMediaElementSource(audioElement);
    this.source.connect(this.analyser);
    this.analyser.connect(this.audioContext.destination);

    const bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(bufferLength);
    this.timeArray = new Uint8Array(bufferLength);
  }

  public resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  public getAnalysis(): AudioAnalysisData {
    if (!this.analyser || !this.dataArray || !this.timeArray) {
      return {
        frequencyData: new Uint8Array(0),
        timeDomainData: new Uint8Array(0),
        energy: { bass: 0, lowMid: 0, mid: 0, high: 0, total: 0 },
        peak: false
      };
    }

    this.analyser.getByteFrequencyData(this.dataArray);
    this.analyser.getByteTimeDomainData(this.timeArray);

    // Calculate Bands (Approximate for 44.1kHz sample rate, FFT 2048)
    // 1 bin ~= 21.5 Hz
    const bass = this.getAverage(0, 10);      // ~0 - 215 Hz
    const lowMid = this.getAverage(10, 40);   // ~215 - 860 Hz
    const mid = this.getAverage(40, 150);     // ~860 - 3225 Hz
    const high = this.getAverage(150, 1023);  // ~3kHz+

    const total = (bass + lowMid + mid + high) / 4;

    // Transient / Peak Detection (Simple sudden energy rise)
    const peak = total > this.previousEnergy * 1.1 && total > 0.5;
    this.previousEnergy = total;

    return {
      frequencyData: this.dataArray,
      timeDomainData: this.timeArray,
      energy: {
        bass: bass / 255,
        lowMid: lowMid / 255,
        mid: mid / 255,
        high: high / 255,
        total: total / 255
      },
      peak
    };
  }

  private getAverage(startIndex: number, endIndex: number): number {
    if (!this.dataArray) return 0;
    let sum = 0;
    for (let i = startIndex; i < endIndex; i++) {
      sum += this.dataArray[i];
    }
    return sum / (endIndex - startIndex);
  }
}

export const audioEngine = new AudioEngine();
