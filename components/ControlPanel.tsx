import React, { useState } from 'react';
import { 
  AudioAnalysisData, 
  ModulationRoute, 
  ParticleConfig, 
  FrequencyBand, 
  VisualParam,
  BackgroundType,
  VisualMode,
  EQSettings,
  TriggerState
} from '../types';

interface ControlPanelProps {
  analysis: AudioAnalysisData;
  routes: ModulationRoute[];
  setRoutes: React.Dispatch<React.SetStateAction<ModulationRoute[]>>;
  config: ParticleConfig;
  setConfig: React.Dispatch<React.SetStateAction<ParticleConfig>>;
  
  onFileChange: (file: File) => void;
  onBackgroundChange: (type: BackgroundType, source: string) => void;
  onWarpImageChange: (url: string) => void;
  
  visualMode: VisualMode;
  setVisualMode: (mode: VisualMode) => void;
  
  onExport: (format: '1080p' | '4k_landscape') => void;
  isRecording: boolean;
  
  eq: EQSettings;
  setEq: React.Dispatch<React.SetStateAction<EQSettings>>;
  onTrigger: (key: keyof TriggerState, value: number | boolean) => void;
}

// Steampunk Knob Component
const Knob: React.FC<{ label: string; value: number; onChange: (v: number) => void }> = ({ label, value, onChange }) => {
    return (
        <div className="flex flex-col items-center gap-1">
            <input 
                type="range" min="0" max="3" step="0.1" 
                value={value} 
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className="w-12 h-12 rounded-full appearance-none bg-neutral-800 border-2 border-amber-700 shadow-[inset_0_0_10px_#000] cursor-pointer rotate-[-90deg] accent-amber-500"
                style={{
                    backgroundImage: `conic-gradient(#d97706 ${value * 33}%, transparent 0)`
                }}
            />
            <span className="text-[10px] font-bold text-amber-700/80 tracking-widest">{label}</span>
        </div>
    );
};

// Steampunk Trigger Button
const TriggerBtn: React.FC<{ label: string; active?: boolean; onDown: () => void; onUp: () => void }> = ({ label, active, onDown, onUp }) => {
    return (
        <button
            onMouseDown={onDown}
            onMouseUp={onUp}
            onMouseLeave={onUp}
            className={`
                h-10 text-[9px] font-bold tracking-widest uppercase border transition-all duration-75
                flex items-center justify-center
                ${active 
                    ? 'bg-amber-500 text-black border-amber-300 shadow-[0_0_15px_#f59e0b]' 
                    : 'bg-[#1a1510] text-amber-700 border-amber-900 hover:border-amber-600 hover:text-amber-500'}
            `}
        >
            {label}
        </button>
    );
};

