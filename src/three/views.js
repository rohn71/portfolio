import React from 'react';
import { Canvas } from '@react-three/fiber';
import { View } from '@react-three/drei';
import CardScene from './CardScene';
import Turntable from './Turntable';
import { PROJECT_MODELS, PROJECT_YAW } from './ProjectObjects';

/* One WebGL context for the page. Each 3D piece is a <View> placed in the DOM;
   this fixed, click-through canvas draws each one where its placeholder sits.
   Everything 3D lives in this one lazily loaded chunk. */
export function GLLayer() {
  return (
    <Canvas
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}
      eventSource={document.getElementById('root')}
      eventPrefix="client"
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      <View.Port />
    </Canvas>
  );
}

export function CardView({ className, ...props }) {
  return (
    <View className={className}>
      <CardScene {...props} />
    </View>
  );
}

export function ProjectView({ kind, ctl, theme, className }) {
  const Model = PROJECT_MODELS[kind];
  return (
    <View className={className}>
      <Turntable ctl={ctl} baseYaw={PROJECT_YAW[kind]} theme={theme} cam={[0, 1.6, 6]} fov={32}>
        <Model />
      </Turntable>
    </View>
  );
}
