import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Editor, { OnMount } from '@monaco-editor/react';
import {
  FileCode2,
  FolderOpen,
  History,
  Map,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { CapstoneProjectState, CodeLanguage } from '../../types/studio';
import { applyCodeToSimulation } from '../../services/codeRunnerService';
import { formatTime } from '../../utils/cn';
import { STUDIO_SPRING } from '../MotionPrimitives';

interface CodeStudioTabProps {
  project: CapstoneProjectState;
  onChangeLanguage: (lang: CodeLanguage) => void;
  onChangeCode: (lang: CodeLanguage, code: string) => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreVersion: (lang: CodeLanguage, code: string) => void;
  onRunCode: () => void;
  serialOutput: string[];
}

const LANGUAGES: Array<{
  id: CodeLanguage;
  label: string;
  file: string;
  monacoLang: string;
}> = [
  { id: 'cpp', label: 'Embedded C++', file: 'controller.cpp', monacoLang: 'cpp' },
  { id: 'arduino', label: 'Arduino C++', file: 'firmware.ino', monacoLang: 'cpp' },
  { id: 'python', label: 'Python', file: 'logic.py', monacoLang: 'python' },
  { id: 'micropython', label: 'MicroPython', file: 'main.py', monacoLang: 'python' },
];

export function CodeStudioTab({
  project,
  onChangeLanguage,
  onChangeCode,
  onSaveSnapshot,
  onRestoreVersion,
  onRunCode,
  serialOutput,
}: CodeStudioTabProps) {
  const [showHistory, setShowHistory] = useState(false);
  const [showMinimap, setShowMinimap] = useState(false);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const activeLangMeta =
    LANGUAGES.find((l) => l.id === project.activeLanguage) ?? LANGUAGES[0];
  const code = project.codeByLanguage[project.activeLanguage] || '';
  const lineCount = code.split('\n').length;

  const parsedPreview = useMemo(
    () => applyCodeToSimulation(project.id, code),
    [project.id, code]
  );

  const handleMount: OnMount = (editor) => {
    editorRef.current = editor;
  };

  const handleFormat = () => {
    editorRef.current?.getAction('editor.action.formatDocument')?.run();
  };

  const handleSave = () => {
    const label = `${activeLangMeta.file} snapshot (${lineCount} lines)`;
    onSaveSnapshot(label);
  };

  return (
    <div className="h-full flex flex-col bg-white text-[#141413] overflow-hidden">
      {/* Light Code Toolbar */}
      <div className="h-11 px-3 bg-white border-b border-[#E5E3DC] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto h-full">
          {LANGUAGES.map((l) => {
            const active = project.activeLanguage === l.id;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onChangeLanguage(l.id)}
                className={`relative h-full px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active ? 'text-[#141413] font-semibold' : 'text-[#76766E] hover:text-[#141413]'
                }`}
              >
                <FileCode2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active ? 'text-[#9A7200]' : 'text-[#A3A198]'
                  }`}
                />
                <span className="font-mono">{l.file}</span>
                <span className="hidden lg:inline text-[10px] text-[#76766E]">{l.label}</span>
                {active && (
                  <motion.span
                    layoutId="codeTabUnderline"
                    transition={STUDIO_SPRING}
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#F2B705]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowMinimap((v) => !v)}
            className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap ${
              showMinimap
                ? 'bg-[#FFF8E1] text-[#9A7200]'
                : 'text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF]'
            }`}
            title="Toggle Monaco minimap"
          >
            <Map className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap ${
              showHistory
                ? 'bg-[#FFF8E1] text-[#9A7200] font-medium'
                : 'text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            History ({project.codeHistory.length})
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            Snapshot
          </button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onRunCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2B705] hover:bg-[#E0A800] text-[#141413] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Apply to Simulation
          </motion.button>
        </div>
      </div>

      {/* Live Parameter Extraction + Honest Runtime Notice Strip */}
      <div className="px-3 py-1.5 bg-[#FAF9F6] border-b border-[#E5E3DC] text-[11px] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-mono text-[#76766E] uppercase tracking-wider text-[10px] shrink-0">
            Detected Params
          </span>
          {!parsedPreview.success ? (
            <span className="font-mono text-[#B91C1C]">
              {parsedPreview.logs[parsedPreview.logs.length - 1] || 'Parse error'}
            </span>
          ) : parsedPreview.changes.length === 0 ? (
            <span className="font-mono text-[#76766E]">
              No recognized constants matched yet
            </span>
          ) : (
            <span className="font-mono text-[#9A7200] font-medium truncate">
              {parsedPreview.changes.join(' · ')}
            </span>
          )}
        </div>
        <span className="text-[#76766E] text-[10px] font-mono hidden lg:inline whitespace-nowrap">
          Simulated Browser Runtime (not compiled for physical MCU silicon)
        </span>
      </div>

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Light Mini File Explorer Sidebar */}
        <div className="hidden md:flex w-44 flex-col border-r border-[#E5E3DC] bg-[#FAF9F6] shrink-0">
          <div className="px-3 py-2 border-b border-[#E5E3DC] flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-[#76766E]">
            <FolderOpen className="w-3.5 h-3.5 text-[#9A7200]" />
            <span>src/{project.id}</span>
          </div>
          <div className="p-1.5 space-y-0.5 text-xs font-mono">
            {LANGUAGES.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onChangeLanguage(l.id)}
                className={`w-full px-2 py-1.5 rounded-md flex items-center gap-2 text-left transition-colors cursor-pointer ${
                  project.activeLanguage === l.id
                    ? 'bg-[#FFF8E1] text-[#141413] font-semibold border border-[#F2B705]/60'
                    : 'text-[#52524C] hover:text-[#141413] hover:bg-[#ECEBE5]/60 border border-transparent'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{l.file}</span>
              </button>
            ))}
          </div>
          <div className="mt-auto p-3 border-t border-[#E5E3DC] text-[10px] font-mono text-[#76766E] space-y-1">
            <p>Lines: {lineCount}</p>
            <p>Search: Ctrl+F</p>
            <p>Format: Shift+Alt+F</p>
          </div>
        </div>

        {/* Light Monaco Code Editor */}
        <div className="flex-1 min-w-0 min-h-0 bg-white">
          <Editor
            height="100%"
            language={activeLangMeta.monacoLang}
            theme="vs"
            value={code}
            onMount={handleMount}
            onChange={(value) => onChangeCode(project.activeLanguage, value ?? '')}
            options={{
              fontSize: 13,
              fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, monospace',
              minimap: { enabled: showMinimap },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              automaticLayout: true,
              tabSize: 2,
              renderLineHighlight: 'all',
              smoothScrolling: true,
              padding: { top: 12, bottom: 12 },
            }}
          />
        </div>

        {/* Light Version History Drawer */}
        {showHistory && (
          <div className="w-64 border-l border-[#E5E3DC] bg-[#FAF9F6] flex flex-col shrink-0">
            <div className="px-4 py-2.5 border-b border-[#E5E3DC] text-xs font-semibold text-[#141413] flex items-center justify-between">
              <span>Version History</span>
              <span className="text-[#76766E] font-mono">{project.codeHistory.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#E5E3DC]">
              {project.codeHistory.length === 0 ? (
                <p className="p-4 text-xs text-[#76766E]">
                  No saved snapshots yet. Click Snapshot to create a restore point.
                </p>
              ) : (
                project.codeHistory.map((v) => (
                  <div key={v.id} className="p-3.5 space-y-2">
                    <div>
                      <p className="text-xs font-semibold text-[#141413]">{v.label}</p>
                      <p className="text-[11px] font-mono text-[#76766E] tabular-nums mt-0.5">
                        {v.language} · {formatTime(v.timestamp)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRestoreVersion(v.language, v.code)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A7200] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore snapshot
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Light Simulated Serial Monitor */}
      <div className="h-24 bg-[#FAF9F6] border-t border-[#E5E3DC] flex flex-col shrink-0">
        <div className="px-3 py-1 border-b border-[#E5E3DC] flex items-center gap-2 text-[11px] font-medium text-[#52524C]">
          <Terminal className="w-3.5 h-3.5 text-[#9A7200]" />
          <span>Serial Monitor (Simulated Runtime Output)</span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-1.5 font-mono text-[11px] leading-4 space-y-0.5 bg-white text-[#141413]">
          {serialOutput.length === 0 ? (
            <p className="text-[#76766E]">
              Click &ldquo;Apply to Simulation&rdquo; to parse controller parameters and inspect serial output.
            </p>
          ) : (
            serialOutput.map((line, i) => (
              <div
                key={i}
                className={
                  line.startsWith('ERROR')
                    ? 'text-[#B91C1C]'
                    : line.startsWith('WARN')
                    ? 'text-[#A16207]'
                    : line.startsWith('OK:')
                    ? 'text-[#15803D]'
                    : 'text-[#141413]'
                }
              >
                {line}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
