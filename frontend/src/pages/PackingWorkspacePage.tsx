import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Box,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  GitCompareArrows,
  Loader2,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { SchemaAlert } from '../components/SchemaAlert';
import { SectionCard } from '../components/SectionCard';
import { Button } from '../components/ui/Button';
import { ColorPickerPopover } from '../components/ui/ColorPickerPopover';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { runOptimizationApi } from '../services/api';
import {
  createObjectItem,
  createProject,
  deleteObjectItem,
  isSchemaMissingError,
  listProjects,
  loadProjectWorkspace,
  pickObjectColor,
  saveOptimizationRun,
  updateObjectItem,
  upsertProjectContainer,
} from '../services/cubixDb';
import { ContainerPreview, placementKey } from '../three/ContainerPreview';
import { exportPackingToGlb } from '../three/exportToBlender';
import { downloadExcelReport, downloadPdfReport } from '../utils/exportReports';
import type {
  AlgorithmId,
  ObjectPlacement,
  OptimizationProject,
  OptimizationRunResponse,
  PackableObject,
} from '../types';

const ALGORITHMS: Array<{ id: AlgorithmId; label: string }> = [
  { id: 'ffd', label: 'First Fit Decreasing (FFD)' },
  { id: 'bfd', label: 'Best Fit Decreasing (BFD)' },
  { id: 'greedy', label: 'Greedy Heuristic' },
  { id: 'backtracking', label: 'Backtracking Search' },
];

const CONTAINER_PRESETS: Array<{
  id: string;
  label: string;
  name: string;
  length: number;
  width: number;
  height: number;
  maxWeight: number;
}> = [
  {
    id: 'ship-20',
    label: 'Ship – 20 ft Standard (590×235×239 cm)',
    name: 'Ship 20ft ISO Container',
    length: 590,
    width: 235,
    height: 239,
    maxWeight: 28200,
  },
  {
    id: 'ship-40',
    label: 'Ship – 40 ft Standard (1203×235×239 cm)',
    name: 'Ship 40ft ISO Container',
    length: 1203,
    width: 235,
    height: 239,
    maxWeight: 26700,
  },
  {
    id: 'ship-40hc',
    label: 'Ship – 40 ft High Cube (1203×235×269 cm)',
    name: 'Ship 40ft High Cube',
    length: 1203,
    width: 235,
    height: 269,
    maxWeight: 26500,
  },
  {
    id: 'train-20',
    label: 'Train – 20 ft Rail Container (590×235×239 cm)',
    name: 'Train 20ft Rail Container',
    length: 590,
    width: 235,
    height: 239,
    maxWeight: 30480,
  },
  {
    id: 'train-40hc',
    label: 'Train – 40 ft Rail High Cube (1203×235×270 cm)',
    name: 'Train 40ft Rail High Cube',
    length: 1203,
    width: 235,
    height: 270,
    maxWeight: 30480,
  },
  {
    id: 'train-boxcar',
    label: 'Train – Freight Wagon (1400×260×260 cm)',
    name: 'Train Freight Wagon',
    length: 1400,
    width: 260,
    height: 260,
    maxWeight: 60000,
  },
];

