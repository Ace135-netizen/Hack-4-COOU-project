import React from "react";
import Markdown from "react-markdown";
import { ArrowUpRight, Sparkles } from "lucide-react";

interface MarkdownViewerProps {
  content: string;
  topic: string;
  onExportDocs: () => void;
  isExportingDocs: boolean;
  exportedDocUrl: string | null;
}

export default function MarkdownViewer({
  content,
  topic,
  onExportDocs,
  isExportingDocs,
  exportedDocUrl,
}: MarkdownViewerProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-[670px] overflow-hidden">
      {/* High Density Header Section */}
      <div className="px-5 py-3 border-b border-gray-100 bg-slate-50 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Study Guide Viewer</span>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 bg-indigo-50/70 border border-indigo-100/50 py-0.5 px-2 rounded-full">
            <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse"></div>
            <span className="text-[9px] text-indigo-700 font-bold font-mono uppercase tracking-tight">AI GENERATED</span>
          </div>

          {exportedDocUrl ? (
            <a
              href={exportedDocUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 text-xs font-semibold py-1.5 px-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 transition-all duration-150 shadow-sm"
            >
              <img src="https://upload.wikimedia.org/wikipedia/commons/0/01/Google_Docs_logo_%282014-2020%29.svg" className="w-3.5 h-3.5" alt="Google Docs" />
              <span>Open Google Doc</span>
              <ArrowUpRight className="w-3 h-3 text-emerald-600" />
            </a>
          ) : (
            <button
              onClick={onExportDocs}
              disabled={isExportingDocs}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold py-1.5 px-3 bg-white hover:bg-slate-50 border border-gray-300 rounded-md text-gray-700 disabled:opacity-55 cursor-pointer disabled:cursor-not-allowed transition-all duration-150 shadow-sm font-sans"
            >
              <img src="https://upload.wikimedia.org/wikipedia/commons/0/01/Google_Docs_logo_%282014-2020%29.svg" className="w-3.5 h-3.5" alt="Google Docs" />
              <span>{isExportingDocs ? "Exporting..." : "Export Guide"}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-8 overflow-y-auto flex-1 text-left prose prose-sm max-w-none select-text">
        <div className="mb-6 pb-4 border-b border-gray-100">
          <h2 className="text-xl font-bold font-display text-gray-900 tracking-tight" style={{ borderBottom: 0, paddingBottom: 0, margin: 0 }}>
            {topic}
          </h2>
          <p className="text-[10px] text-indigo-500 font-mono font-bold uppercase tracking-widest mt-1 inline-flex items-center">
            <Sparkles className="w-3 h-3 mr-1" /> ACTIVE STUDY MAP
          </p>
        </div>

        <div className="markdown-body prose-sm">
          <Markdown>{content}</Markdown>
        </div>
      </div>
    </div>
  );
}
