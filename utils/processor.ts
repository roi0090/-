import { ExcelRow } from '../types';

export const processSingleImage = async (
  file: File,
  text: string,
  textColor: string,
  bgColor: string
): Promise<Blob | null> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error("Canvas context not supported"));
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;

        // Draw original image
        ctx.drawImage(img, 0, 0);

        // --- Auto-size Font Logic ---
        
        // 1. Define constraints
        // Padding on sides (e.g. 5% total)
        const totalPaddingX = canvas.width * 0.06; 
        const availableWidth = canvas.width - totalPaddingX;
        
        // Max height constraint (e.g. 15% of image height) to prevent huge text on short strings
        const maxFontSizeHeight = canvas.height * 0.15;
        // Min font size to ensure readability (though if image is tiny, this might be huge relatively, but assuming standard photos)
        const minFontSize = 20;

        // 2. Measure with a reference font size
        const referenceFontSize = 100;
        ctx.font = `${referenceFontSize}px sans-serif`;
        const textMetrics = ctx.measureText(text);
        const textWidth = textMetrics.width;

        // 3. Calculate ideal size based on width
        // ratio = available / current
        let finalFontSize = referenceFontSize * (availableWidth / textWidth);

        // 4. Apply caps
        if (finalFontSize > maxFontSizeHeight) {
            finalFontSize = maxFontSizeHeight;
        }
        if (finalFontSize < minFontSize) {
            finalFontSize = minFontSize;
        }

        // Apply new font
        ctx.font = `${finalFontSize}px sans-serif`;
        
        // --- End Auto-size Logic ---

        // Calculate bar height based on font size (add vertical padding)
        const barHeight = finalFontSize * 1.4; 
        
        // Draw Background Rectangle
        ctx.fillStyle = bgColor;
        // Position at bottom
        ctx.fillRect(0, canvas.height - barHeight, canvas.width, barHeight);

        // Draw Text
        ctx.fillStyle = textColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Center horizontally, center vertically within the bar
        const textX = canvas.width / 2;
        const textY = canvas.height - (barHeight / 2);
        
        ctx.fillText(text, textX, textY);

        // Determine mime type based on file extension or default to jpeg
        const fileType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        
        canvas.toBlob((blob) => {
          resolve(blob);
        }, fileType, 0.9);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

export const parseExcel = async (file: File): Promise<ExcelRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = window.XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Use header: 'A' to get row objects with keys "A", "B", "C", etc.
        const json = window.XLSX.utils.sheet_to_json(worksheet, { header: 'A' }) as ExcelRow[];
        resolve(json);
      } catch (error) {
        reject(error);
      }
    };
    reader.readAsArrayBuffer(file);
  });
};