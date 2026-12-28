import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import Documents from "../Documents";
import { Chips, MemberList, Row } from "../Lists";
import { Status } from "../ui";

export default function Saccos() {
  const [list, setList] = useState(null);
  const [review, setReview] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const load = useCallback(() =>
    api(`/admin/saccos${status && `?status=${status}`}`).then(setList).catch((e) => setError(e.message)), [status]);
  useEffect(() => { load(); }, [load]);

  const run = (fn) => { setError(""); fn().catch((e) => setError(e.message)); };
  const open = (id) => run(async () => setReview(await api(`/admin/sacco/${id}/kyc`)));
  const decide = (action, body) => run(async () => {
    await api(`/admin/sacco/${review.sacco.id}/${action}`, { method: "POST", body });
    setReview(null);
    await load();
  });

  return (
    <section>
      <h2 className="mb-4 text-2xl font-bold">All Saccos</h2>
      <Chips value={status} onChange={(v) => { setStatus(v); setReview(null); setList(null); }}
        options={[["", "All"], ["KYC_SUBMITTED", "To review"], ["VERIFIED", "Verified"], ["SUSPENDED", "Suspended"], ["KYC_REJECTED", "Rejected"], ["PENDING_KYC", "Not submitted"]]} />
      {error && <p role="alert" className="mb-3 text-red-700">{error}</p>}
      {list && <p className="mb-2 text-sm text-gray-500">{list.length} {list.length === 1 ? "Sacco" : "Saccos"}</p>}
      {list?.length === 0 && <p>No Saccos with this status.</p>}
      <ul className="space-y-2">
        {list?.map((s) => (
          <Row key={s.id} title={s.name ?? s.email} subtitle={s.saccoNumber}>
            <Status value={s.status} />
            <button className="underline" onClick={() => open(s.id)}>{s.status === "KYC_SUBMITTED" ? "Review" : "Open"}</button>
          </Row>
        ))}
      </ul>
      {review && (
        <div className="mt-6 rounded-3xl border-2 border-leaf/30 p-4">
          <h3 className="text-xl font-bold">{review.sacco.name}</h3>
          <p>Reg. {review.sacco.registrationNumber}, {review.sacco.physicalAddress}</p>
          <p>{review.sacco.email}, {review.sacco.phone}</p>
          <p>{review.manager.firstName} {review.manager.lastName}, {review.manager.email}</p>
          <div className="my-3">
            <Documents documents={review.documents} missing={[]} editable={false} />
          </div>
          {review.sacco.suspensionReason && <p className="mb-2 text-red-700">Suspended: {review.sacco.suspensionReason}</p>}
          {review.sacco.status === "KYC_SUBMITTED" && <>
            <button className="btn" onClick={() => confirm(`Approve ${review.sacco.name}?`) && decide("verify")}>Approve</button>
            <ReasonForm text="Reject" onSubmit={(reason) => decide("reject", { reason })} />
          </>}
          {review.sacco.status === "VERIFIED" &&
            <ReasonForm text="Suspend" onSubmit={(reason) => decide("suspend", { reason })} />}
          {review.sacco.status === "SUSPENDED" &&
            <button className="btn" onClick={() => decide("reinstate")}>Reinstate</button>}
          <h3 className="mt-6 text-xl font-semibold">Members</h3>
          <MemberList key={review.sacco.id} path={`/admin/sacco/${review.sacco.id}/members`} />
        </div>
      )}
    </section>
  );
}

function ReasonForm({ text, onSubmit }) {
  return (
    <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); onSubmit(e.target.reason.value); }}>
      <input name="reason" required minLength={3} maxLength={1000} placeholder="Reason" aria-label="Reason" className="input" />
      <button className="rounded border border-red-700 px-4 text-red-700">{text}</button>
    </form>
  );
}
