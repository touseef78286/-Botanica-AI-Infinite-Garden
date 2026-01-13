
import React from 'react';

interface KeySelectionProps {
  onSuccess: () => void;
}

const KeySelection: React.FC<KeySelectionProps> = ({ onSuccess }) => {
  const handleSelectKey = async () => {
    // @ts-ignore
    await window.aistudio.openSelectKey();
    onSuccess();
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] backdrop-blur-sm p-4">
      <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl max-w-md w-full shadow-2xl">
        <h2 className="text-2xl font-bold mb-4 text-white">Unlock Pro Creative Tools</h2>
        <p className="text-zinc-400 mb-6 leading-relaxed">
          High-quality image generation and video synthesis require a selected API key from a paid GCP project.
          Please ensure your billing is active.
        </p>
        <div className="flex flex-col gap-4">
          <button
            onClick={handleSelectKey}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-indigo-500/20"
          >
            Select API Key
          </button>
          <a
            href="https://ai.google.dev/gemini-api/docs/billing"
            target="_blank"
            rel="noopener noreferrer"
            className="text-center text-sm text-indigo-400 hover:text-indigo-300 underline"
          >
            Learn about billing & project setup
          </a>
        </div>
      </div>
    </div>
  );
};

export default KeySelection;
