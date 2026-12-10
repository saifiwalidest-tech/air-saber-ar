import React from 'react';
import { Camera, Hand, ShieldCheck, Sparkles, Volume2, Zap } from 'lucide-react';

interface LandingOverlayProps {
  onStartExperience: () => void;
  onStartDemo: () => void;
  isLoading: boolean;
}

export const LandingOverlay: React.FC<LandingOverlayProps> = ({
  onStartExperience,
  onStartDemo,
  isLoading,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#03050a]/90 backdrop-blur-xl overflow-y-auto">
      {/* Ambient sci-fi background glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 w-96 h-96 rounded-full bg-cyan-500/15 blur-[120px]" />
        <div className="absolute -bottom-32 right-1/4 w-96 h-96 rounded-full bg-purple-600/20 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-2xl w-full glass-panel rounded-3xl p-6 sm:p-10 text-center border border-cyan-400/30">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-semibold tracking-widest uppercase mb-5">
          <Sparkles className="w-3.5 h-3.5" />
          Augmented Reality Light Painting
        </div>

        <h1 className="font-display text-4xl sm:text-6xl font-black tracking-wider text-white neon-text-blue mb-3">
          AIR SABER AR
        </h1>
        <p className="text-base sm:text-lg text-cyan-200/80 font-medium mb-7">
          Draw Light in the Air — Real-Time AI Hand Tracking &amp; 3D Lightsaber VFX
        </p>

        {/* Primary CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
          <button
            onClick={onStartExperience}
            disabled={isLoading}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl font-display font-bold text-base tracking-wider text-white bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 shadow-neon animate-pulse-glow transition-all flex items-center justify-center gap-3 disabled:opacity-60"
          >
            <Camera className="w-5 h-5" />
            {isLoading ? 'INITIALIZING AR...' : 'START EXPERIENCE'}
          </button>

          <button
            onClick={onStartDemo}
            disabled={isLoading}
            className="w-full sm:w-auto px-6 py-4 rounded-2xl font-semibold text-sm text-cyan-200 glass-button flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4 text-purple-400" />
            Demo Mode (Mouse / Touch)
          </button>
        </div>

        {/* Gesture Quick Guide */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left mb-6">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-cyan-300 font-semibold text-xs mb-1 flex items-center gap-1.5">
              <Hand className="w-3.5 h-3.5" /> Index Up
            </div>
            <p className="text-[11px] text-slate-300">Ignite saber &amp; draw light trails</p>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-purple-300 font-semibold text-xs mb-1">Pinch</div>
            <p className="text-[11px] text-slate-300">Pause or resume drawing</p>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-pink-300 font-semibold text-xs mb-1">Closed Fist</div>
            <p className="text-[11px] text-slate-300">Deactivate &amp; hide saber</p>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-emerald-300 font-semibold text-xs mb-1">Open Palm</div>
            <p className="text-[11px] text-slate-300">Clear light canvas</p>
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-slate-400 border-t border-white/10 pt-4">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4" />
            100% Local Browser Processing
          </div>
          <span className="hidden sm:inline text-slate-600">•</span>
          <span>Camera video never leaves your device</span>
          <span className="hidden sm:inline text-slate-600">•</span>
          <span className="flex items-center gap-1">
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> Interactive Web Audio
          </span>
        </div>
      </div>
    </div>
  );
};