const ControlPanel: React.FC<ControlPanelProps> = ({
  analysis, routes, setRoutes, config, setConfig, onFileChange, onBackgroundChange, onWarpImageChange,
  visualMode, setVisualMode, onExport, isRecording, eq, setEq, onTrigger
}) => {
  const [activeTab, setActiveTab] = useState<'source'|'visual'|'export'>('source');

  const updateRoute = (id: string, field: keyof ModulationRoute, value: any) => {
    setRoutes(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleBgFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if(e.target.files && e.target.files[0]) {
       const file = e.target.files[0];
       const url = URL.createObjectURL(file);
       const type = file.type.startsWith('video') ? 'video' : 'image';
       onBackgroundChange(type, url);
    }
  };

  return (
    <div className="w-96 h-full bg-[#0c0a08] border-r-4 border-double border-[#451a03] flex flex-col overflow-hidden font-mono shadow-[10px_0_30px_rgba(0,0,0,0.8)] relative z-30">
      
      {/* Header */}
      <div className="p-4 bg-[#1c1917] border-b-2 border-[#78350f] shadow-lg relative">
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-green-900 shadow-[0_0_5px_#0f0] animate-pulse"></div>
        <h1 className="text-2xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-[#fcd34d] to-[#b45309] font-serif">
            NEXUS AVR
        </h1>
        <p className="text-[10px] text-amber-800 tracking-[0.2em] mt-1">STEAM-POWERED VISUAL ENGINE</p>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-4">
        
        {/* 1. EQ SECTION (Audio Source) */}
        <div className="glass-panel p-3 rounded-sm">
            <h2 className="text-[10px] text-amber-500 mb-2 border-b border-amber-900 pb-1">AUDIO GAIN STAGE</h2>
            
            {/* Input */}
            <div className="mb-4 flex items-center gap-2">
                 <label className="bg-[#2a1a10] text-amber-600 px-2 py-1 text-[10px] border border-amber-900 cursor-pointer hover:bg-[#451a03] transition-colors w-full text-center">
                    INSERT TAPE (MP3)
                    <input type="file" accept="audio/*" className="hidden" onChange={(e) => e.target.files && onFileChange(e.target.files[0])} />
                 </label>
            </div>

            {/* EQ Knobs */}
            <div className="flex justify-between px-4 pb-2">
                <Knob label="LOW" value={eq.bass} onChange={(v) => setEq(prev => ({...prev, bass: v}))} />
                <Knob label="MID" value={eq.mid} onChange={(v) => setEq(prev => ({...prev, mid: v}))} />
                <Knob label="HI" value={eq.high} onChange={(v) => setEq(prev => ({...prev, high: v}))} />
            </div>

            {/* UV Meters */}
            <div className="flex gap-1 h-8 mt-2 px-1">
                 {['bass', 'lowMid', 'mid', 'high'].map((band, i) => (
                    <div key={band} className="flex-1 bg-[#1a1005] border border-amber-900/50 flex flex-col-reverse p-[1px]">
                         <div 
                            className="w-full bg-amber-500 transition-all duration-75 opacity-80" 
                            style={{ 
                                height: `${(analysis.energy as any)[band] * 100}%`,
                                boxShadow: '0 0 10px #b45309'
                            }} 
                        />
                    </div>
                 ))}
            </div>
        </div>

        {/* 2. PERFORMANCE GRID */}
        <div className="glass-panel p-3 rounded-sm">
             <h2 className="text-[10px] text-amber-500 mb-2 border-b border-amber-900 pb-1">INTERACTION DECK</h2>
             <div className="grid grid-cols-3 gap-2">
                <TriggerBtn label="SHOCK" onDown={() => onTrigger('shock', 1)} onUp={() => onTrigger('shock', 0)} />
                <TriggerBtn label="CHAOS" onDown={() => onTrigger('chaos', 1)} onUp={() => onTrigger('chaos', 0)} />
                <TriggerBtn label="STROBE" onDown={() => onTrigger('strobe', 1)} onUp={() => onTrigger('strobe', 0)} />
                
                <TriggerBtn label="ZOOM" onDown={() => onTrigger('zoom', 1)} onUp={() => onTrigger('zoom', 0)} />
                <div className="col-span-1"></div> {/* Spacer */}
                <button 
                    onClick={() => onTrigger('freeze', true)} // Toggle logic handled in parent? No, simplistic for now
                    className="h-10 text-[9px] font-bold border border-amber-900 text-amber-700 bg-[#1a1510] hover:bg-amber-900/30"
                >
                    FREEZE
                </button>
             </div>
             <p className="text-[8px] text-amber-900 mt-2 text-center italic">HOLD BUTTONS TO ENGAGE PISTONS</p>
        </div>

        {/* 3. VISUAL CONFIG */}
        <div className="glass-panel p-3 rounded-sm">
             <h2 className="text-[10px] text-amber-500 mb-2 border-b border-amber-900 pb-1">VISUAL CORE</h2>
             
             {/* Mode Selector */}
             <div className="flex mb-3 border border-amber-900 rounded overflow-hidden">
                <button 
                    onClick={() => setVisualMode('particles')}
                    className={`flex-1 py-1 text-[9px] font-bold ${visualMode === 'particles' ? 'bg-amber-700 text-black' : 'bg-transparent text-amber-800 hover:text-amber-600'}`}
                >
                    AETHER (PARTICLES)
                </button>
                <button 
                    onClick={() => setVisualMode('warp')}
                    className={`flex-1 py-1 text-[9px] font-bold ${visualMode === 'warp' ? 'bg-amber-700 text-black' : 'bg-transparent text-amber-800 hover:text-amber-600'}`}
                >
                    WARP (MESH)
                </button>
             </div>

             {visualMode === 'particles' && (
                <div className="grid grid-cols-3 gap-2 mb-3">
                     <button onClick={() => setConfig({...config, direction: 'up', baseColor: '#ff2a00', secondaryColor: '#ffaa00', count: 4000})} className="p-2 border border-amber-900/50 bg-[#1a0f05] text-[9px] text-amber-600 hover:border-amber-500 transition-colors">HELLFIRE</button>
                     <button onClick={() => setConfig({...config, direction: 'down', baseColor: '#e0f2fe', secondaryColor: '#7dd3fc', count: 5000})} className="p-2 border border-amber-900/50 bg-[#0f172a] text-[9px] text-sky-600 hover:border-sky-500 transition-colors">BLIZZARD</button>
                     <button onClick={() => setConfig({...config, direction: 'random', baseColor: '#22c55e', secondaryColor: '#14532d', count: 3000})} className="p-2 border border-amber-900/50 bg-[#052e16] text-[9px] text-green-600 hover:border-green-500 transition-colors">TOXIC</button>
                </div>
             )}

             {visualMode === 'warp' && (
                <label className="block p-2 border border-dashed border-amber-800 text-center text-[9px] text-amber-700 cursor-pointer hover:bg-amber-900/10 mb-2">
                    LOAD PNG PLATE
                    <input type="file" accept="image/png" className="hidden" onChange={(e) => e.target.files && onWarpImageChange(URL.createObjectURL(e.target.files[0]))} />
                </label>
             )}

             {/* Background */}
             <div className="border-t border-amber-900/30 pt-2">
                 <p className="text-[9px] text-amber-800 mb-1">CANVAS BACKDROP</p>
                 <div className="flex gap-2">
                     <input type="color" onChange={(e) => onBackgroundChange('color', e.target.value)} className="w-full h-4 bg-transparent border-none cursor-pointer" />
                     <label className="text-[9px] text-amber-600 border border-amber-900 px-2 cursor-pointer hover:bg-amber-900/20">IMG/VID
                        <input type="file" accept="image/*,video/*" className="hidden" onChange={handleBgFile} />
                     </label>
                 </div>
             </div>
        </div>
      </div>

      {/* Footer / Export */}
      <div className="p-3 bg-[#1c1917] border-t-2 border-[#78350f]">
         <button 
            disabled={isRecording}
            onClick={() => onExport('4k_landscape')}
            className={`w-full py-3 font-serif font-bold text-xs tracking-widest border-2 transition-all
                ${isRecording 
                    ? 'border-red-900 text-red-700 bg-red-900/10 animate-pulse' 
                    : 'border-amber-600 text-amber-500 bg-[#2a1a10] hover:bg-[#451a03] hover:text-amber-300 hover:shadow-[0_0_15px_#d97706]'}
            `}
         >
            {isRecording ? '• RECORDING TO CYLINDER •' : 'EXPORT KINETOSCOPE (4K)'}
         </button>
      </div>

    </div>
  );
};

export default ControlPanel;
