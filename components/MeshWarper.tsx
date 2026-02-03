import React, { useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { WARP_VERTEX_SHADER, WARP_FRAGMENT_SHADER } from '../constants';
import { AudioAnalysisData, TriggerState, EQSettings } from '../types';

interface MeshWarperProps {
  analysis: AudioAnalysisData;
  imageUrl: string;
  triggers: TriggerState;
  eq: EQSettings;
}

const MeshWarper: React.FC<MeshWarperProps> = ({ analysis, imageUrl, triggers, eq }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useLoader(THREE.TextureLoader, imageUrl);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uBass: { value: 0 },
    uMid: { value: 0 },
    uHigh: { value: 0 },
    uTexture: { value: texture },
    uShock: { value: 0 },
    uChaos: { value: 0 },
    uStrobe: { value: 0 }
  }), [texture]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const material = meshRef.current.material as THREE.ShaderMaterial;
    
    if(!triggers.freeze) {
        material.uniforms.uTime.value = state.clock.elapsedTime;
    }
    
    // Apply EQ
    const bass = analysis.energy.bass * eq.bass;
    const mid = analysis.energy.mid * eq.mid;
    const high = analysis.energy.high * eq.high;

    // Smooth transitions
    material.uniforms.uBass.value = THREE.MathUtils.lerp(material.uniforms.uBass.value, bass, 0.2);
    material.uniforms.uMid.value = THREE.MathUtils.lerp(material.uniforms.uMid.value, mid, 0.2);
    material.uniforms.uHigh.value = THREE.MathUtils.lerp(material.uniforms.uHigh.value, high, 0.2);
    
    // Triggers
    material.uniforms.uShock.value = THREE.MathUtils.lerp(material.uniforms.uShock.value, triggers.shock, 0.1);
    material.uniforms.uChaos.value = THREE.MathUtils.lerp(material.uniforms.uChaos.value, triggers.chaos, 0.1);
    material.uniforms.uStrobe.value = THREE.MathUtils.lerp(material.uniforms.uStrobe.value, triggers.strobe, 0.2);
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0]} rotation={[0, 0, 0]}>
      {/* Increased segment count for organic deformation */}
      <planeGeometry args={[12, 12, 128, 128]} /> 
      <shaderMaterial
        side={THREE.DoubleSide}
        transparent={true}
        vertexShader={WARP_VERTEX_SHADER}
        fragmentShader={WARP_FRAGMENT_SHADER}
        uniforms={uniforms}
      />
    </mesh>
  );
};

export default MeshWarper;
