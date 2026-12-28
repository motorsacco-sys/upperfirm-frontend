import { useEffect, useState } from "react";

export function message(e) {
  const wait = e.details?.retryAfterSeconds;
  if (wait) return `Please wait ${wait} seconds, then try again.`;
  const left = e.details?.attemptsRemaining;
  if (left !== undefined) return `That code is wrong or expired. Attempts left: ${left}.`;
  if (e.code === "INVALID_CREDENTIALS") return "Email or password is incorrect.";
  return e.message;
}

export function Card({ title, children }) {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="panel enter w-full max-w-md shadow-xl shadow-black/5">
        <p className="mb-8 inline-block rounded-2xl bg-paper px-4 py-3 font-semibold">Upperfirms</p>
        <h1 className="mb-2 text-3xl">{title}</h1>
        <p className="mb-6 text-gray-500">Your Sacco and chama money, in one place.</p>
        {children}
      </div>
    </main>
  );
}

// Right keyboard and autofill on phones.
const hints = {
  email: { autoComplete: "email" },
  newPassword: { autoComplete: "new-password" },
  code: { inputMode: "numeric", autoComplete: "one-time-code", maxLength: 6 },
  phone: { inputMode: "tel", autoComplete: "tel", placeholder: "0712 345 678" },
  firstName: { autoComplete: "given-name" },
  lastName: { autoComplete: "family-name" },
};

export function Form({ fields, submit, onSubmit }) {
  const [error, setError] = useState("");
  const [bad, setBad] = useState({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  async function handle(e) {
    e.preventDefault();
    setBusy(true); setError(""); setBad({});
    try { await onSubmit(Object.fromEntries(new FormData(e.target))); }
    catch (err) {
      setBad(err.details?.properties ?? {});
      setError(message(err));
    } finally { setBusy(false); }
  }
  return (
    <form onSubmit={handle} className="space-y-4">
      {fields.map(([name, label, type = "text"]) => (
        <label key={name} className="block font-semibold">
          {label}
          <input name={name} type={type === "password" && show ? "text" : type} required className="input mt-1 font-normal"
            {...hints[name]} />
          {bad[name] && <span className="font-normal text-red-700">{bad[name].errors?.join(", ")}</span>}
        </label>
      ))}
      {fields.some((f) => f[2] === "password") && (
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={() => setShow(!show)} /> Show password</label>
      )}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : submit}</button>
    </form>
  );
}

// The API allows one new code a minute.
export function Resend({ onSend }) {
  const [wait, setWait] = useState(60);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  return (
    <button type="button" className="my-3 mr-4 underline disabled:opacity-50" disabled={wait > 0}
      onClick={() => { setWait(60); onSend(); }}>{wait ? `Resend code in ${wait}s` : "Resend code"}</button>
  );
}

export function Status({ value }) {
  const tone = { VERIFIED: "bg-green-100 text-green-900", ACCEPTED: "bg-green-100 text-green-900",
    REJECTED: "bg-red-100 text-red-900", KYC_REJECTED: "bg-red-100 text-red-900", SUSPENDED: "bg-red-100 text-red-900" };
  return <span className={`rounded px-2 py-0.5 text-sm font-semibold ${tone[value] ?? "bg-amber-100 text-amber-900"}`}>{value.replaceAll("_", " ").toLowerCase()}</span>;
}
