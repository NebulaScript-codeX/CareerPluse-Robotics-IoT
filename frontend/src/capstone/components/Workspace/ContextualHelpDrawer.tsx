import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, HelpCircle, X } from 'lucide-react';
import { CapstoneId, WorkspaceTab } from '../../types/studio';
import {
  HELP_CATEGORIES,
  getDefaultCategoryForTab,
  getHelpTopic,
} from '../../data/helpGuides';

interface ContextualHelpDrawerProps {
  open: boolean;
  capstoneId: CapstoneId;
  activeTab: WorkspaceTab;
  onClose: () => void;
  onJumpTab: (tab: WorkspaceTab) => void;
}

export function ContextualHelpDrawer({
  open,
  capstoneId,
  activeTab,
  onClose,
  onJumpTab,
}: ContextualHelpDrawerProps) {
  const [category, setCategory] = useState<string>(() =>
    getDefaultCategoryForTab(activeTab)
  );

  useEffect(() => {
    if (open) {
      setCategory(getDefaultCategoryForTab(activeTab));
    }
  }, [activeTab, open]);

  if (!open) return null;

  const topic = getHelpTopic(capstoneId, category);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/25">
      <div className="w-full max-w-md bg-white border-l border-[#E7E7E5] h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E7E7E5] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#F2B705]" />
            <div>
              <h2 className="font-display text-sm font-semibold text-[#171717]">
                Contextual Engineering Guide
              </h2>
              <p className="text-[11px] text-[#686868] capitalize">
                {capstoneId} · {activeTab} workspace
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#686868] hover:text-[#171717] hover:bg-[#F0F0ED] cursor-pointer"
            aria-label="Close help guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Selector */}
        <div className="px-5 py-3 border-b border-[#E7E7E5] bg-[#F7F7F5] shrink-0">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#686868]">
              Help Category (10 topics)
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md bg-white border border-[#E7E7E5] text-xs font-medium text-[#171717] focus:outline-none"
            >
              {HELP_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Guidance Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 font-display text-sm font-semibold text-[#171717]">
              <BookOpen className="w-4 h-4 text-[#686868]" />
              <span>{topic.category}</span>
            </div>
            <p className="text-sm text-[#686868] leading-relaxed">
              {topic.summary}
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-[#171717]">Progressive Hints</p>
            <ul className="space-y-2">
              {topic.hints.map((h, i) => (
                <li
                  key={i}
                  className="p-3 rounded-md bg-[#F7F7F5] border border-[#E7E7E5] text-[#171717] leading-relaxed"
                >
                  <span className="font-mono text-[10px] text-[#B48600] mr-2 font-semibold">
                    0{i + 1}
                  </span>
                  {h}
                </li>
              ))}
            </ul>
          </div>

          {topic.exampleSnippet && (
            <div className="space-y-1.5">
              <p className="font-semibold text-[#171717]">
                Reference Pattern{' '}
                <span className="font-normal text-[#686868]">
                  (read-only — never overwrites your code)
                </span>
              </p>
              <pre className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E5E3DC] text-[#141413] font-mono text-[11px] leading-5 overflow-x-auto">
                {topic.exampleSnippet}
              </pre>
            </div>
          )}

          {topic.targetTab && topic.targetTab !== activeTab && (
            <button
              type="button"
              onClick={() => {
                onJumpTab(topic.targetTab!);
                onClose();
              }}
              className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#171717] text-white font-medium hover:bg-[#2a2a2a] transition-colors cursor-pointer"
            >
              Jump to {topic.targetTab} tab
              <ArrowRight className="w-3.5 h-3.5 text-[#F2B705]" />
            </button>
          )}
        </div>

        {/* Footer Rule */}
        <div className="px-5 py-3 border-t border-[#E7E7E5] bg-[#F7F7F5] text-[11px] text-[#686868] shrink-0">
          The platform provides the engineering environment and progressive hints — you design, code, test, and submit your own solution.
        </div>
      </div>
    </div>
  );
}
