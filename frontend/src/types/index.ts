export type AlgorithmId = 'ffd' | 'bfd' | 'greedy' | 'backtracking';

export type ProjectStatus = 'draft' | 'ready' | 'completed' | 'archived';

export interface Container {
  id: string;
  user_id: string;
  name: string;
  description?: string | null;
  length: number;
  width: number;
  height: number;
  max_weight: number;
  unit: 'mm' | 'cm' | 'm' | 'in' | 'ft';
  weight_unit: 'g' | 'kg' | 'lb';
  is_template: boolean;
  created_at: string;
  updated_at: string;
}

export interface OptimizationProject {
  id: string;
  user_id: string;
  name: string;
  description?: string | null;
  container_id?: string | null;
  status: ProjectStatus;
  default_algorithm: AlgorithmId;
  created_at: string;
  updated_at: string;
  containers?: Container | null;
  objects?: Array<{ id: string }>;
}

export interface PackableObject {
  id: string;
  user_id: string;
  project_id: string;
  sku?: string | null;
  name: string;
  length: number;
  width: number;
  height: number;
  weight: number;
  quantity: number;
  color: string;
  allow_rotation: boolean;
  is_fragile: boolean;
  max_stack_weight?: number | null;
  priority: number;
  created_at?: string;
  updated_at?: string;
}

export interface ObjectPlacement {
  id?: string;
  result_id?: string;
  object_id: string;
  instance_index: number;
  x: number;
  y: number;
  z: number;
  dim_x: number;
  dim_y: number;
  dim_z: number;
  rotation: string;
  step_order?: number;
}

export interface UnpackedObject {
  object_id: string;
  instance_index: number;
  reason: string;
}

export interface OptimizationRunRequest {
  project_id: string;
  algorithm: AlgorithmId;
  container?: {
    id?: string;
    name: string;
    length: number;
    width: number;
    height: number;
    max_weight: number;
    unit?: string;
    weight_unit?: string;
  };
  objects?: Array<{
    id: string;
    name: string;
    length: number;
    width: number;
    height: number;
    weight: number;
    quantity: number;
    allow_rotation: boolean;
    is_fragile: boolean;
    max_stack_weight?: number | null;
    priority: number;
  }>;
  save_result?: boolean;
}

export interface OptimizationRunResponse {
  result_id?: string | null;
  project_id: string;
  algorithm: AlgorithmId;
  space_utilization: number;
  weight_utilization: number;
  packed_count: number;
  unpacked_count: number;
  packed_objects: ObjectPlacement[];
  unpacked_objects: UnpackedObject[];
  execution_time_ms: number;
}

export interface SavedOptimizationResult {
  id: string;
  user_id: string;
  project_id: string;
  container_id?: string | null;
  algorithm: AlgorithmId;
  space_utilization: number;
  weight_utilization: number;
  packed_count: number;
  unpacked_count: number;
  total_weight: number;
  execution_time_ms: number;
  status: string;
  unpacked_items: UnpackedObject[];
  created_at: string;
  object_placements?: Array<{
    id: string;
    object_id: string;
    instance_index: number;
    pos_x: number;
    pos_y: number;
    pos_z: number;
    dim_x: number;
    dim_y: number;
    dim_z: number;
    rotation: string;
    step_order: number;
  }>;
}

export interface ApiHealthStatus {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  supabase_configured: boolean;
}
