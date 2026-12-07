import { supabase } from './supabase';
import type {
  AlgorithmId,
  Container,
  OptimizationProject,
  OptimizationRunResponse,
  PackableObject,
  SavedOptimizationResult,
} from '../types';

const OBJECT_PALETTE = [
  '#2563EB', // Modern Royal Blue
  '#10B981', // Emerald Green
  '#F59E0B', // Warm Amber
  '#8B5CF6', // Soft Violet
  '#06B6D4', // Ocean Cyan
  '#F97316', // Coral Orange
  '#EC4899', // Rose Pink
  '#14B8A6', // Bright Teal
];

export function pickObjectColor(index: number): string {
  return OBJECT_PALETTE[index % OBJECT_PALETTE.length];
}

export function isSchemaMissingError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  return (
    e.code === 'PGRST205' ||
    e.code === '42P01' ||
    Boolean(e.message && e.message.toLowerCase().includes('could not find the table'))
  );
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check frontend/.env.');
  }
  return supabase;
}

export interface DashboardStats {
  totalProjects: number;
  totalContainers: number;
  totalObjectsPacked: number;
  avgSpaceUtilization: number | null;
  recentProjects: OptimizationProject[];
  recentResults: SavedOptimizationResult[];
}

export async function fetchDashboardStats(userId: string): Promise<DashboardStats> {
  const client = requireClient();

  const [projectsRes, containersRes, resultsRes] = await Promise.all([
    client
      .from('optimization_projects')
      .select('*, containers(*)')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    client.from('containers').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    client
      .from('optimization_results')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  if (projectsRes.error) throw projectsRes.error;
  if (containersRes.error) throw containersRes.error;
  if (resultsRes.error) throw resultsRes.error;

  const projects = (projectsRes.data ?? []) as OptimizationProject[];
  const results = (resultsRes.data ?? []) as SavedOptimizationResult[];

  const totalObjectsPacked = results.reduce((sum, r) => sum + (r.packed_count ?? 0), 0);
  const avgSpaceUtilization =
    results.length > 0
      ? results.reduce((sum, r) => sum + Number(r.space_utilization ?? 0), 0) / results.length
      : null;

  return {
    totalProjects: projects.length,
    totalContainers: containersRes.count ?? 0,
    totalObjectsPacked,
    avgSpaceUtilization,
    recentProjects: projects.slice(0, 5),
    recentResults: results.slice(0, 6),
  };
}

export async function listProjects(userId: string): Promise<OptimizationProject[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('optimization_projects')
    .select('*, containers(*), objects(id)')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as OptimizationProject[];
}

export async function createProject(
  userId: string,
  name: string,
  description?: string
): Promise<OptimizationProject> {
  const client = requireClient();

  // Create a sensible default container in cm / kg for the new project
  const { data: containerData, error: containerErr } = await client
    .from('containers')
    .insert({
      user_id: userId,
      name: `${name} Container`,
      length: 120,
      width: 100,
      height: 100,
      max_weight: 500,
      unit: 'cm',
      weight_unit: 'kg',
    })
    .select()
    .single();

  if (containerErr) throw containerErr;

  const { data, error } = await client
    .from('optimization_projects')
    .insert({
      user_id: userId,
      name: name.trim(),
      description: description?.trim() || null,
      container_id: (containerData as Container).id,
      status: 'draft',
      default_algorithm: 'ffd',
    })
    .select('*, containers(*)')
    .single();

  if (error) throw error;
  return data as OptimizationProject;
}

export async function updateProject(
  userId: string,
  projectId: string,
  patch: { name?: string; description?: string | null; default_algorithm?: AlgorithmId; status?: string }
): Promise<OptimizationProject> {
  const client = requireClient();
  const { data, error } = await client
    .from('optimization_projects')
    .update(patch)
    .eq('id', projectId)
    .eq('user_id', userId)
    .select('*, containers(*)')
    .single();

  if (error) throw error;
  return data as OptimizationProject;
}

export async function deleteProject(userId: string, projectId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('optimization_projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function loadProjectWorkspace(userId: string, projectId: string): Promise<{
  project: OptimizationProject;
  container: Container | null;
  objects: PackableObject[];
  latestResult: OptimizationRunResponse | null;
}> {
  const client = requireClient();
  const { data: projectData, error: projectErr } = await client
    .from('optimization_projects')
    .select('*, containers(*)')
    .eq('id', projectId)
    .eq('user_id', userId)
    .single();

  if (projectErr) throw projectErr;
  const project = projectData as OptimizationProject;

  const [objectsRes, latestRes] = await Promise.all([
    client
      .from('objects')
      .select('*')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    client
      .from('optimization_results')
      .select('*, object_placements(*)')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (objectsRes.error) throw objectsRes.error;
  if (latestRes.error) throw latestRes.error;

  let latestResult: OptimizationRunResponse | null = null;
  if (latestRes.data) {
    const saved = latestRes.data as SavedOptimizationResult;
    const sortedPlacements = [...(saved.object_placements ?? [])].sort(
      (a, b) => a.step_order - b.step_order
    );
    latestResult = {
      result_id: saved.id,
      project_id: saved.project_id,
      algorithm: saved.algorithm,
      space_utilization: Number(saved.space_utilization),
      weight_utilization: Number(saved.weight_utilization),
      packed_count: saved.packed_count,
      unpacked_count: saved.unpacked_count,
      packed_objects: sortedPlacements.map((p) => ({
        id: p.id,
        result_id: saved.id,
        object_id: p.object_id,
        instance_index: p.instance_index,
        x: Number(p.pos_x),
        y: Number(p.pos_y),
        z: Number(p.pos_z),
        dim_x: Number(p.dim_x),
        dim_y: Number(p.dim_y),
        dim_z: Number(p.dim_z),
        rotation: p.rotation,
        step_order: p.step_order,
      })),
      unpacked_objects: saved.unpacked_items ?? [],
      execution_time_ms: Number(saved.execution_time_ms),
    };
  }

  return {
    project,
    container: project.containers ?? null,
    objects: (objectsRes.data ?? []) as PackableObject[],
    latestResult,
  };
}

export async function upsertProjectContainer(
  userId: string,
  projectId: string,
  containerId: string | null,
  input: {
    name: string;
    length: number;
    width: number;
    height: number;
    max_weight: number;
  }
): Promise<Container> {
  const client = requireClient();

  if (containerId) {
    const { data, error } = await client
      .from('containers')
      .update({
        name: input.name.trim(),
        length: input.length,
        width: input.width,
        height: input.height,
        max_weight: input.max_weight,
        unit: 'cm',
        weight_unit: 'kg',
      })
      .eq('id', containerId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data as Container;
  }

  const { data: created, error: createErr } = await client
    .from('containers')
    .insert({
      user_id: userId,
      name: input.name.trim(),
      length: input.length,
      width: input.width,
      height: input.height,
      max_weight: input.max_weight,
      unit: 'cm',
      weight_unit: 'kg',
    })
    .select()
    .single();

  if (createErr) throw createErr;

  const container = created as Container;
  const { error: linkErr } = await client
    .from('optimization_projects')
    .update({ container_id: container.id })
    .eq('id', projectId)
    .eq('user_id', userId);

  if (linkErr) throw linkErr;
  return container;
}

export async function createObjectItem(
  userId: string,
  projectId: string,
  input: {
    name: string;
    length: number;
    width: number;
    height: number;
    weight: number;
    quantity: number;
    color: string;
    allow_rotation?: boolean;
  }
): Promise<PackableObject> {
  const client = requireClient();
  const { data, error } = await client
    .from('objects')
    .insert({
      user_id: userId,
      project_id: projectId,
      name: input.name.trim(),
      length: input.length,
      width: input.width,
      height: input.height,
      weight: input.weight,
      quantity: input.quantity,
      color: input.color,
      allow_rotation: input.allow_rotation ?? true,
    })
    .select()
    .single();

  if (error) throw error;
  return data as PackableObject;
}

export async function updateObjectItem(
  userId: string,
  objectId: string,
  patch: Partial<{
    name: string;
    length: number;
    width: number;
    height: number;
    weight: number;
    quantity: number;
    color: string;
    allow_rotation: boolean;
  }>
): Promise<PackableObject> {
  const client = requireClient();
  const { data, error } = await client
    .from('objects')
    .update(patch)
    .eq('id', objectId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data as PackableObject;
}

export async function deleteObjectItem(userId: string, objectId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('objects')
    .delete()
    .eq('id', objectId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function saveOptimizationRun(
  userId: string,
  projectId: string,
  containerId: string | null,
  objects: PackableObject[],
  response: OptimizationRunResponse
): Promise<SavedOptimizationResult> {
  const client = requireClient();
  const weightMap = new Map(objects.map((o) => [o.id, o.weight]));
  const totalWeight = response.packed_objects.reduce(
    (sum, p) => sum + (weightMap.get(p.object_id) ?? 0),
    0
  );

  const { data: resultRow, error: resErr } = await client
    .from('optimization_results')
    .insert({
      user_id: userId,
      project_id: projectId,
      container_id: containerId,
      algorithm: response.algorithm,
      space_utilization: response.space_utilization,
      weight_utilization: response.weight_utilization,
      packed_count: response.packed_count,
      unpacked_count: response.unpacked_count,
      total_weight: totalWeight,
      execution_time_ms: response.execution_time_ms,
      status: 'completed',
      unpacked_items: response.unpacked_objects,
    })
    .select()
    .single();

  if (resErr) throw resErr;
  const saved = resultRow as SavedOptimizationResult;

  if (response.packed_objects.length > 0) {
    const placementRows = response.packed_objects.map((p, idx) => ({
      user_id: userId,
      result_id: saved.id,
      object_id: p.object_id,
      instance_index: p.instance_index,
      pos_x: p.x,
      pos_y: p.y,
      pos_z: p.z,
      dim_x: p.dim_x,
      dim_y: p.dim_y,
      dim_z: p.dim_z,
      rotation: p.rotation,
      step_order: idx,
    }));

    const { error: placeErr } = await client.from('object_placements').insert(placementRows);
    if (placeErr) {
      // Rollback parent result row to avoid partial saves
      await client.from('optimization_results').delete().eq('id', saved.id).eq('user_id', userId);
      throw placeErr;
    }
  }

  // Update project status to completed
  await client
    .from('optimization_projects')
    .update({ status: 'completed', default_algorithm: response.algorithm })
    .eq('id', projectId)
    .eq('user_id', userId);

  return saved;
}

export async function listOptimizationResults(
  userId: string,
  projectId?: string
): Promise<SavedOptimizationResult[]> {
  const client = requireClient();
  let query = client
    .from('optimization_results')
    .select('*, object_placements(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (projectId) {
    query = query.eq('project_id', projectId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as SavedOptimizationResult[];
}
