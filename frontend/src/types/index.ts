export type AlgorithmId = 'ffd' | 'bfd' | 'greedy' | 'backtracking';

export type ProjectStatus = 'draft' | 'ready' | 'completed' | 'archived';

export interface Container {
  id: string;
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
  name: string;
  description?: string | null;
  container_id?: string | null;
  status: ProjectStatus;
  default_algorithm: AlgorithmId;
  created_at: string;
  updated_at: string;
}

export interface PackableObject {
  id: string;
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
}

export interface ApiHealthStatus {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  supabase_configured: boolean;
}
