interface SearchBoxProps {
  query: string;
  onQueryChange: (v: string) => void;
  onSearch: () => void;
  notFound: boolean;
}

export function SearchBox({ query, onQueryChange, onSearch, notFound }: SearchBoxProps) {
  return (
    <div className="border-b border-slate-800 p-3">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Search
      </h3>
      <div className="flex gap-1.5">
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSearch()}
          placeholder="Node ID / Edge ID / lat,lng"
          className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200 placeholder:text-slate-500"
        />
        <button
          type="button"
          onClick={onSearch}
          className="rounded bg-sky-600 px-2.5 py-1.5 text-xs text-white hover:bg-sky-500"
        >
          Go
        </button>
      </div>
      {notFound && <p className="mt-1 text-[11px] text-red-400">Tidak ditemukan.</p>}
    </div>
  );
}
