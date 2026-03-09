import React, { useState, useEffect, useRef } from 'react';
import Editor from 'react-simple-code-editor';
// @ts-ignore
import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-markup';
import Markdown from 'react-markdown';
import { 
  Code2, 
  Bug, 
  MessageSquare, 
  Sparkles, 
  ChevronRight, 
  Send, 
  Loader2,
  BookOpen,
  Play,
  Terminal,
  Copy,
  Check,
  Database,
  Cpu,
  GripVertical,
  Zap
} from 'lucide-react';
import { cn } from './lib/utils';
import { explainCode, detectBugs, chatWithTutor } from './services/gemini';

const LANGUAGES = [
  { 
    id: 'javascript', 
    name: 'JavaScript', 
    prism: languages.js,
    defaultCode: '// Write your JavaScript code here...\nfunction helloWorld() {\n  console.log("Hello, CodeMentor!");\n}\n\nhelloWorld();'
  },
  { 
    id: 'python', 
    name: 'Python', 
    prism: languages.python,
    defaultCode: '# Write your Python code here...\ndef hello_world():\n    print("Hello, CodeMentor!")\n\nhello_world()'
  },
  { 
    id: 'java', 
    name: 'Java', 
    prism: languages.java,
    defaultCode: '// Write your Java code here...\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, CodeMentor!");\n    }\n}'
  },
  { 
    id: 'c', 
    name: 'C', 
    prism: languages.c,
    defaultCode: '// Write your C code here...\n#include <stdio.h>\n\nint main() {\n    printf("Hello, CodeMentor!\\n");\n    return 0;\n}'
  },
  { 
    id: 'cpp', 
    name: 'C++', 
    prism: languages.cpp,
    defaultCode: '// Write your C++ code here...\n#include <iostream>\n\nint main() {\n    std::cout << "Hello, CodeMentor!" << std::endl;\n    return 0;\n}'
  },
  { 
    id: 'kotlin', 
    name: 'Kotlin', 
    prism: languages.kotlin,
    defaultCode: '// Write your Kotlin code here...\nfun main() {\n    println("Hello, CodeMentor!")\n}'
  },
  { 
    id: 'mysql', 
    name: 'MySQL', 
    prism: languages.sql,
    defaultCode: '-- Write your SQL queries here...\nCREATE TABLE mentors (\n    id INT PRIMARY KEY,\n    name VARCHAR(50)\n);\n\nINSERT INTO mentors (id, name) VALUES (1, "CodeMentor");\nSELECT * FROM mentors;'
  },
];

