import React, { useState, useEffect } from 'react';
import { Workflow, WorkflowVersion } from '../types';
import { GitCommit, History, Clock, User, ArrowLeftRight, RotateCcw, Activity } from 'lucide-react';

interface VersionControlProps {
  workflow: Workflow;
  onRefreshWorkspace: () => void;
}

export default function VersionControl({ workflow, onRefreshWorkspace }: VersionControlProps) {
  const [versions, setVersions] = useState<WorkflowVersion[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isReverting, setIsReverting] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchVersions = async () => {
    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`/api/versions?workflowId=${workflow.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const list = await res.json();
        setVersions(list);
      }
    } catch (e) {
      console.error("Could not fetch version history logs", e);
    }
  };

  useEffect(() => {
    fetchVersions();
    // Pre-populate some placeholder version name
    setName(`v${(versions.length + 1.0).toFixed(1)} - Custom Update`);
    setSuccessMsg('');
  }, [workflow, versions.length]);

  const handleSaveVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    setSuccessMsg('');
    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch('/api/versions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          workflowId: workflow.id,
          name,
          description
        })
      });

      if (res.ok) {
        setSuccessMsg('Checkpoint snapshot saved successfully.');
        setDescription('');
        fetchVersions();
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error("Save version error", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRevertVersion = async (version: WorkflowVersion) => {
    if (!window.confirm(`Are you sure you want to revert active canvas and settings to [${version.name}]? Current unsaved adjustments may be overwritten.`)) {
      return;
    }

    setIsReverting(version.id);
    setSuccessMsg('');
    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`/api/versions/${version.id}/revert`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        setSuccessMsg(`Workflow restored to checkpoint: ${version.name}`);
        onRefreshWorkspace();
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (e) {
      console.error("Revert error", e);
    } finally {
      setIsReverting(null);
    }
  };

  return (
    <div id="version-control-pipeline" className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl text-slate-100 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <GitCommit className="w-5 h-5 text-indigo-400 rotate-90" />
            Workflow Integration & Version Control
          </h2>
          <p className="text-xs text-slate-400 mt-1">Publish saved snapshot checkpoints to timeline history, and roll back easily.</p>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 p-4 rounded-xl text-xs font-semibold animate-pulse flex items-center gap-2">
          <span>●</span>
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Form Panel: Publish/Commit Version (Span 1) */}
        <div className="bg-slate-950 p-5 rounded-xl border border-slate-850 h-fit space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <span>Commit Canvas Checkpoint</span>
          </h3>
          
          <form onSubmit={handleSaveVersion} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Checkpoint Brand / Tag</label>
              <input 
                type="text"
                placeholder="e.g. v1.1 - Added routing edge"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Change Log Notes</label>
              <textarea 
                placeholder="Describe modifications made to prompt instructions, safety settings, or node layouts..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full h-24 bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-lg transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Activity className="w-3.5 h-3.5 animate-spin" />
                  Saving Checkpoint...
                </>
              ) : (
                <>
                  <GitCommit className="w-3.5 h-3.5" />
                  Save New Version
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Audit Log timeline list: Historical Snapshots (Span 2) */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <History className="w-4 h-4 text-slate-400" />
            Audit Checkpoint Timberline ({versions.length} versions published)
          </h3>

          {versions.length === 0 ? (
            <div className="text-center py-12 bg-slate-950/40 border border-slate-850 rounded-xl space-y-2">
              <Clock className="w-8 h-8 text-slate-600 mx-auto animate-pulse" />
              <p className="text-xs text-slate-500">No snapshots archived for this workflow yet.</p>
              <p className="text-[11px] text-slate-600">Provide a version tag on the left to save your first snapshot copy.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {versions.map((ver) => (
                <div key={ver.id} className="bg-slate-950/80 p-4 rounded-xl border border-slate-850 hover:border-slate-800 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1 md:max-w-[70%]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-xs text-indigo-400 font-mono bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-900/30">
                        {ver.name}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(ver.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans">{ver.description}</p>
                    <div className="flex items-center gap-3.5 pt-1 text-[10px] text-slate-500 font-mono font-bold uppercase tracking-wider">
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-600" />
                        Author: <strong className="text-slate-400">{ver.author}</strong>
                      </span>
                      <span>•</span>
                      <span>Snapshot Size: {ver.workflow.nodes.length} Nodes</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRevertVersion(ver)}
                    disabled={isReverting !== null}
                    className="w-full md:w-auto flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all cursor-pointer active:scale-95 shrink-0"
                  >
                    {isReverting === ver.id ? (
                      <>
                        <Activity className="w-3.5 h-3.5 animate-spin text-slate-400" />
                        Reverting...
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
                        Revert Active
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
