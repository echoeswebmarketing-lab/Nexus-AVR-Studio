import 'react';

export interface AudioAnalysisData {
  frequencyData: Uint8Array;
  timeDomainData: Uint8Array;
  energy: {
    bass: number;
    lowMid: number;
    mid: number;
    high: number;
    total: number;
  };
  peak: boolean;
}

export enum FrequencyBand {
  Bass = 'bass',
  LowMid = 'lowMid',
  Mid = 'mid',
  High = 'high'
}

export enum VisualParam {
  Scale = 'scale',
  Opacity = 'opacity',
  Speed = 'speed',
  Distortion = 'distortion',
  ColorShift = 'colorShift'
}

export interface ModulationRoute {
  id: string;
  band: FrequencyBand;
  param: VisualParam;
  sensitivity: number;
  smoothing: number;
}

export interface ParticleConfig {
  count: number;
  baseColor: string;
  secondaryColor: string;
  size: number;
  speed: number;
  spread: number;
  direction: 'up' | 'down' | 'random';
}

export type BackgroundType = 'color' | 'image' | 'video';
export type VisualMode = 'particles' | 'warp';

export interface EQSettings {
  bass: number;
  mid: number;
  high: number;
}

export interface TriggerState {
  shock: number; // 0-1
  strobe: number; // 0-1
  chaos: number; // 0-1
  zoom: number; // 0-1
  freeze: boolean;
}

export interface AppState {
  audioFile: File | null;
  audioUrl: string | null;
  backgroundType: BackgroundType;
  backgroundSource: string;
  backgroundFile: File | null;
  warpImage: string | null;
  visualMode: VisualMode;
  routes: ModulationRoute[];
  particleConfig: ParticleConfig;
  eq: EQSettings;
  triggers: TriggerState;
}
