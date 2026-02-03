import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import VaporParticles from './VaporParticles';
import MeshWarper from './MeshWarper';
import BackgroundLayer from './BackgroundLayer';
import { AudioAnalysisData, ParticleConfig, ModulationRoute, BackgroundType, VisualMode, TriggerState, EQSettings } from '../types';
import * as THREE from 'three';

interface VisualizerCanvasProps {
  analysis: AudioAnalysisData;
  config: ParticleConfig;
  routes: ModulationRoute[];
  backgroundType: BackgroundType;
  backgroundSource: string;
  visualMode: VisualMode;
  warpImage: string | null;
  setCanvasRef: (ref: HTMLCanvasElement | null) => void;
  triggers: TriggerState;
  eq: EQSettings;
}

// Internal component to handle global camera shake
const CameraRig: React.FC<{ triggers: TriggerState }> = ({ triggers }) => {
    useFrame((state) => {
        // Subtle floating
        state.camera.position.x += Math.sin(state.clock.elapsedTime * 0.5) * 0.005;
        state.camera.position.y += Math.cos(state.clock.elapsedTime * 0.3) * 0.005;
        
        // Zoom Trigger
        const targetFov = triggers.zoom > 0.5 ? 30 : 45;
        state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, targetFov, 0.1);
        state.camera.updateProjectionMatrix();

        // Shock shake
        if (triggers.shock > 0) {
            state.camera.position.x += (Math.random() - 0.5) * triggers.shock * 0.5;
            state.camera.position.y += (Math.random() - 0.5) * triggers.shock * 0.5;
        }
    });
    return null;
};

const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({ 
  analysis, config, routes, backgroundType, backgroundSource, visualMode, warpImage, setCanvasRef, triggers, eq
}) => {
  return (
    <div className="w-full h-full bg-[#050403] relative shadow-inner">
      <Canvas
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: false }}
        camera={{ position: [0, 0, 15], fov: 45 }}
        onCreated={({ gl }) => setCanvasRef(gl.domElement)}
      >
        <CameraRig triggers={triggers} />
        
        <Suspense fallback={null}>
            <BackgroundLayer type={backgroundType} source={backgroundSource} />
            
            {visualMode === 'particles' && (
               <VaporParticles analysis={analysis} config={config} routes={routes} triggers={triggers} eq={eq} />
            )}
            
            {visualMode === 'warp' && warpImage && (
                <MeshWarper analysis={analysis} imageUrl={warpImage} triggers={triggers} eq={eq} />
            )}
            
            <Environment preset="city" />
        </Suspense>
        
        <OrbitControls 
            autoRotate={visualMode === 'particles' && analysis.energy.total > 0.3 && !triggers.freeze} 
            autoRotateSpeed={analysis.energy.total * 2.0} 
            enableDamping 
        />
      </Canvas>
      
      {/* Steampunk Overlay Info */}
      <div className="absolute top-4 right-4 pointer-events-none text-xs text-amber-600/70 font-mono z-10 text-right">
        <p className="border-b border-amber-900 pb-1 mb-1">SYSTEM STATUS</p>
        <p>FPS: 60</p>
        <p>MODE: {visualMode.toUpperCase()}</p>
        <p>ENGINE: HYBRID CLASS A</p>
      </div>
    </div>
  );
};

export default VisualizerCanvas;
