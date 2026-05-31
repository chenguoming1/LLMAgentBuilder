import React, { useState, useEffect } from 'react';
import { Workflow, WorkflowNode, WorkflowEdge, TestSuite, EvaluationReport } from './types';
import Canvas from './components/Canvas';
import NodeSettings from './components/NodeSettings';
import AgentRunner from './components/AgentRunner';
import TestingStudio from './components/TestingStudio';
import Templates from './components/Templates';
import VersionControl from './components/VersionControl';
import { 
  Layers, 
  Bot, 
  Beaker, 
  Terminal, 
  RefreshCw, 
  Sparkles, 
  AlertCircle, 
  GitMerge, 
  LogOut, 
  Key, 
  Mail, 
  User as UserIcon, 
  Lock,
  Compass,
  ArrowRight,
  Edit2
} from 'lucide-react';

export default function App() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [testSuites, setTestSuites] = useState<TestSuite[]>([]);
  const [reports, setReports] = useState<EvaluationReport[]>([]);
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(null);
  
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'canvas' | 'playground' | 'evaluator' | 'versions'>('canvas');
  const [isGeminiEnabled, setIsGeminiEnabled] = useState(false);
  
  const [activeExecutionNodeId, setActiveExecutionNodeId] = useState<string | null>(null);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Dynamic templates list refresh states
  const [templatesRefreshTrigger, setTemplatesRefreshTrigger] = useState(0);
  const [isSavingAsTemplate, setIsSavingAsTemplate] = useState(false);
  const [templateSaveSuccess, setTemplateSaveSuccess] = useState(false);

  // Inline flow renaming/editing states
  const [isEditingFlowName, setIsEditingFlowName] = useState(false);
  const [flowNameInput, setFlowNameInput] = useState('');
  const [isEditingFlowDesc, setIsEditingFlowDesc] = useState(false);
  const [flowDescInput, setFlowDescInput] = useState('');

  // Authentication states
  const [currentUser, setCurrentUser] = useState<{ email: string; name?: string } | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Authenticated Workspace State Fetching
  const fetchWorkspace = async (tokenOverride?: string) => {
    const token = tokenOverride || localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch('/api/workspace', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setWorkflows(data.workflows);
        setTestSuites(data.testSuites);
        setReports(data.reports);
        setIsGeminiEnabled(data.isGeminiEnabled);
        
        if (data.workflows.length > 0) {
          // Keep active selection or fallback to first
          setActiveWorkflowId(prev => {
            const exists = data.workflows.some((w: Workflow) => w.id === prev);
            return exists ? prev : data.workflows[0].id;
          });
        }
      } else if (res.status === 401) {
        handleLogout();
      }
    } catch (e) {
      console.error("Workspace fetch failed", e);
    }
  };

  // Re-verify authorization on boot
  const checkAuthSession = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setAuthChecking(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const body = await res.json();
        setCurrentUser(body.user);
        await fetchWorkspace(token);
      } else {
        localStorage.removeItem('token');
        setCurrentUser(null);
      }
    } catch {
      localStorage.removeItem('token');
      setCurrentUser(null);
    } finally {
      setAuthChecking(false);
    }
  };

  useEffect(() => {
    checkAuthSession();
  }, []);

  const activeWorkflow = workflows.find(w => w.id === activeWorkflowId) || workflows[0];

  useEffect(() => {
    setIsEditingFlowName(false);
    setIsEditingFlowDesc(false);
  }, [activeWorkflowId]);

  const handleRenameWorkflow = async (newName: string) => {
    if (!activeWorkflow || !newName.trim()) return;
    const updatedWorkflow = { ...activeWorkflow, name: newName.trim() };
    setWorkflows(workflows.map(w => w.id === activeWorkflowId ? updatedWorkflow : w));
    autoSaveWorkflow(updatedWorkflow);
  };

  const handleUpdateDesc = async (newDesc: string) => {
    if (!activeWorkflow) return;
    const updatedWorkflow = { ...activeWorkflow, description: newDesc.trim() };
    setWorkflows(workflows.map(w => w.id === activeWorkflowId ? updatedWorkflow : w));
    autoSaveWorkflow(updatedWorkflow);
  };

  const handleSaveAsTemplate = async () => {
    if (!activeWorkflow) return;
    setIsSavingAsTemplate(true);
    setTemplateSaveSuccess(false);

    const templateData = {
      ...activeWorkflow,
      name: activeWorkflow.name,
      description: activeWorkflow.description || 'Custom saved workflow template.'
    };

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || ''}`
        },
        body: JSON.stringify(templateData)
      });

      if (res.ok) {
        setTemplateSaveSuccess(true);
        setTemplatesRefreshTrigger(prev => prev + 1);
        setTimeout(() => setTemplateSaveSuccess(false), 3000);
      } else {
        alert("Failed to save template. Please check your credentials.");
      }
    } catch (err) {
      console.error("Error saving workflow as template", err);
    } finally {
      setIsSavingAsTemplate(false);
    }
  };

  // Instantly persist modifications back to server as nodes/edges change
  const handleUpdateNodes = async (updatedNodes: WorkflowNode[]) => {
    if (!activeWorkflow) return;
    const updatedWorkflow = { ...activeWorkflow, nodes: updatedNodes };
    
    // Optimistic UI updates
    setWorkflows(workflows.map(w => w.id === activeWorkflowId ? updatedWorkflow : w));
    autoSaveWorkflow(updatedWorkflow);
  };

  const handleUpdateEdges = async (updatedEdges: WorkflowEdge[]) => {
    if (!activeWorkflow) return;
    const updatedWorkflow = { ...activeWorkflow, edges: updatedEdges };

    setWorkflows(workflows.map(w => w.id === activeWorkflowId ? updatedWorkflow : w));
    autoSaveWorkflow(updatedWorkflow);
  };

  const handleUpdateNodeSingle = (updatedNode: WorkflowNode) => {
    if (!activeWorkflow) return;
    const updatedNodes = activeWorkflow.nodes.map(n => n.id === updatedNode.id ? updatedNode : n);
    handleUpdateNodes(updatedNodes);
  };

  const handleDeleteNodeUnified = (nodeId: string) => {
    if (!activeWorkflow) return;
    const updatedNodes = activeWorkflow.nodes.filter(n => n.id !== nodeId);
    const updatedEdges = activeWorkflow.edges.filter(e => e.source !== nodeId && e.target !== nodeId);
    const updatedWorkflow = { ...activeWorkflow, nodes: updatedNodes, edges: updatedEdges };

    setWorkflows(workflows.map(w => w.id === activeWorkflowId ? updatedWorkflow : w));
    autoSaveWorkflow(updatedWorkflow);
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
    }
  };

  // Dedicated save sync helper with styled visual states
  const autoSaveWorkflow = async (workflow: Workflow) => {
    setSavingState('saving');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || ''}`
        },
        body: JSON.stringify(workflow)
      });
      if (res.ok) {
        setSavingState('saved');
        setTimeout(() => setSavingState('idle'), 1500);
      }
    } catch {
      setSavingState('idle');
    }
  };

  const handleLoadPresetTemplate = async (loadedWorkflow: Workflow) => {
    // Save copied template as customized copy in workspace
    const id = `wf-${Math.random().toString(36).substring(2, 9)}`;
    const freshWf = { ...loadedWorkflow, id, name: `${loadedWorkflow.name} Copy` };
    
    const token = localStorage.getItem('token');
    const res = await fetch('/api/workflows', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token || ''}`
      },
      body: JSON.stringify(freshWf)
    });

    if (res.ok) {
      setWorkflows([freshWf, ...workflows]);
      setActiveWorkflowId(freshWf.id);
      setSelectedNodeId(null);
    }
  };

  const handleCreateEmptyWorkflow = async () => {
    const id = `wf-${Math.random().toString(36).substring(2, 9)}`;
    const newWf: Workflow = {
      id,
      name: `Custom Flow ${workflows.length + 1}`,
      description: 'Handcrafted custom LLM routing agent system.',
      nodes: [
        {
          id: 'in-1',
          type: 'input',
          label: 'Input Message',
          position: { x: 80, y: 150 },
          config: { variableName: 'user_message', defaultValue: 'Helpful user query details.' }
        },
        {
          id: 'out-1',
          type: 'output',
          label: 'Display Output',
          position: { x: 650, y: 150 },
          config: { outputTemplate: '{node_in_1_output}' }
        }
      ],
      edges: [
        { id: `edge-${Date.now()}`, source: 'in-1', target: 'out-1' }
      ]
    };

    const token = localStorage.getItem('token');
    const res = await fetch('/api/workflows', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token || ''}`
      },
      body: JSON.stringify(newWf)
    });
    if (res.ok) {
      setWorkflows([newWf, ...workflows]);
      setActiveWorkflowId(id);
      setSelectedNodeId(null);
    }
  };

  const handleDeleteWorkflow = async (id: string) => {
    if (workflows.length <= 1) return;
    if (!window.confirm("Are you sure you want to delete this custom workflow? All matching versions on server will be deleted.")) {
      return;
    }
    const token = localStorage.getItem('token');
    const res = await fetch(`/api/workflows/${id}`, { 
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token || ''}`
      }
    });
    if (res.ok) {
      const nextList = workflows.filter(w => w.id !== id);
      setWorkflows(nextList);
      setActiveWorkflowId(nextList[0].id);
      setSelectedNodeId(null);
    }
  };

  // Auth controllers
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) {
      setAuthError('All fields are required');
      return;
    }

    setAuthError('');
    setAuthLoading(true);

    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    const payload = authMode === 'login' 
      ? { email: authEmail, password: authPassword }
      : { email: authEmail, password: authPassword, name: authName };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const body = await response.json();
      if (response.ok) {
        localStorage.setItem('token', body.token);
        setCurrentUser(body.user);
        // Load workflows and test suites
        await fetchWorkspace(body.token);
        // Clear forms
        setAuthPassword('');
        setAuthName('');
        setAuthEmail('');
      } else {
        setAuthError(body.error || 'Authentication error happened');
      }
    } catch {
      setAuthError('No response from sandbox server');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    }
    localStorage.removeItem('token');
    setCurrentUser(null);
    setWorkflows([]);
    setTestSuites([]);
    setReports([]);
    setActiveWorkflowId(null);
    setSelectedNodeId(null);
  };

  // Loading indicator for token checks
  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center text-slate-100 font-sans gap-4">
        <Bot className="w-16 h-16 text-indigo-500 animate-spin" />
        <div className="text-sm font-bold uppercase tracking-wider font-mono text-slate-400">Loading Multi-User Workspace Environment...</div>
      </div>
    );
  }

  // Visual focused login portal if session is missing
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] flex flex-col justify-center items-center p-6 font-sans selection:bg-indigo-600 selection:text-white">
        <div className="w-full max-w-md bg-white border border-slate-200 shadow-2xl rounded-3xl p-8 space-y-6 transition-all">
          
          {/* Studio Header Brand */}
          <div className="text-center space-y-2.5">
            <div className="p-3 bg-indigo-600 text-white rounded-2xl w-14 h-14 mx-auto shadow-md flex items-center justify-center">
              <Bot className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 tracking-tight">LLM Agent Studio</h1>
              <p className="text-xs text-slate-500 font-medium">Configure, publish, and evaluate production-grade multi-agent pipelines</p>
            </div>
          </div>

          {authError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            
            {authMode === 'signup' && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-550 uppercase tracking-wider block">Your Full Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <UserIcon className="w-4 h-4" />
                  </span>
                  <input 
                    type="text" 
                    placeholder="e.g. Alexis Builder"
                    value={authName}
                    onChange={e => setAuthName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 placeholder-slate-450 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-550 uppercase tracking-wider block">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input 
                  type="email" 
                  placeholder="alexis@company.com"
                  value={authEmail}
                  onChange={e => setAuthEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 placeholder-slate-450 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-550 uppercase tracking-wider block">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input 
                  type="password" 
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={e => setAuthPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 placeholder-slate-450 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg hover:shadow-indigo-550/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              {authLoading ? (
                <span>Authenticating with sandbox database...</span>
              ) : (
                <>
                  <span>{authMode === 'login' ? 'Sign In and Load Studio' : 'Create Account & Setup Studio'}</span>
                  <ArrowRight className="w-4 h-4 text-white/90" />
                </>
              )}
            </button>
          </form>

          {/* Toggle between Signup and Signin */}
          <div className="text-center pt-2.5 border-t border-slate-100/80 text-[11px] text-slate-500 font-bold tracking-normal">
            {authMode === 'login' ? (
              <span>
                New around here?{' '}
                <button 
                  onClick={() => { setAuthMode('signup'); setAuthError(''); }}
                  className="text-indigo-600 hover:underline cursor-pointer font-black"
                >
                  Create developer workspace
                </button>
              </span>
            ) : (
              <span>
                Have an existing builder key?{' '}
                <button 
                  onClick={() => { setAuthMode('login'); setAuthError(''); }}
                  className="text-indigo-600 hover:underline cursor-pointer font-black"
                >
                  Sign In here
                </button>
              </span>
            )}
          </div>

          {/* Local storage note */}
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-150 text-[10px] text-slate-450 text-center leading-relaxed font-medium">
            * Sessions are verified on the backend, using fully local containerized JWT credential hashes.
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans selection:bg-indigo-600 selection:text-white">
      
      {/* Top Main Navigation Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-100">
            <Bot className="w-5.5 h-5.5" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 tracking-tight">LLM Agent Studio</h1>
            <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase tracking-wider">Multi-User Sandbox • Logged In: {currentUser.name || currentUser.email}</p>
          </div>
        </div>

        {/* Workflow Switcher dropdown */}
        <div className="flex items-center gap-3 font-semibold">
          {workflows.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Active Flow:</span>
              <select 
                id="workflow-dropdown"
                className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 font-bold shadow-sm focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer transition-all"
                value={activeWorkflowId || ''}
                onChange={(e) => {
                  setActiveWorkflowId(e.target.value);
                  setSelectedNodeId(null);
                }}
              >
                {workflows.map((wf) => (
                  <option key={wf.id} value={wf.id}>{wf.name}</option>
                ))}
              </select>
            </div>
          )}

          <button 
            id="create-workflow-btn"
            onClick={handleCreateEmptyWorkflow}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-full transition-all shadow-md hover:shadow-lg active:scale-95 cursor-pointer"
          >
            + Create Flow
          </button>

          {workflows.length > 1 && (
            <button 
              id="delete-workflow-btn"
              onClick={() => activeWorkflowId && handleDeleteWorkflow(activeWorkflowId)}
              className="text-xs text-rose-600 hover:text-rose-700 font-bold cursor-pointer transition-colors"
            >
              Delete
            </button>
          )}

          <span className="text-slate-350">|</span>

          {/* User Signout */}
          <button
            onClick={handleLogout}
            title="Log out of Studio"
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 transition-colors font-bold uppercase tracking-wider cursor-pointer pl-1"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>

        {/* Sync state monitor */}
        <div className="flex items-center gap-3">
          <span className={`text-[10px] uppercase tracking-wider font-bold font-mono px-3 py-1 rounded-full border bg-slate-50 border-slate-100 ${
            savingState === 'saving' ? 'text-indigo-600 animate-pulse' :
            savingState === 'saved' ? 'text-emerald-600 border-emerald-100 bg-emerald-50' : 'text-slate-400'
          }`}>
            {savingState === 'saving' ? 'Saving Workspace...' :
             savingState === 'saved' ? 'Saved Successfully' : 'Auto-Sync Active'}
          </span>
        </div>
      </header>

      {/* Main App Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* Info panel alert when no workflow exists */}
        {workflows.length === 0 ? (
          <div className="lg:col-span-4 bg-white border border-slate-200 p-12 rounded-2xl text-center space-y-4 shadow-xl">
            <AlertCircle className="w-14 h-14 text-indigo-500 mx-auto animate-bounce" />
            <h3 className="text-lg font-bold text-slate-800">No active workspaces loaded</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">Please load a template below or click "+ Create Flow" in the menu above to get started.</p>
          </div>
        ) : (
          <>
            {/* Left 3x Grid Area (Canvas & tabs playgrounds) */}
            <div className="lg:col-span-3 flex flex-col gap-6">
              
              {/* Active Workflow Metadata Card */}
              <div id="flow-metadata-card" className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1 select-none">
                  {isEditingFlowName ? (
                    <div className="flex items-center gap-1.5 max-w-md">
                      <input
                        id="flow-name-edit-input"
                        type="text"
                        className="bg-slate-50 border-2 border-slate-200 rounded-xl px-3 py-1 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-full"
                        value={flowNameInput}
                        onChange={(e) => setFlowNameInput(e.target.value)}
                        placeholder="Enter workflow name..."
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleRenameWorkflow(flowNameInput);
                            setIsEditingFlowName(false);
                          } else if (e.key === 'Escape') {
                            setIsEditingFlowName(false);
                          }
                        }}
                      />
                      <button
                        id="flow-name-save-btn"
                        onClick={() => {
                          handleRenameWorkflow(flowNameInput);
                          setIsEditingFlowName(false);
                        }}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        id="flow-name-cancel-btn"
                        onClick={() => setIsEditingFlowName(false)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 group">
                      <h2 className="text-sm font-extrabold text-slate-800 tracking-tight">{activeWorkflow.name}</h2>
                      <button
                        id="flow-name-edit-trigger"
                        onClick={() => {
                          setFlowNameInput(activeWorkflow.name);
                          setIsEditingFlowName(true);
                        }}
                        className="text-indigo-600 hover:text-indigo-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        title="Rename workflow"
                      >
                        <Edit2 className="w-3 h-3 text-indigo-500" />
                        Rename
                      </button>
                    </div>
                  )}

                  {isEditingFlowDesc ? (
                    <div className="flex items-center gap-1.5 max-w-xl">
                      <input
                        id="flow-desc-edit-input"
                        type="text"
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1 text-xs text-slate-600 w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-400"
                        value={flowDescInput}
                        onChange={(e) => setFlowDescInput(e.target.value)}
                        placeholder="Enter short workflow description..."
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleUpdateDesc(flowDescInput);
                            setIsEditingFlowDesc(false);
                          } else if (e.key === 'Escape') {
                            setIsEditingFlowDesc(false);
                          }
                        }}
                      />
                      <button
                        id="flow-desc-save-btn"
                        onClick={() => {
                          handleUpdateDesc(flowDescInput);
                          setIsEditingFlowDesc(false);
                        }}
                        className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        id="flow-desc-cancel-btn"
                        onClick={() => setIsEditingFlowDesc(false)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="italic font-medium">{activeWorkflow.description || 'No description provided.'}</span>
                      <button
                        id="flow-desc-edit-trigger"
                        onClick={() => {
                          setFlowDescInput(activeWorkflow.description || '');
                          setIsEditingFlowDesc(true);
                        }}
                        className="text-slate-400 hover:text-slate-600 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        title="Edit description"
                      >
                        <Edit2 className="w-2.5 h-2.5" />
                        Edit Description
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-[11px] text-slate-550 font-bold font-mono bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-150 flex items-center gap-3">
                    <span className="text-slate-500">Elements:</span>
                    <span className="text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded-md">{activeWorkflow.nodes.length} Nodes</span>
                    <span className="text-slate-350">•</span>
                    <span className="text-purple-600 bg-purple-50 border border-purple-100 px-1.5 py-0.5 rounded-md">{activeWorkflow.edges.length} Connections</span>
                  </div>

                  <button
                    id="save-as-template-btn"
                    onClick={handleSaveAsTemplate}
                    disabled={isSavingAsTemplate}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs shadow-sm transition-all active:scale-95 cursor-pointer border ${
                      templateSaveSuccess 
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100' 
                        : 'bg-indigo-600 text-white border-transparent hover:bg-indigo-700 disabled:bg-indigo-400'
                    }`}
                    title="Save this workflow state into your templates library"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {isSavingAsTemplate ? 'Saving...' : templateSaveSuccess ? 'Saved!' : 'Save as Template'}
                  </button>
                </div>
              </div>

              {/* Context Selector Tabs */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 flex-wrap gap-2">
                <div className="flex bg-slate-200/60 rounded-full p-1 border border-slate-200/80 shadow-sm backdrop-blur-md flex-wrap">
                  <button
                    id="tab-canvas"
                    onClick={() => setActiveTab('canvas')}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      activeTab === 'canvas' 
                        ? 'bg-white text-indigo-600 shadow-sm border border-slate-100' 
                        : 'text-slate-550 hover:text-slate-800 hover:bg-white/40'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    1. Flow Designer
                  </button>
                  
                  <button
                    id="tab-playground"
                    onClick={() => setActiveTab('playground')}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      activeTab === 'playground' 
                        ? 'bg-white text-pink-600 shadow-sm border border-slate-100' 
                        : 'text-slate-550 hover:text-slate-800 hover:bg-white/40'
                    }`}
                  >
                    <Terminal className="w-4 h-4" />
                    2. Agent Sandbox
                  </button>
                  
                  <button
                    id="tab-evaluator"
                    onClick={() => setActiveTab('evaluator')}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      activeTab === 'evaluator' 
                        ? 'bg-white text-purple-600 shadow-sm border border-slate-100' 
                        : 'text-slate-550 hover:text-slate-800 hover:bg-white/40'
                    }`}
                  >
                    <Beaker className="w-4 h-4" />
                    3. Regression Tuning Suite
                  </button>

                  <button
                    id="tab-versions"
                    onClick={() => setActiveTab('versions')}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      activeTab === 'versions'
                        ? 'bg-white text-emerald-600 shadow-sm border border-slate-100'
                        : 'text-slate-550 hover:text-slate-800 hover:bg-white/40'
                    }`}
                  >
                    <GitMerge className="w-4 h-4" />
                    4. Version Controls
                  </button>
                </div>

                {/* Info summary */}
                <div className="text-[11px] text-slate-550 font-bold font-mono bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
                  {activeWorkflow.nodes.length} Nodes • {activeWorkflow.edges.length} Edges
                </div>
              </div>

              {/* Render Selected View */}
              <div className="flex-1 min-h-[480px]">
                {activeTab === 'canvas' && (
                  <Canvas 
                    workflow={activeWorkflow}
                    selectedNodeId={selectedNodeId}
                    onSelectNode={setSelectedNodeId}
                    onUpdateNodes={handleUpdateNodes}
                    onUpdateEdges={handleUpdateEdges}
                    activeExecutionNodeId={activeExecutionNodeId}
                    onDeleteNode={handleDeleteNodeUnified}
                  />
                )}

                {activeTab === 'playground' && (
                  <AgentRunner 
                    workflow={activeWorkflow}
                    onExecutionBegin={setActiveExecutionNodeId}
                    onExecutionStep={setActiveExecutionNodeId}
                  />
                )}

                {activeTab === 'evaluator' && (
                  <TestingStudio 
                    workflow={activeWorkflow}
                    testSuites={testSuites}
                    reports={reports}
                    onUpdateTestSuites={setTestSuites}
                    onRefreshWorkspace={() => fetchWorkspace()}
                  />
                )}

                {activeTab === 'versions' && (
                  <VersionControl 
                    workflow={activeWorkflow}
                    onRefreshWorkspace={() => fetchWorkspace()}
                  />
                )}
              </div>
            </div>

            {/* Right sidebar - Inspector (if a node is selected) or Templates Deck (by default) */}
            <div className="lg:col-span-1">
              {selectedNodeId ? (
                <NodeSettings 
                  nodeId={selectedNodeId}
                  workflow={activeWorkflow}
                  onUpdateNode={handleUpdateNodeSingle}
                  onClose={() => setSelectedNodeId(null)}
                />
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl text-slate-705 flex flex-col justify-between min-h-[440px]">
                  <div>
                    <div className="flex items-center gap-2 text-indigo-600 mb-3 border-b border-slate-100 pb-3">
                      <Sparkles className="w-4.5 h-4.5 text-indigo-600 animate-pulse" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Workspace Guide</h4>
                    </div>
                    <p className="text-[12px] text-slate-500 leading-relaxed mb-4">
                      Our Agent Builder canvas manages multi-agent routing configurations natively.
                    </p>
                    <ul className="text-[12px] text-slate-600 list-disc list-inside space-y-2 mt-2 leading-relaxed font-medium">
                      <li><strong className="text-slate-800">Inspect Components:</strong> Click any active node card on the flow workspace to configure inputs, models, and actions.</li>
                      <li><strong className="text-slate-850">Tool Bindings:</strong> Agent nodes can execute tools sequentially (Weather metrics, deep Google grounding).</li>
                      <li><strong className="text-slate-850">Pipes:</strong> Enter Node values into prompts using bracket variable format: <code className="text-indigo-600 font-mono text-[10px] bg-indigo-50 px-1 py-0.5 rounded">{"{variable_name}"}</code>.</li>
                      <li><strong className="text-slate-850">Workspaces:</strong> Save discrete snapshot versions on tab 4, then restore them cleanly.</li>
                    </ul>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mt-4 text-[11px] text-slate-550 leading-relaxed font-medium">
                    <div><strong className="text-slate-700">* Quick Tips:</strong></div>
                    <div>Drag blocks to arrange custom layouts. Click connection ports or use the manuals link widget to wire node outputs to destination ports.</div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Templates Deck section at the bottom */}
        <div className="lg:col-span-4 mt-4">
          <Templates 
            onSelectTemplate={handleLoadPresetTemplate}
            isGeminiEnabled={isGeminiEnabled}
            refreshTrigger={templatesRefreshTrigger}
          />
        </div>

      </main>

      <footer className="bg-white border-t border-slate-200 text-center py-5 text-xs text-slate-400 mt-auto font-mono shadow-inner select-none font-bold">
        LLM Agent Workflows Builder Studio • Designed for local localhost containerized developer setups • 2026
      </footer>

    </div>
  );
}
