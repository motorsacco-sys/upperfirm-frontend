import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { Card, Form, Resend } from "../ui";

export default function Signup({ type }) {
  const [params] = useSearchParams();
  const token = params.get("token");
  const manager = type === "manager";
  const [invite, setInvite] = useState(null);
  const [step, setStep] = useState("check");
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/auth/${manager ? "manager-invite" : "invite"}/verify?token=${encodeURIComponent(token)}`)
      .then((d) => { setInvite(d); setStep("start"); })
      .catch((e) => setError(e.message));
  }, [token, manager]);

  async function sendCode() {
    try {
      await api(`/auth/${manager ? "manager-invite" : "invite"}/send-otp`, { method: "POST", body: { token } });
      setError(""); setStep("form");
    } catch (e) { setError(e.message); }
  }

  return (
    <Card title={manager ? "Set up your Sacco" : "Join your Sacco"}>
      {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
      {step === "start" && (<>
        <p className="mb-4">Join {invite.saccoName ?? invite.sacco?.name} as {invite.email}, {invite.phone}.
          {invite.expiresAt && ` Expires ${new Date(invite.expiresAt).toLocaleString()}.`}</p>
        <button className="btn" onClick={sendCode}>Email me a code</button>
      </>)}
      {step === "form" && (
        <Form submit="Create account"
          fields={[["code", "Emailed code"], ["firstName", "First name"], ["lastName", "Last name"], ["password", "Password", "password"]]}
          onSubmit={async (v) => {
            await api(`/auth/${type}/signup`, { method: "POST", body: { token, ...v } });
            setStep("done");
          }} />
      )}
      {step === "form" && <Resend onSend={sendCode} />}
      {step === "done" && <p>Account created. <Link className="underline" to="/login">Sign in</Link></p>}
    </Card>
  );
}
