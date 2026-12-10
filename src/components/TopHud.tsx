import React from 'react';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TrackingStatus } from '../hooks/useSaberApp';

interface TopHudProps {
  cameraActive: boolean;
  demoMode: boolean;
  soundEnabled: boolean;
  isRecording: boolean;
  tracking: TrackingStatus;
  onToggleCamera: () => void;
  onSwitchCamera: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  cameraActive,
  demoMode,
  soundEnabled,
  isRecording,
  tracking,
  onToggleCamera,
  onSwitchCamera,
  onToggleSound,
  onOpenSettings,
}) => {
  return (
    <header className="fixed top-0 inset-x-0 z-30 p-3 sm:p-4 flex items-center justify-between gap-2 pointer-events-none">
      {/* Left: Brand & Live Telemetry */}
      <div className="pointer-events-auto flex items-center gap-2.5 glass-panel px-3.5 py-2 rounded-2xl">
        <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#00d4ff]" />
        <div>
          <div className="font-display font-bold text-xs sm:text-sm tracking-wider text-white">
            AIR SABER AR
          </div>
          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-slate-300">
            {demoMode ? (
              <span className="text-purple-300 font-medium">DEMO MODE</span>
            ) : (
              <span
                className={
                  tracking.handDetected ? 'text-emerald-400 font-medium' : 'text-amber-300'
                }
              >
                {tracking.handDetected
                  ? `${tracking.handedness} Hand • ${tracking.gesture.replace('_', ' ')}`
                  : tracking.modelReady
                  ? 'Show Hand to Camera'
                  : 'Loading AI...'}
              </span>
            )}
            <span className="text-slate-500">•</span>
            <span>{tracking.fps} FPS</span>
          </div>
        </div>

        {isRecording && (
          <div className="ml-2 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/50 text-red-300 text-[10px] font-bold animate-pulse">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            REC
          </div>
        )}
      </div>

      {/* Right: Camera, Switch, Audio, Settings */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          onClick={onToggleCamera}
          title={cameraActive ? 'Turn Off Camera' : 'Turn On Camera'}
          className={`glass-button p-2.5 rounded-xl flex items-center gap-1.5 text-xs font-medium ${
            cameraActive ? 'text-cyan-300' : 'text-slate-300'
          }`}
        >
          {cameraActive ? (
            <Camera className="w-4 h-4" />
          ) : (
            <CameraOff className="w-4 h-4" />
          )}
          <span className="hidden md:inline">
            {cameraActive ? 'Camera On' : 'Start Camera'}
          </span>
        </button>

        {cameraActive && (
          <button
            onClick={onSwitchCamera}
            title="Switch Front / Back Camera"
            className="glass-button p-2.5 rounded-xl text-cyan-200 flex items-center gap-1.5 text-xs font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden md:inline">Flip</span>
          </button>
        )}

        <button
          onClick={onToggleSound}
          title={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
          className="glass-button p-2.5 rounded-xl text-cyan-200"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
        </button>

        <button
          onClick={onOpenSettings}
          title="Settings & Gestures"
          className="glass-button p-2.5 rounded-xl text-purple-300"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
