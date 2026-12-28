import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Card, Form, message, Resend } from "../ui";

export default function Login() {
  const [email, setEmail] = useState("");
  const [creds, setCreds] = useState(null);
  const [note, setNote] = useState("");
  const { login } = useAuth();
  const go = useNavigate();
  if (!email)
    return (
      <Card title="Welcome back">
        <Form key="password" submit="Send code"
          fields={[["email", "Email", "email"], ["password", "Password", "password"]]}
          onSubmit={async (v) => { await api("/auth/login", { method: "POST", body: v }); setCreds(v); setEmail(v.email); }} />
        <Link className="mt-4 inline-block underline" to="/forgot-password">Forgot password?</Link>
      </Card>
    );
  return (
    <Card title="Check your email">
      <Form key="code" submit="Sign in" fields={[["code", "6-digit code"]]}
        onSubmit={async ({ code }) => {
          login(await api("/auth/login/verify", { method: "POST", body: { email, code } }));
          go("/");
        }} />
      <Resend onSend={() => api("/auth/login", { method: "POST", body: creds })
        .then(() => setNote("New code sent.")).catch((e) => setNote(message(e)))} />
      <p role="status">{note}</p>
      <button className="underline" onClick={() => setEmail("")}>Start again</button>
    </Card>
  );
}
