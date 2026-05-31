import React from 'react';
import { WorkflowNode, Workflow, NodeType, ToolType, ProviderType } from '../types';
import { X, Cpu, Sliders, Play, Settings, Database, Server, GitBranch, Terminal, ShieldAlert, ArrowRight, Plus } from 'lucide-react';

interface NodeSettingsProps {
  nodeId: string | null;
  workflow: Workflow;
  onUpdateNode: (node: WorkflowNode) => void;
  onClose: () => void;
}

export default function NodeSettings({ nodeId, workflow, onUpdateNode, onClose }: NodeSettingsProps) {
  const node = workflow.nodes.find(n => n.id === nodeId);
  if (!node) return null;

  const handleChangeLabel = (val: string) => {
    onUpdateNode({ ...node, label: val });
  };

  const handleUpdateConfig = (updates: any) => {
    onUpdateNode({
      ...node,
      config: {
        ...node.config,
        ...updates
      }
    });
  };

  const PROVIDERS: ProviderType[] = ['google', 'openai', 'anthropic', 'custom'];
  const MODELS = [
    { label: 'Gemini 3.5 Flash (Balanced)', value: 'gemini-3.5-flash' },
    { label: 'Gemini 3.1 Pro (Reasoning)', value: 'gemini-3.1-pro-preview' },
    { label: 'Gemini 3.1 Flash Lite', value: 'gemini-3.1-flash-lite' },
    { label: 'GPT-4o Simulator', value: 'gpt-4o' },
    { label: 'Claude 3.5 Sonnet Simulator', value: 'claude-3.5-sonnet' }
  ];

  const TOOLS: { label: string; value: ToolType; desc: string }[] = [
    { label: 'Calculator', value: 'calculator', desc: 'Safely evaluates inline math' },
    { label: 'Weather Tracker', value: 'weather', desc: 'Mocks regional metrics' },
    { label: 'Google Live Search', value: 'search', desc: 'Uses Google Search grounding context' },
    { label: 'JavaScript Interpreter', value: 'interpreter', desc: 'Runs mathematical expressions' },
    { label: 'API Integrator', value: 'custom-api', desc: 'Queries manual backend endpoints' }
  ];

  return (
    <div id="inspector-panel" className="bg-white border border-slate-200 rounded-2xl flex flex-col h-full overflow-hidden shadow-xl text-slate-800 min-w-[340px]">
      {/* Title bar */}
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Component Inspector</h3>
            <span className="text-[10px] font-mono text-slate-400 font-extrabold">ID: {node.id}</span>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary configuration form panel */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Common Title/Label config */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Custom Label</label>
          <input 
            type="text"
            className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500"
            value={node.label}
            onChange={(e) => handleChangeLabel(e.target.value)}
          />
        </div>

        <span className="block border-b border-slate-100 my-2"></span>

        {/* INPUT Node custom configs */}
        {node.type === 'input' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Output Context Variable</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 text-xs font-mono">{'{'}</span>
                <input 
                  type="text"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl pl-7 pr-3 py-2 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500 font-mono"
                  value={node.config.variableName || ''}
                  placeholder="user_message"
                  onChange={(e) => handleUpdateConfig({ variableName: e.target.value })}
                />
                <span className="absolute right-3 top-2.5 text-slate-400 text-xs font-mono">{'}'}</span>
              </div>
              <p className="text-[10px] text-slate-450">This variable stores user prompts to load dynamically into connected prompts.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Placeholder / Default Value</label>
              <textarea 
                className="w-full h-24 bg-slate-50 border-2 border-slate-100 rounded-xl p-3 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500 resize-none font-sans"
                value={node.config.defaultValue || ''}
                onChange={(e) => handleUpdateConfig({ defaultValue: e.target.value })}
              />
            </div>
          </div>
        )}

        {/* AGENT Node custom configs */}
        {node.type === 'agent' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">AI Provider</label>
              <select 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500"
                value={node.config.provider || 'google'}
                onChange={(e) => handleUpdateConfig({ provider: e.target.value })}
              >
                {PROVIDERS.map((prov) => (
                  <option key={prov} value={prov}>{prov.toUpperCase()}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">LLM Model Select</label>
              <select 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500"
                value={node.config.model || 'gemini-3.5-flash'}
                onChange={(e) => handleUpdateConfig({ model: e.target.value })}
              >
                {MODELS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Temperature</label>
                <span className="text-xs font-mono font-extrabold text-indigo-600">{node.config.temperature !== undefined ? node.config.temperature : 0.7}</span>
              </div>
              <input 
                type="range"
                min="0.0"
                max="1.0"
                step="0.1"
                className="w-full accent-indigo-600 cursor-pointer"
                value={node.config.temperature !== undefined ? node.config.temperature : 0.7}
                onChange={(e) => handleUpdateConfig({ temperature: parseFloat(e.target.value) })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">System Prompt Instructions</label>
              <textarea 
                className="w-full h-32 bg-slate-50 border-2 border-slate-100 rounded-xl p-3 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500 font-sans"
                value={node.config.prompt || ''}
                placeholder="Ex: You are an expert RAG tool agent responder. Incorporate input queries: {query_var}"
                onChange={(e) => handleUpdateConfig({ prompt: e.target.value })}
              />
              <p className="text-[10px] text-slate-455 font-semibold">Inject variables dynamically using curly brackets, Ex: {"{user_message}"} or {"{search_tool_output}"}.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Allowed Actions / Tools</label>
              <div className="bg-slate-50 rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {TOOLS.map((tool) => {
                  const isChecked = (node.config.tools || []).includes(tool.value);
                  return (
                    <label key={tool.value} className="flex items-start gap-2.5 p-2.5 cursor-pointer hover:bg-slate-100/60 transition-colors">
                      <input 
                        type="checkbox"
                        className="mt-1 rounded text-indigo-600 accent-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                        checked={isChecked}
                        onChange={() => {
                          const current = node.config.tools || [];
                          const updated = isChecked 
                            ? current.filter(v => v !== tool.value)
                            : [...current, tool.value];
                          handleUpdateConfig({ tools: updated });
                        }}
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-800">{tool.label}</div>
                        <div className="text-[10px] text-slate-450">{tool.desc}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TOOL Node custom configs */}
        {node.type === 'tool' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Tool Integration Type</label>
              <select 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500"
                value={node.config.toolType || 'calculator'}
                onChange={(e) => handleUpdateConfig({ toolType: e.target.value as ToolType })}
              >
                <option value="calculator">Safe Calculator Evaluator</option>
                <option value="weather">Weather Regional Info</option>
                <option value="search">Google Live Search Grounding</option>
                <option value="interpreter">Mathematical Expression Block</option>
                <option value="custom-api">Custom Endpoint API (HTTP Fetch)</option>
              </select>
            </div>

            {node.config.toolType === 'custom-api' && (
              <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-mono tracking-wider font-extrabold text-slate-500">Method</label>
                  <select 
                    className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-800 font-bold"
                    value={node.config.method || 'GET'}
                    onChange={(e) => handleUpdateConfig({ method: e.target.value })}
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-mono tracking-wider font-extrabold text-slate-500">Endpoint URL</label>
                  <input 
                    type="text"
                    className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-800 font-bold font-mono"
                    value={node.config.endpoint || ''}
                    placeholder="https://api.example.com/v1/query"
                    onChange={(e) => handleUpdateConfig({ endpoint: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ROUTER Node custom configs */}
        {node.type === 'router' && (
          <div className="space-y-4">
            <h4 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Routing Conditions</h4>
            
            {/* Display rule designer */}
            <div className="space-y-3.5">
              {(node.config.conditions || []).map((cond, i) => (
                <div key={i} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5 text-xs relative shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span className="font-extrabold text-indigo-600">Rule #{i + 1}</span>
                    <button 
                      onClick={() => {
                        const next = [...(node.config.conditions || [])];
                        next.splice(i, 1);
                        handleUpdateConfig({ conditions: next });
                      }}
                      className="text-[11px] text-rose-500 hover:underline font-extrabold cursor-pointer"
                    >
                      Remove Rule
                    </button>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-mono tracking-wider text-slate-450 font-extrabold">Variable</label>
                    <input 
                      type="text"
                      className="bg-white border border-slate-250 rounded px-2.5 py-1 text-xs text-slate-800 font-bold"
                      value={cond.variable}
                      onChange={(e) => {
                        const next = [...(node.config.conditions || [])];
                        next[i].variable = e.target.value;
                        handleUpdateConfig({ conditions: next });
                      }}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-mono tracking-wider text-slate-450 font-extrabold">Operator</label>
                    <select 
                      className="bg-white border border-slate-250 rounded px-2.5 py-1 text-xs text-slate-800 font-bold"
                      value={cond.operator}
                      onChange={(e) => {
                        const next = [...(node.config.conditions || [])];
                        next[i].operator = e.target.value as any;
                        handleUpdateConfig({ conditions: next });
                      }}
                    >
                      <option value="contains">Contains (Case Insensitive)</option>
                      <option value="equals">Equals Exactly</option>
                      <option value="not_empty">Is Not Empty</option>
                      <option value="matches">Regex Match</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-mono tracking-wider text-slate-450 font-extrabold">Match Value</label>
                    <input 
                      type="text"
                      className="bg-white border border-slate-250 rounded px-2.5 py-1 text-xs text-slate-800 font-bold"
                      value={cond.value}
                      onChange={(e) => {
                        const next = [...(node.config.conditions || [])];
                        next[i].value = e.target.value;
                        handleUpdateConfig({ conditions: next });
                      }}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-mono tracking-wider text-slate-450 font-extrabold">Jump To Node ID</label>
                    <select 
                      className="bg-white border border-slate-250 rounded px-2.5 py-1 text-xs text-slate-800 font-bold"
                      value={cond.targetNodeId}
                      onChange={(e) => {
                        const next = [...(node.config.conditions || [])];
                        next[i].targetNodeId = e.target.value;
                        handleUpdateConfig({ conditions: next });
                      }}
                    >
                      <option value="">-- Pick Node --</option>
                      {workflow.nodes.filter(n => n.id !== node.id).map(n => (
                        <option key={n.id} value={n.id}>{n.label} ({n.type})</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}

              <button 
                id="add-routing-rule-btn"
                onClick={() => {
                  const current = node.config.conditions || [];
                  handleUpdateConfig({
                    conditions: [
                      ...current,
                      { variable: 'user_message', operator: 'contains', value: 'key', targetNodeId: '' }
                    ]
                  });
                }}
                className="w-full bg-white border-2 border-dashed border-slate-300 hover:border-indigo-505 hover:bg-slate-50/50 rounded-xl py-2.5 text-xs flex items-center justify-center gap-1.5 text-slate-500 hover:text-indigo-600 transition-all font-extrabold cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4 text-indigo-500" /> Add Routing Rule
              </button>
            </div>

            <div className="space-y-1.5 block border-t border-slate-100 pt-3">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Fallback Destination ID</label>
              <select 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500 font-sans"
                value={node.config.fallbackNodeId || ''}
                onChange={(e) => handleUpdateConfig({ fallbackNodeId: e.target.value })}
              >
                <option value="">-- No Fallback / Terminate --</option>
                {workflow.nodes.filter(n => n.id !== node.id).map(n => (
                  <option key={n.id} value={n.id}>{n.label} ({n.type})</option>
                ))}
              </select>
              <p className="text-[10px] text-slate-450 font-semibold">Selected if no conditions match.</p>
            </div>
          </div>
        )}

        {/* OUTPUT Node custom configs */}
        {node.type === 'output' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Output Formatter Markdown</label>
              <textarea 
                className="w-full h-40 bg-slate-50 border-2 border-slate-100 rounded-xl p-3 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-150 focus:border-indigo-500 font-sans"
                value={node.config.outputTemplate || ''}
                placeholder="Ex: Here is the custom outcome: {agent_output}"
                onChange={(e) => handleUpdateConfig({ outputTemplate: e.target.value })}
              />
              <p className="text-[10px] text-slate-450 font-semibold">Inject preceding variables to aggregate response cleanly using `{'{variable_name}'}` brackets.</p>
            </div>
          </div>
        )}
      </div>

      {/* Safety message */}
      <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 text-[10px] text-indigo-600/70 leading-relaxed font-bold">
        * Configurations persist automatically inside your current workspace session. Add variables to prompts using bracket notation.
      </div>
    </div>
  );
}
