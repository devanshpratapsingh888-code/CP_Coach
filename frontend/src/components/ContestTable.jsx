import React, { useState, useMemo } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';

export default function ContestTable({ contestTable }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState({ key: 'timestamp', direction: 'desc' });

  // Sorting logic
  const sortedContests = useMemo(() => {
    let sortableItems = [...contestTable];
    if (sortConfig.key) {
      sortableItems.sort((a, b) => {
        let valA = a[sortConfig.key];
        let valB = b[sortConfig.key];

        // Handle string comparison for names
        if (typeof valA === 'string') {
          return sortConfig.direction === 'asc' 
            ? valA.localeCompare(valB) 
            : valB.localeCompare(valA);
        }

        // Handle number comparison
        return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
      });
    }
    return sortableItems;
  }, [contestTable, sortConfig]);

  // Pagination logic
  const totalPages = Math.ceil(sortedContests.length / itemsPerPage);
  const paginatedContests = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedContests.slice(start, start + itemsPerPage);
  }, [sortedContests, currentPage, itemsPerPage]);

  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  if (!contestTable || contestTable.length === 0) {
    return (
      <div className="glass-panel p-6 text-center">
        <p className="text-slate-400 light-theme:text-slate-500">No contest participation table to display.</p>
      </div>
    );
  }

  return (
    <div className="glass-panel">
      <h3 className="text-lg font-bold mb-4 text-slate-100 light-theme:text-slate-800 flex items-center gap-2">
        🏆 Contest Performance
      </h3>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 light-theme:border-slate-200 text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <th className="py-3 px-4 font-semibold text-slate-400">
                <button 
                  onClick={() => requestSort('contestName')} 
                  className="flex items-center gap-1 hover:text-slate-200 focus:outline-none"
                >
                  Contest Name <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3 px-4 font-semibold text-slate-400 text-center">
                <button 
                  onClick={() => requestSort('rank')} 
                  className="flex items-center gap-1 mx-auto hover:text-slate-200 focus:outline-none"
                >
                  Rank <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3 px-4 font-semibold text-slate-400 text-center">
                <button 
                  onClick={() => requestSort('delta')} 
                  className="flex items-center gap-1 mx-auto hover:text-slate-200 focus:outline-none"
                >
                  Change <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3 px-4 font-semibold text-slate-400 text-center">
                <button 
                  onClick={() => requestSort('newRating')} 
                  className="flex items-center gap-1 mx-auto hover:text-slate-200 focus:outline-none"
                >
                  Rating <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3 px-4 font-semibold text-slate-400 text-right">
                <button 
                  onClick={() => requestSort('timestamp')} 
                  className="flex items-center gap-1 ml-auto hover:text-slate-200 focus:outline-none"
                >
                  Date <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50 light-theme:divide-slate-100 text-sm">
            {paginatedContests.map((contest, index) => {
              const isPositive = contest.delta >= 0;
              return (
                <tr 
                  key={index} 
                  className="hover:bg-slate-850/40 light-theme:hover:bg-slate-50 transition-colors"
                >
                  <td className="py-3 px-4 font-medium text-slate-200 light-theme:text-slate-800 max-w-xs md:max-w-md truncate">
                    {contest.contestName}
                  </td>
                  <td className="py-3 px-4 text-center font-semibold text-slate-300 light-theme:text-slate-655">
                    {contest.rank}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center justify-center font-bold px-2 py-0.5 rounded text-xs ${
                      isPositive 
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                        : 'bg-red-500/10 text-red-500 border border-red-500/20'
                    }`}>
                      {isPositive ? `+${contest.delta}` : contest.delta}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center font-extrabold text-slate-100 light-theme:text-slate-800">
                    {contest.newRating}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-400 light-theme:text-slate-500 text-xs">
                    {contest.date}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-800 light-theme:border-slate-200 pt-4 mt-4">
          <div className="text-xs text-slate-450 light-theme:text-slate-550">
            Showing <span className="font-semibold text-slate-300 light-theme:text-slate-700">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
            <span className="font-semibold text-slate-300 light-theme:text-slate-700">
              {Math.min(currentPage * itemsPerPage, sortedContests.length)}
            </span>{' '}
            of <span className="font-semibold text-slate-300 light-theme:text-slate-700">{sortedContests.length}</span> contests
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-800 light-theme:border-slate-200 text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-slate-350 light-theme:text-slate-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-800 light-theme:border-slate-200 text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
