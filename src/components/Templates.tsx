import React, { useState, useEffect } from 'react';
import { Workflow } from '../types';
import { Sparkles, Lightbulb, MessageSquare, FileText, BarChart2 } from 'lucide-react';

interface TemplatesProps {
  onSelectTemplate: (workflow: Workflow) => void;
  isGeminiEnabled: boolean;
  refreshTrigger?: number;
}

export default function Templates({ onSelectTemplate, isGeminiEnabled, refreshTrigger }: TemplatesProps) {
  const [templatesList, setTemplatesList] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token') || '';
    setLoading(true);
    fetch('/api/templates', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setTemplatesList(data);
        }
      })
      .catch(err => console.error("Could not fetch templates from backend", err))
      .finally(() => setLoading(false));
  }, [refreshTrigger]);

  const getTemplateIcon = (id: string) => {
    if (id === 'customer-service-chatbot') {
      return <MessageSquare className="w-5 h-5 text-indigo-500 animate-pulse" />;
    }
    if (id === 'content-summarizer') {
      return <FileText className="w-5 h-5 text-pink-500" />;
    }
    if (id === 'data-analyst') {
      return <BarChart2 className="w-5 h-5 text-emerald-500" />;
    }
    return <Sparkles className="w-5 h-5 text-amber-500" />;
  };

  return (
    <div id="templates-section" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl text-slate-800 animate-fade-in">
      <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-4 flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-extrabold flex items-center gap-2 text-slate-800">
            <Lightbulb className="w-5 h-5 text-indigo-600 animate-bounce" />
            Workflow Templates Library
          </h2>
          <p className="text-xs text-slate-500 mt-1">Select one of our pre-built or custom saved workflows to use as a starting point:</p>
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

      {loading ? (
        <div className="py-12 text-center text-slate-400 font-mono text-xs font-bold animate-pulse">
          Loading templates library...
        </div>
      ) : templatesList.length === 0 ? (
        <div className="py-12 text-center text-slate-400 font-mono text-xs font-bold">
          No templates available in library.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {templatesList.map((preset) => {
            const nodesCount = preset.nodes ? preset.nodes.length : 0;
            const edgesCount = preset.edges ? preset.edges.length : 0;
            const isCustom = preset.id?.startsWith('tpl-');

            return (
              <div 
                key={preset.id}
                id={`preset-card-${preset.id}`}
                onClick={() => onSelectTemplate(preset)}
                className="group cursor-pointer bg-white hover:bg-slate-50/50 border-2 border-slate-200 hover:border-indigo-500 p-5 rounded-2xl transition-all flex flex-col justify-between shadow-sm hover:shadow-md hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2.5 rounded-xl bg-slate-50 group-hover:bg-slate-100 transition-colors">
                      {getTemplateIcon(preset.id)}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-xs text-slate-800 group-hover:text-indigo-600 transition-colors select-none">
                        {preset.name}
                      </h3>
                      {isCustom && (
                        <span className="mt-1 inline-block bg-emerald-50 text-emerald-600 text-[9px] px-1.5 py-0.5 rounded border border-emerald-150 uppercase tracking-wider font-extrabold font-mono">
                          Custom Saved
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[12px] text-slate-500 leading-relaxed mb-4 select-none">
                    {preset.description || 'Custom crafted workflow template.'}
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 pt-3.5 mt-auto font-mono font-bold select-none">
                  <span>Nodes: {nodesCount}</span>
                  <span>Edges: {edgesCount}</span>
                  <span className="text-indigo-600 group-hover:underline font-black">Select Template →</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
