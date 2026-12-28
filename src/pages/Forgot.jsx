import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Card, Form } from "../ui";

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  return (
    <Card title="Reset password">
      {done ? <p>Password changed.</p> : !email ? (
        <Form key="a" submit="Send code" fields={[["email", "Email", "email"]]}
          onSubmit={async (v) => { await api("/auth/password/forgot", { method: "POST", body: v }); setEmail(v.email); }} />
      ) : (
        <Form key="b" submit="Change password" fields={[["code", "Emailed code"], ["newPassword", "New password", "password"]]}
          onSubmit={async (v) => { await api("/auth/password/reset", { method: "POST", body: { email, ...v } }); setDone(true); }} />
      )}
      <Link className="mt-4 inline-block underline" to="/login">Back to sign in</Link>
    </Card>
  );
}
