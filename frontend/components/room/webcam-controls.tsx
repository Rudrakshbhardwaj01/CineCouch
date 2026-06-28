"use client";

import { useWebRTC } from "@/lib/webrtc/webrtc-context";
import { Button } from "@/components/ui/button";

export function WebcamControls() {
  const {
    cameraEnabled,
    micMuted,
    cameras,
    microphones,
    selectedCameraId,
    selectedMicrophoneId,
    mediaError,
    toggleCamera,
    toggleMic,
    selectCamera,
    selectMicrophone,
  } = useWebRTC();

  return (
    <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
      {mediaError && (
        <p className="border border-danger/30 bg-danger/10 px-2 py-1.5 font-mono text-[10px] font-semibold text-danger">
          {mediaError.message}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant={cameraEnabled ? "secondary" : "ghost"}
          size="sm"
          onClick={() => toggleCamera()}
          aria-pressed={cameraEnabled}
        >
          {cameraEnabled ? "CAM ON" : "CAM OFF"}
        </Button>

        <Button
          variant={!micMuted ? "secondary" : "ghost"}
          size="sm"
          onClick={() => toggleMic()}
          aria-pressed={!micMuted}
        >
          {micMuted ? "MUTED" : "MIC ON"}
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="label text-muted-faint">CAMERA</span>
          <select
            value={selectedCameraId ?? ""}
            onChange={(e) => selectCamera(e.target.value)}
            disabled={cameras.length === 0}
            className="w-full border-2 border-white/15 bg-black/50 px-2 py-1.5 font-mono text-[11px] text-foreground outline-none focus:border-white/40"
          >
            {cameras.length === 0 ? (
              <option value="">NO CAMERAS</option>
            ) : (
              cameras.map((cam) => (
                <option key={cam.deviceId} value={cam.deviceId}>
                  {cam.label}
                </option>
              ))
            )}
          </select>
        </label>

        <label className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="label text-muted-faint">MICROPHONE</span>
          <select
            value={selectedMicrophoneId ?? ""}
            onChange={(e) => selectMicrophone(e.target.value)}
            disabled={microphones.length === 0}
            className="w-full border-2 border-white/15 bg-black/50 px-2 py-1.5 font-mono text-[11px] text-foreground outline-none focus:border-white/40"
          >
            {microphones.length === 0 ? (
              <option value="">NO MICS</option>
            ) : (
              microphones.map((mic) => (
                <option key={mic.deviceId} value={mic.deviceId}>
                  {mic.label}
                </option>
              ))
            )}
          </select>
        </label>
      </div>
    </div>
  );
}
