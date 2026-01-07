import { LanguageStrings, LanguageKey } from './types';

export const LANGUAGES: Record<LanguageKey, LanguageStrings> = {
  "日本語": {
    select_excel: "Excelファイルを選択 (.xlsx)",
    select_images: "画像を選択 (複数可)",
    directory_not_selected: "未選択",
    start_processing: "処理開始",
    processing_completed: "{}個のファイルを処理しました。",
    file_missing: "ファイルが見つかりません",
    text_color: "文字色",
    background_color: "背景色",
    preview: "プレビュー (全画像)",
    download_zip: "ZIPをダウンロード",
    processing: "処理中...",
    reset: "リセット",
    drop_excel: "ここにExcelをドロップ",
    drop_images: "ここに画像をドロップ",
    files_selected: "ファイル選択済み",
    column_info: "※IV＆PLファイルと、1, 2, 3...と番号付けされた画像ファイルをアップロードしてください"
  },
  "中文": {
    select_excel: "选择 Excel 文件 (.xlsx)",
    select_images: "选择图片 (支持 jpg, png)",
    directory_not_selected: "未选择",
    start_processing: "开始处理",
    processing_completed: "处理了 {} 个文件。",
    file_missing: "文件不存在",
    text_color: "文字颜色",
    background_color: "背景颜色",
    preview: "预览 (所有图片)",
    download_zip: "下载 ZIP",
    processing: "处理中...",
    reset: "重置",
    drop_excel: "拖拽 Excel 到此处",
    drop_images: "拖拽图片到此处",
    files_selected: "个文件已选择",
    column_info: "※请上传IV＆PL文件，和按1，2，3数字编号的图片文件"
  },
  "English": {
    select_excel: "Select Excel File (.xlsx)",
    select_images: "Select Images (jpg, png)",
    directory_not_selected: "Not Selected",
    start_processing: "Start Processing",
    processing_completed: "{} files have been processed.",
    file_missing: "File missing",
    text_color: "Text Color",
    background_color: "Background Color",
    preview: "Preview (All)",
    download_zip: "Download ZIP",
    processing: "Processing...",
    reset: "Reset",
    drop_excel: "Drop Excel Here",
    drop_images: "Drop Images Here",
    files_selected: "files selected",
    column_info: "*Please upload IV & PL file, and image files numbered 1, 2, 3..."
  }
};