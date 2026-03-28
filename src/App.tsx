import { FileUploader } from './components/FileUploader';
import { OrigamiViewer } from './components/OrigamiViewer';
import { InstructionPanel } from './components/InstructionPanel';
import { LoadingProgress } from './components/LoadingProgress';
import { useAppStore } from './stores/appStore';
import { parseFoldFile, validateCreasePattern } from './lib/foldParser';
import { validateFold, generateSteps } from './api/client';
import type { FoldStep as FoldStepType } from './types';

const EXAMPLES = [
  { name: 'Simple Square', filename: 'simple.fold' },
  { name: 'Box Fold', filename: 'box.fold' },
  { name: 'Diagonal', filename: 'diagonal-cp.fold' },
  { name: 'Square Twist', filename: 'squaretwist.fold' },
  { name: 'Box Pleat Tessellation', filename: 'BoxPleatTessellation.fold' },
  { name: 'Box Pleat Pyramid', filename: 'BoxPleatPyramid.fold' },
  { name: 'Traditional Crane', filename: 'crane.fold' },
];

function App() {
  const { currentFile, isLoading, steps, currentStep } = useAppStore();
  
  const activeStep = steps[currentStep] ?? null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <LoadingProgress />
      
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Origami Tutor
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Upload a crease pattern, get folding instructions
          </p>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Panel - Upload */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Upload Crease Pattern
              </h2>
              <FileUploader />
            </div>
            
            {/* Example Files */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Example Patterns
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {EXAMPLES.map((example) => (
                  <ExampleButton
                    key={example.filename}
                    name={example.name}
                    filename={example.filename}
                  />
                ))}
              </div>
            </div>
          </div>
          
          {/* Center Panel - 3D Viewer */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    3D View
                  </h2>
                  {isLoading && (
                    <span className="text-sm text-blue-500">
                      Processing...
                    </span>
                  )}
                </div>
              </div>
              
              <div className="h-[500px]">
                <OrigamiViewer foldFile={currentFile} currentStep={activeStep} />
              </div>
            </div>
          </div>
          
          {/* Right Panel - Instructions */}
          <div className="lg:col-span-3">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Folding Instructions
              </h2>
              <div className="max-w-2xl">
                <InstructionPanel />
              </div>
            </div>
          </div>
          
        </div>
      </main>
      
      {/* Footer */}
      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            Origami Tutor — Built with React + Three.js
          </p>
        </div>
      </footer>
    </div>
  );
}

function ExampleButton({ name, filename }: { name: string; filename: string }) {
  const { setFile, setValidation, setSteps, setLoading } = useAppStore();

  const handleClick = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/examples/${filename}`);
      if (!response.ok) {
        throw new Error(`Failed to load ${filename}`);
      }
      const content = await response.text();
      const foldFile = parseFoldFile(content);
      
      // Try backend validation
      try {
        const validation = await validateFold(content, filename);
        const normalizedValidation = {
          isValid: validation.valid,
          valid: validation.valid,
          errors: validation.errors,
          warnings: validation.warnings,
          stats: validation.stats,
        };
        setValidation(normalizedValidation);
      } catch {
        const validation = validateCreasePattern(foldFile);
        setValidation(validation);
      }
      
      // Try to generate steps
      try {
        const stepResponse = await generateSteps(content);
        if (stepResponse.success && stepResponse.steps) {
          const steps: FoldStepType[] = stepResponse.steps.map((s) => ({
            id: s.id,
            description: s.description,
            creases: s.creases,
            type: s.type,
            mesh: foldFile,
          }));
          setSteps(steps);
        }
      } catch {
        console.warn('Step generation not available');
      }
      
      setFile(foldFile, filename);
    } catch (error) {
      console.error('Error loading example:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
    >
      {name}
    </button>
  );
}

export default App;
