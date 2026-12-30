import React from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { Search, Database, DatabaseZap } from 'lucide-react';

export default function Header({ searchQuery, setSearchQuery }) {
  const { isFirebase } = useDatabase();

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md flex items-center justify-between px-8 shrink-0 select-none z-10">
      {/* Search Input */}
      <div className="relative w-80">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar miembro por nombre o tel..."
          className="w-full h-9 pl-9 pr-4 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-colors"
        />
      </div>

      {/* Database connection status badge */}
      <div className="flex items-center gap-4">
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold tracking-wider uppercase ${
          isFirebase 
            ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' 
            : 'bg-amber-500/5 border-amber-500/20 text-amber-400'
        }`}>
          {isFirebase ? (
            <>
              <DatabaseZap className="w-3.5 h-3.5" />
              <span>Nube (Firestore)</span>
            </>
          ) : (
            <>
              <Database className="w-3.5 h-3.5 animate-pulse" />
              <span>Local (Demostración)</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
