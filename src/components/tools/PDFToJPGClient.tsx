'use client';

import { useState } from 'react';
import { loadPdfJs } from '@/lib/pdf/pdfjs';
import FileUploader from '@/components/shared/FileUploader';
import { getToolById } from '@/lib/toolsConfig';
import { FileText, Download, ArrowRight, RefreshCw, FileArchive } from 'lucide-react';
import JSZip from 'jszip';

export default function PDFToJPGClient() {
  const tool = getToolById('pdf-to-jpg');
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  
  const handleFileSelect = (selectedFile: File) => {
    if (selectedFile.type !== 'application/pdf') {
       alert("Please select a valid PDF file.");
       return;
    }
    setFile(selectedFile);
    setImages([]);
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setImages([]);
    
    try {
      const pdfjsLib = await loadPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const totalPages = pdf.numPages;
      const maxPages = totalPages;
      
      const newImages = [];
      
      for (let i = 1; i <= maxPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 }); 
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        if (ctx) {
          const renderContext: any = {
            canvasContext: ctx,
            viewport: viewport
          };
          await page.render(renderContext).promise;
          newImages.push(canvas.toDataURL('image/jpeg', 0.9));
        }
      }
      
      setImages(newImages);
      
    } catch (e) {
      console.error(e);
      alert('Failed to parse PDF and convert to JPG.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadAll = async () => {
    if (images.length === 0) return;
    
    const zip = new JSZip();
    const folderName = file?.name ? file.name.replace('.pdf', '') : 'pdf_images';
    const folder = zip.folder(folderName);
    
    if (!folder) return;

    images.forEach((imgDataUrl, idx) => {
      const base64Data = imgDataUrl.split(',')[1];
      folder.file(`page-${idx + 1}.jpg`, base64Data, { base64: true });
    });
    
    const content = await zip.generateAsync({ type: 'blob' });
    
    const a = document.createElement('a');
    a.href = URL.createObjectURL(content);
    a.download = `${folderName}-images.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const resetTool = () => {
    setFile(null);
    setImages([]);
    setIsProcessing(false);
  };

  if (!tool) return <div className="p-10 text-center">Tool not found</div>;

  return (
    <div className="w-full">
      

      <div className="flex flex-col lg:flex-row gap-10">
        
        {/* Main Tool Area */}
        <div className="flex-1">

          <div className="w-full">
            {!file ? (
              <FileUploader onFileSelect={handleFileSelect} acceptedTypes="application/pdf" />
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
                  {!isProcessing && images.length === 0 && (
                    <button onClick={resetTool} className="text-xs text-gray-500 hover:text-red-500 px-3 py-1">Remove</button>
                  )}
                </div>

                {images.length > 0 ? (
                  <div className="border border-[var(--color-border-base)] rounded-xl bg-gray-50 dark:bg-gray-800/20 p-6">
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="font-semibold text-[var(--color-text-main)]">Extracted Pages ({images.length})</h3>
                        <button onClick={handleDownloadAll} className="btn-primary py-2 px-4 gap-2 text-sm">
                          <FileArchive className="w-4 h-4" /> Download as ZIP
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {images.map((img, idx) => (
                           <div key={idx} className="relative group rounded-lg overflow-hidden border border-[var(--color-border-base)] shadow-sm">
                              <img src={img} alt={`Page ${idx + 1}`} className="w-full h-auto object-cover bg-white" />
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                 <a href={img} download={`page-${idx + 1}.jpg`} className="text-white bg-indigo-600 hover:bg-indigo-500 rounded-full p-2">
                                    <Download className="w-4 h-4" />
                                 </a>
                              </div>
                              <div className="absolute bottom-2 left-2 bg-black/80 text-white text-xs px-2 py-1 rounded">Page {idx + 1}</div>
                           </div>
                        ))}
                      </div>
                  </div>
                ) : (
                  <div className="pt-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <button onClick={resetTool} className="text-sm text-gray-500 hover:text-[var(--color-text-main)]">
                      Select different PDF
                    </button>

                    <button 
                      onClick={handleProcess} 
                      disabled={isProcessing}
                      className="btn-primary w-full sm:w-auto min-w-[200px]"
                    >
                      {isProcessing ? (
                        <span className="flex items-center justify-center gap-2"><RefreshCw className="w-4 h-4 animate-spin" /> Extracting pages...</span>
                      ) : (
                        'Convert PDF to JPG'
                      )}
                    </button>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>

        {/* Sidebar Toolkit */}

      </div>
    </div>
  );
}
