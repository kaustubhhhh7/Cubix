import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { ObjectPlacement, PackableObject } from '../types';
import { pickObjectColor } from '../services/cubixDb';

interface ExportSceneInput {
  containerName: string;
  length: number;
  width: number;
  height: number;
  placements: ObjectPlacement[];
  objects: PackableObject[];
}

/**
 * Exports the container and packed cargo placements as a binary glTF (.glb) file
 * scaled from centimetres to metres (1 cm = 0.01 m) for direct import into Blender
 * via File -> Import -> glTF 2.0 (.glb/.gltf).
 */
export async function exportPackingToGlb({
  containerName,
  length,
  width,
  height,
  placements,
  objects,
}: ExportSceneInput): Promise<void> {
  const CM_TO_M = 0.01;
  const root = new THREE.Group();
  root.name = containerName || 'Cubix_Container';

  const safeL = Math.max(length, 1);
  const safeW = Math.max(width, 1);
  const safeH = Math.max(height, 1);

  const lM = safeL * CM_TO_M;
  const wM = safeW * CM_TO_M;
  const hM = safeH * CM_TO_M;

  // Container floor mesh
  const floorGeom = new THREE.BoxGeometry(lM, 0.01, wM);
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#E5E7E2',
    roughness: 0.9,
  });
  const floorMesh = new THREE.Mesh(floorGeom, floorMat);
  floorMesh.name = 'Container_Floor';
  floorMesh.position.set(0, -0.005, 0);
  root.add(floorMesh);

  // Translucent container shell
  const shellGeom = new THREE.BoxGeometry(lM, hM, wM);
  const shellMat = new THREE.MeshStandardMaterial({
    color: '#DCE8F2',
    transparent: true,
    opacity: 0.14,
    roughness: 0.8,
  });
  const shellMesh = new THREE.Mesh(shellGeom, shellMat);
  shellMesh.name = 'Container_Bounds';
  shellMesh.position.set(0, hM / 2, 0);
  root.add(shellMesh);

  // Lookup object names & colors
  const objMap = new Map<string, { name: string; color: string }>();
  objects.forEach((obj, idx) => {
    objMap.set(obj.id, {
      name: obj.name || `Cargo_${idx + 1}`,
      color: obj.color || pickObjectColor(idx),
    });
  });

  // Packed cargo meshes (exact backend coordinates converted to Blender/Three.js Y-up metres)
  placements.forEach((p, idx) => {
    const info = objMap.get(p.object_id);
    const color = info?.color ?? pickObjectColor(idx);
    const baseName = (info?.name ?? 'Cargo').replace(/\s+/g, '_');

    const bx = p.dim_x * CM_TO_M;
    const by = p.dim_z * CM_TO_M;
    const bz = p.dim_y * CM_TO_M;

    const px = (p.x + p.dim_x / 2 - safeL / 2) * CM_TO_M;
    const py = (p.z + p.dim_z / 2) * CM_TO_M;
    const pz = (p.y + p.dim_y / 2 - safeW / 2) * CM_TO_M;

    const geom = new THREE.BoxGeometry(bx, by, bz);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.62,
      metalness: 0.04,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = `${baseName}_#${p.instance_index + 1}_${p.rotation}`;
    mesh.position.set(px, py, pz);
    root.add(mesh);
  });

  const exporter = new GLTFExporter();
  const buffer = await exporter.parseAsync(root, { binary: true });

  const blob =
    buffer instanceof ArrayBuffer
      ? new Blob([buffer], { type: 'model/gltf-binary' })
      : new Blob([JSON.stringify(buffer)], { type: 'model/gltf+json' });

  const safeFileName = (containerName || 'cubix-container')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFileName || 'cubix-container'}.glb`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
