import React, { useState, useCallback } from 'react';
import HandTracker from './components/HandTracker';
import GenerativeCanvas from './components/GenerativeCanvas';
import { generatePatternFromPrompt } from './services/geminiService';
import { DetectionResult, PatternConfig } from './types';
import { Sparkles, Wand2, Loader2, Info } from 'lucide-react';

// Default "Dr. Strange" Style
const DEFAULT_CONFIG: PatternConfig = {
  name: "Eldritch Sparks",
  colors: ["#FFA500", "#FF4500", "#FFD700"],
  particleType: "rune",
  decaySpeed: 0.02,
  rotationSpeed: 0.02,
  emissionRate: 2,
  glowIntensity: 20
};

const App: React.FC = () => {
  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null);
  const [config, setConfig] = useState<PatternConfig>(DEFAULT_CONFIG);
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(true);

  const handleLandmarks = useCallback((result: DetectionResult | null) => {
    setDetectionResult(result);
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    try {
      const newConfig = await generatePatternFromPrompt(prompt);
      setConfig(newConfig);
      setIsMenuOpen(false); // Auto close on success to show off effect
    } catch (error) {
      console.error("Failed to generate pattern", error);
      alert("The mystical energies are turbulent (API Error). Try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden text-white font-sans selection:bg-orange-500/30">
      
      {/* Background Layer: Hand Tracker (Webcam) - Now Visible */}
      <HandTracker onLandmarksDetected={handleLandmarks} />

      {/* Cinematic Vignette Overlay */}
      <div className="absolute inset-0 z-1 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_50%,rgba(0,0,0,0.6)_100%)]" />

      {/* Foreground Layer: Generative Canvas */}
      <GenerativeCanvas detectionResult={detectionResult} config={config} />

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full p-6 z-50 pointer-events-none flex justify-between items-start">
        <div>
            <h1 className="text-3xl font-bold tracking-tighter bg-gradient-to-r from-orange-400 to-amber-200 bg-clip-text text-transparent flex items-center gap-2 drop-shadow-[0_0_10px_rgba(255,165,0,0.5)]">
            <Sparkles className="w-8 h-8 text-orange-400" />
            Sorcerer's Hand
            </h1>
            <p className="text-orange-200/60 text-sm max-w-md mt-2">
            Raise your hands. Use your index finger to draw. Open palm to summon shields.
            </p>
        </div>
        
        <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="pointer-events-auto bg-neutral-900/80 backdrop-blur border border-neutral-700 p-3 rounded-full hover:bg-neutral-800 transition-all hover:border-orange-500 group"
        >
            <Wand2 className="w-6 h-6 text-neutral-400 group-hover:text-orange-400" />
        </button>
      </div>

      {/* Control Panel */}
      {isMenuOpen && (
        <div className="absolute top-24 right-6 w-80 bg-neutral-900/90 backdrop-blur-md border border-neutral-800 rounded-2xl p-6 shadow-2xl z-50 pointer-events-auto animate-in slide-in-from-right-10 fade-in duration-300">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-400 uppercase tracking-wider mb-2">
                Conjure New Magic
              </label>
              <form onSubmit={handleGenerate} className="relative">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., 'Ice blizzard', 'Toxic green sludge', 'Pink hearts'"
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-neutral-200 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all placeholder:text-neutral-600"
                />
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="absolute right-2 top-2 p-1.5 bg-neutral-800 rounded-lg hover:bg-orange-600 text-neutral-400 hover:text-white transition-colors disabled:opacity-50"
                >
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                </button>
              </form>
            </div>

            <div className="space-y-3 pt-4 border-t border-neutral-800">
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">Active Spell</span>
                <span className="font-medium text-orange-300">{config.name}</span>
              </div>
              <div className="flex gap-2">
                {config.colors.map((c, i) => (
                  <div 
                    key={i} 
                    className="w-6 h-6 rounded-full shadow-inner border border-white/10" 
                    style={{ backgroundColor: c, boxShadow: `0 0 10px ${c}` }}
                  />
                ))}
              </div>
            </div>
            
            <div className="bg-neutral-950/50 rounded-lg p-3 text-xs text-neutral-500 flex gap-2 items-start border border-neutral-800">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                    Powered by <strong>Gemini 2.5 Flash</strong>. Describe any visual style, and the AI will reconfigure the particle physics engine instantly.
                </p>
            </div>
          </div>
        </div>
      )}

      {/* Loading overlay for MediaPipe */}
      {!detectionResult && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-neutral-900/50 backdrop-blur px-6 py-2 rounded-full border border-neutral-800 flex items-center gap-3 text-neutral-400 text-sm z-40">
            <Loader2 className="w-4 h-4 animate-spin" />
            Initializing Vision Matrix...
        </div>
      )}

    </div>
  );
};

export default App;