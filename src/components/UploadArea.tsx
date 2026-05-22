import React, { useState, useRef } from "react";
import { UploadCloud, FileText, AlertCircle, Sparkles, BookOpen } from "lucide-react";

interface UploadAreaProps {
  onProcess: (content: string, topicName: string) => void;
  isProcessing: boolean;
}

export default function UploadArea({ onProcess, isProcessing }: UploadAreaProps) {
  const [topic, setTopic] = useState("");
  const [rawText, setRawText] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    setSelectedFileName(file.name);
    setLoadingMessage("Analyzing document format...");

    // Create custom FileReader
    const reader = new FileReader();

    reader.onload = async (e) => {
      const result = e.target?.result;
      if (!result) {
        setLoadingMessage(null);
        return;
      }

      if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
        setLoadingMessage("Extracting text from PDF pages securely...");
        try {
          // @ts-ignore
          const pdfjsLib = window.pdfjsLib;
          if (!pdfjsLib) {
            throw new Error("We are loading the PDF text extraction engine. Please wait 2 seconds and re-upload.");
          }

          const typedarray = new Uint8Array(result as ArrayBuffer);
          const pdf = await pdfjsLib.getDocument({ data: typedarray }).promise;
          let extractedText = "";

          for (let i = 1; i <= pdf.numPages; i++) {
            setLoadingMessage(`Securing PDF text stream (Page ${i} of ${pdf.numPages})...`);
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items
              .map((item: any) => item.str)
              .join(" ");
            extractedText += pageText + "\n";
          }

          if (extractedText.trim().length === 0) {
            alert("No machine-selectable text could be extracted from this PDF. Please try copying the text directly and pasting it into the panel.");
            setSelectedFileName(null);
          } else {
            setRawText(extractedText);
            // Default topic name to file name minus extension
            const cleanName = file.name.replace(/\.[^/.]+$/, "");
            setTopic(cleanName);
          }
        } catch (err: any) {
          console.error("PDF Parsing failure:", err);
          alert("Could not load PDF file: " + err.message);
          setSelectedFileName(null);
        } finally {
          setLoadingMessage(null);
        }
      } else {
        // Plaintext files (.txt, .md, etc.)
        try {
          const textDecoder = new TextDecoder();
          const textContent = textDecoder.decode(result as ArrayBuffer);
          setRawText(textContent);
          const cleanName = file.name.replace(/\.[^/.]+$/, "");
          setTopic(cleanName);
        } catch (err) {
          alert("Unable to read this file as plain text. Ensure it's a valid .txt or .md file.");
          setSelectedFileName(null);
        } finally {
          setLoadingMessage(null);
        }
      }
    };

    reader.onerror = () => {
      alert("Error reading file.");
      setLoadingMessage(null);
      setSelectedFileName(null);
    };

    reader.readAsArrayBuffer(file);
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = topic.trim() || "My Study Document";
    if (!rawText.trim()) {
      alert("Please upload a study document or paste active raw lecture notes first.");
      return;
    }
    onProcess(rawText, cleanTopic);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-100/80 p-6 sm:p-8 max-w-3xl mx-auto my-6">
      <div className="text-center mb-8">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 mb-3 border border-blue-100">
          <Sparkles className="w-3.5 h-3.5 mr-1.5 animate-pulse" />
          Powered by Gemini 3.5 Flash
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-slate-800">
          Simplify Lecture Materials
        </h2>
        <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto">
          Upload class presentations, PDF chapters, or paste lecture notes to compile an active study guide with mock flashcards instantly.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-widest mb-2 font-mono">
            1. Topic / Chapter
          </label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Intro to Quantum Theory, Lecture 4, AP Biology"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-all font-sans text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-widest mb-2 font-mono">
            2. Choose Study Content Source
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Upload Box */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={handleButtonClick}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[180px] ${
                dragActive
                  ? "border-blue-500 bg-blue-50/50"
                  : "border-slate-200 hover:border-blue-400 bg-slate-50/40 hover:bg-slate-50/80"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.text"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <UploadCloud className="w-10 h-10 text-slate-400 mb-3 group-hover:scale-105 transition-transform" />
              <p className="text-xs font-semibold text-slate-700">
                {selectedFileName ? "Change Uploaded Document" : "Drag-and-drop file here"}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Accepts PDFs or TXT files</p>

              {loadingMessage && (
                <div className="mt-4 px-3 py-1.5 rounded-lg bg-blue-100 text-blue-800 text-[11px] font-medium flex items-center space-x-1.5 animate-pulse">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                  <span>{loadingMessage}</span>
                </div>
              )}

              {selectedFileName && !loadingMessage && (
                <div className="mt-4 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100 text-[11px] font-medium inline-flex items-center space-x-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="truncate max-w-[150px]">{selectedFileName}</span>
                </div>
              )}
            </div>

            {/* Paste Box */}
            <div className="flex flex-col">
              <textarea
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  if (selectedFileName) {
                    setSelectedFileName(null); // Clear file tag if they edit the textarea directly
                  }
                }}
                placeholder="Or paste your raw lecture slides, document drafts, textbook pages, or meeting transcripts here..."
                className="w-full h-full min-h-[180px] p-4 rounded-xl border border-slate-200 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 bg-slate-50/20 font-sans text-xs resize-none"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-50/40 rounded-xl p-4 border border-slate-100 flex items-start space-x-3 text-slate-500 text-xs">
          <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Upload files matching your current study topic. Note extraction runs entirely in your local browser sandbox and content is securely synthesized on our server using Google Gemini.
          </p>
        </div>

        <button
          type="submit"
          disabled={isProcessing || !rawText.trim()}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3.5 px-6 rounded-xl shadow-lg shadow-indigo-600/15 transition-all text-sm flex items-center justify-center space-x-2 disabled:from-slate-400 disabled:to-slate-400 disabled:cursor-not-allowed cursor-pointer focus:outline-none active:scale-[0.99]"
        >
          <BookOpen className="w-4 h-4" />
          <span>
            {isProcessing ? "Synthesizing Active Recall Pipeline..." : "Generate Study Workspace"}
          </span>
        </button>
      </form>
    </div>
  );
}
