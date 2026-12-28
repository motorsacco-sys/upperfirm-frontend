import { useState } from "react";
import { api, setSession } from "../api";
import { useAuth } from "../auth";
import { Form, message } from "../ui";

export default function Account() {
  const { user, update } = useAuth();
  const [note, setNote] = useState("");

  async function save(e) {
    e.preventDefault();
    setNote("");
    // Send only what changed
    const changes = Object.fromEntries([...new FormData(e.target)].filter(([k, v]) => v.trim() !== (user[k] ?? "")));
    if (!Object.keys(changes).length) return setNote("Nothing to change.");
    try {
      const data = await api("/auth/me", { method: "PATCH", body: changes });
      update(data.user ?? data);
      setNote("Profile saved.");
    } catch (err) { setNote(message(err)); }
  }

  return (
    <section className="max-w-sm">
      <h2 className="text-2xl font-bold">My account</h2>
      <p className="mb-3">{user.email}</p>
      <form onSubmit={save} className="space-y-3">
        {[["firstName", "First name"], ["lastName", "Last name"], ["phone", "Phone"]].map(([name, text]) => (
          <label key={name} className="block font-semibold">{text}
            <input name={name} defaultValue={user[name] ?? ""} required={name !== "phone"} className="input font-normal" />
          </label>
        ))}
        <p role="status">{note}</p>
        <button className="btn">Save profile</button>
      </form>
      <h3 className="mt-8 mb-2 text-xl font-bold">Change password</h3>
      <p className="mb-3">You'll be signed out on every device.</p>
      <Form submit="Change password"
        fields={[["currentPassword", "Current password", "password"], ["newPassword", "New password", "password"]]}
        onSubmit={async (v) => { await api("/auth/password/change", { method: "POST", body: v }); setSession(null); }} />
    </section>
  );
}
