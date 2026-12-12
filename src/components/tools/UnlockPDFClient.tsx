'use client';

import { useState } from 'react';
import FileUploader from '@/components/shared/FileUploader';
import { getToolById } from '@/lib/toolsConfig';
import { RefreshCw, Download, FileText, LockOpen } from 'lucide-react';

export default function UnlockPDFClient() {
  const tool = getToolById('unlock-pdf');
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [password, setPassword] = useState("");

  const handleFileSelect = (selectedFile: File) => {
    if (selectedFile.type !== 'application/pdf') {
       alert("Please upload a valid PDF file.");
       return;
    }
    setFile(selectedFile);
    setResultUrl(null);
  };

  const handleProcess = async () => {
    if (!file) return;
    
    if (!password.trim()) {
      alert("Please enter the password to unlock the document.");
      return;
    }

    setIsProcessing(true);
    
    try {
      const { unlockPdf } = await import('@/lib/pdf/unlock');
      const pdfBytes = await unlockPdf(await file.arrayBuffer(), password);
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
      setResultUrl(URL.createObjectURL(blob));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'This PDF could not be unlocked.');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetTool = () => {
    setFile(null);
    setIsProcessing(false);
    setResultUrl(null);
    setPassword("");
  };

  if (!tool) return <div className="p-10 text-center">Tool not found</div>;

  return (
    <div className="w-full">
      

      <div className="flex flex-col lg:flex-row gap-10">
        
        <div className="flex-1">

          <div className="w-full">
            {!file ? (
               <div className="border border-[var(--color-border-base)] rounded-xl bg-gray-50/50 dark:bg-gray-800/10 p-4">
                  <FileUploader onFileSelect={handleFileSelect} acceptedTypes="application/pdf" />
               </div>
            ) : (
              <div className="space-y-6">
                
                <div className="flex items-center justify-between p-4 bg-[var(--color-background-base)] border border-[var(--color-border-base)] rounded-xl gap-4">
                  <div className="flex items-center gap-4 w-full md:w-auto overflow-hidden">
                    <div className="p-3 bg-red-500/10 rounded-lg shrink-0">
                      <FileText className="w-6 h-6 text-red-500" />
                    </div>
                    <div className="truncate">
                      <p className="text-sm font-medium text-[var(--color-text-main)] truncate">{file.name}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  {!isProcessing && !resultUrl && (
                    <button onClick={resetTool} className="text-xs text-red-500 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 px-4 py-2 rounded-lg font-medium transition-colors w-full md:w-auto">
                      Remove File
                    </button>
                  )}
                </div>

                {!resultUrl ? (
                  <div className="pt-4 border-t border-[var(--color-border-base)] flex flex-col items-end gap-4">
                    
                    <div className="w-full relative">
                       <label className="block text-sm font-medium text-[var(--color-text-main)] mb-2">Original Document Password</label>
                       <input 
                         type="password" 
                         value={password}
                         onChange={(e) => setPassword(e.target.value)}
                         placeholder="Enter password..."
                         className="w-full px-4 py-3 bg-[var(--color-background-base)] border border-[var(--color-border-base)] rounded-xl text-[var(--color-text-main)] focus:ring-2 focus:ring-green-500 focus:outline-none transition-shadow"
                       />
                       <p className="text-xs text-[var(--color-text-muted)] mt-2">Required to authorize removal of encryption layers.</p>
                    </div>

                    <button 
                      onClick={handleProcess} 
                      disabled={isProcessing}
                      className="btn-primary w-full sm:w-auto min-w-[200px]"
                    >
                      {isProcessing ? (
                        <span className="flex items-center justify-center gap-2"><RefreshCw className="w-4 h-4 animate-spin" /> Unlocking...</span>
                      ) : (
                        "Unlock PDF Now"
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="pt-6 border-t border-[var(--color-border-base)] flex flex-col items-center justify-center p-8 bg-emerald-500/5 border border-emerald-500/20 rounded-xl text-center">
                    <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/50 rounded-full flex items-center justify-center mb-4 text-emerald-600 dark:text-emerald-400">
                       <LockOpen className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-[var(--color-text-main)] mb-2">Successfully Unlocked!</h3>
                    <p className="text-[var(--color-text-muted)] mb-6 max-w-sm">The encryption has been stripped. The document is now free to use.</p>
                    
                    <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
                       <button onClick={resetTool} className="text-sm text-gray-500 font-medium hover:text-[var(--color-text-main)]">
                          Start Over
                       </button>
                       <a href={resultUrl} download={`unlocked-${file.name}`} className="btn-primary bg-emerald-600 hover:bg-emerald-500 ring-emerald-600 shadow-lg shadow-emerald-500/20 px-8 py-3 rounded-xl gap-2 font-bold text-white flex items-center justify-center">
                          <Download className="w-5 h-5" /> Download PDF
                       </a>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
