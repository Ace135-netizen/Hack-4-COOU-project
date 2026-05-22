import React, { useState, useEffect } from "react";
import Header from "./components/Header";
import UploadArea from "./components/UploadArea";
import MarkdownViewer from "./components/MarkdownViewer";
import FlashcardDeck from "./components/FlashcardDeck";
import { StudyWorkspace } from "./types";
import { initAuth, googleSignIn, logout, getAccessToken } from "./lib/firebase";
import { User } from "firebase/auth";
import { Sparkles, Brain, CheckCircle2, ChevronLeft, BookOpen, ExternalLink, RefreshCw } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const [topic, setTopic] = useState("");
  const [workspace, setWorkspace] = useState<StudyWorkspace | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isError, setIsError] = useState<string | null>(null);
  
  const [isExportingDocs, setIsExportingDocs] = useState(false);
  const [isExportingSlides, setIsExportingSlides] = useState(false);
  const [exportedDocUrl, setExportedDocUrl] = useState<string | null>(null);
  const [exportedSlidesUrl, setExportedSlidesUrl] = useState<string | null>(null);

  // Loading progress animation indicators for the academic processor
  const [pipelineStep, setPipelineStep] = useState(0);
  const loadingSteps = [
    "Uploading content nodes to synthesis engine...",
    "Gemini parsing and academic contextualization...",
    "Synthesizing customized student study guide markdown...",
    "Formulating conceptual active recall question arrays...",
    "Formatting finalized pipeline state schemas..."
  ];

  useEffect(() => {
    // Listen for cached firebase tokens and connection logs
    const unsubscribe = initAuth(
      (usr, token) => {
        setUser(usr);
        setAccessToken(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Interval timer for academic pipeline text indicators
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isProcessing) {
      setPipelineStep(0);
      interval = setInterval(() => {
        setPipelineStep((prev) => (prev + 1) % loadingSteps.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isProcessing]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
      }
    } catch (err: any) {
      console.error(err);
      setIsError("Authentication failed: " + err.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setUser(null);
      setAccessToken(null);
      setExportedDocUrl(null);
      setExportedSlidesUrl(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleProcess = async (content: string, topicName: string) => {
    setIsProcessing(true);
    setIsError(null);
    setTopic(topicName);
    setExportedDocUrl(null);
    setExportedSlidesUrl(null);

    try {
      const response = await fetch("/api/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Server responded with status ${response.status}`);
      }

      const parsedOutput: StudyWorkspace = await response.json();
      setWorkspace(parsedOutput);
    } catch (err: any) {
      console.error("Synthesizer error:", err);
      setIsError(err.message || "Failed to process lecture content. Please verify your connection and try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportDocs = async () => {
    if (!workspace) return;

    // Verify User Token connection
    if (!accessToken) {
      const confirmAuth = window.confirm(
        "Please connect your Google Workspace account first to automatically export files to your Google Drive and Docs."
      );
      if (confirmAuth) {
        handleLogin();
      }
      return;
    }

    // MANDATORY USER CONFIRMATION BEFORE MUTATING WORKSPACE FILE STORAGE
    const confirmed = window.confirm(
      `Confirm: Write Study Guide for "${topic}" directly into a brand new Google Doc? This will place the file in your Google Drive main folder.`
    );
    if (!confirmed) return;

    setIsExportingDocs(true);
    try {
      // 1. Create a blank Google Doc file
      const createRes = await fetch("https://docs.googleapis.com/v1/documents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: `Study Guide - ${topic}`,
        }),
      });

      if (!createRes.ok) {
        throw new Error(`Google Docs creation failed: status ${createRes.status}`);
      }

      const docObj = await createRes.json();
      const documentId = docObj.documentId;

      // 2. Parse Markdown and construct styling character segments
      let fullText = "";
      const formattingBlocks: { startIndex: number; endIndex: number; type: string }[] = [];
      const lines = workspace.study_guide_markdown.split("\n");

      lines.forEach((line) => {
        let processedLine = line;
        let type = "paragraph";

        if (line.startsWith("# ")) {
          processedLine = line.substring(2);
          type = "h1";
        } else if (line.startsWith("## ")) {
          processedLine = line.substring(3);
          type = "h2";
        } else if (line.startsWith("### ")) {
          processedLine = line.substring(4);
          type = "h3";
        } else if (line.startsWith("> ")) {
          processedLine = line.substring(2);
          type = "quote";
        } else if (line.startsWith("* ") || line.startsWith("- ")) {
          processedLine = "• " + line.substring(2);
          type = "bullet";
        }

        const startIndex = fullText.length;
        fullText += processedLine + "\n";
        const endIndex = fullText.length - 1; // Strip last newline format block

        formattingBlocks.push({ startIndex, endIndex, type });
      });

      // 3. Batch insert fullText and styling requests
      const requests: any[] = [
        {
          insertText: {
            location: { index: 1 },
            text: fullText,
          },
        },
      ];

      formattingBlocks.forEach((block) => {
        if (block.startIndex >= block.endIndex) return;

        let textStyle: any = {
          fontFamily: "Arial",
          fontSize: {
            size: {
              magnitude: 11,
              unit: "PT",
            },
          },
        };

        if (block.type === "h1") {
          textStyle = {
            bold: true,
            fontFamily: "Arial",
            fontSize: {
              size: {
                magnitude: 22,
                unit: "PT",
              },
            },
            foregroundColor: {
              color: {
                rgbColor: {
                  red: 0.08,
                  green: 0.36,
                  blue: 0.73,
                },
              },
            },
          };
        } else if (block.type === "h2") {
          textStyle = {
            bold: true,
            fontFamily: "Arial",
            fontSize: {
              size: {
                magnitude: 15,
                unit: "PT",
              },
            },
            foregroundColor: {
              color: {
                rgbColor: {
                  red: 0.12,
                  green: 0.16,
                  blue: 0.23,
                },
              },
            },
          };
        } else if (block.type === "h3") {
          textStyle = {
            bold: true,
            italic: true,
            fontFamily: "Arial",
            fontSize: {
              size: {
                magnitude: 12,
                unit: "PT",
              },
            },
            foregroundColor: {
              color: {
                rgbColor: {
                  red: 0.28,
                  green: 0.33,
                  blue: 0.41,
                },
              },
            },
          };
        } else if (block.type === "quote") {
          textStyle = {
            italic: true,
            fontFamily: "Arial",
            fontSize: {
              size: {
                magnitude: 10.5,
                unit: "PT",
              },
            },
            foregroundColor: {
              color: {
                rgbColor: {
                  red: 0.45,
                  green: 0.45,
                  blue: 0.45,
                },
              },
            },
          };
        }

        requests.push({
          updateTextStyle: {
            range: {
              startIndex: block.startIndex + 1,
              endIndex: block.endIndex + 1,
            },
            textStyle,
            fields: "bold,italic,fontFamily,fontSize,foregroundColor",
          },
        });
      });

      // 4. Send style formatting requests back to document payload
      const updateRes = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ requests }),
      });

      if (!updateRes.ok) {
        throw new Error(`Google Docs batch update failed: status ${updateRes.status}`);
      }

      setExportedDocUrl(`https://docs.google.com/document/d/${documentId}/edit`);
    } catch (err: any) {
      console.error(err);
      alert("Error generating Google Doc: " + err.message);
    } finally {
      setIsExportingDocs(false);
    }
  };

  const handleExportSlides = async () => {
    if (!workspace) return;

    if (!accessToken) {
      const confirmAuth = window.confirm(
        "Please connect your Google Workspace account first to automatically build slides in your Google Drive."
      );
      if (confirmAuth) {
        handleLogin();
      }
      return;
    }

    // MANDATORY USER CONFIRMATION BEFORE MUTATING Google Drive PRESENTATION DECK
    const confirmed = window.confirm(
      `Confirm: Produce a customized flashcard presentation deck named "Active Recall - ${topic}"? This will dynamically allocate ${workspace.flashcards.length * 2} slides (Odd: Questions, Even: Answers) in your Drive.`
    );
    if (!confirmed) return;

    setIsExportingSlides(true);
    try {
      // 1. Create a blank slides file
      const createRes = await fetch("https://slides.googleapis.com/v1/presentations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: `Active Recall - ${topic}`,
        }),
      });

      if (!createRes.ok) {
        throw new Error(`Google Slides creation failed: status ${createRes.status}`);
      }

      const slideObj = await createRes.json();
      const presentationId = slideObj.presentationId;
      const defaultSlideId = slideObj.slides?.[0]?.objectId;

      // 2. Build Slide Creation and Card Construction batch requests
      const requests: any[] = [];

      workspace.flashcards.forEach((card, index) => {
        const slideQId = `slide_q_${index}`;
        const slideAId = `slide_a_${index}`;
        const shapeQId = `shape_q_${index}`;
        const shapeAId = `shape_a_${index}`;

        // Create Q Slide
        requests.push({
          createSlide: {
            objectId: slideQId,
            slideLayoutReference: { predefinedLayout: "BLANK" },
          },
        });

        // Add rectangular card shape on Q Slide
        requests.push({
          createShape: {
            objectId: shapeQId,
            shapeType: "ROUNDED_RECTANGLE",
            elementProperties: {
              pageId: slideQId,
              size: {
                width: { magnitude: 7500000, unit: "EMU" },
                height: { magnitude: 3500000, unit: "EMU" },
              },
              transform: {
                scaleX: 1,
                scaleY: 1,
                translateX: 822000, // centered: (9144000 - 7500000) / 2
                translateY: 821750, // centered: (5143500 - 3500000) / 2
                unit: "EMU",
              },
            },
          },
        });

        // Style Q card properties
        requests.push({
          updateShapeProperties: {
            objectId: shapeQId,
            shapeProperties: {
              shapeBackgroundFill: {
                solidFill: {
                  color: { rgbColor: { red: 0.96, green: 0.97, blue: 0.99 } },
                },
              },
              outline: {
                outlineFill: {
                  solidFill: {
                    color: { rgbColor: { red: 0.82, green: 0.85, blue: 0.9 } },
                  },
                },
                weight: { magnitude: 2, unit: "PT" },
              },
            },
            fields: "shapeBackgroundFill,outline",
          },
        });

        // Add text nodes to Q card
        requests.push({
          insertText: {
            objectId: shapeQId,
            text: `ACTIVE RECALL QUESTION ${index + 1}\n\n${card.question}`,
          },
        });

        // Format Text Style in Q Card
        requests.push({
          updateTextStyle: {
            objectId: shapeQId,
            textRange: { type: "ALL" },
            style: {
              fontFamily: "Arial",
              fontSize: { magnitude: 18, unit: "PT" },
              foregroundColor: {
                solidFill: {
                  color: { rgbColor: { red: 0.12, green: 0.16, blue: 0.23 } },
                },
              },
            },
            fields: "fontFamily,fontSize,foregroundColor",
          },
        });

        // Create A Slide (Even slide index block)
        requests.push({
          createSlide: {
            objectId: slideAId,
            slideLayoutReference: { predefinedLayout: "BLANK" },
          },
        });

        // Add rectangular card shape on A Slide
        requests.push({
          createShape: {
            objectId: shapeAId,
            shapeType: "ROUNDED_RECTANGLE",
            elementProperties: {
              pageId: slideAId,
              size: {
                width: { magnitude: 7500000, unit: "EMU" },
                height: { magnitude: 3500000, unit: "EMU" },
              },
              transform: {
                scaleX: 1,
                scaleY: 1,
                translateX: 822000,
                translateY: 821750,
                unit: "EMU",
              },
            },
          },
        });

        // Style A card properties (solid contrast indigo focus with clean text outline)
        requests.push({
          updateShapeProperties: {
            objectId: shapeAId,
            shapeProperties: {
              shapeBackgroundFill: {
                solidFill: {
                  color: { rgbColor: { red: 0.08, green: 0.36, blue: 0.73 } },
                },
              },
              outline: {
                outlineFill: {
                  solidFill: {
                    color: { rgbColor: { red: 0.05, green: 0.25, blue: 0.55 } },
                  },
                },
                weight: { magnitude: 2, unit: "PT" },
              },
            },
            fields: "shapeBackgroundFill,outline",
          },
        });

        // Add text nodes to A card
        requests.push({
          insertText: {
            objectId: shapeAId,
            text: `ACTIVE RECALL ANSWER ${index + 1}\n\n${card.answer}`,
          },
        });

        // Format Text Style in A Card (White foreground contrast)
        requests.push({
          updateTextStyle: {
            objectId: shapeAId,
            textRange: { type: "ALL" },
            style: {
              fontFamily: "Arial",
              fontSize: { magnitude: 18, unit: "PT" },
              foregroundColor: {
                solidFill: {
                  color: { rgbColor: { red: 1.0, green: 1.0, blue: 1.0 } },
                },
              },
            },
            fields: "fontFamily,fontSize,foregroundColor",
          },
        });
      });

      // 3. Purge standard default title slide generated by Google
      if (defaultSlideId) {
        requests.push({
          deleteObject: { objectId: defaultSlideId },
        });
      }

      // 4. Fire the Slide deck batch update stream
      const updateRes = await fetch(`https://slides.googleapis.com/v1/presentations/${presentationId}:batchUpdate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ requests }),
      });

      if (!updateRes.ok) {
        throw new Error(`Google Slides batch update failed: status ${updateRes.status}`);
      }

      setExportedSlidesUrl(`https://docs.google.com/presentation/d/${presentationId}/edit`);
    } catch (err: any) {
      console.error(err);
      alert("Error producing Google Slides: " + err.message);
    } finally {
      setIsExportingSlides(false);
    }
  };

  const resetWorkspace = () => {
    setWorkspace(null);
    setIsError(null);
    setExportedDocUrl(null);
    setExportedSlidesUrl(null);
  };

  return (
    <div className="min-h-screen bg-[#F1F3F5] text-slate-800 font-sans antialiased">
      {/* Universal header navigation */}
      <Header
        user={user}
        onLogin={handleLogin}
        onLogout={handleLogout}
        isLoggingIn={isLoggingIn}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Error indicators */}
        {isError && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-100/90 text-rose-800 text-sm flex items-start space-x-3 shadow-sm max-w-3xl mx-auto animate-fade-in">
            <span className="bg-rose-100 text-rose-800 rounded-full p-1 leading-none shrink-0 font-bold text-xs font-mono">
              Err
            </span>
            <div className="flex-1">
              <p className="font-semibold text-slate-900">Synthesis Engine Outage</p>
              <p className="mt-0.5 text-xs text-rose-700/90 leading-relaxed font-sans">{isError}</p>
            </div>
            <button
              onClick={() => setIsError(null)}
              className="text-xs text-slate-400 hover:text-slate-600 font-medium px-2 py-0.5 border border-slate-200 hover:border-slate-300 rounded-lg bg-white cursor-pointer"
            >
              Dimiss
            </button>
          </div>
        )}

        {/* LOADING PROCESSING INTERMEDIATE SCREEN */}
        {isProcessing && (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-shadow border-slate-100 max-w-3xl mx-auto my-6 shadow-xl animate-pulse min-h-[420px]">
            <div className="relative mb-6">
              <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
              <Brain className="w-7 h-7 text-indigo-600 absolute inset-0 m-auto animate-pulse" />
            </div>
            <h3 className="text-lg font-bold font-display text-slate-800">
              Active Recall Synthesis in progress
            </h3>
            <p className="text-xs text-indigo-600 font-mono mt-3 uppercase tracking-widest font-semibold">
              {loadingSteps[pipelineStep]}
            </p>
            <p className="text-[11px] text-slate-400 max-w-xs text-center mt-3 leading-relaxed font-sans">
              Google Gemini 3.5 Flash is extracting core terms, framing concept maps, and outlining active recall questions.
            </p>
          </div>
        )}

        {/* INPUT STAGE: NO GENERATED DOCUMENT YET */}
        {!isProcessing && !workspace && (
          <UploadArea onProcess={handleProcess} isProcessing={isProcessing} />
        )}

        {/* WORKSPACE VIEW: TRANSITION TWO-COLUMN LAYOUT */}
        {!isProcessing && workspace && (
          <div className="space-y-6 animate-fade-in">
            
            {/* Control panel header block */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-5 border-b border-slate-200 gap-4">
              <div className="flex items-center space-x-3 select-none">
                <button
                  onClick={resetWorkspace}
                  className="p-2 border border-slate-200 hover:border-slate-300 rounded-xl bg-white hover:bg-slate-50 transition-all text-slate-500 hover:text-indigo-600 cursor-pointer"
                  title="Back to uploader"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[9px] bg-slate-100 tracking-widest text-slate-600 font-bold px-2 py-0.5 rounded-full uppercase font-mono">
                      Recall Workspace Active
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  </div>
                  <h2 className="text-xl font-bold font-display text-slate-900 tracking-tight mt-0.5">
                    {topic}
                  </h2>
                </div>
              </div>

              {/* Status information warning about Guest connection status */}
              {!accessToken && (
                <div className="text-xs bg-amber-50 rounded-xl border border-amber-100 text-amber-800 p-2.5 max-w-md flex items-start space-x-2 text-left">
                  <Sparkles className="w-3.5 h-3.5 mt-0.5 text-amber-500 shrink-0" />
                  <p className="leading-normal">
                    You are in Guest mode. Sign in with Google at the top to automatically compile the guide to Google Docs and flashcards to Google Slides.
                  </p>
                </div>
              )}
            </div>

            {/* TWO COLUMN INTERFACE */}
            <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-6 items-start">
              {/* Left column: Markdown Viewer rendering Study Guide */}
              <MarkdownViewer
                content={workspace.study_guide_markdown}
                topic={topic}
                onExportDocs={handleExportDocs}
                isExportingDocs={isExportingDocs}
                exportedDocUrl={exportedDocUrl}
              />

              {/* Right column: Interactive Flashcards Deck */}
              <FlashcardDeck
                flashcards={workspace.flashcards}
                onExportSlides={handleExportSlides}
                isExportingSlides={isExportingSlides}
                exportedSlidesUrl={exportedSlidesUrl}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
