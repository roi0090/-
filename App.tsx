import React, { useState, useEffect, useMemo } from 'react';
import { LANGUAGES } from './constants';
import { AppState, LanguageKey, ExcelRow } from './types';
import { ColorPicker } from './components/ColorPicker';
import { parseExcel, processSingleImage } from './utils/processor';

// Icons
const UploadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 mb-2 text-indigo-500">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
  </svg>
);

const PhotoIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 mb-2 text-rose-500">
      <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
    </svg>
);

const LoadingSpinner = () => (
    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

// Convert number to circled number (1-50)
const toCircled = (val: string | number): string => {
  const n = typeof val === 'string' ? parseInt(val, 10) : val;
  if (isNaN(n)) return String(val);
  
  // Unicode ranges for circled numbers
  if (n >= 1 && n <= 20) return String.fromCharCode(0x2460 + n - 1);
  if (n >= 21 && n <= 35) return String.fromCharCode(0x3251 + n - 21);
  if (n >= 36 && n <= 50) return String.fromCharCode(0x32B1 + n - 36);
  
  return String(n);
};

const extractData = (row: ExcelRow) => {
    // Logic:
    // 1. Image Filename comes from Column A (ID number)
    // 2. G Cell text -> extract before "/" -> baseText
    // 3. H Cell text -> suffix
    // 4. Prefix -> "①商品画像　" (Circled ID + Text + Fullwidth Space)
    // 5. If H exists, append "：" + H content
    
    const id = row['A'];
    if (!id) return null;

    const gRaw = row['G'] || "";
    const hRaw = row['H'] || "";

    const baseText = gRaw.split('/')[0];
    const circledId = toCircled(id);
    
    // Using fullwidth space "　" as requested
    const prefix = `${circledId}商品画像　`;
    
    // Add colon separator only if H has content
    const suffix = hRaw ? `：${hRaw}` : "";
    
    const caption = `${prefix}${baseText}${suffix}`;
    const outputNameBase = `${prefix}${baseText}`;

    return {
        id: String(id), // This matches the input file name (without extension)
        caption,
        outputNameBase
    };
};

export default function App() {
  const [state, setState] = useState<AppState>({
    language: '日本語',
    textColor: '#000000',
    backgroundColor: '#FFFFFF',
  });

  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelData, setExcelData] = useState<ExcelRow[]>([]);
  const [images, setImages] = useState<File[]>([]);
  
  // Changed from single string to array of objects
  const [previewItems, setPreviewItems] = useState<{id: string, url: string, name: string}[]>([]);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const t = LANGUAGES[state.language];

  // Helper to map files by their "stem" (name without extension)
  const imageMap = useMemo(() => {
    const map = new Map<string, File>();
    images.forEach(img => {
        const stem = img.name.substring(0, img.name.lastIndexOf('.'));
        map.set(stem, img);
        // Also allow matching by full name just in case A column has extension
        map.set(img.name, img); 
    });
    return map;
  }, [images]);

  // Generate previews for ALL valid matches
  useEffect(() => {
    let active = true;
    const generatedUrls: string[] = [];

    const generatePreviews = async () => {
      if (excelData.length === 0 || images.length === 0) {
        setPreviewItems([]);
        return;
      }

      const items: {id: string, url: string, name: string}[] = [];

      for (const row of excelData) {
        if (!active) break;
        
        const data = extractData(row);
        if (data) {
          const matchingImage = imageMap.get(data.id);
          if (matchingImage) {
            try {
               const blob = await processSingleImage(
                 matchingImage,
                 data.caption,
                 state.textColor,
                 state.backgroundColor
               );
               if (blob && active) {
                 const url = URL.createObjectURL(blob);
                 generatedUrls.push(url);
                 items.push({
                   id: data.id,
                   url: url,
                   name: matchingImage.name
                 });
               }
            } catch (e) {
              console.error("Preview generation failed for ID " + data.id, e);
            }
          }
        }
      }

      if (active) {
        setPreviewItems(items);
      } else {
        // cleanup if cancelled
        generatedUrls.forEach(url => URL.revokeObjectURL(url));
      }
    };

    generatePreviews();

    // Cleanup function
    return () => {
      active = false;
      setPreviewItems(prev => {
        prev.forEach(item => URL.revokeObjectURL(item.url));
        return [];
      });
    };
  }, [excelData, images, imageMap, state.textColor, state.backgroundColor]);

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setExcelFile(file);
      try {
        const data = await parseExcel(file);
        setExcelData(data);
        setErrorMsg(null);
      } catch (err) {
        console.error(err);
        setErrorMsg("Failed to parse Excel file.");
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages(Array.from(e.target.files));
    }
  };

  const processAll = async () => {
    if (excelData.length === 0 || images.length === 0) return;
    
    setIsProcessing(true);
    setProcessingStatus(t.processing);
    setErrorMsg(null);

    try {
      const zip = new window.JSZip();
      const folder = zip.folder("processed_images");
      let count = 0;
      let missingFiles: string[] = [];

      for (const row of excelData) {
        const data = extractData(row);
        if (!data) continue;

        // Try to match image
        const imgFile = imageMap.get(data.id);
        
        if (imgFile) {
            const blob = await processSingleImage(
                imgFile,
                data.caption,
                state.textColor,
                state.backgroundColor
            );
            
            if (blob) {
                // Determine extension from original file
                const ext = imgFile.name.split('.').pop() || 'jpg';
                const fullOutputName = `${data.outputNameBase}.${ext}`;
                
                folder.file(fullOutputName, blob);
                count++;
            }
        } else {
             if (data.id) missingFiles.push(data.id);
        }
      }

      if (count === 0) {
          setErrorMsg(t.file_missing + " (Check Column A matches image filenames)");
      } else {
          // Generate Zip
          const content = await zip.generateAsync({ type: "blob" });
          const url = URL.createObjectURL(content);
          
          // Trigger download
          const a = document.createElement("a");
          a.href = url;
          a.download = "images.zip";
          a.click();
          URL.revokeObjectURL(url);
          
          let statusMsg = t.processing_completed.replace('{}', count.toString());
          if (missingFiles.length > 0) {
              const missingDisplay = missingFiles.slice(0, 5).join(', ') + (missingFiles.length > 5 ? '...' : '');
              statusMsg += ` (${missingFiles.length} missing IDs: ${missingDisplay})`;
          }
          setProcessingStatus(statusMsg);
      }

    } catch (e) {
      console.error(e);
      setErrorMsg("An unexpected error occurred during processing.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
      setExcelFile(null);
      setExcelData([]);
      setImages([]);
      setPreviewItems([]);
      setProcessingStatus('');
      setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center space-x-2">
                <div className="bg-indigo-600 w-8 h-8 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-lg">P</span>
                </div>
                <h1 className="text-xl font-bold text-slate-800 tracking-tight hidden sm:block">ImgCaption Pro</h1>
            </div>
            
            <div className="flex items-center">
                <select 
                    value={state.language}
                    onChange={(e) => setState(prev => ({...prev, language: e.target.value as LanguageKey}))}
                    className="bg-slate-100 border-none text-slate-700 text-sm rounded-full px-4 py-2 focus:ring-2 focus:ring-indigo-500 cursor-pointer hover:bg-slate-200 transition-colors"
                >
                    {Object.keys(LANGUAGES).map(lang => (
                        <option key={lang} value={lang}>{lang}</option>
                    ))}
                </select>
            </div>
        </div>
      </header>

      <main className="flex-grow p-4 sm:p-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Controls */}
            <div className="lg:col-span-4 space-y-6">
                
                {/* Upload Section */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
                    <h2 className="text-lg font-semibold text-slate-800">1. Upload Files</h2>
                    <p className="text-xs text-slate-500 bg-slate-100 p-2 rounded leading-relaxed">
                        {t.column_info}
                    </p>
                    
                    {/* Excel Upload */}
                    <div className="relative group">
                        <input 
                            type="file" 
                            accept=".xlsx, .xls"
                            onChange={handleExcelUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className={`border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center transition-colors ${excelFile ? 'border-green-400 bg-green-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'}`}>
                            {excelFile ? (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-green-600 mb-2">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                    </svg>
                                    <p className="text-sm font-medium text-green-800 truncate max-w-full px-2">{excelFile.name}</p>
                                    <p className="text-xs text-green-600 mt-1">{excelData.length} rows</p>
                                </>
                            ) : (
                                <>
                                    <UploadIcon />
                                    <p className="text-sm font-medium text-slate-600">{t.select_excel}</p>
                                    <p className="text-xs text-slate-400 mt-1">{t.drop_excel}</p>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Image Upload */}
                    <div className="relative group">
                        <input 
                            type="file" 
                            accept="image/png, image/jpeg, image/jpg"
                            multiple
                            onChange={handleImageUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                         <div className={`border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center transition-colors ${images.length > 0 ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 hover:border-rose-400 hover:bg-slate-50'}`}>
                             {images.length > 0 ? (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600 mb-2">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                                    </svg>
                                    <p className="text-sm font-medium text-indigo-800">{images.length} {t.files_selected}</p>
                                </>
                            ) : (
                                <>
                                    <PhotoIcon />
                                    <p className="text-sm font-medium text-slate-600">{t.select_images}</p>
                                    <p className="text-xs text-slate-400 mt-1">{t.drop_images}</p>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Settings Section */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
                    <h2 className="text-lg font-semibold text-slate-800">2. Configuration</h2>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <ColorPicker 
                            label={t.text_color}
                            color={state.textColor}
                            onChange={(c) => setState(prev => ({...prev, textColor: c}))}
                        />
                        <ColorPicker 
                            label={t.background_color}
                            color={state.backgroundColor}
                            onChange={(c) => setState(prev => ({...prev, backgroundColor: c}))}
                        />
                    </div>
                    {/* Size control removed as it is now auto-calculated */}
                    <div className="text-xs text-slate-500 bg-slate-100 p-3 rounded">
                        Info: Font size is automatically adjusted to fit the text within the image width.
                    </div>
                </div>

                 {/* Action Section */}
                 <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
                    <button
                        onClick={processAll}
                        disabled={images.length === 0 || excelData.length === 0 || isProcessing}
                        className={`w-full flex items-center justify-center py-3 px-4 rounded-lg text-white font-semibold transition-all shadow-md 
                            ${(images.length === 0 || excelData.length === 0) 
                                ? 'bg-slate-300 cursor-not-allowed' 
                                : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg active:scale-95'
                            }`}
                    >
                        {isProcessing ? (
                            <>
                                <LoadingSpinner />
                                {t.processing}
                            </>
                        ) : t.download_zip}
                    </button>
                    
                    {processingStatus && (
                        <div className="text-center p-3 bg-green-50 text-green-700 rounded-lg text-sm border border-green-200 break-words">
                            {processingStatus}
                        </div>
                    )}
                    
                    {errorMsg && (
                         <div className="text-center p-3 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
                            {errorMsg}
                        </div>
                    )}

                    {(images.length > 0 || excelData.length > 0) && (
                         <button onClick={reset} className="w-full text-sm text-slate-500 hover:text-slate-700 underline">
                             {t.reset}
                         </button>
                    )}
                </div>
            </div>

            {/* Right Column: Preview Grid */}
            <div className="lg:col-span-8 flex flex-col h-full">
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full min-h-[600px]">
                    <h2 className="text-lg font-semibold text-slate-800 mb-4 flex justify-between items-center">
                        <span>{t.preview}</span>
                        {previewItems.length > 0 && (
                            <span className="text-xs text-indigo-600 font-medium bg-indigo-50 px-2 py-1 rounded-full">
                                {previewItems.length} images generated
                            </span>
                        )}
                    </h2>
                    
                    <div className="flex-grow bg-slate-100 rounded-lg border-2 border-dashed border-slate-200 overflow-hidden relative">
                         <div className="absolute inset-0 pattern-grid-lg opacity-10 pointer-events-none"></div>
                        
                        {previewItems.length > 0 ? (
                            <div className="absolute inset-0 overflow-y-auto p-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {previewItems.map((item) => (
                                        <div key={item.id} className="bg-white p-2 rounded-lg shadow-sm border border-slate-200 flex flex-col">
                                            <div className="relative aspect-square bg-slate-50 mb-2 rounded overflow-hidden flex items-center justify-center">
                                                <img 
                                                    src={item.url} 
                                                    alt={item.name} 
                                                    className="max-w-full max-h-full object-contain"
                                                />
                                            </div>
                                            <div className="mt-auto pt-2 border-t border-slate-100 flex justify-between items-center">
                                                <span className="text-xs font-medium text-slate-600 truncate" title={item.name}>
                                                    {item.name}
                                                </span>
                                                <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                                                    ID: {item.id}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="absolute inset-0 flex items-center justify-center z-10">
                                <div className="text-center p-8">
                                    <div className="mx-auto w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mb-4">
                                         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-slate-400">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-slate-500 font-medium">No previews available</h3>
                                    <p className="text-slate-400 text-sm mt-2 max-w-xs mx-auto">
                                        Upload files to generate previews for all valid matches.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

        </div>
      </main>
    </div>
  );
}