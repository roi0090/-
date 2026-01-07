export interface ExcelRow {
  // Parsing with header: 'A' produces keys like 'A', 'B', 'C'...
  'A'?: string; // ID / Image Name
  'G'?: string; // Product Name Part
  'H'?: string; // Suffix
  [key: string]: string | undefined;
}

export interface LanguageStrings {
  select_excel: string;
  select_images: string;
  directory_not_selected: string;
  start_processing: string;
  processing_completed: string;
  file_missing: string;
  text_color: string;
  background_color: string;
  preview: string;
  download_zip: string;
  processing: string;
  reset: string;
  drop_excel: string;
  drop_images: string;
  files_selected: string;
  column_info: string;
}

export type LanguageKey = '日本語' | '中文' | 'English';

export interface AppState {
  language: LanguageKey;
  textColor: string;
  backgroundColor: string;
}

// Global definition for libraries loaded via CDN
declare global {
  interface Window {
    XLSX: any;
    JSZip: any;
  }
}