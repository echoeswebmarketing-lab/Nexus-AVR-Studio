import React, { useEffect, useRef, useState, useCallback } from 'react';
import { audioEngine } from './services/audioService';
import VisualizerCanvas from './components/VisualizerCanvas';
import ControlPanel from './components/ControlPanel';
import { 
  DEFAULT_PARTICLE_CONFIG, 
  DEFAULT_ROUTES 
} from './constants';
import { 
  AudioAnalysisData, 
  ModulationRoute, 
  ParticleConfig,
  BackgroundType,
  VisualMode,
  EQSettings,
  TriggerState
} from './types';

const App: React.FC = () => {
  // --- STATE ---
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AudioAnalysisData>({
    frequencyData: new Uint8Array(0),
    timeDomainData: new Uint8Array(0),
    energy: { bass: 0, lowMid: 0, mid: 0, high: 0, total: 0 },
    peak: false
  });
  
  const [config, setConfig] = useState<ParticleConfig>(DEFAULT_PARTICLE_CONFIG);
  const [routes, setRoutes] = useState<ModulationRoute[]>(DEFAULT_ROUTES);
  
  // New State Features
  const [bgType, setBgType] = useState<BackgroundType>('color');
  const [bgSource, setBgSource] = useState<string>('#0c0a08');
  const [visualMode, setVisualMode] = useState<VisualMode>('particles');
  const [warpImage, setWarpImage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  // EQ & Triggers
  const [eq, setEq] = useState<EQSettings>({ bass: 1.2, mid: 1.0, high: 1.5 });
  const [triggers, setTriggers] = useState<TriggerState>({
      shock: 0, strobe: 0, chaos: 0, zoom: 0, freeze: false
  });
  
  // Refs
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // --- LOOP ---
  const tick = useCallback(() => {
    if (audioRef.current && !audioRef.current.paused) {
      const data = audioEngine.getAnalysis();
      setAnalysis(data);
    }
    requestRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(requestRef.current);
  }, [tick]);

  // --- HANDLERS ---
  const handleFileChange = (file: File) => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(file));
  };

  const handlePlay = () => {
    if (audioRef.current) {
      audioEngine.initialize(audioRef.current);
      audioEngine.resume();
      audioRef.current.play().catch(e => console.error("Playback failed", e));
    }
  };

  // Trigger Handler
  const handleTrigger = (key: keyof TriggerState, value: number | boolean) => {
      setTriggers(prev => {
          if (key === 'freeze' && typeof value === 'boolean') {
              return { ...prev, freeze: !prev.freeze }; // Toggle for freeze
          }
          return { ...prev, [key]: value };
      });
  };

  // Export Logic (Same as before but refined)
  const handleExport = (format: '1080p' | '4k_landscape') => {
    if (!canvasRef.current || !audioRef.current) return;
    audioEngine.resume();
    setIsRecording(true);
    chunksRef.current = [];

    const canvasStream = canvasRef.current.captureStream(60);
    let finalStream = canvasStream;
    
    // @ts-ignore
    const audioStream = (audioRef.current as any).captureStream ? (audioRef.current as any).captureStream() : (audioRef.current as any).mozCaptureStream ? (audioRef.current as any).mozCaptureStream() : null;
    
    if (audioStream) {
        finalStream = new MediaStream([
            ...canvasStream.getVideoTracks(),
            ...audioStream.getAudioTracks()
        ]);
    }

    const recorder = new MediaRecorder(finalStream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm',
        videoBitsPerSecond: 25000000
    });

    recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nexus_export_${Date.now()}.webm`;
        a.click();
        setIsRecording(false);
    };

    mediaRecorderRef.current = recorder;
    recorder.start();
    audioRef.current.currentTime = 0;
    audioRef.current.play();
    audioRef.current.onended = () => {
        if(recorder.state === 'recording') recorder.stop();
    };
  };

  return (
    <div className="flex h-screen w-screen bg-[#050403] overflow-hidden font-mono">
      <ControlPanel 
        analysis={analysis} 
        config={config} setConfig={setConfig}
        routes={routes} setRoutes={setRoutes}
        onFileChange={handleFileChange}
        onBackgroundChange={(type, source) => { setBgType(type); setBgSource(source); }}
        onWarpImageChange={setWarpImage}
        visualMode={visualMode} setVisualMode={setVisualMode}
        onExport={handleExport} isRecording={isRecording}
        eq={eq} setEq={setEq}
        onTrigger={handleTrigger}
      />
      
      <div className={`flex-1 relative transition-all duration-500`}>
        <VisualizerCanvas 
          analysis={analysis} 
          config={config} 
          routes={routes}
          backgroundType={bgType}
          backgroundSource={bgSource}
          visualMode={visualMode}
          warpImage={warpImage}
          setCanvasRef={(ref) => canvasRef.current = ref}
          triggers={triggers}
          eq={eq}
        />
        
        {/* Playback Controls Overlay - Steampunk Style */}
        {audioUrl && (
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-2 z-20">
            <div className="flex gap-4 items-center bg-[#1a1510] border-2 border-[#78350f] px-6 py-3 rounded-md shadow-[0_0_20px_#000]">
                <audio 
                    ref={audioRef} 
                    src={audioUrl} 
                    onPlay={() => audioEngine.resume()}
                    controls 
                    className="h-8 w-64 opacity-80 invert hue-rotate-180"
                    crossOrigin="anonymous"
                />
                <button 
                    onClick={handlePlay}
                    className="text-xs font-bold tracking-widest bg-amber-700 hover:bg-amber-600 text-[#0c0a08] px-4 py-2 rounded-sm border border-amber-500"
                >
                    IGNITE ENGINE
                </button>
            </div>
            <span className="text-[9px] text-amber-900 tracking-[0.3em]">CLASS-A AUDIO FEED</span>
          </div>
        )}

        {!audioUrl && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 bg-black/50">
                <div className="text-center">
                    <h2 className="text-4xl font-serif font-bold mb-2 text-amber-600 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">AWAITING COAL</h2>
                    <p className="text-sm text-amber-800 tracking-widest border-t border-amber-900 pt-2 mt-2">INSERT AUDIO TAPE IN CONTROL DECK</p>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default App;
