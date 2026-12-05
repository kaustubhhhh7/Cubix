import { Canvas } from '@react-three/fiber';
import { Edges, Grid, OrbitControls } from '@react-three/drei';

interface ContainerPreviewProps {
  length?: number;
  width?: number;
  height?: number;
}

export function ContainerPreview({
  length = 4,
  width = 2.4,
  height = 2.4,
}: ContainerPreviewProps) {
  return (
    <div className="h-[420px] w-full overflow-hidden rounded-xl border border-charcoal-700 bg-charcoal-950">
      <Canvas camera={{ position: [5.5, 4.2, 5.5], fov: 45 }}>
        <color attach="background" args={['#0a0e13']} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[6, 10, 6]} intensity={1.1} />

        <mesh position={[0, height / 2, 0]}>
          <boxGeometry args={[length, height, width]} />
          <meshStandardMaterial color="#06b6d4" transparent opacity={0.08} />
          <Edges threshold={15} color="#22d3ee" />
        </mesh>

        <Grid
          args={[16, 16]}
          cellSize={0.5}
          cellThickness={0.6}
          cellColor="#1b2430"
          sectionSize={2}
          sectionThickness={1}
          sectionColor="#263242"
          fadeDistance={22}
          infiniteGrid
        />
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
      </Canvas>
    </div>
  );
}
