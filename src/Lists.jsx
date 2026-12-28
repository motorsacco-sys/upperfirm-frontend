import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { message, Status } from "./ui";

export function Row({ title, subtitle, children }) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3 transition hover:border-leaf/40 hover:shadow-md hover:shadow-black/5">
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-leaf/10 font-semibold text-leaf">{title?.[0]?.toUpperCase()}</span>
      <div className="min-w-0 grow">
        <p className="truncate font-medium">{title}</p>
        <p className="truncate text-sm text-gray-500">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </li>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <div className="my-4 flex flex-wrap gap-2">
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
          className={`rounded-full px-4 py-2 text-sm font-medium ${v === value ? "bg-ink text-white" : "bg-paper hover:bg-line"}`}>{text}</button>
      ))}
    </div>
  );
}

const filters = [["", "All"], ["SUBMITTED", "To review"], ["VERIFIED", "Verified"], ["PENDING", "Pending"], ["REJECTED", "Rejected"]];

export function MemberList({ path, onReview, version }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() =>
    api(`${path}?page=${page}&pageSize=20${status && `&kycStatus=${status}`}`)
      .then((d) => { setData(d); setError(""); }).catch((e) => { setData(null); setError(message(e)); }),
    [path, page, status]);
  useEffect(() => { load(); }, [load, version]);
  return (
    <>
      <Chips options={filters} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {data && <p className="mb-2 text-sm text-gray-500">{data.total} {data.total === 1 ? "member" : "members"}</p>}
      <ul className="space-y-2">
        {data?.items.map((m) => (
          <Row key={m.id} title={`${m.firstName} ${m.lastName}`} subtitle={`${m.phone ?? "No phone"} · ${m.email}`}>
            <Status value={m.kycStatus} />
            {onReview && m.kycStatus === "SUBMITTED" && <button className="underline" onClick={() => onReview(m.id)}>Review</button>}
          </Row>
        ))}
      </ul>
      {data?.total > 20 && (
        <div className="mt-3 flex gap-2">
          <button className="underline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <button className="underline" disabled={page * 20 >= data.total} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </>
  );
}
