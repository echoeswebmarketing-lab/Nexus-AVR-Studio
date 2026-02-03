import React from 'react';
import * as THREE from 'three';
import { useTexture, useVideoTexture } from '@react-three/drei';
import { BackgroundType } from '../types';

interface BackgroundLayerProps {
  type: BackgroundType;
  source: string;
}

const ImageBackground: React.FC<{ url: string }> = ({ url }) => {
  const texture = useTexture(url);
  return (
    <mesh position={[0, 0, -10]} scale={[35, 20, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
};

const VideoBackground: React.FC<{ url: string }> = ({ url }) => {
  const texture = useVideoTexture(url);
  return (
    <mesh position={[0, 0, -10]} scale={[35, 20, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
};

const BackgroundLayer: React.FC<BackgroundLayerProps> = ({ type, source }) => {
  if (type === 'color') {
    return <color attach="background" args={[source]} />;
  }

  if (type === 'image' && source) {
    return <ImageBackground url={source} />;
  }

  if (type === 'video' && source) {
    return <VideoBackground url={source} />;
  }

  return <color attach="background" args={['#000']} />;
};

export default BackgroundLayer;
