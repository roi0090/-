import React from 'react';

interface ColorPickerProps {
  label: string;
  color: string;
  onChange: (color: string) => void;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ label, color, onChange }) => {
  return (
    <div className="flex flex-col space-y-1">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <div className="flex items-center space-x-2 bg-white border border-slate-300 rounded-md p-1 pl-2">
        <input
          type="color"
          value={color}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-8 rounded cursor-pointer border-none bg-transparent"
        />
        <input 
            type="text" 
            value={color}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 text-sm font-mono text-slate-600 outline-none uppercase"
            maxLength={7}
        />
      </div>
    </div>
  );
};