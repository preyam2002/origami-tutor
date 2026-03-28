const API_BASE = 'http://localhost:8080/api/v1';

export interface ValidationRequest {
  fileContent: string;
  filename: string;
}

export interface ValidationResponse {
  valid: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    creases: number;
    vertices: number;
    faces: number;
  };
}

export interface FoldStep {
  id: number;
  description: string;
  creases: number[];
  type: 'mountain' | 'valley' | 'pre-fold' | 'sink';
}

export interface StepGenerationResponse {
  success: boolean;
  steps: FoldStep[];
  frameCount: number;
  processingTime: string;
  error?: string;
}

export async function validateFold(fileContent: string, filename: string): Promise<ValidationResponse> {
  const response = await fetch(`${API_BASE}/validate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fileContent, filename }),
  });

  if (!response.ok) {
    throw new Error(`Validation failed: ${response.statusText}`);
  }

  return response.json();
}

export async function generateSteps(fileContent: string, maxSteps = 50): Promise<StepGenerationResponse> {
  const response = await fetch(`${API_BASE}/generate-steps`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fileContent, maxSteps }),
  });

  if (!response.ok) {
    throw new Error(`Step generation failed: ${response.statusText}`);
  }

  return response.json();
}

export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/health`);
    return response.ok;
  } catch {
    return false;
  }
}
