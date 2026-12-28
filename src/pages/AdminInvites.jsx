import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { Form, message, Status } from "../ui";

export default function AdminInvites() {
  const [list, setList] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(() =>
    api(`/admin/manager-invites${status ? `?status=${status}` : ""}`).then(setList).catch((e) => setError(message(e))), [status]);
  useEffect(() => { load(); }, [load]);
  const act = (id, action) => {
    setError("");
    api(`/admin/manager-invites/${id}/${action}`, { method: "POST" }).then(load).catch((e) => setError(message(e)));
  };

  return (
    <section>
      <h2 className="mb-4 text-2xl font-bold">Invite a Sacco manager</h2>
      <Form submit="Send invite"
        fields={[["saccoName", "Sacco name"], ["email", "Manager email", "email"], ["phone", "Manager phone"]]}
        onSubmit={async (v) => { await api("/admin/manager-invites", { method: "POST", body: v }); await load(); }} />
      <label className="mt-8 block font-semibold">
        Show
        <select className="input mt-1" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All invites</option>
          {["PENDING", "ACCEPTED", "REVOKED", "EXPIRED"].map((s) => <option key={s} value={s}>{s.toLowerCase()}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      {list?.length === 0 && <p className="mt-3">No invites to show.</p>}
      <ul className="mt-3 divide-y divide-line">
        {list?.map((i) => (
          <li key={i.id} className="flex flex-wrap gap-3 py-3">
            <span className="grow"><strong>{i.saccoName}</strong><br />{i.email} <Status value={i.status} /></span>
            {["PENDING", "EXPIRED"].includes(i.status) && <button className="underline" onClick={() => act(i.id, "resend")}>Resend</button>}
            {i.status === "PENDING" && <button className="underline" onClick={() => confirm(`Revoke the invite to ${i.email}?`) && act(i.id, "revoke")}>Revoke</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
