import React, { useState, useEffect } from 'react';
import { Workflow, WorkflowExecutionResult, NodeExecutionStep } from '../types';
import { Play, Sparkles, Terminal, Activity, DollarSign, Clock, HelpCircle, CheckCircle, AlertTriangle, Cpu, Globe } from 'lucide-react';

interface AgentRunnerProps {
  workflow: Workflow;
  onExecutionBegin: (nodeId: string | null) => void;
  onExecutionStep: (nodeId: string | null) => void;
}

export default function AgentRunner({ workflow, onExecutionBegin, onExecutionStep }: AgentRunnerProps) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<WorkflowExecutionResult | null>(null);
  const [activeStepId, setActiveStepId] = useState<string | null>(null);

  // Derive input variables configured in Input nodes of the active workflow
  const inputNodes = workflow.nodes.filter(n => n.type === 'input');

  useEffect(() => {
    // Initialize default inputs values
    const defaults: Record<string, string> = {};
    inputNodes.forEach(node => {
      const varName = node.config.variableName || 'user_message';
      defaults[varName] = inputs[varName] || node.config.defaultValue || '';
    });
    setInputs(defaults);
  }, [workflow]);

  const handleInputChange = (variableName: string, val: string) => {
    setInputs(prev => ({
      ...prev,
      [variableName]: val
    }));
  };

  const handleRunTest = async () => {
    setIsRunning(true);
    setResult(null);
    onExecutionBegin(null);

    try {
      // Step-by-step mock flow highlighting animation on the Canvas
      // to make the experience extremely engaging
      for (const node of workflow.nodes) {
        setActiveStepId(node.id);
        onExecutionStep(node.id);
        await new Promise(r => setTimeout(r, 650));
      }

      const response = await fetch('/api/run-workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify({
          workflow,
          inputs
        })
      });

      const body = await response.json();
      setResult(body);
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunning(false);
      setActiveStepId(null);
      onExecutionStep(null);
    }
  };

  return (
    <div id="runner-playground" className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl text-slate-100 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-pink-400" />
            Interactive Agent Terminal
          </h2>
          <p className="text-xs text-slate-400 mt-1">Simulate interactive customer inquiries against active nodes.</p>
        </div>
        
        <button 
          id="run-playground-btn"
          onClick={handleRunTest}
          disabled={isRunning || workflow.nodes.length === 0}
          className="bg-gradient-to-r from-pink-500 to-indigo-600 hover:from-pink-600 hover:to-indigo-700 disabled:from-slate-800 disabled:to-slate-800 text-white font-semibold text-xs px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2 transition-all cursor-pointer"
        >
          {isRunning ? (
            <>
              <Activity className="w-4 h-4 animate-spin" />
              Running Agent Steps...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current text-white" />
              Execute Workflow
            </>
          )}
        </button>
      </div>

      {/* Dynamic input fields generated on-the-fly */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">Test Variables</h3>
        {inputNodes.length === 0 ? (
          <p className="text-xs text-slate-500 italic bg-slate-950 p-4 border border-slate-800 rounded-lg">No input nodes defined. Drag an INPUT block onto the canvas first.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inputNodes.map((node) => {
              const varName = node.config.variableName || 'user_message';
              return (
                <div key={node.id} className="space-y-1.5 bg-slate-950 p-4 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300 font-mono">{node.label}</span>
                    <span className="text-[10px] text-indigo-400 font-mono">{`{${varName}}`}</span>
                  </div>
                  <textarea 
                    className="w-full h-16 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans resize-none"
                    value={inputs[varName] || ''}
                    onChange={(e) => handleInputChange(varName, e.target.value)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Step animation loader */}
      {isRunning && (
        <div className="space-y-3 bg-slate-950/60 p-4 rounded-lg border border-indigo-950 animate-pulse">
          <div className="text-xs font-semibold text-indigo-400 uppercase tracking-widest font-mono">Workflow executing step-by-step:</div>
          <div className="flex gap-2 items-center flex-wrap">
            {workflow.nodes.map(n => {
              const active = activeStepId === n.id;
              return (
                <span 
                  key={n.id} 
                  className={`text-[10px] px-2.5 py-1 rounded-full font-mono transition-all ${
                    active 
                      ? 'bg-pink-500 text-white font-bold animate-bounce' 
                      : 'bg-slate-900 text-slate-500 border border-slate-800'
                  }`}
                >
                  {n.label}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Output result & Performance trace logs */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2 border-t border-slate-800">
          
          {/* Output text */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Final Agent Output</h3>
            <div className="bg-slate-950 rounded-xl p-5 border border-indigo-950/40 text-slate-100 text-sm leading-relaxed whitespace-pre-wrap font-sans shadow-inner shadow-indigo-950/10 min-h-[160px]">
              {result.finalOutput}
            </div>

            {/* Performance Metrics Bar */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-mono">Response Speed</div>
                  <div className="text-sm font-bold text-slate-200 mt-1">{result.metrics.totalDurationMs} ms</div>
                </div>
                <Clock className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-mono">Generated Cost</div>
                  <div className="text-sm font-bold text-slate-200 mt-1">${result.metrics.estimatedCostUsd.toFixed(5)}</div>
                </div>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-mono">Tokens Total</div>
                  <div className="text-sm font-bold text-slate-200 mt-1">{result.metrics.promptTokens + result.metrics.completionTokens}</div>
                </div>
                <Cpu className="w-4 h-4 text-indigo-400" />
              </div>
            </div>
          </div>

          {/* Trace audit logs */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Workflow Step Audit</h3>
            <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-3.5 max-h-[310px] overflow-y-auto">
              {result.steps.map((step) => {
                const isFail = step.status === 'failed';
                return (
                  <div key={step.nodeId} className="border-l-2 border-slate-800 pl-3 py-0.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{step.nodeLabel}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                        isFail ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {step.status}
                      </span>
                    </div>
                    {isFail ? (
                      <p className="text-[10px] text-rose-400 leading-normal">{step.error}</p>
                    ) : (
                      <p className="text-[10px] text-slate-400 truncate leading-snug">
                        {typeof step.output === 'string' ? step.output : JSON.stringify(step.output)}
                      </p>
                    )}
                    <span className="text-[9px] text-slate-500 font-mono">
                      Latency: {step.endTime - step.startTime}ms
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
