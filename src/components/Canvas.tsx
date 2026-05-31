import React, { useState, useRef, useEffect } from 'react';
import { Workflow, WorkflowNode, WorkflowEdge, NodeType, ToolType } from '../types';
import { MousePointer, Bot, Cpu, GitBranch, ArrowRight, Trash2, Plus, RefreshCw, Layers, Link as LinkIcon, Database, Move } from 'lucide-react';

interface CanvasProps {
  workflow: Workflow;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onUpdateNodes: (nodes: WorkflowNode[]) => void;
  onUpdateEdges: (edges: WorkflowEdge[]) => void;
  activeExecutionNodeId?: string | null;
  onDeleteNode: (nodeId: string) => void;
}

export default function Canvas({
  workflow,
  selectedNodeId,
  onSelectNode,
  onUpdateNodes,
  onUpdateEdges,
  activeExecutionNodeId,
  onDeleteNode
}: CanvasProps) {
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [sourceConnector, setSourceConnector] = useState<{ nodeId: string; port?: string } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Mouse drag handlers for custom drag-and-drop node placement
  const handleNodeMouseDown = (id: string, e: React.MouseEvent) => {
    // Prevent drag trigger when clicking on input/button elements inside nodes
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('select')) {
      return;
    }
    
    e.preventDefault();
    onSelectNode(id);
    const node = workflow.nodes.find(n => n.id === id);
    if (node) {
      setDraggingNodeId(id);
      // Calculate local mouse position offset relative to node coordinate
      setDragOffset({
        x: e.clientX - node.position.x,
        y: e.clientY - node.position.y
      });
    }
  };

  const handleGlobalMouseMove = (e: MouseEvent) => {
    if (draggingNodeId) {
      const parentRect = containerRef.current?.getBoundingClientRect();
      if (parentRect) {
        let newX = e.clientX - dragOffset.x;
        let newY = e.clientY - dragOffset.y;
        
        // Boundaries checks on canvas
        newX = Math.max(10, Math.min(newX, parentRect.width - 250));
        newY = Math.max(10, Math.min(newY, parentRect.height - 150));

        // Update positions
        onUpdateNodes(
          workflow.nodes.map(n => n.id === draggingNodeId ? { ...n, position: { x: newX, y: newY } } : n)
        );
      }
    }
  };

  const handleGlobalMouseUp = () => {
    if (draggingNodeId) {
      setDraggingNodeId(null);
    }
  };

  useEffect(() => {
    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [draggingNodeId, dragOffset, workflow.nodes]);

  // Handle adding custom default nodes
  const handleAddNewNode = (type: NodeType) => {
    const nodeIds = workflow.nodes.map(n => n.id);
    const idNum = Math.max(0, ...nodeIds.map(id => {
      const match = id.match(/\d+/);
      return match ? parseInt(match[0]) : 0;
    })) + 1;

    let subLabel = '';
    let defaultConfig = {};

    switch (type) {
      case 'input':
        subLabel = 'User Query';
        defaultConfig = { variableName: `query_${idNum}`, defaultValue: 'Tell me a story.' };
        break;
      case 'agent':
        subLabel = `Agent Prompt Specialist`;
        defaultConfig = { provider: 'google', model: 'gemini-3.5-flash', prompt: 'Answer user query: {query_1}', temperature: 0.7 };
        break;
      case 'tool':
        subLabel = 'Dynamic Calculator';
        defaultConfig = { toolType: 'calculator' };
        break;
      case 'router':
        subLabel = 'Rule Router';
        defaultConfig = { conditions: [], fallbackNodeId: '' };
        break;
      case 'output':
        subLabel = 'Format Response';
        defaultConfig = { outputTemplate: '{agent_output}' };
        break;
    }

    const newNode: WorkflowNode = {
      id: `${type}-${idNum}`,
      type,
      label: `${type.toUpperCase()} - ${idNum}`,
      position: {
        x: 150 + (workflow.nodes.length % 3) * 60,
        y: 100 + (workflow.nodes.length % 2) * 50
      },
      config: defaultConfig
    };

    onUpdateNodes([...workflow.nodes, newNode]);
    onSelectNode(newNode.id);
  };

  // Node deletion helper
  const handleDeleteNode = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onDeleteNode(id);
  };

  // Connection management helpers
  const handleConnectNodes = (source: string, target: string, sourcePort?: string) => {
    if (source === target) return;
    
    // Check if edge already exists
    const exists = workflow.edges.some(e => e.source === source && e.target === target && e.sourcePort === sourcePort);
    if (exists) return;

    const newEdge: WorkflowEdge = {
      id: `edge-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      source,
      target,
      sourcePort
    };

    onUpdateEdges([...workflow.edges, newEdge]);
  };

  const handleDeleteEdge = (edgeId: string) => {
    onUpdateEdges(workflow.edges.filter(e => e.id !== edgeId));
  };

  // Render SVG Paths representing lines between nodes
  const renderConnections = () => {
    return workflow.edges.map(edge => {
      const sourceNode = workflow.nodes.find(n => n.id === edge.source);
      const targetNode = workflow.nodes.find(n => n.id === edge.target);

      if (!sourceNode || !targetNode) return null;

      // Approximate coordinates for cleaner connector aesthetics
      const startX = sourceNode.position.x + 230; // node width is approx 240
      const startY = sourceNode.position.y + 40;
      const endX = targetNode.position.x - 10;
      const endY = targetNode.position.y + 40;

      // Control points for a beautiful bezier curve
      const dx = Math.abs(endX - startX) * 0.5;
      const pathData = `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`;

      const isExecuting = activeExecutionNodeId === edge.source || activeExecutionNodeId === edge.target;

      return (
        <g key={edge.id} className="group/edge">
          {/* Invisible interactive fallback path for easier hover-select */}
          <path
            d={pathData}
            fill="none"
            stroke="transparent"
            strokeWidth="14"
            className="cursor-pointer pointer-events-auto"
            onClick={() => handleDeleteEdge(edge.id)}
          />
          {/* Styled vector line */}
          <path
            d={pathData}
            fill="none"
            stroke={isExecuting ? '#ec4899' : '#cbd5e1'}
            strokeWidth={isExecuting ? '4' : '3'}
            className="transition-all hover:stroke-rose-500 cursor-pointer pointer-events-auto"
            strokeDasharray={isExecuting ? '5,5' : 'none'}
            onClick={() => handleDeleteEdge(edge.id)}
            title="Click connection line to delete this link"
          />
          {/* Glowing arrow dot in active state */}
          {isExecuting && (
            <circle r="4" fill="#ec4899">
              <animateMotion dur="2s" repeatCount="indefinite" path={pathData} />
            </circle>
          )}
        </g>
      );
    });
  };

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
      {/* Top action header */}
      <div className="bg-white px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm z-10">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-600" />
          <span className="text-sm font-extrabold text-slate-800 uppercase tracking-wider font-sans">Workflow Flow Studio</span>
        </div>
        
        {/* Node creation actions dock */}
        <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-inner">
          <button 
            id="add-node-input"
            onClick={() => handleAddNewNode('input')}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 hover:text-indigo-600 hover:bg-white px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-sm border border-transparent hover:border-slate-200/50"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-500" /> + Input
          </button>
          <button 
            id="add-node-router"
            onClick={() => handleAddNewNode('router')}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 hover:text-indigo-600 hover:bg-white px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-sm border border-transparent hover:border-slate-200/50"
          >
            <Plus className="w-3.5 h-3.5 text-cyan-500" /> + Router
          </button>
          <span className="h-4 w-px bg-slate-200 mx-1"></span>
          <button 
            id="add-node-agent"
            onClick={() => handleAddNewNode('agent')}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 hover:text-indigo-600 hover:bg-white px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-sm border border-transparent hover:border-slate-200/50"
          >
            <Plus className="w-3.5 h-3.5 text-purple-500" /> + Agent
          </button>
          <button 
            id="add-node-tool"
            onClick={() => handleAddNewNode('tool')}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 hover:text-indigo-600 hover:bg-white px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-sm border border-transparent hover:border-slate-200/50"
          >
            <Plus className="w-3.5 h-3.5 text-amber-500" /> + Tool
          </button>
          <span className="h-4 w-px bg-slate-200 mx-1"></span>
          <button 
            id="add-node-output"
            onClick={() => handleAddNewNode('output')}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 hover:text-indigo-600 hover:bg-white px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-sm border border-transparent hover:border-slate-200/50"
          >
            <Plus className="w-3.5 h-3.5 text-blue-500" /> + Output
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 relative overflow-auto select-none min-h-[480px] bg-[#F1F5F9]/50" ref={containerRef}>
        <div 
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
            backgroundSize: '24px 24px'
          }}
        />

        {/* SVG connection layer */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-20">
          {renderConnections()}
        </svg>

        {/* Interactive node visual elements */}
        <div className="relative z-10 w-full h-full min-w-[1200px] min-h-[600px] p-6">
          {workflow.nodes.map((node) => {
            const isSelected = selectedNodeId === node.id;
            const isAnimating = activeExecutionNodeId === node.id;

            // Compute theme colors dynamically based on component types
            let borderStyle = 'border-slate-250 hover:border-slate-350 bg-white ring-2 ring-slate-105';
            let iconText = 'text-indigo-500';
            let headText = 'text-slate-800';

            if (isSelected) {
              borderStyle = 'border-2 border-indigo-500 ring-4 ring-indigo-100 bg-white shadow-xl scale-102';
            }
            if (isAnimating) {
              borderStyle = 'border-2 border-pink-500 ring-4 ring-pink-100 bg-white shadow-xl scale-102 animate-pulse';
            }

            switch (node.type) {
              case 'input':
                borderStyle = isSelected ? borderStyle : 'border-2 border-indigo-500 bg-white shadow-md hover:shadow-xl';
                iconText = 'text-indigo-600';
                headText = 'text-indigo-900';
                break;
              case 'router':
                borderStyle = isSelected ? borderStyle : 'border-2 border-cyan-500 bg-white shadow-md hover:shadow-xl';
                iconText = 'text-cyan-600';
                headText = 'text-cyan-900';
                break;
              case 'agent':
                borderStyle = isSelected ? borderStyle : 'border-2 border-purple-500 bg-white scale-110 shadow-xl ring-4 ring-purple-50';
                iconText = 'text-purple-600';
                headText = 'text-purple-900';
                break;
              case 'tool':
                borderStyle = isSelected ? borderStyle : 'border-2 border-emerald-500 bg-white shadow-md hover:shadow-xl';
                iconText = 'text-emerald-600';
                headText = 'text-emerald-950';
                break;
              case 'output':
                borderStyle = isSelected ? borderStyle : 'border-2 border-blue-500 bg-white shadow-md hover:shadow-xl';
                iconText = 'text-blue-600';
                headText = 'text-blue-900';
                break;
            }

            return (
              <div
                key={node.id}
                id={`node-box-${node.id}`}
                className={`absolute w-[240px] border rounded-2xl overflow-hidden transition-all shadow-lg flex flex-col ${borderStyle} cursor-grab active:cursor-grabbing hover:-translate-y-0.5`}
                style={{
                  left: `${node.position.x}px`,
                  top: `${node.position.y}px`
                }}
                onMouseDown={(e) => handleNodeMouseDown(node.id, e)}
              >
                {/* Node Titlebar / Drag Handle */}
                <div className="bg-slate-50 px-3 py-2 border-b border-slate-100 flex items-center justify-between font-sans">
                  <div className="flex items-center gap-1.5 overflow-hidden">
                    <Move className="w-3.5 h-3.5 text-slate-400 cursor-move" />
                    <span className={`text-[10px] font-mono tracking-wider font-extrabold uppercase ${iconText}`}>{node.type}</span>
                  </div>
                  <button 
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => handleDeleteNode(node.id, e)}
                    className="p-1 text-slate-400 hover:text-rose-500 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    title="Remove from workspace"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Node details block */}
                <div className="p-3.5 flex flex-col gap-1 text-slate-700">
                  <h4 className="text-xs font-bold truncate tracking-tight text-slate-800 mb-1.5">{node.label}</h4>
                  
                  {/* Dynamic brief details preview inside the node card */}
                  {node.type === 'input' && (
                    <div className="text-[10px] font-mono bg-slate-50 p-2 rounded-xl border border-slate-200 text-slate-700">
                      Variable: <span className="text-indigo-600 font-bold">{node.config.variableName || 'query'}</span>
                    </div>
                  )}
                  {node.type === 'router' && (
                    <div className="text-[10px] font-mono bg-slate-50 p-2 rounded-xl border border-slate-200 text-slate-700">
                      Fallback: <span className="text-cyan-600 font-bold">{node.config.fallbackNodeId || 'none'}</span>
                    </div>
                  )}
                  {node.type === 'agent' && (
                    <div className="text-[10px] space-y-1.5">
                      <div className="font-mono bg-slate-50 p-1.5 rounded-xl border border-slate-200 text-purple-600 truncate font-bold">
                        Model: {node.config.model || 'gemini-3.5-flash'}
                      </div>
                      <div className="text-slate-500 text-[10px] italic line-clamp-2">
                        {node.config.prompt}
                      </div>
                    </div>
                  )}
                  {node.type === 'tool' && (
                    <div className="text-[10px] font-mono bg-slate-50 p-2 rounded-xl border border-slate-200 text-slate-705 uppercase font-bold">
                      Type: <span className="text-amber-600">{node.config.toolType || 'calculator'}</span>
                    </div>
                  )}
                  {node.type === 'output' && (
                    <div className="text-[10px] font-mono bg-slate-50 p-2 rounded-xl border border-slate-200 text-slate-705 line-clamp-2 font-bold">
                      Template: <span className="text-blue-600">{node.config.outputTemplate}</span>
                    </div>
                  )}
                </div>

                {/* Left (input) & Right (output) ports indicators */}
                <div className="bg-slate-50 px-3 py-1.5 flex items-center justify-between text-[10px] font-mono border-t border-slate-100 text-slate-400">
                  <span className="flex items-center gap-1">
                    {node.type !== 'input' && <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>}
                    In
                  </span>
                  <span className="flex items-center gap-1">
                    Out
                    {node.type !== 'output' && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Manual connection configuration utility to connect nodes perfectly */}
      <div className="bg-slate-50 p-4 border-t border-slate-200 flex flex-wrap gap-4 items-center justify-between text-slate-600 shadow-inner">
        <div className="flex items-center gap-2">
          <LinkIcon className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-extrabold text-slate-700">Connect Node Workflow Output:</span>
        </div>

        {/* Source selector */}
        <div className="flex flex-wrap items-center gap-3">
          <select 
            id="source-node-select"
            className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-bold shadow-sm focus:ring-2 focus:ring-indigo-500/10 focus:outline-none"
            onChange={(e) => {
              const val = e.target.value;
              if (val) setSourceConnector({ nodeId: val });
            }}
            value={sourceConnector?.nodeId || ''}
          >
            <option value="">-- Select Source Node --</option>
            {workflow.nodes.filter(n => n.type !== 'output').map(n => (
              <option key={n.id} value={n.id}>{n.label} ({n.type})</option>
            ))}
          </select>

          <ArrowRight className="w-4 h-4 text-slate-400" />

          {/* Target selector */}
          <select 
            id="target-node-select"
            className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-bold shadow-sm focus:ring-2 focus:ring-indigo-500/10 focus:outline-none"
            onChange={(e) => {
              const val = e.target.value;
              if (sourceConnector && val && val !== sourceConnector.nodeId) {
                handleConnectNodes(sourceConnector.nodeId, val);
                // Clear state
                setSourceConnector(null);
                e.target.value = '';
              }
            }}
            defaultValue=""
          >
            <option value="">-- Select Destination --</option>
            {workflow.nodes.filter(n => n.type !== 'input' && n.id !== sourceConnector?.nodeId).map(n => (
              <option key={n.id} value={n.id}>{n.label} ({n.type})</option>
            ))}
          </select>
        </div>
        
        <div className="text-[11px] text-slate-500">
          * Tips: Click any routing connection line directly on the canvas to delete it instantly!
        </div>
      </div>
    </div>
  );
}
