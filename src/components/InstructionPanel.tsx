import { useEffect } from 'react';
import { useAppStore } from '../stores/appStore';

export function InstructionPanel() {
  const { 
    steps, 
    currentStep, 
    setCurrentStep, 
    validation,
    fileName,
    foldPercent,
    setFoldPercent,
  } = useAppStore();
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!fileName) return;
      
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      
      switch (e.key) {
        case 'ArrowLeft':
          if (e.shiftKey) {
            // Step backward
            if (currentStep > 0) {
              setCurrentStep(currentStep - 1);
            }
          } else {
            // Fold backward
            setFoldPercent(Math.max(0, foldPercent - 10));
          }
          break;
        case 'ArrowRight':
          if (e.shiftKey) {
            // Step forward
            if (currentStep < steps.length - 1) {
              setCurrentStep(currentStep + 1);
            }
          } else {
            // Fold forward
            setFoldPercent(Math.min(100, foldPercent + 10));
          }
          break;
        case 'Home':
          setCurrentStep(0);
          setFoldPercent(0);
          break;
        case 'End':
          setCurrentStep(steps.length - 1);
          setFoldPercent(100);
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fileName, currentStep, steps.length, foldPercent, setCurrentStep, setFoldPercent]);
  
  if (!fileName) {
    return (
      <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          Upload a file to see instructions
        </p>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col h-full">
      {/* File Info */}
      <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
          {fileName}
        </p>
        {validation && (
          <div className="mt-2 flex gap-4 text-xs text-blue-600 dark:text-blue-300">
            <span>Creases: {validation.stats?.creases ?? 0}</span>
            <span>Vertices: {validation.stats?.vertices ?? 0}</span>
            <span>Faces: {validation.stats?.faces ?? 0}</span>
          </div>
        )}
      </div>
      
      {/* Progress Slider */}
      {steps.length > 0 && (
        <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-2">
            Fold Progress: Step {currentStep + 1} of {steps.length}
          </label>
          <input
            type="range"
            min="0"
            max={steps.length - 1}
            value={currentStep}
            onChange={(e) => setCurrentStep(parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Flat (0%)</span>
            <span>Folded (100%)</span>
          </div>
          <p className="text-xs text-gray-400 mt-2 text-center">
            Arrow keys to fold / Shift+Arrow for steps
          </p>
        </div>
      )}

      {steps.length > 0 && (
        <button
          onClick={() => {
            let progress = 0;
            const animate = () => {
              progress += 2;
              if (progress <= 100) {
                setFoldPercent(progress);
                requestAnimationFrame(animate);
              }
            };
            animate();
          }}
          className="w-full mt-2 py-2 px-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg font-medium transition-all shadow-md hover:shadow-lg"
        >
          Play Animation
        </button>
      )}
      
      {/* Validation Warnings */}
      {validation && validation.warnings && validation.warnings.length > 0 && (
        <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
          {validation.warnings.map((warning, i) => (
            <p key={i} className="text-xs text-yellow-700 dark:text-yellow-300">
              ⚠️ {warning}
            </p>
          ))}
        </div>
      )}
      
      {/* Steps */}
      {steps.length > 0 ? (
        <>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Folding Steps
            </h3>
            <span className="text-xs text-gray-500">
              {currentStep + 1} / {steps.length}
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-2">
            {steps.map((step, index) => (
              <button
                key={step.id}
                onClick={() => setCurrentStep(index)}
                className={`
                  w-full p-3 text-left rounded-lg transition-colors
                  ${index === currentStep 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }
                `}
              >
                <div className="flex items-center gap-2">
                  <span className={`
                    w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                    ${index === currentStep 
                      ? 'bg-white/20 text-white' 
                      : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                    }
                  `}>
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium capitalize">
                      {step.type}
                    </p>
                    <p className={`text-xs mt-0.5 ${index === currentStep ? 'text-blue-100' : 'text-gray-500'}`}>
                      {step.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
          
          {/* Navigation */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
              disabled={currentStep === 0}
              className="flex-1 py-2 px-4 bg-gray-200 dark:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300 dark:hover:bg-gray-600 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>
            <button
              onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))}
              disabled={currentStep === steps.length - 1}
              className="flex-1 py-2 px-4 bg-blue-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600 flex items-center justify-center gap-2"
            >
              Next
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="w-16 h-16 mb-4 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-gray-500 dark:text-gray-400 mb-2">
            No folding steps available
          </p>
          <p className="text-xs text-gray-400 max-w-xs">
            The folding sequence generation requires the backend service. 
            Make sure the Java backend is running on port 8080.
          </p>
        </div>
      )}
    </div>
  );
}
