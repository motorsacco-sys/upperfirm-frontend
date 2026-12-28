import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Documents, { label } from "../Documents";
import { MemberList, Row } from "../Lists";
import { Form, message, Status } from "../ui";

const post = (path, body) => api(path, { method: "POST", body });

function useLoad(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api(path).then(setData).catch((e) => setError(message(e))), [path]);
  useEffect(() => { load(); }, [load]);
  const run = async (fn) => {
    setError("");
    try { await fn(); } catch (e) { setError(message(e)); }
    await load();
  };
  return { data, error, run, load };
}
const Alert = ({ text }) => text ? <p role="alert" className="my-2 text-red-700">{text}</p> : null;

function Docs({ docs }) {
  return docs.map((d) => <a key={d.id} className="block underline" href={d.signedUrl} target="_blank" rel="noreferrer">{label(d.type)}</a>);
}

function Kyc({ kyc }) {
  const { sacco, documents, missingDocumentTypes } = kyc.data;
  const editable = ["PENDING_KYC", "KYC_REJECTED"].includes(sacco.status);
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="text-2xl font-semibold">{sacco.name}</h2><p className="text-gray-500">{sacco.saccoNumber}</p></div>
        <Status value={sacco.status} />
      </div>
      <Alert text={sacco.kycRejectionReason} />
      {editable ? (
        <div className="my-4">
          <p className="mb-2">{sacco.registrationNumber ? `Saved: ${sacco.registrationNumber}, ${sacco.physicalAddress}` : "Save your Sacco details first."}</p>
          <Form submit="Save details"
            fields={[["registrationNumber", "Registration number"], ["physicalAddress", "Physical address"], ["email", "Official email", "email"], ["phone", "Official phone"]]}
            onSubmit={async (v) => { await api("/sacco/kyc/profile", { method: "PUT", body: v }); await kyc.load(); }} />
        </div>
      ) : (
        <dl className="my-4 grid gap-3 rounded-2xl bg-paper p-4 sm:grid-cols-2">
          {[["Registration number", sacco.registrationNumber], ["Address", sacco.physicalAddress], ["Email", sacco.email], ["Phone", sacco.phone]].map(([k, v]) => (
            <div key={k}><dt className="text-sm text-gray-500">{k}</dt><dd className="break-words font-medium">{v}</dd></div>
          ))}
        </dl>
      )}
      <Documents path="/sacco/kyc/documents" documents={documents} missing={missingDocumentTypes} editable={editable} onChange={kyc.load} />
      {editable && <button className="btn mt-3" disabled={missingDocumentTypes.length > 0 || !sacco.registrationNumber}
        onClick={() => kyc.run(() => post("/sacco/kyc/submit"))}>Submit for review</button>}
    </>
  );
}

function Invites() {
  const [page, setPage] = useState(1);
  const list = useLoad(`/sacco/invites?page=${page}&pageSize=20`);
  return (
    <>
      <Form submit="Send invite" fields={[["email", "Email", "email"], ["phone", "Phone"]]}
        onSubmit={async (v) => { await post("/auth/sacco/invite", v); await list.load(); }} />
      <Alert text={list.error} />
      <ul className="mt-4 space-y-2">
        {list.data?.items.map((i) => (
          <Row key={i.id} title={i.email} subtitle={i.phone}>
            {i.status && <Status value={i.status} />}
            <button className="underline" onClick={() => list.run(() => post(`/sacco/invites/${i.id}/resend`))}>Resend</button>
            <button className="underline" onClick={() => confirm(`Revoke the invite to ${i.email}?`) && list.run(() => post(`/sacco/invites/${i.id}/revoke`))}>Revoke</button>
          </Row>
        ))}
      </ul>
      <button className="mt-3 mr-2 underline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <button className="underline" disabled={!list.data || page * 20 >= list.data.total} onClick={() => setPage(page + 1)}>Next</button>
    </>
  );
}

function Members() {
  const [review, setReview] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const run = async (fn) => {
    setError("");
    try { await fn(); } catch (e) { setError(message(e)); }
    setVersion((v) => v + 1);
  };
  const decide = (action, body) => run(async () => {
    await post(`/sacco/members/${review.member.id}/kyc/${action}`, body);
    setReview(null);
  });
  const p = review?.profile;
  return (
    <>
      <h2 className="text-2xl font-semibold">Members</h2>
      <Alert text={error} />
      <MemberList path="/sacco/members" version={version}
        onReview={(id) => run(async () => setReview(await api(`/sacco/members/${id}/kyc`)))} />
      {review && (
        <div className="mt-4 rounded border border-line bg-white p-4">
          <h3 className="text-xl font-bold">{review.member.firstName} {review.member.lastName}</h3>
          {p && <>
            <p>ID {p.nationalId}, born {p.dateOfBirth}, {label(p.gender)}</p>
            <p>{p.physicalAddress}. KRA PIN: {p.kraPin ?? "none"}. Work: {p.occupation ?? "not given"}, {p.employer ?? "no employer"}</p>
            {p.nextOfKin?.map((k) => <p key={k.id}>Next of kin: {k.fullName}, {k.relationship}, {k.phone}, {k.allocationPercent}%</p>)}
          </>}
          <Docs docs={review.documents} />
          <button className="btn my-3" onClick={() => confirm("Approve this member?") && decide("approve")}>Approve</button>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); decide("reject", { reason: e.target.reason.value }); }}>
            <input name="reason" required minLength={3} placeholder="Reason for rejecting" className="input" />
            <button className="rounded border border-red-700 px-4 text-red-700">Reject</button>
          </form>
        </div>
      )}
    </>
  );
}

export default function Manager({ view }) {
  const kyc = useLoad("/sacco/kyc");
  if (!kyc.data) return <p>{kyc.error || "Loading your Sacco…"}</p>;
  const { sacco } = kyc.data;
  if (view === "kyc") return (<><Alert text={kyc.error} /><Kyc kyc={kyc} /></>);
  if (sacco.status !== "VERIFIED")
    return <p>This opens once your Sacco is verified. <Link className="underline" to="/sacco/kyc">Check your KYC</Link></p>;
  return view === "invites" ? <Invites /> : <Members />;
}
