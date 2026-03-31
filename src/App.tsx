import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  ShieldAlert, 
  Calendar, 
  Plus, 
  Trash2, 
  Download, 
  ExternalLink,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO, isAfter, startOfDay } from 'date-fns';
import { cn } from '@/src/lib/utils';
import { Article, SearchResult } from './types';

const DEFAULT_KEYWORDS = ["Money Laundering", "Terrorism Finance", "Al-Shabaab", "EACC Kenya", "Sanctions", "Fraud"];

export default function App() {
  const [keywords, setKeywords] = useState<string[]>(DEFAULT_KEYWORDS);
  const [newKeyword, setNewKeyword] = useState("");
  const [startDate, setStartDate] = useState(format(new Date(2024, 0, 1), 'yyyy-MM-dd'));
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const addKeyword = () => {
    if (newKeyword && !keywords.includes(newKeyword)) {
      setKeywords([...keywords, newKeyword]);
      setNewKeyword("");
    }
  };

  const removeKeyword = (word: string) => {
    setKeywords(keywords.filter(k => k !== word));
  };

  const clearKeywords = () => {
    setKeywords([]);
  };

  const startScan = async () => {
    if (keywords.length === 0) {
      setError("Please add at least one keyword to scan.");
      return;
    }

    setIsScanning(true);
    setResults([]);
    setError(null);
    setProgress(0);

    const allResults: SearchResult[] = [];
    const dateLimit = startOfDay(parseISO(startDate));

    for (let i = 0; i < keywords.length; i++) {
      const word = keywords[i];
      setStatusText(`Scanning for: ${word}...`);
      setProgress(Math.round(((i + 1) / keywords.length) * 100));

      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(word)}`);
        if (!response.ok) throw new Error(`Failed to fetch results for ${word}`);
        
        const data: Article[] = await response.json();
        
        const filtered = data
          .filter(item => {
            const pubDate = new Date(item.pubDate);
            return isAfter(pubDate, dateLimit);
          })
          .map(item => ({
            ...item,
            id: Math.random().toString(36).substring(7),
            riskCategory: word
          }));

        allResults.push(...filtered);
      } catch (err) {
        console.error(err);
      }
    }

    // Remove duplicates by title
    const uniqueResults = Array.from(new Map(allResults.map(item => [item.title, item])).values());
    
    // Sort by date descending
    uniqueResults.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());

    setResults(uniqueResults);
    setIsScanning(false);
    setStatusText("");
  };

  const downloadCSV = () => {
    const headers = ["Date", "Risk Category", "Headline", "Source", "Link"];
    const rows = results.map(r => [
      format(new Date(r.pubDate), 'yyyy-MM-dd'),
      r.riskCategory,
      `"${r.title.replace(/"/g, '""')}"`,
      r.source,
      r.link
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Kenya_AML_Report_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col sticky top-0 h-screen">
        <div className="p-6 border-bottom border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-600 rounded-lg">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">
              Kenya AML <br /> Monitor
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
            Adverse Media Scanner
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Date Filter */}
          <section>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3">
              <Calendar className="w-4 h-4" />
              Date Range
            </label>
            <div className="space-y-1">
              <p className="text-xs text-slate-500 mb-1">Filter articles from:</p>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </section>

          {/* Keywords */}
          <section>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3">
              <Search className="w-4 h-4" />
              Search Keywords
            </label>
            
            <div className="flex gap-2 mb-4">
              <input 
                type="text" 
                placeholder="Add risk term..."
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addKeyword()}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
              <button 
                onClick={addKeyword}
                className="p-2 bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Watchlist</span>
                <button 
                  onClick={clearKeywords}
                  className="text-xs text-red-500 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {keywords.map((word) => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={word}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-full text-xs font-medium"
                  >
                    {word}
                    <button onClick={() => removeKeyword(word)} className="hover:text-blue-900">
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50/50">
          <button 
            onClick={startScan}
            disabled={isScanning}
            className={cn(
              "w-full py-3 px-4 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm",
              isScanning 
                ? "bg-slate-200 text-slate-500 cursor-not-allowed" 
                : "bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.98]"
            )}
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                SCANNING...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                START SCANNING
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Adverse Media Dashboard</h2>
            <p className="text-sm text-slate-500">Monitoring Kenyan media for AML / TF / PF risks</p>
          </div>
          
          {results.length > 0 && (
            <button 
              onClick={downloadCSV}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-md text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          )}
        </header>

        <div className="flex-1 p-8 overflow-y-auto">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          {/* Progress Bar */}
          <AnimatePresence>
            {isScanning && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-8"
              >
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm font-bold text-blue-600">{statusText}</span>
                  <span className="text-xs font-mono text-slate-400">{progress}%</span>
                </div>
                <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-blue-600"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Metrics */}
          {results.length > 0 && !isScanning && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Flags Found</p>
                <p className="text-4xl font-light text-slate-900">{results.length}</p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Date Range</p>
                <p className="text-lg font-medium text-slate-700">
                  {format(parseISO(startDate), 'MMM d, yyyy')} — Today
                </p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Status</p>
                <div className="flex items-center gap-2 text-green-600 font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                  Scan Complete
                </div>
              </div>
            </div>
          )}

          {/* Results Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-[120px_1fr_150px_100px] px-6 py-4 bg-slate-50 border-b border-slate-200">
              <span className="col-header">Date</span>
              <span className="col-header">Headline & Risk Category</span>
              <span className="col-header">Source</span>
              <span className="col-header text-right">Action</span>
            </div>

            <div className="divide-y divide-slate-100">
              {results.length === 0 ? (
                <div className="py-20 text-center">
                  {!isScanning ? (
                    <div className="max-w-xs mx-auto">
                      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Search className="w-8 h-8 text-slate-300" />
                      </div>
                      <h3 className="text-slate-900 font-bold mb-1">No results to display</h3>
                      <p className="text-sm text-slate-500">Configure your keywords and click "Start Scanning" to begin.</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
                      <p className="text-slate-500 font-medium">Aggregating media data...</p>
                    </div>
                  )}
                </div>
              ) : (
                results.map((article) => (
                  <div key={article.id} className="grid grid-cols-[120px_1fr_150px_100px] px-6 py-4 items-center hover:bg-slate-50 transition-colors">
                    <span className="data-value text-slate-500">
                      {format(new Date(article.pubDate), 'yyyy-MM-dd')}
                    </span>
                    <div className="pr-8">
                      <p className="text-sm font-bold text-slate-900 mb-1 line-clamp-2">
                        {article.title}
                      </p>
                      <span className="inline-block px-2 py-0.5 bg-red-50 text-red-600 rounded text-[10px] font-bold uppercase tracking-wider border border-red-100">
                        {article.riskCategory}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-600 truncate">
                      {article.source}
                    </span>
                    <div className="text-right">
                      <a 
                        href={article.link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 text-xs font-bold"
                      >
                        VIEW <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <footer className="p-6 border-t border-slate-200 bg-white text-center">
          <p className="text-xs text-slate-400 font-medium">
            Compliance Tool | Focused on Kenyan Jurisdictional Risk (Nation, Standard, Star, Citizen, etc.)
          </p>
        </footer>
      </main>
    </div>
  );
}
