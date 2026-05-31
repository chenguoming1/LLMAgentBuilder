export type NodeType = 'input' | 'agent' | 'tool' | 'router' | 'output';

export type ToolType = 'search' | 'calculator' | 'weather' | 'custom-api' | 'interpreter';

export type ProviderType = 'google' | 'openai' | 'anthropic' | 'custom';

export interface Position {
  x: number;
  y: number;
}

export interface NodeConfig {
  // Agent configs
  provider?: ProviderType;
  model?: string;
  prompt?: string;
  temperature?: number;
  tools?: ToolType[];
  
  // Tool configs
  toolType?: ToolType;
  endpoint?: string;
  method?: 'GET' | 'POST';
  headers?: string;
  bodyTemplate?: string;
  
  // Router configs
  conditions?: {
    variable: string;
    operator: 'contains' | 'equals' | 'not_empty' | 'matches';
    value: string;
    targetNodeId: string;
  }[];
  fallbackNodeId?: string;

  // Input configs
  variableName?: string;
  defaultValue?: string;

  // Output configs
  outputTemplate?: string;
}

export interface WorkflowNode {
  id: string;
  type: NodeType;
  label: string;
  position: Position;
  config: NodeConfig;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourcePort?: string;
  targetPort?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface User {
  email: string;
  name?: string;
}

export interface WorkflowVersion {
  id: string;
  workflowId: string;
  name: string;
  description: string;
  timestamp: string;
  author: string;
  workflow: Workflow;
}

export interface TestCase {
  id: string;
  name: string;
  inputs: Record<string, string>;
  expectedKeywords: string[];
  evaluatorType: 'contains_all' | 'contains_any' | 'llm_eval' | 'valid_json';
}

export interface TestSuite {
  id: string;
  name: string;
  workflowId: string;
  cases: TestCase[];
}

export interface NodeExecutionStep {
  nodeId: string;
  nodeLabel: string;
  nodeType: NodeType;
  startTime: number;
  endTime: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  input: any;
  output: any;
  error?: string;
}

export interface WorkflowExecutionResult {
  executionId: string;
  success: boolean;
  steps: NodeExecutionStep[];
  finalOutput: string;
  error?: string;
  metrics: {
    totalDurationMs: number;
    estimatedCostUsd: number;
    promptTokens: number;
    completionTokens: number;
  };
}

export interface TestCaseResult {
  caseId: string;
  caseName: string;
  status: 'passed' | 'failed';
  score: number; // 0 to 100
  durationMs: number;
  estimatedCostUsd: number;
  actualOutput: string;
  evaluatorFeedback: string;
  steps: NodeExecutionStep[];
}

export interface EvaluationReport {
  id: string;
  workflowId: string;
  testSuiteId: string;
  timestamp: string;
  passCount: number;
  failCount: number;
  avgDurationMs: number;
  totalCostUsd: number;
  results: TestCaseResult[];
}
