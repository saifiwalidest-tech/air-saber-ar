import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { FloatingControlPanel } from './components/FloatingControlPanel';
import { LandingOverlay } from './components/LandingOverlay';
import { RecordingPreviewModal } from './components/RecordingPreviewModal';
import { SettingsModal } from './components/SettingsModal';
import { ShapeStudioModal } from './components/ShapeStudioModal';
import { TopHud } from './components/TopHud';
import { useSaberApp } from './hooks/useSaberApp';

export function App() {
  const {
    videoRef,
    canvasHostRef,
    phase,
    cameraActive,
    demoMode,
    facingMode,
    cameraError,
    supportsWebXR,
    selectedColor,
    setSelectedColor,
    selectedStyle,
    setSelectedStyle,
    isPaused,
    setIsPaused,
    persistTrails,
    setPersistTrails,
    smartShape,
    setSmartShape,
    gestureMap,
    setGestureMap,
    soundEnabled,
    setSoundEnabled,
    volume,
    setVolume,
    smoothingCutoff,
    setSmoothingCutoff,
    isRecording,
    recordedMedia,
    setRecordedMedia,
    toastMessage,
    tracking,
    startCamera,
    startDemoMode,
    switchCamera,
    toggleCamera,
    clearCanvas,
    stampShape,
    capturePhoto,
    toggleRecording,
    updateDemoPointer,
    downloadRecordedMedia,
    shareRecordedMedia,
  } = useSaberApp();

  const [shapesOpen, setShapesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handlePointerEvent = (
    e: React.PointerEvent<HTMLDivElement>,
    down: boolean
  ) => {
    if (!demoMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1);
    updateDemoPointer(nx, ny, down);
  };

  return (
    <div className="relative w-full h-full bg-[#03050a] overflow-hidden">
      {/* Fullscreen Live Camera Video Layer */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
          cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
        } ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
      />

      {/* Demo Mode Ambient Background when camera is off */}
      {!cameraActive && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#0b1733_0%,#03050a_75%)] pointer-events-none">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(rgba(0,212,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.12) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
        </div>
      )}

      {/* Transparent 3D Three.js Lightsaber & Light-Painting Overlay */}
      <div
        ref={canvasHostRef}
        onPointerDown={(e) => handlePointerEvent(e, true)}
        onPointerMove={(e) => handlePointerEvent(e, e.buttons > 0)}
        onPointerUp={(e) => handlePointerEvent(e, false)}
        onPointerLeave={(e) => handlePointerEvent(e, false)}
        className={`absolute inset-0 z-10 w-full h-full ${
          demoMode ? 'cursor-crosshair' : 'pointer-events-none'
        }`}
      />

      {/* Camera Error Banner (non-blocking, Demo Mode stays usable) */}
      {cameraError && phase === 'active' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 max-w-md w-[92%] glass-panel rounded-2xl p-3 border border-amber-400/40 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="text-xs text-slate-200 flex-1">
            {cameraError.message}
          </div>
          <button
            onClick={() => startCamera(facingMode)}
            className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-semibold shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full glass-panel border border-cyan-400/40 text-xs font-semibold text-cyan-200 shadow-neon pointer-events-none">
          {toastMessage}
        </div>
      )}

      {/* Active Experience HUD & Controls */}
      {phase === 'active' && (
        <>
          <TopHud
            cameraActive={cameraActive}
            demoMode={demoMode}
            soundEnabled={soundEnabled}
            isRecording={isRecording}
            tracking={tracking}
            onToggleCamera={toggleCamera}
            onSwitchCamera={switchCamera}
            onToggleSound={() => setSoundEnabled(!soundEnabled)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <FloatingControlPanel
            selectedColor={selectedColor}
            selectedStyle={selectedStyle}
            isPaused={isPaused}
            isRecording={isRecording}
            onSelectColor={setSelectedColor}
            onSelectStyle={setSelectedStyle}
            onTogglePause={() => setIsPaused(!isPaused)}
            onClear={clearCanvas}
            onOpenShapes={() => setShapesOpen(true)}
            onCapturePhoto={capturePhoto}
            onToggleRecord={toggleRecording}
          />
        </>
      )}

      {/* Landing Screen */}
      {phase !== 'active' && (
        <LandingOverlay
          isLoading={phase === 'starting'}
          onStartExperience={() => startCamera(facingMode)}
          onStartDemo={startDemoMode}
        />
      )}

      {/* Modals */}
      <ShapeStudioModal
        open={shapesOpen}
        smartShape={smartShape}
        persistTrails={persistTrails}
        onClose={() => setShapesOpen(false)}
        onToggleSmartShape={setSmartShape}
        onTogglePersistTrails={setPersistTrails}
        onStampShape={stampShape}
      />

      <SettingsModal
        open={settingsOpen}
        volume={volume}
        smoothingCutoff={smoothingCutoff}
        gestureMap={gestureMap}
        supportsWebXR={supportsWebXR}
        onClose={() => setSettingsOpen(false)}
        onChangeVolume={setVolume}
        onChangeSmoothing={setSmoothingCutoff}
        onChangeGestureMap={setGestureMap}
      />

      <RecordingPreviewModal
        media={recordedMedia}
        onClose={() => {
          if (recordedMedia) {
            URL.revokeObjectURL(recordedMedia.url);
          }
          setRecordedMedia(null);
        }}
        onDownload={downloadRecordedMedia}
        onShare={shareRecordedMedia}
      />
    </div>
  );
}

export default App;
