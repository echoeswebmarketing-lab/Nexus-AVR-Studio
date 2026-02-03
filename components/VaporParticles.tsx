import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VAPOR_VERTEX_SHADER, VAPOR_FRAGMENT_SHADER } from '../constants';
import { AudioAnalysisData, ParticleConfig, ModulationRoute, FrequencyBand, VisualParam, TriggerState, EQSettings } from '../types';

interface VaporParticlesProps {
  analysis: AudioAnalysisData;
  config: ParticleConfig;
  routes: ModulationRoute[];
  triggers: TriggerState;
  eq: EQSettings;
}

const VaporParticles: React.FC<VaporParticlesProps> = ({ analysis, config, routes, triggers, eq }) => {
  const meshRef = useRef<THREE.Points>(null);
  
  // Initialize geometry with extra "random" attribute for Chaos effects
  const { positions, scales, life, randoms } = useMemo(() => {
    const count = config.count;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const life = new Float32Array(count);
    const randoms = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * config.spread;
      
      positions[i * 3] = r * Math.cos(theta);
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = r * Math.sin(theta);

      scales[i] = Math.random() * config.size;
      life[i] = Math.random(); 
      
      randoms[i * 3] = (Math.random() - 0.5); // x
      randoms[i * 3 + 1] = (Math.random() - 0.5); // y
      randoms[i * 3 + 2] = (Math.random() - 0.5); // z
    }
    return { positions, scales, life, randoms };
  }, [config.count, config.spread]); // We only re-init if count/spread drastically changes

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uBass: { value: 0 },
    uMid: { value: 0 },
    uHigh: { value: 0 },
    uColor1: { value: new THREE.Color(config.baseColor) },
    uColor2: { value: new THREE.Color(config.secondaryColor) },
    uDistortionStrength: { value: 0 },
    uDirection: { value: config.direction === 'down' ? -1.0 : 1.0 },
    uShock: { value: 0 },
    uChaos: { value: 0 },
    uStrobe: { value: 0 }
  }), []);

  // Use refs for values that need to be lerped (smoothed)
  const currentDir = useRef(config.direction === 'down' ? -1.0 : 1.0);
  const currentColor1 = useRef(new THREE.Color(config.baseColor));
  const currentColor2 = useRef(new THREE.Color(config.secondaryColor));

  // Frame Loop
  useFrame((state) => {
    if (!meshRef.current) return;
    const material = meshRef.current.material as THREE.ShaderMaterial;
    
    // 1. Time
    if (!triggers.freeze) {
        material.uniforms.uTime.value = state.clock.elapsedTime;
    }

    // 2. Smooth Transitions for Config Changes (Lerp)
    const targetDir = config.direction === 'down' ? -1.0 : 1.0;
    currentDir.current = THREE.MathUtils.lerp(currentDir.current, targetDir, 0.05);
    material.uniforms.uDirection.value = currentDir.current;

    currentColor1.current.lerp(new THREE.Color(config.baseColor), 0.05);
    currentColor2.current.lerp(new THREE.Color(config.secondaryColor), 0.05);
    material.uniforms.uColor1.value.copy(currentColor1.current);
    material.uniforms.uColor2.value.copy(currentColor2.current);

    // 3. Audio Analysis with EQ Application
    let bass = analysis.energy.bass * eq.bass;
    let mid = analysis.energy.mid * eq.mid;
    let high = analysis.energy.high * eq.high;
    let distortion = 0.5;

    // 4. Modulation Routes
    routes.forEach(route => {
        let sourceValue = 0;
        switch(route.band) {
            case FrequencyBand.Bass: sourceValue = bass; break;
            case FrequencyBand.LowMid: sourceValue = analysis.energy.lowMid * eq.bass; break;
            case FrequencyBand.Mid: sourceValue = mid; break;
            case FrequencyBand.High: sourceValue = high; break;
        }

        const value = sourceValue * route.sensitivity;
        if (route.param === VisualParam.Scale) bass += value; 
        else if (route.param === VisualParam.Distortion) distortion += value;
        else if (route.param === VisualParam.ColorShift) {
             // Temporary shift, doesn't affect base ref
             material.uniforms.uColor1.value.offsetHSL(value * 0.01, 0, 0);
        }
    });

    // 5. Update Standard Uniforms
    material.uniforms.uBass.value = THREE.MathUtils.lerp(material.uniforms.uBass.value, bass, 0.1);
    material.uniforms.uMid.value = THREE.MathUtils.lerp(material.uniforms.uMid.value, mid, 0.1);
    material.uniforms.uHigh.value = THREE.MathUtils.lerp(material.uniforms.uHigh.value, high, 0.1);
    material.uniforms.uDistortionStrength.value = distortion;

    // 6. Update Trigger Uniforms (Decay logic handled in App/Control or raw set here)
    // We assume triggers props are instantaneous values from the parent state or decayed there.
    // However, for smoothness, let's lerp the trigger values down if they are 0 in props but high in shader? 
    // Actually, App.tsx will handle the "momentary" nature, passing 1 then 0. We just lerp for smoothness.
    material.uniforms.uShock.value = THREE.MathUtils.lerp(material.uniforms.uShock.value, triggers.shock, 0.1);
    material.uniforms.uChaos.value = THREE.MathUtils.lerp(material.uniforms.uChaos.value, triggers.chaos, 0.1);
    material.uniforms.uStrobe.value = THREE.MathUtils.lerp(material.uniforms.uStrobe.value, triggers.strobe, 0.2);
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aScale" count={scales.length} array={scales} itemSize={1} />
        <bufferAttribute attach="attributes-aLife" count={life.length} array={life} itemSize={1} />
        <bufferAttribute attach="attributes-aRandom" count={randoms.length / 3} array={randoms} itemSize={3} />
      </bufferGeometry>
      <shaderMaterial
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexColors={false}
        vertexShader={VAPOR_VERTEX_SHADER}
        fragmentShader={VAPOR_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent={true}
      />
    </points>
  );
};

export default VaporParticles;
