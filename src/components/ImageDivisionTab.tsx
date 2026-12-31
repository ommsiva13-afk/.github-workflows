import React, { useEffect, useRef, useState } from 'react';
import { Download, Eye, EyeOff, Grid, Palette, RotateCcw, Upload } from 'lucide-react';
import {
  DIVISION_GRID_PRESETS,
  DIVISION_IMAGE_PRESETS,
  DividedCell,
  DivisionPresetId,
  ImageDivisionState,
  divideImageElement,
  generatePresetImageDataUrl,
  pickPaletteFromCells,
} from '../engine/imageDivision';
import { LightingState } from '../engine/types';

interface ImageDivisionTabProps {
  division: ImageDivisionState;
  onUpdateDivision: (patch: Partial<ImageDivisionState>) => void;
  onResetDivision: () => void;
  onApplyLighting: (patch: Partial<LightingState>) => void;
}

type CellTargetChannel = 'primaryColor' | 'secondaryColor' | 'strobeColor';

export const ImageDivisionTab: React.FC<ImageDivisionTabProps> = ({
  division,
  onUpdateDivision,
  onResetDivision,
  onApplyLighting,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const [selectedCellIndex, setSelectedCellIndex] = useState<number>(0);
  const [targetChannel, setTargetChannel] = useState<CellTargetChannel>('primaryColor');
  const [showOverlayLines, setShowOverlayLines] = useState(true);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const loadDataUrl = (
    dataUrl: string,
    sourceName: string,
    activePreset: DivisionPresetId | null,
    nextCols = division.cols,
    nextRows = division.rows,
    autoProject = true
  ) => {
    const img = new Image();
    img.onload = () => {
      loadedImgRef.current = img;
      const cells = divideImageElement(img, nextCols, nextRows);
      setSelectedCellIndex(0);
      onUpdateDivision({
        cols: nextCols,
        rows: nextRows,
        cells,
        sourceName,
        sourceDataUrl: dataUrl,
        activePreset,
        projectToRig: autoProject ? true : division.projectToRig,
      });
    };
    img.src = dataUrl;
  };

  // Seed an initial crisp sample division if nothing is loaded yet when the user opens this tab
  useEffect(() => {
    if (division.sourceDataUrl || division.cells.length > 0) return;
    const url = generatePresetImageDataUrl('cyber');
    if (url) {
      loadDataUrl(url, 'Cyber Split', 'cyber', division.cols, division.rows, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLoadFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadDataUrl(reader.result, file.name, null, division.cols, division.rows, true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPresetImage = (presetId: DivisionPresetId, label: string) => {
    const url = generatePresetImageDataUrl(presetId);
    if (!url) return;
    loadDataUrl(url, label, presetId, division.cols, division.rows, division.projectToRig);
  };

  const handleDimsChange = (cols: number, rows: number) => {
    if (loadedImgRef.current) {
      const cells = divideImageElement(loadedImgRef.current, cols, rows);
      setSelectedCellIndex(0);
      onUpdateDivision({ cols, rows, cells });
    } else if (division.sourceDataUrl) {
      loadDataUrl(
        division.sourceDataUrl,
        division.sourceName ?? 'Image',
        division.activePreset,
        cols,
        rows,
        false
      );
    } else {
      onUpdateDivision({ cols, rows });
    }
  };

  const handleCellClick = (cell: DividedCell) => {
    setSelectedCellIndex(cell.index);
    if (targetChannel === 'strobeColor') {
      onApplyLighting({ strobeColor: cell.hex });
    } else {
      onApplyLighting({
        [targetChannel]: cell.hex,
        paletteId: 'custom',
        colorFxMode: 'static',
      });
    }
  };

  const handleAutoPalette = () => {
    const pal = pickPaletteFromCells(division.cells);
    onApplyLighting({
      primaryColor: pal.primary,
      secondaryColor: pal.secondary,
      accentColor: pal.accent,
      paletteId: 'custom',
      colorFxMode: 'static',
    });
  };

  const handleExportJson = () => {
    const payload = {
      app: 'SM AUDIO — Image Division Map',
      exportedAt: new Date().toISOString(),
      sourceName: division.sourceName,
      cols: division.cols,
      rows: division.rows,
      totalDivisions: division.cells.length,
      cells: division.cells,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `image-division-${division.cols}x${division.rows}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedCell = division.cells[selectedCellIndex] ?? division.cells[0] ?? null;

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Top Toolbar: Upload + Sample Presets + Rig Projection Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleLoadFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-fuchsia-400/55 bg-fuchsia-500/18 hover:bg-fuchsia-500/28 text-fuchsia-100 text-[10px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
          >
            <Upload className="w-3 h-3" />
            <span>Load Image</span>
          </button>

          <div className="flex items-center gap-1">
            {DIVISION_IMAGE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPresetImage(p.id, p.label)}
                className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  division.activePreset === p.id
                    ? 'bg-amber-500/22 border-amber-400/65 text-amber-100'
                    : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onUpdateDivision({ projectToRig: !division.projectToRig })}
            aria-pressed={division.projectToRig}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[10px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              division.projectToRig
                ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-100'
                : 'bg-white/5 border-white/12 text-slate-300 hover:text-white'
            }`}
            title="Project divided image cell colors live across all 60 moving heads"
          >
            <Grid className="w-3 h-3" />
            <span>{division.projectToRig ? 'Live on 60 Movers' : 'Project to Rig'}</span>
          </button>

          <button
            type="button"
            onClick={handleAutoPalette}
            className="flex items-center gap-1 px-2 py-1 rounded border border-sky-400/45 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors"
            title="Extract Primary, Secondary, and Accent colors from the divided image"
          >
            <Palette className="w-3 h-3" />
            <span>Auto Palette</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center gap-1 px-2 py-1 rounded border border-white/12 bg-white/4 hover:bg-white/10 text-slate-300 hover:text-white text-[10px] cursor-pointer whitespace-nowrap transition-colors"
            title="Download cell color divisions as JSON"
          >
            <Download className="w-3 h-3" />
            <span>JSON</span>
          </button>

          <button
            type="button"
            onClick={onResetDivision}
            className="flex items-center gap-1 px-1.5 py-1 rounded border border-white/12 bg-white/4 hover:bg-white/10 text-slate-300 hover:text-white text-[10px] cursor-pointer transition-colors"
            title="Clear rig projection"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Main Split: Divided Image Grid Preview | Division Controls & Cell Inspector */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch">
        {/* Interactive Divided Image Surface (Supports Drag & Drop) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith('image/')) {
              handleLoadFile(file);
            }
          }}
          className={`relative flex-1 min-w-0 min-h-[126px] rounded-md overflow-hidden bg-[#05070c] border transition-colors ${
            isDraggingOver ? 'border-fuchsia-400' : 'border-white/12'
          }`}
        >
          {division.sourceDataUrl && (
            <img
              src={division.sourceDataUrl}
              alt={division.sourceName ?? 'Divided lighting source'}
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                showOverlayLines ? 'opacity-45' : 'opacity-100'
              }`}
            />
          )}

          {division.cells.length > 0 && (
            <div
              className="relative w-full h-full min-h-[126px]"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${division.cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${division.rows}, minmax(0, 1fr))`,
              }}
            >
              {division.cells.map((cell) => {
                const isSelected = cell.index === selectedCellIndex;
                return (
                  <button
                    key={cell.index}
                    type="button"
                    onClick={() => handleCellClick(cell)}
                    title={`Div ${cell.index + 1} (R${cell.row + 1}·C${cell.col + 1}) ${cell.hex} · ${Math.round(
                      cell.luminance * 100
                    )}%`}
                    className={`relative cursor-pointer transition-opacity focus:outline-none ${
                      showOverlayLines ? 'border border-white/25' : ''
                    } ${isSelected ? 'ring-2 ring-inset ring-amber-300 z-10' : 'hover:ring-1 hover:ring-inset hover:ring-white/80'}`}
                    style={{
                      backgroundColor: showOverlayLines ? `${cell.hex}b8` : 'transparent',
                    }}
                  />
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowOverlayLines((v) => !v)}
            className="absolute top-1.5 right-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#05070c]/85 border border-white/20 text-[9px] text-slate-200 hover:text-amber-300 cursor-pointer z-20"
            title="Toggle division grid overlay"
          >
            {showOverlayLines ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
            <span>{showOverlayLines ? 'Grid' : 'Raw'}</span>
          </button>

          <div className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-[#05070c]/85 border border-white/15 text-[9px] font-mono-num text-slate-300 pointer-events-none z-20">
            {division.cols}×{division.rows} = {division.cols * division.rows} divs
            {division.sourceName ? ` · ${division.sourceName}` : ''}
          </div>
        </div>

        {/* Right Column: Division Presets, Sliders & Selected Cell Inspector */}
        <div className="lg:w-[310px] shrink-0 flex flex-col gap-2 p-2.5 rounded-md bg-[#05070c] border border-white/10">
          <div className="flex flex-wrap gap-1">
            {DIVISION_GRID_PRESETS.map((preset) => {
              const active = division.cols === preset.cols && division.rows === preset.rows;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleDimsChange(preset.cols, preset.rows)}
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-mono-num cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-amber-500/25 border-amber-400/70 text-amber-100'
                      : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <label className="flex-1 flex flex-col gap-1 text-[10px]">
              <span className="flex justify-between text-slate-400">
                <span>Cols</span>
                <span className="font-mono-num text-slate-200">{division.cols}</span>
              </span>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={division.cols}
                onChange={(e) => handleDimsChange(Number(e.target.value), division.rows)}
                className="dmx-slider"
              />
            </label>
            <label className="flex-1 flex flex-col gap-1 text-[10px]">
              <span className="flex justify-between text-slate-400">
                <span>Rows</span>
                <span className="font-mono-num text-slate-200">{division.rows}</span>
              </span>
              <input
                type="range"
                min={1}
                max={6}
                step={1}
                value={division.rows}
                onChange={(e) => handleDimsChange(division.cols, Number(e.target.value))}
                className="dmx-slider"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-[10px]">
            <span className="flex justify-between text-slate-400">
              <span>Rig Brightness Blend</span>
              <span className="font-mono-num text-slate-200">
                {Math.round(division.brightnessModulation * 100)}%
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={division.brightnessModulation}
              onChange={(e) =>
                onUpdateDivision({ brightnessModulation: parseFloat(e.target.value) })
              }
              className="dmx-slider"
            />
          </label>

          {/* Click target selector + Selected cell swatch */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-white/8">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'primaryColor', label: 'Pri' },
                  { id: 'secondaryColor', label: 'Sec' },
                  { id: 'strobeColor', label: 'Strobe' },
                ] as { id: CellTargetChannel; label: string }[]
              ).map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setTargetChannel(ch.id)}
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer transition-colors ${
                    targetChannel === ch.id
                      ? 'bg-fuchsia-500/25 border-fuchsia-400/65 text-fuchsia-100'
                      : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>

            {selectedCell && (
              <div className="flex items-center gap-1.5 text-[10px] font-mono-num text-slate-200">
                <span
                  className="w-4 h-4 rounded border border-white/30 shrink-0"
                  style={{ backgroundColor: selectedCell.hex }}
                />
                <span>{selectedCell.hex.toUpperCase()}</span>
                <span className="text-slate-400">
                  {Math.round(selectedCell.luminance * 100)}%
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
