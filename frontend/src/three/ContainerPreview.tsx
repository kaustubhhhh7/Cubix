import { useRef, useState, type ComponentRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Edges, Grid, OrbitControls } from '@react-three/drei';
import { RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import type { ObjectPlacement, PackableObject } from '../types';
import { pickObjectColor } from '../services/cubixDb';

interface ContainerPreviewProps {
  length: number;
  width: number;
  height: number;
  placements?: ObjectPlacement[];
  objects?: PackableObject[];
  selectedPlacementKey?: string | null;
  onSelectPlacement?: (placement: ObjectPlacement | null) => void;
}

export function placementKey(p: ObjectPlacement): string {
  return `${p.object_id}:${p.instance_index}`;
}

interface PackedBoxMeshProps {
  placement: ObjectPlacement;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  onHover: (p: ObjectPlacement | null) => void;
  onSelect: (p: ObjectPlacement) => void;
}

function PackedBoxMesh({
  placement,
  position,
  size,
  color,
  isSelected,
  isHovered,
  onHover,
  onSelect,
}: PackedBoxMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const scaleRef = useRef(0.86);

  useFrame((_state, delta) => {
    if (!meshRef.current) return;
    const targetScale = isSelected ? 1.018 : isHovered ? 1.012 : 1.0;
    scaleRef.current = THREE.MathUtils.lerp(
      scaleRef.current,
      targetScale,
      Math.min(1, delta * 12)
    );
    meshRef.current.scale.setScalar(scaleRef.current);
  });

  return (
    <mesh
      ref={meshRef}
      position={position}
      castShadow
      receiveShadow
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(placement);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHover(null);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(placement);
      }}
    >
      <boxGeometry args={[size[0] * 0.994, size[1] * 0.994, size[2] * 0.994]} />
      <meshStandardMaterial
        color={color}
        emissive={isSelected || isHovered ? color : '#000000'}
        emissiveIntensity={isSelected ? 0.25 : isHovered ? 0.18 : 0}
        transparent
        opacity={isSelected ? 0.99 : isHovered ? 0.96 : 0.92}
        roughness={0.34}
        metalness={0.08}
      />
      <Edges
        threshold={15}
        color={isSelected ? '#FACC15' : isHovered ? '#172B3A' : '#FFFFFF'}
      />
    </mesh>
  );
}

