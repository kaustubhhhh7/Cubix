import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderKanban, MoreVertical, Plus, Search } from 'lucide-react';
import { SchemaAlert } from '../components/SchemaAlert';
import { SectionCard } from '../components/SectionCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge, statusToTone } from '../components/ui/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import {
  createProject,
  deleteProject,
  isSchemaMissingError,
  listProjects,
  updateProject,
} from '../services/cubixDb';
import type { OptimizationProject } from '../types';

export function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<OptimizationProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const [renameTarget, setRenameTarget] = useState<OptimizationProject | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renaming, setRenaming] = useState(false);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await listProjects(user.id);
      setProjects(data);
      setSchemaMissing(false);
      setError(null);
    } catch (err) {
      if (isSchemaMissingError(err)) setSchemaMissing(true);
      else setError(err instanceof Error ? err.message : 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.containers?.name.toLowerCase().includes(q) ?? false)
    );
  }, [projects, searchQuery]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newName.trim() || creating) return;
    setCreating(true);
    setError(null);
    try {
      const created = await createProject(user.id, newName.trim(), newDescription.trim());
      setNewName('');
      setNewDescription('');
      setCreateOpen(false);
      setProjects((prev) => [created, ...prev]);
    } catch (err) {
      if (isSchemaMissingError(err)) setSchemaMissing(true);
      else setError(err instanceof Error ? err.message : 'Failed to create project.');
    } finally {
      setCreating(false);
    }
  };

  const handleRenameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !renameTarget || !renameValue.trim() || renaming) return;
    setRenaming(true);
    try {
      const updated = await updateProject(user.id, renameTarget.id, { name: renameValue.trim() });
      setProjects((prev) => prev.map((p) => (p.id === renameTarget.id ? updated : p)));
      setRenameTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename project.');
    } finally {
      setRenaming(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!user) return;
    try {
      await deleteProject(user.id, projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project.');
    }
  };

  return (
    <div className="space-y-6">
      {schemaMissing && <SchemaAlert />}

      {error && (
        <div className="rounded-lg border border-[#C77D62]/40 bg-[#F5E1D5] p-4 text-xs text-[#8F4C36]">
          {error}
        </div>
      )}

      <PageHeader
        title="Project Records"
        description="Central registry of container loading plans, dimensions, and cargo manifests."
        action={
          <Button onClick={() => setCreateOpen(true)} disabled={schemaMissing}>
            <Plus className="h-4 w-4" />
            <span>Create Project</span>
          </Button>
        }
      />

      <SectionCard
        title="Registered Projects"
        description={`${filteredProjects.length} ${filteredProjects.length === 1 ? 'record' : 'records'}`}
        action={
          <div className="relative w-64">
            <Search className="absolute top-2.5 left-3 h-3.5 w-3.5 text-[#718087]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="h-8 w-full rounded-md border border-[#E5E7E2] bg-[#F8F7F2] pr-3 pl-8 text-xs text-[#263640] placeholder:text-[#929C9F] focus:border-[#426B62] focus:bg-white focus:outline-none"
            />
          </div>
        }
      >
        {loading ? (
          <p className="py-12 text-center text-xs text-[#718087]">Loading project records...</p>
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title={searchQuery ? 'No matching records' : 'No projects registered'}
            description={
              searchQuery
                ? 'Adjust your search term or clear the filter.'
                : 'Create a project record to configure container dimensions and cargo.'
            }
            action={
              !searchQuery && (
                <Button onClick={() => setCreateOpen(true)} disabled={schemaMissing}>
                  <Plus className="h-4 w-4" />
                  <span>Create Project</span>
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7E2] bg-[#F0F2EF]/60 text-xs font-medium text-[#718087]">
                  <th className="px-3 py-2.5">Project Name</th>
                  <th className="px-3 py-2.5">Container Dimensions</th>
                  <th className="px-3 py-2.5">Objects</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Last Modified</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E2]">
                {filteredProjects.map((proj) => (
                  <tr key={proj.id} className="hover:bg-[#F8F7F2]">
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/workspace/${proj.id}`)}
                        className="font-medium text-[#263640] hover:text-[#334B5E]"
                      >
                        {proj.name}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#718087]">
                      {proj.containers
                        ? `${proj.containers.length} × ${proj.containers.width} × ${proj.containers.height} cm (${proj.containers.max_weight} kg)`
                        : 'Not configured'}
                    </td>
                    <td className="px-3 py-3 text-xs font-medium text-[#263640]">
                      {proj.objects?.length ?? 0}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge label={proj.status} tone={statusToTone(proj.status)} />
                    </td>
                    <td className="px-3 py-3 text-xs text-[#718087]">
                      {new Date(proj.updated_at).toLocaleDateString()}
                    </td>
                    <td className="relative px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/workspace/${proj.id}`)}
                          className="inline-flex h-8 items-center rounded-md border border-[#E5E7E2] bg-[#DCE8F2]/60 px-3 text-xs font-medium text-[#334B5E] hover:bg-[#DCE8F2]"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId((prev) => (prev === proj.id ? null : proj.id));
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E7E2] bg-white text-[#718087] hover:bg-[#F0F2EF] hover:text-[#263640]"
                          aria-label="Project actions"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </div>

                      {openMenuId === proj.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-3 z-20 mt-1 w-40 rounded-md border border-[#E5E7E2] bg-white py-1 text-left shadow-sm"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              navigate(`/workspace/${proj.id}`);
                            }}
                            className="block w-full px-3 py-1.5 text-xs text-[#263640] hover:bg-[#F0F2EF]"
                          >
                            Open in Workspace
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setRenameTarget(proj);
                              setRenameValue(proj.name);
                            }}
                            className="block w-full px-3 py-1.5 text-xs text-[#263640] hover:bg-[#F0F2EF]"
                          >
                            Rename Project
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              void handleDelete(proj.id);
                            }}
                            className="block w-full px-3 py-1.5 text-xs text-[#C77D62] hover:bg-[#F5E1D5]/50"
                          >
                            Delete Project
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal
        open={createOpen}
        title="Create Project Record"
        description="A default 120 × 100 × 100 cm container will be attached and can be edited in the workspace."
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Project Name"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Port Depot Dispatch #14"
          />
          <Input
            label="Description (optional)"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="Notes about cargo or destination"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={renameTarget !== null}
        title="Rename Project"
        onClose={() => setRenameTarget(null)}
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <Input
            label="Project Name"
            required
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={renaming}>
              {renaming ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
