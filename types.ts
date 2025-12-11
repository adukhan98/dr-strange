export interface PatternConfig {
  name: string;
  colors: string[];
  particleType: 'spark' | 'rune' | 'orb' | 'shard';
  decaySpeed: number;
  rotationSpeed: number;
  emissionRate: number;
  glowIntensity: number;
}

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export type HandLandmarks = HandLandmark[];

export interface DetectionResult {
  landmarks: HandLandmarks[];
  worldLandmarks: HandLandmarks[];
}
