import type {
  ApiHealthStatus,
  OptimizationRunRequest,
  OptimizationRunResponse,
} from '../types';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000/api/v1';

export async function fetchApiHealth(): Promise<ApiHealthStatus> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`API health check failed (${response.status})`);
  }
  return (await response.json()) as ApiHealthStatus;
}

export async function runOptimizationApi(
  payload: OptimizationRunRequest,
  accessToken: string
): Promise<OptimizationRunResponse> {
  const response = await fetch(`${API_BASE_URL}/optimization/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let message = `Optimization request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody.detail) message = errBody.detail;
    } catch {
      // keep status fallback
    }
    throw new Error(message);
  }

  return (await response.json()) as OptimizationRunResponse;
}
