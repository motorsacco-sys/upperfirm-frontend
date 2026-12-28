import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth";
import Layout, { Only } from "./Layout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Forgot from "./pages/Forgot";
import Saccos from "./pages/Saccos";
import AdminInvites from "./pages/AdminInvites";
import Manager from "./pages/Manager";
import Member from "./pages/Member";
import Account from "./pages/Account";
import Dashboard from "./pages/Dashboard";
import "./index.css";

const admin = (page) => <Only role="SUPER_ADMIN">{page}</Only>;
const sacco = (view) => <Only role="SACCO_MANAGER"><Manager key={view} view={view} /></Only>;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<Forgot />} />
          <Route path="/invite" element={<Signup key="member" type="member" />} />
          <Route path="/manager-invite" element={<Signup key="manager" type="manager" />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/account" element={<Account />} />
            <Route path="/admin/saccos" element={admin(<Saccos />)} />
            <Route path="/admin/invites" element={admin(<AdminInvites />)} />
            <Route path="/member/kyc" element={<Only role="MEMBER"><Member key="kyc" view="kyc" /></Only>} />
            <Route path="/sacco/kyc" element={sacco("kyc")} />
            <Route path="/sacco/invites" element={sacco("invites")} />
            <Route path="/sacco/members" element={sacco("members")} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
