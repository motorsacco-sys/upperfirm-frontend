import { useState } from "react";
import { api } from "./api";
import { message } from "./ui";

const names = { NATIONAL_ID_FRONT: "National ID (front)", NATIONAL_ID_BACK: "National ID (back)", PASSPORT_PHOTO: "Passport photo",
  KRA_PIN_CERTIFICATE: "KRA PIN certificate", CERTIFICATE_OF_REGISTRATION: "Certificate of registration", BY_LAWS: "By-laws", SACCO_KRA_PIN: "Sacco KRA PIN" };
export const label = (s) => names[s] ?? s.replaceAll("_", " ").toLowerCase();

export default function Documents({ path, documents, missing, editable, onChange }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const types = [...new Set([...documents.map((d) => d.type), ...missing])].sort();

  async function upload(type, file) {
    if (!file) return;
    setError("");
    if (file.size > 5 * 1024 * 1024) return setError("Files must be 5 MB or smaller.");
    const body = new FormData();
    body.append("type", type);
    body.append("file", file);
    setBusy(true);
    try {
      await api(path, { method: "POST", body });
      await onChange();
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }

  return (
    <>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <p className="my-2 text-sm text-gray-500">PDF, JPEG or PNG, up to 5 MB. A clear phone photo works.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {types.map((type) => {
          const doc = documents.find((d) => d.type === type);
          return (
            <li key={type} className="rounded-2xl border border-line p-4 transition hover:shadow-md hover:shadow-black/5">
              <p className="font-medium">{label(type)}</p>
              <p className={`text-sm ${doc ? "text-green-700" : "text-amber-700"}`}>{doc ? "✓ Uploaded" : "Missing"}</p>
              {doc && <a className="mt-3 inline-block rounded-full bg-paper px-4 py-2 text-sm font-medium hover:bg-line" href={doc.signedUrl} target="_blank" rel="noreferrer">View file</a>}
              {editable && <input type="file" disabled={busy} accept=".pdf,.jpg,.jpeg,.png" aria-label={label(type)}
                className="block w-full" onChange={(e) => upload(type, e.target.files[0])} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}