export function PackingWorkspacePage() {
  const { projectId } = useParams<{ projectId?: string }>();
  const { user, session } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<OptimizationProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>(projectId ?? '');
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [containerId, setContainerId] = useState<string | null>(null);
  const [containerName, setContainerName] = useState('Standard Container');
  const [containerLength, setContainerLength] = useState<number>(120);
  const [containerWidth, setContainerWidth] = useState<number>(100);
  const [containerHeight, setContainerHeight] = useState<number>(100);
  const [containerMaxWeight, setContainerMaxWeight] = useState<number>(500);
  const [savingContainer, setSavingContainer] = useState(false);

  const [objects, setObjects] = useState<PackableObject[]>([]);
  const [addingObject, setAddingObject] = useState(false);

  const [selectedAlgorithm, setSelectedAlgorithm] = useState<AlgorithmId>('ffd');
  const [running, setRunning] = useState(false);
  const [latestResult, setLatestResult] = useState<OptimizationRunResponse | null>(null);
  const [selectedPlacement, setSelectedPlacement] = useState<ObjectPlacement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const userId = user?.id;

  const loadWorkspace = useCallback(
    async (targetProjectId: string) => {
      if (!userId || !targetProjectId) return;
      setLoading(true);
      try {
        const ws = await loadProjectWorkspace(userId, targetProjectId);
        setActiveProjectId(ws.project.id);
        setSelectedAlgorithm(ws.project.default_algorithm ?? 'ffd');

        if (ws.container) {
          setContainerId(ws.container.id);
          setContainerName(ws.container.name);
          setContainerLength(Number(ws.container.length));
          setContainerWidth(Number(ws.container.width));
          setContainerHeight(Number(ws.container.height));
          setContainerMaxWeight(Number(ws.container.max_weight));
        } else {
          setContainerId(null);
        }

        setObjects(ws.objects);
        setLatestResult(ws.latestResult);
        setSelectedPlacement(null);
        setSchemaMissing(false);
        setError(null);
      } catch (err) {
        if (isSchemaMissingError(err)) setSchemaMissing(true);
        else setError(err instanceof Error ? err.message : 'Failed to load workspace.');
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    if (!userId) return;
    let active = true;
    listProjects(userId)
      .then((list) => {
        if (!active) return;
        setProjects(list);
        const chosen = projectId || list[0]?.id || '';
        if (chosen) {
          setActiveProjectId(chosen);
          void loadWorkspace(chosen);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (isSchemaMissingError(err)) setSchemaMissing(true);
        else setError(err instanceof Error ? err.message : 'Failed to load projects.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, projectId, loadWorkspace]);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 4500);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const handleCreateDefaultProject = async () => {
    if (!user) return;
    try {
      const created = await createProject(user.id, 'New Shipment Plan');
      setProjects((prev) => [created, ...prev]);
      navigate(`/workspace/${created.id}`);
    } catch (err) {
      if (isSchemaMissingError(err)) setSchemaMissing(true);
      else setError(err instanceof Error ? err.message : 'Failed to create project.');
    }
  };

  const validateContainerForm = (): string | null => {
    if (!containerName.trim()) return 'Container name is required.';
    if (containerLength <= 0 || containerWidth <= 0 || containerHeight <= 0) {
      return 'Container dimensions (Length, Width, Height) must be greater than 0 cm.';
    }
    if (containerMaxWeight <= 0) return 'Maximum weight must be greater than 0 kg.';
    return null;
  };

  const handleSaveContainer = async () => {
    if (!user || !activeProjectId) return;
    const validationErr = validateContainerForm();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSavingContainer(true);
    setError(null);
    setStatusMessage(null);
    try {
      const saved = await upsertProjectContainer(user.id, activeProjectId, containerId, {
        name: containerName,
        length: containerLength,
        width: containerWidth,
        height: containerHeight,
        max_weight: containerMaxWeight,
      });
      setContainerId(saved.id);
      setStatusMessage('Container specifications saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save container.');
    } finally {
      setSavingContainer(false);
    }
  };

  const handleAddObject = async () => {
    if (!user || !activeProjectId || addingObject) return;
    setAddingObject(true);
    setError(null);
    try {
      const created = await createObjectItem(user.id, activeProjectId, {
        name: `Cargo ${objects.length + 1}`,
        length: 30,
        width: 30,
        height: 30,
        weight: 10,
        quantity: 1,
        color: pickObjectColor(objects.length),
      });
      setObjects((prev) => [...prev, created]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add object.');
    } finally {
      setAddingObject(false);
    }
  };

  const handleObjectFieldChange = (
    objectId: string,
    field: keyof PackableObject,
    value: string | number
  ) => {
    setObjects((prev) =>
      prev.map((obj) => (obj.id === objectId ? { ...obj, [field]: value } : obj))
    );
  };

  const handlePersistObjectRow = async (obj: PackableObject) => {
    if (!user) return;
    if (
      !obj.name.trim() ||
      obj.length <= 0 ||
      obj.width <= 0 ||
      obj.height <= 0 ||
      obj.weight < 0 ||
      obj.quantity < 1
    ) {
      setError(
        `Invalid values for "${obj.name || 'Object'}": dimensions > 0, weight >= 0, quantity >= 1.`
      );
      return;
    }
    try {
      await updateObjectItem(user.id, obj.id, {
        name: obj.name.trim(),
        length: obj.length,
        width: obj.width,
        height: obj.height,
        weight: obj.weight,
        quantity: obj.quantity,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update object.');
    }
  };

  const handleDeleteObject = async (objectId: string) => {
    if (!user) return;
    try {
      await deleteObjectItem(user.id, objectId);
      setObjects((prev) => prev.filter((o) => o.id !== objectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete object.');
    }
  };

  const handleChangeObjectColor = async (objectId: string, nextColor: string) => {
    setObjects((prev) =>
      prev.map((obj) => (obj.id === objectId ? { ...obj, color: nextColor } : obj))
    );
    if (!user) return;
    try {
      await updateObjectItem(user.id, objectId, { color: nextColor });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update object colour.');
    }
  };

  const validateBeforeRun = (): string | null => {
    const cErr = validateContainerForm();
    if (cErr) return cErr;
    if (objects.length === 0) return 'Add at least one object before running optimization.';
    for (const obj of objects) {
      if (!obj.name.trim()) return 'Every object must have a name.';
      if (obj.length <= 0 || obj.width <= 0 || obj.height <= 0) {
        return `Object "${obj.name}" must have positive dimensions.`;
      }
      if (obj.weight < 0) return `Object "${obj.name}" cannot have negative weight.`;
      if (obj.quantity < 1 || !Number.isInteger(obj.quantity)) {
        return `Object "${obj.name}" quantity must be an integer >= 1.`;
      }
    }
    if (!session?.access_token) return 'Missing authentication token. Please sign in again.';
    return null;
  };

  const executeAlgorithms = async (algorithmsToRun: AlgorithmId[]) => {
    if (!user || !activeProjectId || running) return;
    const validationErr = validateBeforeRun();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setRunning(true);
    setError(null);
    setStatusMessage(null);

    try {
      const savedContainer = await upsertProjectContainer(user.id, activeProjectId, containerId, {
        name: containerName,
        length: containerLength,
        width: containerWidth,
        height: containerHeight,
        max_weight: containerMaxWeight,
      });
      setContainerId(savedContainer.id);

      let lastResponse: OptimizationRunResponse | null = null;
      for (const algo of algorithmsToRun) {
        const res = await runOptimizationApi(
          {
            project_id: activeProjectId,
            algorithm: algo,
            container: {
              id: savedContainer.id,
              name: containerName,
              length: containerLength,
              width: containerWidth,
              height: containerHeight,
              max_weight: containerMaxWeight,
              unit: 'cm',
              weight_unit: 'kg',
            },
            objects: objects.map((o) => ({
              id: o.id,
              name: o.name,
              length: o.length,
              width: o.width,
              height: o.height,
              weight: o.weight,
              quantity: o.quantity,
              allow_rotation: o.allow_rotation,
              is_fragile: o.is_fragile,
              max_stack_weight: o.max_stack_weight ?? null,
              priority: o.priority,
            })),
            save_result: false,
          },
          session!.access_token
        );

        await saveOptimizationRun(user.id, activeProjectId, savedContainer.id, objects, res);
        lastResponse = res;
      }

      if (lastResponse) {
        setLatestResult(lastResponse);
        setSelectedPlacement(null);
        setStatusMessage(
          algorithmsToRun.length > 1
            ? 'All 4 algorithms executed and saved. View full report in Results & Comparison.'
            : `Optimization complete (${lastResponse.algorithm.toUpperCase()}): ${lastResponse.space_utilization.toFixed(1)}% space utilized.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Optimization execution failed.');
    } finally {
      setRunning(false);
    }
  };

  if (!loading && !activeProjectId && !schemaMissing) {
    return (
      <EmptyState
        icon={Box}
        title="No Project Selected"
        description="Create a shipment record to configure container dimensions, add cargo, and run 3D packing."
        action={
          <Button onClick={() => void handleCreateDefaultProject()}>
            <Plus className="h-4 w-4" />
            <span>Create Packing Project</span>
          </Button>
        }
      />
    );
  }

  const objectNameMap = new Map(objects.map((o) => [o.id, o.name]));
  const totalVolumeCm3 = containerLength * containerWidth * containerHeight;

  return (
    <div className="space-y-4">
      {schemaMissing && <SchemaAlert />}

      {/* Floating Theme-Matched Toast Notifications (slide in from left) */}
      {(error || statusMessage) && (
        <div className="fixed bottom-6 left-6 z-50 flex w-full max-w-sm flex-col gap-2.5">
          {error && (
            <div className="animate-toast-in-left relative overflow-hidden rounded-lg border border-[#C77D62]/45 border-l-4 border-l-[#C77D62] bg-white px-4 py-3.5 text-xs text-[#263640] shadow-[0_10px_28px_rgba(38,54,64,0.14)]">
              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F5E1D5] text-[#8F4C36]">
                  <AlertCircle className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#263640]">Action Required</p>
                  <p className="mt-0.5 leading-relaxed text-[#718087]">{error}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="rounded p-1 text-[#718087] transition-colors hover:bg-[#F0F2EF] hover:text-[#263640]"
                  aria-label="Dismiss error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {statusMessage && (
            <div className="animate-toast-in-left relative overflow-hidden rounded-lg border border-[#426B62]/35 border-l-4 border-l-[#426B62] bg-white px-4 py-3.5 text-xs text-[#263640] shadow-[0_10px_28px_rgba(38,54,64,0.14)]">
              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#DDEBE2] text-[#426B62]">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#263640]">Status Update</p>
                  <p className="mt-0.5 leading-relaxed text-[#718087]">{statusMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusMessage(null)}
                  className="rounded p-1 text-[#718087] transition-colors hover:bg-[#F0F2EF] hover:text-[#263640]"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="animate-toast-progress absolute right-0 bottom-0 left-0 h-0.5 bg-[#426B62]" />
            </div>
          )}
        </div>
      )}

      {/* Project Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E7E2] bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-[#718087]">Active Record</span>
          <select
            value={activeProjectId}
            onChange={(e) => navigate(`/workspace/${e.target.value}`)}
            className="h-8 rounded-md border border-[#E5E7E2] bg-[#F8F7F2] px-3 text-sm font-medium text-[#263640] focus:border-[#426B62] focus:bg-white focus:outline-none"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-[#718087]">Standard Units: cm / kg</span>
      </div>

      {/* Three-Panel Engineering Layout */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* LEFT PANEL – INPUT DETAILS */}
        <div className="space-y-4 xl:col-span-4">
          <SectionCard
            tone="mint"
            title="Container Details"
            description="Dimensions (cm) & max payload (kg)"
            action={
              <Button
                variant="forest"
                size="sm"
                disabled={savingContainer || schemaMissing}
                onClick={() => void handleSaveContainer()}
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingContainer ? 'Saving...' : 'Save Changes'}</span>
              </Button>
            }
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Container Name"
                  value={containerName}
                  onChange={(e) => setContainerName(e.target.value)}
                />
                <Select
                  label="Standard Preset (Ship / Train)"
                  value={
                    CONTAINER_PRESETS.find(
                      (p) =>
                        p.length === containerLength &&
                        p.width === containerWidth &&
                        p.height === containerHeight &&
                        p.maxWeight === containerMaxWeight
                    )?.id ?? 'custom'
                  }
                  onChange={(e) => {
                    const preset = CONTAINER_PRESETS.find((p) => p.id === e.target.value);
                    if (!preset) return;
                    setContainerName(preset.name);
                    setContainerLength(preset.length);
                    setContainerWidth(preset.width);
                    setContainerHeight(preset.height);
                    setContainerMaxWeight(preset.maxWeight);
                  }}
                >
                  <option value="custom">Custom Dimensions</option>
                  {CONTAINER_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Length (cm)"
                  type="number"
                  min={1}
                  step="any"
                  value={containerLength}
                  onChange={(e) => setContainerLength(Number(e.target.value))}
                />
                <Input
                  label="Width (cm)"
                  type="number"
                  min={1}
                  step="any"
                  value={containerWidth}
                  onChange={(e) => setContainerWidth(Number(e.target.value))}
                />
                <Input
                  label="Height (cm)"
                  type="number"
                  min={1}
                  step="any"
                  value={containerHeight}
                  onChange={(e) => setContainerHeight(Number(e.target.value))}
                />
                <Input
                  label="Max Weight (kg)"
                  type="number"
                  min={1}
                  step="any"
                  value={containerMaxWeight}
                  onChange={(e) => setContainerMaxWeight(Number(e.target.value))}
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Object Inventory"
            description="Editable cargo manifest (cm, kg)"
            action={
              <Button
                variant="yellow"
                size="sm"
                disabled={addingObject || schemaMissing}
                onClick={() => void handleAddObject()}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Object</span>
              </Button>
            }
          >
            {objects.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#718087]">
                No objects added. Click &ldquo;Add Object&rdquo; to build your cargo list.
              </p>
            ) : (
              <div className="h-[248px] overflow-y-auto overflow-x-hidden pr-1">
                <table className="w-full table-fixed text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-white">
                    <tr className="border-b border-[#E5E7E2] text-[#718087]">
                      <th className="w-[30%] pb-2 pr-1">Object</th>
                      <th className="w-[11.5%] pb-2 pr-1">L</th>
                      <th className="w-[11.5%] pb-2 pr-1">W</th>
                      <th className="w-[11.5%] pb-2 pr-1">H</th>
                      <th className="w-[11.5%] pb-2 pr-1">Wt</th>
                      <th className="w-[11.5%] pb-2 pr-1">Qty</th>
                      <th className="w-[12.5%] pb-2 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7E2]">
                    {objects.map((obj, idx) => (
                      <tr key={obj.id}>
                        <td className="py-2 pr-1">
                          <div className="flex items-center gap-1.5">
                            <ColorPickerPopover
                              value={obj.color || pickObjectColor(idx)}
                              onChange={(nextColor) => void handleChangeObjectColor(obj.id, nextColor)}
                            />
                            <input
                              type="text"
                              value={obj.name}
                              onChange={(e) =>
                                handleObjectFieldChange(obj.id, 'name', e.target.value)
                              }
                              onBlur={() => void handlePersistObjectRow(obj)}
                              className="h-7 w-full min-w-0 rounded border border-[#E5E7E2] bg-white px-1.5 text-xs text-[#263640] focus:border-[#426B62] focus:outline-none"
                            />
                          </div>
                        </td>
                        <td className="py-2 pr-1">
                          <input
                            type="number"
                            min={0.1}
                            step="any"
                            value={obj.length}
                            onChange={(e) =>
                              handleObjectFieldChange(obj.id, 'length', Number(e.target.value))
                            }
                            onBlur={() => void handlePersistObjectRow(obj)}
                            className="h-7 w-full min-w-0 rounded border border-[#E5E7E2] bg-white px-1 text-xs text-[#263640] focus:border-[#426B62] focus:outline-none"
                          />
                        </td>
                        <td className="py-2 pr-1">
                          <input
                            type="number"
                            min={0.1}
                            step="any"
                            value={obj.width}
                            onChange={(e) =>
                              handleObjectFieldChange(obj.id, 'width', Number(e.target.value))
                            }
                            onBlur={() => void handlePersistObjectRow(obj)}
                            className="h-7 w-full min-w-0 rounded border border-[#E5E7E2] bg-white px-1 text-xs text-[#263640] focus:border-[#426B62] focus:outline-none"
                          />
                        </td>
                        <td className="py-2 pr-1">
                          <input
                            type="number"
                            min={0.1}
                            step="any"
                            value={obj.height}
                            onChange={(e) =>
                              handleObjectFieldChange(obj.id, 'height', Number(e.target.value))
                            }
                            onBlur={() => void handlePersistObjectRow(obj)}
                            className="h-7 w-full min-w-0 rounded border border-[#E5E7E2] bg-white px-1 text-xs text-[#263640] focus:border-[#426B62] focus:outline-none"
                          />
                        </td>
                        <td className="py-2 pr-1">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={obj.weight}
                            onChange={(e) =>
                              handleObjectFieldChange(obj.id, 'weight', Number(e.target.value))
                            }
                            onBlur={() => void handlePersistObjectRow(obj)}
                            className="h-7 w-full min-w-0 rounded border border-[#E5E7E2] bg-white px-1 text-xs text-[#263640] focus:border-[#426B62] focus:outline-none"
                          />
                        </td>
                        <td className="py-2 pr-1">
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={obj.quantity}
                            onChange={(e) =>
                              handleObjectFieldChange(obj.id, 'quantity', Number(e.target.value))
                            }
                            onBlur={() => void handlePersistObjectRow(obj)}
                            className="h-7 w-full min-w-0 rounded border border-[#E5E7E2] bg-white px-1 text-xs text-[#263640] focus:border-[#426B62] focus:outline-none"
                          />
                        </td>
                        <td className="py-2 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDeleteObject(obj.id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E5E7E2] text-[#718087] hover:border-[#C77D62]/50 hover:bg-[#F5E1D5]/50 hover:text-[#8F4C36]"
                            aria-label="Delete object"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>

        {/* CENTER PANEL – 3D CONTAINER VIEW */}
        <div className="space-y-4 xl:col-span-5">
          <SectionCard
            title="3D Container View"
            description="Drag to rotate • Scroll to zoom • Hover any box to inspect details"
            action={
              <Button
                variant="lavender"
                size="sm"
                onClick={() =>
                  void exportPackingToGlb({
                    containerName,
                    length: containerLength,
                    width: containerWidth,
                    height: containerHeight,
                    placements: latestResult?.packed_objects ?? [],
                    objects,
                  })
                }
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .GLB</span>
              </Button>
            }
          >
            <div ref={viewportRef}>
              <ContainerPreview
                length={containerLength}
                width={containerWidth}
                height={containerHeight}
                placements={latestResult?.packed_objects ?? []}
                objects={objects}
                selectedPlacementKey={selectedPlacement ? placementKey(selectedPlacement) : null}
                onSelectPlacement={setSelectedPlacement}
              />
            </div>
          </SectionCard>

          {latestResult && latestResult.unpacked_objects.length > 0 && (
            <SectionCard
              title={`Unpacked Objects (${latestResult.unpacked_objects.length})`}
              description="Items that did not fit within container boundaries, weight, or stacking constraints"
            >
              <div className="max-h-[220px] divide-y divide-[#E5E7E2] overflow-y-auto rounded-md border border-[#E5E7E2] bg-[#F8F7F2]/60">
                {Object.values(
                  latestResult.unpacked_objects.reduce<
                    Record<
                      string,
                      {
                        key: string;
                        objectId: string;
                        name: string;
                        color: string;
                        reason: string;
                        instances: number[];
                      }
                    >
                  >((acc, u) => {
                    const groupKey = `${u.object_id}::${u.reason}`;
                    const obj = objects.find((o) => o.id === u.object_id);
                    const objIdx = objects.findIndex((o) => o.id === u.object_id);
                    if (!acc[groupKey]) {
                      acc[groupKey] = {
                        key: groupKey,
                        objectId: u.object_id,
                        name: objectNameMap.get(u.object_id) ?? 'Cargo',
                        color: obj?.color || (objIdx >= 0 ? pickObjectColor(objIdx) : '#C77D62'),
                        reason: u.reason,
                        instances: [],
                      };
                    }
                    acc[groupKey].instances.push(u.instance_index + 1);
                    return acc;
                  }, {})
                ).map((group) => (
                  <div
                    key={group.key}
                    className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-xs border border-[#263640]/15"
                        style={{ backgroundColor: group.color }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#263640]">{group.name}</span>
                          <span className="text-[11px] text-[#718087]">
                            ({group.instances.map((n) => `#${n}`).join(', ')})
                          </span>
                        </div>
                        <p className="mt-0.5 text-[#718087]">{group.reason}</p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#C77D62]/30 bg-[#F5E1D5] px-2 py-0.5 text-[11px] font-semibold text-[#7D412D]">
                      <AlertTriangle className="h-3 w-3" />
                      {group.instances.length}×
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>

        {/* RIGHT PANEL – OPTIMIZATION SUMMARY */}
        <div className="space-y-5 xl:col-span-3">
          <SectionCard title="Optimization Controls" description="Select packing solver & run">
            <div className="space-y-3">
              <Select
                label="Packing Algorithm"
                value={selectedAlgorithm}
                onChange={(e) => setSelectedAlgorithm(e.target.value as AlgorithmId)}
                disabled={running}
              >
                {ALGORITHMS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>

              <Button
                className="w-full"
                disabled={running || loading || schemaMissing}
                onClick={() => void executeAlgorithms([selectedAlgorithm])}
              >
                {running ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                <span>{running ? 'Optimizing...' : 'Optimize Storage'}</span>
              </Button>

              <Button
                variant="blue"
                className="w-full"
                disabled={running || loading || schemaMissing}
                onClick={() => void executeAlgorithms(['ffd', 'bfd', 'greedy', 'backtracking'])}
              >
                <GitCompareArrows className="h-4 w-4 text-[#334B5E]" />
                <span>Compare Algorithms</span>
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Optimization Summary" description="Container capacity & metrics">
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#718087]">Container Capacity</span>
                <span className="font-medium text-[#263640]">
                  {(totalVolumeCm3 / 1_000_000).toFixed(2)} m³ / {containerMaxWeight} kg
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#718087]">Selected Algorithm</span>
                <span className="font-semibold text-[#334B5E] uppercase">
                  {latestResult ? latestResult.algorithm : selectedAlgorithm}
                </span>
              </div>

              <hr className="border-[#E5E7E2]" />

              {!latestResult ? (
                <p className="py-2 text-center text-[#718087]">
                  Click &ldquo;Optimize Storage&rdquo; to calculate placements and utilization.
                </p>
              ) : (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[#718087]">Space Utilization</span>
                      <StatusBadge
                        label={`${latestResult.space_utilization.toFixed(1)}%`}
                        tone="sage"
                      />
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DDEBE2]">
                      <div
                        className="h-full rounded-full bg-[#426B62] transition-all duration-300"
                        style={{ width: `${Math.min(100, latestResult.space_utilization)}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[#718087]">Weight Utilization</span>
                      <StatusBadge
                        label={`${latestResult.weight_utilization.toFixed(1)}%`}
                        tone="blue"
                      />
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE8F2]">
                      <div
                        className="h-full rounded-full bg-[#334B5E] transition-all duration-300"
                        style={{ width: `${Math.min(100, latestResult.weight_utilization)}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#718087]">Packed Objects</span>
                    <span className="font-semibold text-[#426B62]">
                      {latestResult.packed_count}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#718087]">Unpacked Objects</span>
                    <span className="font-semibold text-[#8F4C36]">
                      {latestResult.unpacked_count}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#718087]">Execution Time</span>
                    <span className="font-medium text-[#263640]">
                      {latestResult.execution_time_ms.toFixed(2)} ms
                    </span>
                  </div>
                </>
              )}

              <hr className="border-[#E5E7E2]" />

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Button
                  variant="pdf"
                  size="sm"
                  className="h-9"
                  disabled={!latestResult}
                  onClick={() => {
                    if (!latestResult) return;
                    const canvas = viewportRef.current?.querySelector('canvas');
                    const snapshotDataUrl = canvas ? canvas.toDataURL('image/png') : null;
                    downloadPdfReport({
                      containerName,
                      length: containerLength,
                      width: containerWidth,
                      height: containerHeight,
                      maxWeight: containerMaxWeight,
                      algorithm: latestResult.algorithm,
                      spaceUtilization: latestResult.space_utilization,
                      weightUtilization: latestResult.weight_utilization,
                      packedCount: latestResult.packed_count,
                      unpackedCount: latestResult.unpacked_count,
                      executionTimeMs: latestResult.execution_time_ms,
                      placements: latestResult.packed_objects,
                      unpacked: latestResult.unpacked_objects,
                      objects,
                      snapshotDataUrl,
                    });
                  }}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>PDF Report</span>
                </Button>

                <Button
                  variant="excel"
                  size="sm"
                  className="h-9"
                  disabled={!latestResult}
                  onClick={() => {
                    if (!latestResult) return;
                    downloadExcelReport({
                      containerName,
                      length: containerLength,
                      width: containerWidth,
                      height: containerHeight,
                      maxWeight: containerMaxWeight,
                      algorithm: latestResult.algorithm,
                      spaceUtilization: latestResult.space_utilization,
                      weightUtilization: latestResult.weight_utilization,
                      packedCount: latestResult.packed_count,
                      unpackedCount: latestResult.unpacked_count,
                      executionTimeMs: latestResult.execution_time_ms,
                      placements: latestResult.packed_objects,
                      unpacked: latestResult.unpacked_objects,
                      objects,
                    });
                  }}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Excel Report</span>
                </Button>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
