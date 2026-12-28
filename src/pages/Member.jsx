import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import Documents, { label } from "../Documents";
import { message, Status } from "../ui";

const fields = [["nationalId", "National ID number"], ["dateOfBirth", "Date of birth", "date"], ["physicalAddress", "Physical address"],
  ["kraPin", "KRA PIN (optional)"], ["occupation", "Occupation (optional)"], ["employer", "Employer (optional)"]];
const kinFields = [["fullName", "Full name"], ["relationship", "Relationship"], ["phone", "Phone"], ["allocationPercent", "Share %", "number"]];
const blank = { fullName: "", relationship: "", phone: "", allocationPercent: "" };

// Turns the API's nested validation details into readable lines.
const lines = (node, at = "") => !node ? [] : [
  ...(node.errors ?? []).map((m) => `${at || "form"}: ${m}`),
  ...Object.entries(node.properties ?? {}).flatMap(([k, v]) => lines(v, `${at} ${k}`.trim())),
  ...(node.items ?? []).flatMap((v, i) => lines(v, `${at} ${i + 1}`)),
];

function Details({ profile, onSaved }) {
  const [kin, setKin] = useState(profile?.nextOfKin ?? [{ ...blank, allocationPercent: 100 }]);
  const [errors, setErrors] = useState([]);
  const [saved, setSaved] = useState(false);
  const total = kin.reduce((sum, k) => sum + Number(k.allocationPercent), 0);
  const set = (i, key, value) => setKin(kin.map((k, n) => (n === i ? { ...k, [key]: value } : k)));

  async function save(e) {
    e.preventDefault();
    setErrors([]); setSaved(false);
    const values = [...new FormData(e.target)].filter(([, v]) => v.trim() !== "");
    const nextOfKin = kin.map(({ fullName, relationship, phone, allocationPercent }) =>
      ({ fullName, relationship, phone, allocationPercent: Number(allocationPercent) }));
    try {
      await api("/members/me/kyc/profile", { method: "PUT", body: { ...Object.fromEntries(values), nextOfKin } });
      setSaved(true);
      await onSaved();
    } catch (err) {
      setErrors(err.code === "VALIDATION_ERROR" ? lines(err.details) : [message(err)]);
    }
  }

  return (
    <form onSubmit={save} onChange={() => setSaved(false)} className="space-y-3">
      {fields.map(([name, text, type = "text"]) => (
        <label key={name} className="block font-semibold">{text}
          <input name={name} type={type} required={!text.includes("optional")} defaultValue={profile?.[name] ?? ""} className="input font-normal" />
        </label>
      ))}
      <label className="block font-semibold">Gender
        <select name="gender" required defaultValue={profile?.gender ?? ""} className="input font-normal">
          <option value="">Choose</option><option value="FEMALE">Female</option><option value="MALE">Male</option>
        </select>
      </label>
      <h3 className="pt-3 text-xl font-bold">Next of kin</h3>
      {kin.map((k, i) => (
        <fieldset key={i} className="grid gap-2 sm:grid-cols-2">
          {kinFields.map(([key, text, type = "text"]) => (
            <input key={key} type={type} required aria-label={`${text} ${i + 1}`} placeholder={text} value={k[key]}
              onChange={(e) => set(i, key, e.target.value)} className="input" />
          ))}
          {kin.length > 1 && <button type="button" className="text-left underline" onClick={() => setKin(kin.filter((_, n) => n !== i))}>Remove</button>}
        </fieldset>
      ))}
      <button type="button" className="underline" onClick={() => setKin([...kin, { ...blank }])}>Add another</button>
      <p className={total === 100 ? "" : "text-red-700"}>Shares total {total}% (must be 100%)</p>
      {errors.map((m) => <p key={m} role="alert" className="text-red-700">{m}</p>)}
      {saved && <p role="status">Details saved.</p>}
      <button className="btn" disabled={total !== 100}>Save details</button>
    </form>
  );
}

export default function Member() {
  const [kyc, setKyc] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api("/members/me/kyc").then(setKyc).catch((e) => setError(message(e))), []);
  useEffect(() => { load(); }, [load]);
  if (!kyc) return <p>{error || "Loading your KYC…"}</p>;

  const { kycStatus, rejectionReason, profile, documents, missing } = kyc;
  const editable = ["PENDING", "REJECTED"].includes(kycStatus);
  const ready = !missing.profile && missing.documentTypes.length === 0;
  const status = (
    <>
      <p className="mb-2">KYC status: <strong><Status value={kycStatus} /></strong></p>
      {rejectionReason && <p role="alert" className="mb-2 text-red-700">Rejected: {rejectionReason}</p>}
    </>
  );

  async function submit() {
    setError("");
    try { await api("/members/me/kyc/submit", { method: "POST" }); } catch (e) { setError(message(e)); }
    await load();
  }
  return (
    <>
      {status}
      {editable ? <Details profile={profile} onSaved={load} /> : profile && (
        <p>ID {profile.nationalId}, {profile.physicalAddress}. Next of kin: {profile.nextOfKin.map((k) => `${k.fullName} (${k.allocationPercent}%)`).join(", ")}</p>
      )}
      <h3 className="mt-6 text-xl font-bold">Documents</h3>
      <Documents path="/members/me/kyc/documents" documents={documents} missing={missing.documentTypes} editable={editable} onChange={load} />
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {editable && <button className="btn mt-3" disabled={!ready} onClick={submit}>Submit for review</button>}
    </>
  );
}