export function ContainerPreview({
  length,
  width,
  height,
  placements = [],
  objects = [],
  selectedPlacementKey = null,
  onSelectPlacement,
}: ContainerPreviewProps) {
  const [hoveredPlacement, setHoveredPlacement] = useState<ObjectPlacement | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);

  const safeL = Math.max(length, 1);
  const safeW = Math.max(width, 1);
  const safeH = Math.max(height, 1);
  const maxDim = Math.max(safeL, safeW, safeH);
  const scale = 4.6 / maxDim;

  const scaledL = safeL * scale;
  const scaledW = safeW * scale;
  const scaledH = safeH * scale;

  const objectColorMap = new Map<string, string>();
  const objectNameMap = new Map<string, string>();
  objects.forEach((obj, idx) => {
    objectColorMap.set(obj.id, obj.color || pickObjectColor(idx));
    objectNameMap.set(obj.id, obj.name || `Cargo ${idx + 1}`);
  });

  const hoveredKey = hoveredPlacement ? placementKey(hoveredPlacement) : null;

  const handleResetCamera = () => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    ctrl.object.position.set(6.4, 5.2, 6.4);
    ctrl.target.set(0, scaledH * 0.45, 0);
    ctrl.update();
  };

  return (
    <div
      className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#E5E7E2] bg-[#F8F7F2] lg:h-[540px]"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setCursorPos({
          x: Math.min(e.clientX - rect.left + 14, rect.width - 230),
          y: Math.min(e.clientY - rect.top + 14, rect.height - 96),
        });
      }}
      onMouseLeave={() => {
        setHoveredPlacement(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <button
        type="button"
        onClick={handleResetCamera}
        title="Reset camera view"
        className="absolute top-3 right-3 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E5E7E2] bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-[#263640] shadow-xs backdrop-blur-xs transition-colors hover:bg-white"
      >
        <RotateCcw className="h-3 w-3 text-[#334B5E]" />
        <span>Reset View</span>
      </button>

      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ position: [6.4, 5.2, 6.4], fov: 40 }}
        onPointerMissed={() => onSelectPlacement?.(null)}
      >
        <color attach="background" args={['#F8F7F2']} />
        <ambientLight intensity={0.78} />
        <directionalLight
          position={[7, 12, 7]}
          intensity={1.25}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-6, 6, -5]} intensity={0.45} />
        <directionalLight position={[0, -4, 6]} intensity={0.2} />

        {/* Industrial Container Floor */}
        <mesh position={[0, -0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[scaledL, scaledW]} />
          <meshStandardMaterial color="#E5E7E2" roughness={0.95} />
        </mesh>

        <ContactShadows
          position={[0, 0.001, 0]}
          opacity={0.22}
          scale={Math.max(scaledL, scaledW) * 1.4}
          blur={1.8}
          far={scaledH + 2}
        />

        {/* Shipping Container Outer Structure */}
        <mesh position={[0, scaledH / 2, 0]}>
          <boxGeometry args={[scaledL, scaledH, scaledW]} />
          <meshStandardMaterial color="#DCE8F2" transparent opacity={0.14} depthWrite={false} />
          <Edges threshold={15} color="#334B5E" />
        </mesh>

        {/* Packed Cargo Meshes (exact backend coordinates) */}
        {placements.map((p, idx) => {
          const key = placementKey(p);
          const isSelected = selectedPlacementKey === key;
          const isHovered = hoveredKey === key;
          const baseColor = objectColorMap.get(p.object_id) ?? pickObjectColor(idx);

          const bx = p.dim_x * scale;
          const by = p.dim_z * scale;
          const bz = p.dim_y * scale;

          const px = (p.x + p.dim_x / 2 - safeL / 2) * scale;
          const py = (p.z + p.dim_z / 2) * scale;
          const pz = (p.y + p.dim_y / 2 - safeW / 2) * scale;

          return (
            <PackedBoxMesh
              key={key}
              placement={p}
              position={[px, py, pz]}
              size={[bx, by, bz]}
              color={baseColor}
              isSelected={isSelected}
              isHovered={isHovered}
              onHover={(hovered) => {
                if (hovered) {
                  setHoveredPlacement(hovered);
                } else {
                  setHoveredPlacement((prev) =>
                    prev && placementKey(prev) === key ? null : prev
                  );
                }
              }}
              onSelect={(selected) => onSelectPlacement?.(selected)}
            />
          );
        })}

        <Grid
          args={[18, 18]}
          position={[0, -0.01, 0]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#E5E7E2"
          sectionSize={2}
          sectionThickness={0.9}
          sectionColor="#D0D4CA"
          fadeDistance={24}
          infiniteGrid
        />
        <OrbitControls
          ref={controlsRef}
          makeDefault
          target={[0, scaledH * 0.45, 0]}
          enableDamping
          dampingFactor={0.06}
          rotateSpeed={0.75}
          zoomSpeed={0.85}
          panSpeed={0.75}
          minDistance={2.5}
          maxDistance={16}
          maxPolarAngle={Math.PI / 2 - 0.03}
        />
      </Canvas>

      {hoveredPlacement && (
        <div
          className="pointer-events-none absolute z-20 w-56 rounded-lg border border-[#E5E7E2] border-l-4 bg-white/95 p-2.5 text-xs text-[#263640] shadow-md backdrop-blur-xs"
          style={{
            left: Math.max(8, cursorPos.x),
            top: Math.max(8, cursorPos.y),
            borderLeftColor: objectColorMap.get(hoveredPlacement.object_id) ?? '#334B5E',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-[#263640]">
              {objectNameMap.get(hoveredPlacement.object_id) ?? 'Cargo'} #
              {hoveredPlacement.instance_index + 1}
            </span>
            <span className="rounded bg-[#F0F2EF] px-1.5 py-0.5 text-[10px] font-medium text-[#334B5E]">
              {hoveredPlacement.rotation}
            </span>
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-[#718087]">
            <p>
              Pos: ({hoveredPlacement.x}, {hoveredPlacement.y}, {hoveredPlacement.z}) cm
            </p>
            <p>
              Size: {hoveredPlacement.dim_x} × {hoveredPlacement.dim_y} ×{' '}
              {hoveredPlacement.dim_z} cm
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
