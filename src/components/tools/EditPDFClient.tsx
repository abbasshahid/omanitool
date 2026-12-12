'use client';

import { useState } from 'react';
import FileUploader from '@/components/shared/FileUploader';
import { getToolById } from '@/lib/toolsConfig';
import { RefreshCw, Download, ArrowRight, FileText, ChevronLeft, Shield, Zap } from 'lucide-react';
import MozillaPDFViewer from '@/components/shared/MozillaPDFViewer';

export default function EditPDFClient() {
  const tool = getToolById('edit-pdf');
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setIsDone(false);
  };

  const resetTool = () => {
    setFile(null);
    setIsProcessing(false);
    setIsDone(false);
  };

  if (!tool) return <div className="p-10 text-center">Tool not found</div>;

  const Icon = tool.icon || FileText;

  return (
    <div className="w-full">
      

      <div className="flex flex-col gap-10">
        
        {/* Main Tool Area */}
        <div className="w-full">

          <div className="w-full">
            {!file ? (
               <div className="space-y-6">
                 <div className="border border-[var(--color-border-base)] rounded-xl bg-gray-50/50 dark:bg-gray-800/10 p-4">
                    <FileUploader onFileSelect={handleFileSelect} acceptedTypes="application/pdf" />
                 </div>
               </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-[var(--color-border-base)]">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={resetTool}
                      className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Back
                    </button>
                    <div className="h-8 w-px bg-[var(--color-border-base)] hidden md:block" />
                    <div className="text-left">
                      <p className="text-sm font-semibold text-[var(--color-text-main)] truncate max-w-[200px]">{file.name}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                </div>

                <div className="h-[800px] w-full bg-[var(--color-background-base)] rounded-xl overflow-hidden shadow-2xl border border-[var(--color-border-base)] relative">
                  <MozillaPDFViewer file={file} />

                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-lg bg-[var(--surface)]/90 px-4 py-2 text-xs font-medium shadow-lg backdrop-blur-sm">
                    <span>Viewing with the built-in PDF engine</span>
                    <span className="opacity-70">No watermark</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
