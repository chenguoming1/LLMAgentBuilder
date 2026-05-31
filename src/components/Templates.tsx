import React from 'react';
import { Workflow } from '../types';
import { Sparkles, Terminal, Box, Lightbulb, Zap, HelpCircle, MessageSquare, FileText, BarChart2 } from 'lucide-react';

interface TemplatesProps {
  onSelectTemplate: (workflow: Workflow) => void;
  isGeminiEnabled: boolean;
}

export default function Templates({ onSelectTemplate, isGeminiEnabled }: TemplatesProps) {
  const PRESETS = [
    {
      id: 'customer-service-chatbot',
      name: 'Customer Service Assistant Router',
      icon: <MessageSquare className="w-5 h-5 text-indigo-500 animate-pulse" />,
      description: 'Automatically classifies customer inquiries (refunds, order updates, help), triggers custom API logic, and formats responsive support replies using Gemini.',
      nodesCount: 5,
      edgesCount: 5
    },
    {
      id: 'content-summarizer',
      name: 'Executive Content Summarizer',
      icon: <FileText className="w-5 h-5 text-pink-500" />,
      description: 'Accepts long articles, documents, or transcript details, and executes high-impact bulleted briefings using Gemini models.',
      nodesCount: 3,
      edgesCount: 2
    },
    {
      id: 'data-analyst',
      name: 'Quantitative Dataset Analyst',
      icon: <BarChart2 className="w-5 h-5 text-emerald-500" />,
      description: 'Runs dynamic calculations via calculator sandbox constraints, analyzes numerical trend layouts, and structures SWOT data maps.',
      nodesCount: 4,
      edgesCount: 4
    }
  ];

  return (
    <div id="templates-section" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl text-slate-800">
      <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-4 flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-extrabold flex items-center gap-2 text-slate-800">
            <Lightbulb className="w-5 h-5 text-indigo-600 animate-bounce" />
            Workflow Templates Library
          </h2>
          <p className="text-xs text-slate-500 mt-1">Select one of our pre-built, production-ready workflows to use as a starting point:</p>
        </div>
        
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1.5 text-xs rounded-full font-bold shadow-sm transition-all border ${
            isGeminiEnabled 
              ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
              : 'bg-amber-50 text-amber-600 border-amber-200'
          }`}>
            {isGeminiEnabled ? '● Real Gemini API Enabled' : '○ API simulation mode'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {PRESETS.map((preset) => (
          <div 
            key={preset.id}
            id={`preset-card-${preset.id}`}
            onClick={() => {
              const token = localStorage.getItem('token') || '';
              fetch('/api/templates', {
                headers: {
                  'Authorization': `Bearer ${token}`
                }
              })
                .then(r => r.json())
                .then(templates => {
                  const found = templates.find((w: any) => w.id === preset.id);
                  if (found) onSelectTemplate(found);
                })
                .catch(err => console.error("Could not fetch templates from backend", err));
            }}
            className="group cursor-pointer bg-white hover:bg-slate-50/50 border-2 border-slate-200 hover:border-indigo-500 p-5 rounded-2xl transition-all flex flex-col justify-between shadow-sm hover:shadow-md"
          >
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2.5 rounded-xl bg-slate-55 group-hover:bg-slate-100 transition-colors">
                  {preset.icon}
                </div>
                <h3 className="font-extrabold text-xs text-slate-800 group-hover:text-indigo-650 transition-colors select-none">{preset.name}</h3>
              </div>
              <p className="text-[12px] text-slate-500 leading-relaxed mb-4 select-none">{preset.description}</p>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 pt-3.5 mt-auto font-mono font-bold select-none">
              <span>Nodes: {preset.nodesCount}</span>
              <span>Edges: {preset.edgesCount}</span>
              <span className="text-indigo-600 group-hover:underline font-black">Select Template →</span>
            </div>
          </div>
        ))}
      </div>

      {/* Local Docker Guideline Details */}
      <div className="bg-indigo-50/40 border border-indigo-100/70 rounded-2xl p-5 mt-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-indigo-700 mb-2 flex items-center gap-1.5 font-sans">
          <Box className="w-4 h-4 text-indigo-600" />
          Local Containerized Setup Workflow
        </h3>
        <p className="text-xs text-slate-600 mb-3 leading-relaxed">
          The Docker configuration provides an isolated sandbox to design and evaluate your AI workflows. Your secrets remain securely loaded in your local `.env` configuration.
        </p>
        <div className="bg-slate-900 p-4 rounded-xl text-xs font-mono text-cyan-300 border border-slate-800 shadow-md space-y-1 font-bold">
          <div><span className="text-slate-500 font-medium"># 1. Boot up the local builder container</span></div>
          <div>docker compose up --build -d</div>
          <div className="pt-2"><span className="text-slate-500 font-medium font-bold"># 2. Access the drag-and-drop workspace in your browser</span></div>
          <div>open http://localhost:3000</div>
        </div>
      </div>
    </div>
  );
}
