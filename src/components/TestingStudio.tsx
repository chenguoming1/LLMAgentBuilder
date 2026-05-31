import React, { useState, useEffect } from 'react';
import { Workflow, TestSuite, TestCase, EvaluationReport, TestCaseResult } from '../types';
import { Activity, Beaker, Plus, Trash2, CheckCircle2, XCircle, ChevronDown, ChevronUp, Clock, DollarSign, Award, Columns, Compass, RefreshCw, BarChart2 } from 'lucide-react';

interface TestingStudioProps {
  workflow: Workflow;
  testSuites: TestSuite[];
  reports: EvaluationReport[];
  onUpdateTestSuites: (suites: TestSuite[]) => void;
  onRefreshWorkspace: () => void;
}

export default function TestingStudio({
  workflow,
  testSuites,
  reports,
  onUpdateTestSuites,
  onRefreshWorkspace
}: TestingStudioProps) {
  const [activeSuiteId, setActiveSuiteId] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [expandedCaseId, setExpandedCaseId] = useState<string | null>(null);
  const [showCaseForm, setShowCaseForm] = useState(false);

  // New test case fields
  const [newCaseName, setNewCaseName] = useState('');
  const [newCaseInputs, setNewCaseInputs] = useState<Record<string, string>>({});
  const [newCaseKeywords, setNewCaseKeywords] = useState('');
  const [newCaseEvalType, setNewCaseEvalType] = useState<TestCase['evaluatorType']>('contains_all');

  // Find suite matching active workflow
  const matchedSuites = testSuites.filter(s => s.workflowId === workflow.id);
  const activeSuite = matchedSuites.find(s => s.id === activeSuiteId) || matchedSuites[0];

  useEffect(() => {
    if (activeSuite) {
      setActiveSuiteId(activeSuite.id);
    } else if (matchedSuites.length > 0) {
      setActiveSuiteId(matchedSuites[0].id);
    } else {
      setActiveSuiteId(null);
    }
  }, [workflow, testSuites]);

  // Handle adding new custom case to suite
  const handleAddTestCase = async () => {
    if (!newCaseName.trim()) return;

    const inputNodes = workflow.nodes.filter(n => n.type === 'input');
    const inputsMap: Record<string, string> = {};
    inputNodes.forEach(node => {
      const varName = node.config.variableName || 'user_message';
      inputsMap[varName] = newCaseInputs[varName] || node.config.defaultValue || '';
    });

    const newCase: TestCase = {
      id: `tc-${Date.now()}`,
      name: newCaseName,
      inputs: inputsMap,
      expectedKeywords: newCaseKeywords.split(',').map(k => k.trim()).filter(Boolean),
      evaluatorType: newCaseEvalType
    };

    let suiteToUpdate = activeSuite;

    if (!suiteToUpdate) {
      // Create new suite on the fly
      suiteToUpdate = {
        id: `ts-${Date.now()}`,
        name: `${workflow.name} Performance Test Suite`,
        workflowId: workflow.id,
        cases: []
      };
    }

    const updatedSuite = {
      ...suiteToUpdate,
      cases: [...suiteToUpdate.cases, newCase]
    };

    // Save to backend
    const res = await fetch('/api/test-suites', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      },
      body: JSON.stringify(updatedSuite)
    });
    
    if (res.ok) {
      onRefreshWorkspace();
      // Clear forms
      setNewCaseName('');
      setNewCaseKeywords('');
      setShowCaseForm(false);
    }
  };

  const handleDeleteTestCase = async (caseId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeSuite) return;

    const updatedSuite = {
      ...activeSuite,
      cases: activeSuite.cases.filter(c => c.id !== caseId)
    };

    const res = await fetch('/api/test-suites', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      },
      body: JSON.stringify(updatedSuite)
    });

    if (res.ok) {
      onRefreshWorkspace();
    }
  };

  // Run full batch evaluation against suite
  const handleRunEvaluation = async () => {
    if (!activeSuite) return;
    setIsEvaluating(true);

    try {
      const response = await fetch('/api/test-suites/run', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify({
          workflowId: workflow.id,
          testSuiteId: activeSuite.id
        })
      });

      if (response.ok) {
        onRefreshWorkspace();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsEvaluating(false);
    }
  };

  // Relevant reports list
  const activeReports = reports.filter(r => r.workflowId === workflow.id && r.testSuiteId === activeSuite?.id);
  const latestReport = activeReports[0];

  return (
    <div id="testing-studio" className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl text-slate-100 space-y-6">
      
      {/* Title */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Beaker className="w-5 h-5 text-indigo-400" />
            Iterative Evaluation & Tuning Studio
          </h2>
          <p className="text-xs text-slate-400 mt-1">Run continuous regression tests to align prompts and optimize agent metrics.</p>
        </div>

        <button 
          id="run-evaluation-btn"
          onClick={handleRunEvaluation}
          disabled={isEvaluating || !activeSuite || activeSuite.cases.length === 0}
          className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 disabled:from-slate-800 disabled:to-slate-800 text-white font-semibold text-xs px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2 transition-all cursor-pointer"
        >
          {isEvaluating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-white" />
              Tuning Prompts...
            </>
          ) : (
            <>
              <Activity className="w-4 h-4 text-white" />
              Batch Evaluation Run
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Test Case Directory */}
        <div className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Regression Cases</h3>
            <button 
              id="show-new-case-btn"
              onClick={() => setShowCaseForm(!showCaseForm)}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Case
            </button>
          </div>

          {/* Test Case Form */}
          {showCaseForm && (
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-mono uppercase">Case Name</label>
                <input 
                  type="text"
                  className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1 text-xs text-white"
                  placeholder="Support case 1"
                  value={newCaseName}
                  onChange={(e) => setNewCaseName(e.target.value)}
                />
              </div>

              {/* Dynamic input variable fields */}
              {workflow.nodes.filter(n => n.type === 'input').map((node) => {
                const varName = node.config.variableName || 'user_message';
                return (
                  <div key={node.id} className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono uppercase">Input: {varName}</label>
                    <textarea 
                      className="w-full h-12 bg-slate-900 border border-slate-850 rounded px-2.5 py-1 text-xs text-white font-sans resize-none"
                      placeholder={node.config.defaultValue}
                      value={newCaseInputs[varName] || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewCaseInputs(prev => ({ ...prev, [varName]: val }));
                      }}
                    />
                  </div>
                );
              })}

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-mono uppercase">Expected Keywords (comma-separated)</label>
                <input 
                  type="text"
                  className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1 text-xs text-white cursor-text"
                  placeholder="Keywords: weather, cost"
                  value={newCaseKeywords}
                  onChange={(e) => setNewCaseKeywords(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-mono uppercase">Evaluator Strategy</label>
                <select 
                  className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1 text-xs text-white"
                  value={newCaseEvalType}
                  onChange={(e) => setNewCaseEvalType(e.target.value as any)}
                >
                  <option value="contains_all">Contains All Keywords</option>
                  <option value="contains_any">Contains Any Keyword</option>
                  <option value="valid_json">Valid JSON Syntax Verified</option>
                  <option value="llm_eval">Gemini LLM-as-a-Judge Score</option>
                </select>
              </div>

              <button 
                id="save-tc-btn"
                onClick={handleAddTestCase}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-1.5 rounded transition-colors cursor-pointer"
              >
                Save Test Case
              </button>
            </div>
          )}

          {/* Test Cases List */}
          <div className="bg-slate-950 rounded-lg border border-slate-850 divide-y divide-slate-900 max-h-[350px] overflow-y-auto">
            {!activeSuite || activeSuite.cases.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-4 text-center">No test cases registered. Add one using the "New Case" key above.</p>
            ) : (
              activeSuite.cases.map((cs) => {
                const isExpanded = expandedCaseId === cs.id;
                return (
                  <div key={cs.id} className="p-3 hover:bg-slate-900/40 transition-colors">
                    <div 
                      className="flex items-center justify-between cursor-pointer"
                      onClick={() => setExpandedCaseId(isExpanded ? null : cs.id)}
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-200">{cs.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{cs.evaluatorType.toUpperCase()}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button 
                          onClick={(e) => handleDeleteTestCase(cs.id, e)}
                          className="p-1 hover:bg-slate-800 text-slate-500 hover:text-rose-400 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="text-[11px] text-slate-400 mt-2.5 space-y-2 border-t border-slate-900 pt-2 font-sans">
                        <div>
                          <strong className="text-slate-500 uppercase font-mono text-[9px]">Inputs: </strong>
                          <div className="bg-slate-900 p-1.5 rounded font-mono text-[10px] text-slate-300 overflow-x-auto mt-0.5">
                            {JSON.stringify(cs.inputs, null, 2)}
                          </div>
                        </div>
                        <div>
                          <strong className="text-slate-500 uppercase font-mono text-[9px]">Keywords: </strong>
                          <div className="flex gap-1 flex-wrap mt-0.5">
                            {cs.expectedKeywords.map((k, idx) => (
                              <span key={idx} className="bg-slate-900 px-1.5 py-0.2 rounded border border-slate-800 text-indigo-300 font-mono text-[10px]">
                                {k}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Evaluation Summary Report & Performance Curves */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center justify-between">
            <span>Tuning Metrics Verification</span>
            {latestReport && (
              <span className="text-[10px] text-slate-500 font-mono">Report: {latestReport.timestamp.substring(11, 19)}</span>
            )}
          </h3>

          {!latestReport ? (
            <div className="bg-slate-950/60 p-8 border border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center text-center text-slate-400">
              <Activity className="w-8 h-8 text-slate-600 mb-2.5" />
              <div className="text-sm font-semibold text-slate-300">Workspace Pending Evaluation</div>
              <p className="text-xs text-slate-500 max-w-xs mt-1">Press the "Batch Evaluation Run" key to test accuracy, speed, and cost across all variables.</p>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Report Dashboard Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 flex flex-col justify-between">
                  <div className="text-[10px] text-slate-500 font-mono uppercase">Batch Success Rate</div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-lg font-bold text-slate-200">
                      {Math.round((latestReport.passCount / (latestReport.passCount + latestReport.failCount)) * 100)}%
                    </span>
                    <span className="text-[10px] text-slate-400">({latestReport.passCount}/{latestReport.passCount + latestReport.failCount})</span>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 flex flex-col justify-between">
                  <div className="text-[10px] text-slate-500 font-mono uppercase">Average Speed</div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-lg font-bold text-slate-200">{latestReport.avgDurationMs}</span>
                    <span className="text-[10px] text-slate-500">ms</span>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 flex flex-col justify-between">
                  <div className="text-[10px] text-slate-500 font-mono uppercase">Total Suite Cost</div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-lg font-bold text-slate-200">${latestReport.totalCostUsd.toFixed(5)}</span>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 flex flex-col justify-between">
                  <div className="text-[10px] text-slate-500 font-mono uppercase">Regression Rating</div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className={`text-xs font-bold font-mono px-1.5 py-0.5 rounded ${
                      latestReport.failCount === 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      {latestReport.failCount === 0 ? 'STABLE' : 'DRIFTED'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Individual Case Outcomes List */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 font-mono">Detailed Run History Cases</h4>
                <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
                  {latestReport.results.map((res, index) => {
                    const passed = res.status === 'passed';
                    return (
                      <div key={index} className="bg-slate-950 p-4 rounded-lg border border-slate-850 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {passed ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                            <span className="font-semibold text-white">{res.caseName}</span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">{res.durationMs}ms</span>
                        </div>

                        <div className="text-[11px] text-slate-400">
                          <strong className="text-slate-500 font-mono text-[9px] uppercase">Evaluator Score: </strong>
                          <span className={`font-mono font-bold ${passed ? 'text-emerald-400' : 'text-rose-400'}`}>{res.score}/100</span>
                        </div>

                        <div className="text-[11px] bg-slate-900/60 p-2 rounded border border-slate-850 text-slate-300 whitespace-pre-wrap leading-relaxed font-sans line-clamp-3">
                          {res.actualOutput}
                        </div>

                        <div className="text-[10px] italic text-slate-500">
                          {res.evaluatorFeedback}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tuning drift history graphs */}
              {reports.length > 1 && (
                <div className="border-t border-slate-800/80 pt-4">
                  <h4 className="text-[11px] font-bold uppercase tracking-widest text-slate-500 font-mono mb-2 flex items-center gap-1.5">
                    <BarChart2 className="w-4 h-4 text-indigo-400" />
                    Accuracy Tuning Trend (Regression History)
                  </h4>
                  <div className="bg-slate-950/40 p-4 rounded-lg border border-slate-850">
                    <div className="flex items-end gap-3 h-20 pt-2 border-b border-slate-800 px-2 select-none">
                      {reports.slice(0, 6).reverse().map((rep, idx) => {
                        const total = rep.passCount + rep.failCount;
                        const rate = total > 0 ? (rep.passCount / total) * 100 : 0;
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <span className="text-[9px] font-mono text-slate-400">{Math.round(rate)}%</span>
                            <div 
                              className="w-full bg-gradient-to-t from-indigo-950 to-indigo-500 rounded-t cursor-pointer hover:opacity-80 transition-opacity" 
                              style={{ height: `${Math.max(10, rate * 0.65)}px` }}
                              title={`Report evaluated: ${rep.timestamp.substring(11, 16)}`}
                            />
                            <span className="text-[8px] font-mono text-slate-600">v{reports.length - idx}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
        </div>

      </div>

    </div>
  );
}
