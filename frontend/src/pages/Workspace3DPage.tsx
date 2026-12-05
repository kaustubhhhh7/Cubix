import { PlaceholderBanner } from '../components/PlaceholderBanner';
import { SectionCard } from '../components/SectionCard';
import { ContainerPreview } from '../three/ContainerPreview';

export function Workspace3DPage() {
  return (
    <div className="space-y-6">
      <PlaceholderBanner
        title="Interactive 3D Storage Workspace"
        description="React Three Fiber + Drei viewport is initialized with an empty wireframe container. Packed object meshes, layer slicing, and collision inspection will render here in Phase 2."
      />

      <SectionCard
        title="3D Container Viewport"
        description="Drag to orbit, scroll to zoom, right-click to pan"
      >
        <ContainerPreview />
      </SectionCard>
    </div>
  );
}
