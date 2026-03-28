import { useAppStore } from '../stores/appStore';

export function LoadingProgress() {
  const { isLoading, processingProgress, processingStatus } = useAppStore();
  
  if (!isLoading) return null;
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-xl max-w-md w-full mx-4">
        <div className="text-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Processing Origami
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {processingStatus || 'Loading...'}
          </p>
        </div>
        
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
          <div 
            className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${processingProgress}%` }}
          />
        </div>
        
        <p className="text-center text-xs text-gray-400 mt-2">
          {processingProgress}% complete
        </p>
      </div>
    </div>
  );
}