export default function App() {
  const [code, setCode] = useState(LANGUAGES[0].defaultCode);
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [activeTab, setActiveTab] = useState<'explain' | 'bugs' | 'chat' | 'run'>('explain');
  const [loading, setLoading] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [bugReport, setBugReport] = useState('');
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'ai', content: string }[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [runOutput, setRunOutput] = useState('');
  
  // Custom Resizable Split State
  const [leftWidth, setLeftWidth] = useState(55); // percentage
  const isResizing = useRef(false);

  const startResizing = (e: React.MouseEvent) => {
    isResizing.current = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', stopResizing);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const stopResizing = () => {
    isResizing.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', stopResizing);
    document.body.style.cursor = 'default';
    document.body.style.userSelect = 'auto';
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing.current) return;
    const newWidth = (e.clientX / window.innerWidth) * 100;
    if (newWidth > 20 && newWidth < 80) {
      setLeftWidth(newWidth);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExplain = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setActiveTab('explain');
    try {
      const result = await explainCode(code, language.name);
      setExplanation(result || 'No explanation generated.');
    } catch (error) {
      console.error(error);
      setExplanation('Error generating explanation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDetectBugs = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setActiveTab('bugs');
    try {
      const result = await detectBugs(code, language.name);
      setBugReport(result || 'No bugs detected.');
    } catch (error) {
      console.error(error);
      setBugReport('Error analyzing code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRun = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setActiveTab('explain'); // Temporary switch to show loading in the right area
    setRunOutput('');
    
    // Switch to a new 'run' tab if we had one, but let's just use a state for now
    // and I'll add the tab in the UI part.
    setActiveTab('explain'); 

    if (language.id === 'javascript') {
      try {
        let output = '';
        const customConsole = {
          log: (...args: any[]) => {
            output += args.map(arg => 
              typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
            ).join(' ') + '\n';
          },
          error: (...args: any[]) => {
            output += 'ERROR: ' + args.join(' ') + '\n';
          },
          warn: (...args: any[]) => {
            output += 'WARN: ' + args.join(' ') + '\n';
          }
        };

        const runCode = new Function('console', code);
        runCode(customConsole);
        setRunOutput(output || 'Code executed successfully (no output).');
      } catch (err: any) {
        setRunOutput('RUNTIME ERROR: ' + err.message);
      } finally {
        setLoading(false);
        // @ts-ignore
        setActiveTab('run');
      }
    } else {
      // Use Gemini to simulate execution for other languages
      try {
        // @ts-ignore
        setActiveTab('run');
        const result = await chatWithTutor(`Execute the following ${language.name} code and show me ONLY the exact output as it would appear in a terminal. If there are errors, show the error message. Code:\n\n${code}`, code);
        setRunOutput(result || 'No output generated.');
      } catch (error) {
        setRunOutput('Error simulating execution.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputMessage.trim()) return;

    const userMsg = inputMessage;
    setInputMessage('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);
    setActiveTab('chat');

    try {
      const result = await chatWithTutor(userMsg, code);
      setChatMessages(prev => [...prev, { role: 'ai', content: result || 'I am not sure how to answer that.' }]);
    } catch (error) {
      console.error(error);
      setChatMessages(prev => [...prev, { role: 'ai', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF5F7] text-zinc-900 font-sans selection:bg-pink-200">
      {/* Subtle Grid Background */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.15]" 
           style={{ backgroundImage: 'radial-gradient(#ec4899 0.8px, transparent 0.8px)', backgroundSize: '32px 32px' }}></div>

      {/* Header */}
      <header className="border-b border-pink-100 bg-white/80 backdrop-blur-xl px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-[0_4px_20px_rgba(236,72,153,0.05)]">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-pink-500 to-fuchsia-600 p-2.5 rounded-xl shadow-[0_4px_12px_rgba(236,72,153,0.2)]">
            <Code2 className="text-white w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-zinc-900 flex items-center gap-2">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-zinc-900 via-pink-600 to-pink-500">CodeMentor</span>
              <span className="bg-pink-50 text-pink-600 text-[9px] px-1.5 py-0.5 rounded-full font-black uppercase tracking-wider border border-pink-100 shadow-sm">Pro</span>
            </h1>
            <div className="flex items-center gap-2">
              <span className="flex h-1.5 w-1.5 rounded-full bg-pink-500 animate-pulse shadow-[0_0_8px_rgba(236,72,153,0.4)]"></span>
              <p className="text-[10px] text-pink-500/80 font-bold uppercase tracking-widest">AI Engine Active</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group">
            <select 
              className="appearance-none bg-white border border-pink-100 rounded-lg pl-3 pr-8 py-2 text-xs font-bold text-zinc-700 focus:ring-2 focus:ring-pink-400 outline-none transition-all cursor-pointer hover:bg-pink-50 hover:border-pink-200 shadow-sm"
              value={language.id}
              onChange={(e) => {
                const selectedLang = LANGUAGES.find(l => l.id === e.target.value) || LANGUAGES[0];
                setLanguage(selectedLang);
                setCode(selectedLang.defaultCode);
              }}
            >
              {LANGUAGES.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-pink-300">
              <ChevronRight className="w-3 h-3 rotate-90" />
            </div>
          </div>
          <button 
            onClick={handleExplain}
            disabled={loading}
            className="group relative flex items-center gap-2 bg-pink-600 hover:bg-pink-500 text-white px-5 py-2 rounded-lg text-xs font-bold transition-all shadow-[0_4px_15px_rgba(236,72,153,0.2)] hover:shadow-[0_6px_20px_rgba(236,72,153,0.3)] active:scale-95 disabled:opacity-50 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            {loading && activeTab === 'explain' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-pink-100" />}
            EXPLAIN
          </button>
        </div>
      </header>

      <main className="flex-1 relative z-10 flex overflow-hidden">
        {/* Left Side: Editor */}
        <div className="flex flex-col h-full border-r border-pink-100 bg-white overflow-hidden" style={{ width: `${leftWidth}%` }}>
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-pink-50 bg-pink-50/30">
            <div className="flex items-center gap-2.5">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-pink-400 shadow-sm"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-fuchsia-400 shadow-sm"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-rose-400 shadow-sm"></div>
              </div>
              <span className="ml-3 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] flex items-center gap-2">
                <Terminal className="w-3 h-3 text-pink-500" />
                Source Editor
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleCopy}
                className="p-1.5 text-zinc-400 hover:text-pink-500 hover:bg-pink-50 rounded-md transition-all"
                title="Copy Code"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-pink-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button 
                onClick={handleRun}
                disabled={loading}
                className="flex items-center gap-2 text-[10px] font-black text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-md transition-all border border-emerald-100 shadow-sm"
              >
                <Play className="w-3.5 h-3.5" />
                RUN CODE
              </button>
              <button 
                onClick={handleDetectBugs}
                disabled={loading}
                className="flex items-center gap-2 text-[10px] font-black text-pink-600 bg-pink-50 hover:bg-pink-100 px-3 py-1.5 rounded-md transition-all border border-pink-100 shadow-sm"
              >
                <Bug className="w-3.5 h-3.5" />
                DEBUG CODE
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-6 font-mono custom-scrollbar bg-white">
            <Editor
              value={code}
              onValueChange={setCode}
              highlight={code => highlight(code, language.prism)}
              padding={10}
              className="min-h-full focus:outline-none text-zinc-800"
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 14,
                lineHeight: '1.6',
              }}
            />
          </div>
        </div>

        {/* Resizable Separator */}
        <div 
          onMouseDown={startResizing}
          className="w-1.5 bg-pink-50 hover:bg-pink-100 transition-all flex items-center justify-center group relative cursor-col-resize z-20"
        >
          <div className="w-0.5 h-12 bg-pink-200 group-hover:bg-pink-400 rounded-full transition-all"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <GripVertical className="w-5 h-5 text-pink-400" />
          </div>
        </div>

        {/* Right Side: AI Insights */}
        <div className="flex-1 flex flex-col h-full bg-[#FFFDFE] overflow-hidden">
              {/* Tabs */}
              <div className="flex px-4 pt-4 bg-white border-b border-pink-50">
                <button 
                  onClick={() => setActiveTab('explain')}
                  className={cn(
                    "flex-1 py-3 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all rounded-t-xl relative overflow-hidden group",
                    activeTab === 'explain' ? "bg-[#FFFDFE] text-pink-600 border-t border-x border-pink-100 shadow-sm" : "text-zinc-400 hover:text-pink-400"
                  )}
                >
                  {activeTab === 'explain' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-pink-500"></div>}
                  <BookOpen className="w-3.5 h-3.5" />
                  Explain
                </button>
                <button 
                  onClick={() => setActiveTab('bugs')}
                  className={cn(
                    "flex-1 py-3 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all rounded-t-xl relative overflow-hidden group",
                    activeTab === 'bugs' ? "bg-[#FFFDFE] text-fuchsia-600 border-t border-x border-pink-100 shadow-sm" : "text-zinc-400 hover:text-fuchsia-400"
                  )}
                >
                  {activeTab === 'bugs' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-fuchsia-500"></div>}
                  <Bug className="w-3.5 h-3.5" />
                  Bugs
                </button>
                <button 
                  onClick={() => setActiveTab('chat')}
                  className={cn(
                    "flex-1 py-3 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all rounded-t-xl relative overflow-hidden group",
                    activeTab === 'chat' ? "bg-[#FFFDFE] text-rose-600 border-t border-x border-pink-100 shadow-sm" : "text-zinc-400 hover:text-rose-400"
                  )}
                >
                  {activeTab === 'chat' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-rose-500"></div>}
                  <MessageSquare className="w-3.5 h-3.5" />
                  Tutor
                </button>
                <button 
                  onClick={() => setActiveTab('run')}
                  className={cn(
                    "flex-1 py-3 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all rounded-t-xl relative overflow-hidden group",
                    activeTab === 'run' ? "bg-[#FFFDFE] text-emerald-600 border-t border-x border-pink-100 shadow-sm" : "text-zinc-400 hover:text-emerald-400"
                  )}
                >
                  {activeTab === 'run' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-emerald-500"></div>}
                  <Terminal className="w-3.5 h-3.5" />
                  Output
                </button>
              </div>

              {/* Content Area */}
              <div className="flex-1 overflow-auto p-6 custom-scrollbar bg-white/50">
                {activeTab === 'run' && (
                  <div className="max-w-2xl mx-auto h-full flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xs font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-emerald-500" />
                        Terminal Output
                      </h3>
                      <button 
                        onClick={() => setRunOutput('')}
                        className="text-[10px] font-bold text-zinc-500 hover:text-zinc-700 uppercase tracking-wider"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex-1 bg-zinc-900 rounded-xl p-5 font-mono text-sm text-emerald-400 overflow-auto shadow-inner border border-zinc-800 custom-scrollbar min-h-[200px]">
                      {runOutput ? (
                        <pre className="whitespace-pre-wrap break-all leading-relaxed">{runOutput}</pre>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-zinc-500">
                          <Play className="w-12 h-12 mb-4 opacity-20" />
                          <p className="text-xs font-black uppercase tracking-[0.2em]">No output to display</p>
                          <p className="text-[10px] mt-2 font-bold">Click "Run Code" to see results</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {activeTab === 'explain' && (
                  <div className="max-w-2xl mx-auto">
                    {explanation ? (
                      <div className="markdown-body light-markdown animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <Markdown>{explanation}</Markdown>
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-zinc-400 py-20">
                        <div className="relative mb-6">
                          <Sparkles className="w-16 h-16 opacity-20 text-pink-400 animate-pulse" />
                          <Zap className="w-6 h-6 absolute -top-1 -right-1 text-pink-300 opacity-60 animate-bounce" />
                        </div>
                        <p className="text-xs font-black uppercase tracking-widest mb-2 text-pink-500">Ready to assist</p>
                        <p className="text-xs text-zinc-500 max-w-[200px] text-center leading-relaxed">Click "Explain" to get a deep dive into your code structure.</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'bugs' && (
                  <div className="max-w-2xl mx-auto">
                    {bugReport ? (
                      <div className="markdown-body light-markdown animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <Markdown>{bugReport}</Markdown>
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-zinc-400 py-20">
                        <Bug className="w-16 h-16 mb-6 opacity-20 text-fuchsia-400 animate-pulse" />
                        <p className="text-xs font-black uppercase tracking-widest mb-2 text-fuchsia-500">Bug Hunter Active</p>
                        <p className="text-xs text-zinc-500 max-w-[200px] text-center leading-relaxed">I'll scan your code for logic errors and syntax issues.</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'chat' && (
                  <div className="flex flex-col h-full max-w-2xl mx-auto">
                    <div className="flex-1 space-y-6 mb-6">
                      {chatMessages.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-zinc-400 py-20">
                          <MessageSquare className="w-16 h-16 mb-6 opacity-20 text-rose-400 animate-pulse" />
                          <p className="text-xs font-black uppercase tracking-widest mb-2 text-rose-500">Interactive Tutor</p>
                          <p className="text-xs text-zinc-500 max-w-[200px] text-center leading-relaxed">Ask me anything about your code or programming concepts.</p>
                        </div>
                      )}
                      {chatMessages.map((msg, i) => (
                        <div 
                          key={i} 
                          className={cn(
                            "flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300",
                            msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                          )}
                        >
                          <div className={cn(
                            "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-md border border-pink-100",
                            msg.role === 'user' ? "bg-zinc-900" : "bg-gradient-to-br from-pink-500 to-fuchsia-600 shadow-pink-100"
                          )}>
                            {msg.role === 'user' ? <div className="text-[10px] text-white font-black">ME</div> : <Sparkles className="w-4 h-4 text-white" />}
                          </div>
                          <div className={cn(
                            "p-5 rounded-2xl max-w-[85%] text-sm shadow-sm border",
                            msg.role === 'user' ? "bg-zinc-900 text-white rounded-tr-none border-zinc-800" : "bg-white text-zinc-800 rounded-tl-none border-pink-100"
                          )}>
                            <div className="markdown-body light-markdown">
                              <Markdown>{msg.content}</Markdown>
                            </div>
                          </div>
                        </div>
                      ))}
                      {loading && activeTab === 'chat' && (
                        <div className="flex gap-4 animate-pulse">
                          <div className="w-9 h-9 rounded-xl bg-pink-50 flex items-center justify-center border border-pink-100">
                            <Loader2 className="w-4 h-4 text-pink-500 animate-spin" />
                          </div>
                          <div className="bg-white border border-pink-50 p-5 rounded-2xl rounded-tl-none w-32 h-12 shadow-sm"></div>
                        </div>
                      )}
                    </div>
                    
                    <form onSubmit={handleSendMessage} className="sticky bottom-0 bg-transparent pt-2 pb-4">
                      <div className="relative group">
                        <input 
                          type="text"
                          value={inputMessage}
                          onChange={(e) => setInputMessage(e.target.value)}
                          placeholder="Ask your tutor a question..."
                          className="w-full bg-white border border-pink-100 rounded-2xl py-4 pl-6 pr-14 text-sm text-zinc-900 focus:ring-4 focus:ring-pink-500/5 focus:border-pink-400 outline-none shadow-lg transition-all placeholder:text-zinc-400"
                        />
                        <button 
                          type="submit"
                          disabled={loading || !inputMessage.trim()}
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-pink-600 hover:bg-pink-500 text-white p-2.5 rounded-xl transition-all disabled:opacity-50 shadow-md active:scale-90"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="bg-white border-t border-pink-50 px-6 py-2.5 flex items-center justify-between text-[9px] font-black text-zinc-400 uppercase tracking-[0.2em] relative z-20">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shadow-sm"></div>
            System Operational
          </div>
          <div className="flex items-center gap-2 group cursor-help transition-colors hover:text-pink-600">
            <Cpu className="w-3 h-3 group-hover:text-pink-500 transition-colors" />
            Gemini 3 Flash
          </div>
          <div className="flex items-center gap-2 group cursor-help transition-colors hover:text-pink-600">
            <Database className="w-3 h-3 group-hover:text-pink-500 transition-colors" />
            {language.name} Engine
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="opacity-60">Secure Connection</span>
          <span className="text-pink-100">|</span>
          &copy; 2026 CodeMentor Lab
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #fbcfe8;
          border-radius: 10px;
          border: 1px solid #ffffff;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #f472b6;
        }
        
        .light-markdown {
          color: #3f3f46;
          line-height: 1.7;
        }
        .light-markdown h1, .light-markdown h2, .light-markdown h3 {
          color: #18181b;
          border-bottom-color: #fce7f3;
          margin-top: 1.5em;
          margin-bottom: 0.8em;
          font-weight: 800;
          letter-spacing: -0.02em;
        }
        .light-markdown code {
          background-color: #fdf2f8;
          color: #db2777;
          padding: 0.2em 0.4em;
          border-radius: 6px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.9em;
          border: 1px solid #fbcfe8;
        }
        .light-markdown pre {
          background-color: #18181b !important;
          border: 1px solid #27272a !important;
          border-radius: 12px !important;
          padding: 1.25rem !important;
          margin: 1.5rem 0 !important;
          box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
        }
        .light-markdown pre code {
          background-color: transparent !important;
          color: #fbcfe8 !important;
          padding: 0 !important;
          border: none !important;
          font-size: 0.85em !important;
        }
        .light-markdown blockquote {
          border-left: 4px solid #f472b6;
          background: linear-gradient(to right, #fdf2f8, transparent);
          padding: 1rem 1.5rem;
          color: #71717a;
          border-radius: 0 8px 8px 0;
          font-style: italic;
        }
        .light-markdown a {
          color: #db2777;
          text-decoration: none;
          border-bottom: 1px dashed #db2777;
          transition: all 0.2s;
        }
        .light-markdown a:hover {
          color: #be185d;
          border-bottom-style: solid;
        }
        .light-markdown ul, .light-markdown ol {
          padding-left: 1.5rem;
          margin-bottom: 1.5rem;
        }
        .light-markdown li {
          margin-bottom: 0.5rem;
        }
      `}</style>
    </div>
  );
}
