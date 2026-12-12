import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, X } from "lucide-react";
import { profileApi } from "@/services/api";
import UserAvatar from "@/components/shared/UserAvatar";

function normalizeSearchInput(raw: string): string {
  return raw.trim().replace(/^@+/, "").trim();
}

export default function MemberSearchCard() {
  const [input, setInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(normalizeSearchInput(input));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [input]);

  const shouldSearch = debouncedQuery.length >= 2;

  const searchQuery = useQuery({
    queryKey: ["user-search", debouncedQuery],
    queryFn: () => profileApi.searchUsers(debouncedQuery, 8),
    enabled: shouldSearch,
    staleTime: 30_000,
  });

  const results = searchQuery.data ?? [];
  const rawCleaned = normalizeSearchInput(input);

  return (
    <section className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-navy-900">Find Members</h2>
      <p className="mt-0.5 text-xs text-slate-600">
        Look up collectors and reviewers across GrooveLog.
      </p>

      <div className="relative mt-3">
        <Search
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search members (@username or name)..."
          aria-label="Search members"
          className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-9 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        {input && (
          <button
            type="button"
            onClick={() => {
              setInput("");
              setDebouncedQuery("");
            }}
            aria-label="Clear member search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {rawCleaned.length === 1 && (
        <p className="mt-2.5 text-xs text-slate-500">
          Type at least 2 characters to search.
        </p>
      )}

      {shouldSearch && (
        <div className="mt-3">
          {searchQuery.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-500">
              <Loader2 size={14} className="animate-spin" />
              <span>Searching members...</span>
            </div>
          ) : searchQuery.isError ? (
            <p className="py-3 text-center text-xs text-red-600">
              Failed to search members. Please try again.
            </p>
          ) : results.length === 0 ? (
            <p className="rounded-lg bg-slate-50 py-3.5 text-center text-xs font-medium text-slate-600">
              No members found.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {results.map((member) => (
                <li key={member.id}>
                  <Link
                    to={`/users/${member.username}`}
                    className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-slate-50"
                  >
                    <UserAvatar
                      username={member.username}
                      displayName={member.displayName}
                      avatarUrl={member.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-navy-900">
                        {member.displayName?.trim() || member.username}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        @{member.username} · {member.reviewCount}{" "}
                        {member.reviewCount === 1 ? "review" : "reviews"}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
