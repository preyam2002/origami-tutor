import { useState, useEffect, useCallback } from 'react';
import { parseFoldFile, validateCreasePattern } from '../lib/foldParser';
import { processImage, linesToFoldFormat } from '../lib/imageProcessor';
import { computeFlatFoldedGeometry } from '../lib/foldComputer';
import { generateCreasyStepsWithFrames } from '../lib/fullCreasyAlgorithm';
import { useAppStore } from '../stores/appStore';
import { validateFold, checkHealth } from '../api/client';
import type { FoldStep as FoldStepType, FoldFile } from '../types';

interface FoldData {
  vertices_coords?: number[][];
  edges_vertices?: number[][];
  edges_assignment?: string[];
  faces_vertices?: number[][];
  faces_edges?: number[][];
}

const ACCEPTED_FORMATS = ['.fold', '.svg', '.cp', '.opx', '.png', '.jpg', '.jpeg'];

export function BackendStatus() {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  
  useEffect(() => {
    checkHealth()
      .then(online => setStatus(online ? 'online' : 'offline'))
      .catch(() => setStatus('offline'));
  }, []);
  
  if (status === 'checking') return null;
  
  return (
    <div className={`
      text-xs px-2 py-1 rounded-full
      ${status === 'online' 
        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
      }
    `}>
      {status === 'online' ? '● Backend Online' : '○ Backend Offline'}
    </div>
  );
}

export function FileUploader() {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setFile, setValidation, setSteps, setLoading, setProcessingProgress } = useAppStore();

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setLoading(true);
    setProcessingProgress(0, 'Starting...');
    
    try {
      const extension = '.' + file.name.split('.').pop()?.toLowerCase();
      
      if (!ACCEPTED_FORMATS.includes(extension)) {
        throw new Error(`Unsupported format. Accepted: ${ACCEPTED_FORMATS.join(', ')}`);
      }

      if (extension === '.fold') {
        setProcessingProgress(10, 'Parsing FOLD file...');
        const content = await file.text();
        const foldFile = parseFoldFile(content);
        
        setProcessingProgress(30, 'Validating crease pattern...');
        
        // Try backend validation first
        try {
          const validation = await validateFold(content, file.name);
          const normalizedValidation = {
            isValid: validation.valid,
            valid: validation.valid,
            errors: validation.errors,
            warnings: validation.warnings,
            stats: validation.stats,
          };
          setValidation(normalizedValidation);
        } catch {
          console.warn('Backend unavailable, using local validation');
          const localValidation = validateCreasePattern(foldFile);
          setValidation(localValidation);
        }
        
        // Generate steps with intermediate frames for .fold files
        try {
          const stepsWithFrames = generateCreasyStepsWithFrames(foldFile as FoldData, 30);
          console.log('Full Creasy with frames:', stepsWithFrames.length, 'steps');
          const steps: FoldStepType[] = stepsWithFrames.map((s) => ({
            id: s.id,
            description: s.description,
            creases: s.creases,
            type: s.type as FoldStepType['type'],
            mesh: foldFile,
          }));
          if (steps.length > 0) {
            setSteps(steps);
          }
        } catch (e) {
          console.error('Step generation failed:', e);
        }
        
        setFile(foldFile, file.name);
      } else if (['.png', '.jpg', '.jpeg'].includes(extension)) {
        // Process image to detect crease pattern
        setProcessingProgress(10, 'Loading image...');
        const detectedLines = await processImage(file);
        
        if (detectedLines.length === 0) {
          throw new Error('No crease lines detected in image. Please use a clearer image of the crease pattern.');
        }
        
        setProcessingProgress(30, 'Converting to crease pattern...');
        const foldData = linesToFoldFormat(detectedLines) as FoldFile;
        
        setProcessingProgress(50, 'Computing 3D geometry...');
        // Try to compute flat-folded geometry
        const foldedGeometry = computeFlatFoldedGeometry(foldData);
        
        console.log('Fold data:', {
          vertices: foldData.vertices_coords?.length,
          edges: foldData.edges_vertices?.length,
          faces: foldData.faces_vertices?.length,
          foldedGeometry: foldedGeometry ? 'computed' : 'failed'
        });
        
        if (foldedGeometry && foldedGeometry.verticesFlatFoldCoords.length > 0) {
          // Create a frame with folded geometry
          foldData.frames = [{
            file_spec: 1,
            vertices_coords: foldedGeometry.verticesFlatFoldCoords,
            faces_vertices: foldData.faces_vertices || [],
          }];
          console.log('Computed folded geometry:', foldedGeometry.verticesFlatFoldCoords.length, 'vertices');
        } else {
          console.warn('Could not compute flat-folded geometry');
        }
        
        setProcessingProgress(60, 'Validating crease pattern...');
        
        // Try backend validation first
        try {
          const foldContent = JSON.stringify(foldData);
          const validation = await validateFold(foldContent, 'processed.fold');
          const normalizedValidation = {
            isValid: validation.valid,
            valid: validation.valid,
            errors: validation.errors,
            warnings: validation.warnings,
            stats: validation.stats,
          };
          setValidation(normalizedValidation);
        } catch {
          console.warn('Backend unavailable, using local validation');
          const localValidation = validateCreasePattern(foldData);
          setValidation(localValidation);
        }
        
        // Generate steps with intermediate frames
        try {
          const stepsWithFrames = generateCreasyStepsWithFrames(foldData as FoldData, 30);
          console.log('Full Creasy with frames:', stepsWithFrames.length, 'steps');
          const steps: FoldStepType[] = stepsWithFrames.map((s) => ({
            id: s.id,
            description: s.description,
            creases: s.creases,
            type: s.type as FoldStepType['type'],
            mesh: foldData,
          }));
          if (steps.length > 0) {
            setSteps(steps);
          }
        } catch (e) {
          console.error('Step generation failed:', e);
        }
        
        setProcessingProgress(100, 'Complete!');
        setFile(foldData, file.name);
      } else {
        throw new Error(`Format ${extension} parsing not yet implemented. Please use .fold files.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse file');
    } finally {
      setLoading(false);
    }
  }, [setFile, setValidation, setSteps, setLoading, setProcessingProgress]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, [handleFile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  }, [handleFile]);

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs text-gray-500">Upload File</span>
        <BackendStatus />
      </div>
      <div
        className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
          transition-colors duration-200
          ${dragActive 
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
          }
        `}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept={ACCEPTED_FORMATS.join(',')}
          onChange={handleChange}
          className="hidden"
          id="file-upload"
        />
        <label htmlFor="file-upload" className="cursor-pointer">
          <div className="text-gray-600 dark:text-gray-300">
            <p className="text-lg font-medium mb-2">
              Drop your crease pattern here
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              or click to browse
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-4">
              Supported: {ACCEPTED_FORMATS.join(', ')}
            </p>
          </div>
        </label>
      </div>
      
      {error && (
        <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
        </div>
      )}
    </div>
  );
}
