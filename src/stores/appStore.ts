import { create } from 'zustand';
import type { FoldFile, FoldStep, ValidationResult } from '../types';

interface AppState {
  // File state
  currentFile: FoldFile | null;
  fileName: string | null;
  isLoading: boolean;
  processingProgress: number;
  processingStatus: string;
  
  // Validation
  validation: ValidationResult | null;
  
  // Folding steps
  steps: FoldStep[];
  currentStep: number;
  frames: FoldFile[];
  currentFrame: number;
  
  // UI state
  viewMode: '2d' | '3d';
  foldPercent: number;
  
  // Actions
  setFile: (file: FoldFile | null, name: string) => void;
  setValidation: (validation: ValidationResult | null) => void;
  setSteps: (steps: FoldStep[]) => void;
  setFrames: (frames: FoldFile[]) => void;
  setCurrentStep: (step: number) => void;
  setCurrentFrame: (frame: number) => void;
  setViewMode: (mode: '2d' | '3d') => void;
  setFoldPercent: (percent: number) => void;
  setLoading: (loading: boolean) => void;
  setProcessingProgress: (progress: number, status: string) => void;
  reset: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Initial state
  currentFile: null,
  fileName: null,
  isLoading: false,
  processingProgress: 0,
  processingStatus: '',
  validation: null,
  steps: [],
  currentStep: 0,
  frames: [],
  currentFrame: 0,
  viewMode: '3d',
  foldPercent: 0,
  
  // Actions
  setFile: (file, name) => set({ currentFile: file, fileName: name }),
  setValidation: (validation) => set({ validation }),
  setSteps: (steps) => set({ steps, currentStep: 0 }),
  setFrames: (frames) => set({ frames, currentFrame: 0 }),
  setCurrentStep: (step) => set({ currentStep: step }),
  setCurrentFrame: (frame) => set({ currentFrame: frame }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setFoldPercent: (percent) => set({ foldPercent: percent }),
  setLoading: (loading) => set({ isLoading: loading }),
  setProcessingProgress: (progress, status) => set({ processingProgress: progress, processingStatus: status }),
  reset: () => set({
    currentFile: null,
    fileName: null,
    isLoading: false,
    processingProgress: 0,
    processingStatus: '',
    validation: null,
    steps: [],
    currentStep: 0,
    frames: [],
    currentFrame: 0,
    foldPercent: 0,
  }),
}));
