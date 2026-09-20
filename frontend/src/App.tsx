import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/auth";
import { getToken, setRole } from "@/api";
import AppLayout from "@/layouts/AppLayout";
import FamilyPage from "@/pages/FamilyPage";
import TasksPage from "@/pages/TasksPage";
import ExBucksPage from "@/pages/ExBucksPage";
import ShopPage from "@/pages/ShopPage";
import ProfilePage from "@/pages/ProfilePage";
import DashboardPage from "@/pages/DashboardPage";
import SettingsPage from "@/pages/SettingsPage";
import AdminSettingsPage from "@/pages/AdminSettingsPage";
import LeaderboardPage from "@/pages/LeaderboardPage";
import SizePassPage from "@/pages/SizePassPage";
import AvatarItemsPage from "@/pages/AvatarItemsPage";
import TodoPage from "@/pages/TodoPage";
import AuthModal from "@/components/AuthModal";
import { RoleChoiceDialog } from "@/components/RoleChoiceDialog";

const queryClient = new QueryClient();

function AppRoutes() {
  const { user, isAuthenticated, handleLogin } = useAuth();
  const [roleChoiceOpen, setRoleChoiceOpen] = useState(false);
  const [isSavingRole, setIsSavingRole] = useState(false);

  // Google login comes back from the backend with the app JWT in the URL
  // fragment (#token=...); adopt it, then scrub it from the address bar.
  // A brand-new account also carries choose_role=1 — ask parent vs child once.
  useEffect(() => {
    const match = window.location.hash.match(/token=([^&]+)/);
    if (match) {
      const shouldChooseRole = window.location.hash.includes("choose_role=1");
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
      handleLogin(decodeURIComponent(match[1]))
        .then(() => {
          if (shouldChooseRole) setRoleChoiceOpen(true);
        })
        .catch(() => {});
    }
  }, [handleLogin]);

  async function chooseRole(role: "parent" | "child") {
    setIsSavingRole(true);
    try {
      await setRole(role);
      setRoleChoiceOpen(false);
      const token = getToken();
      if (token) await handleLogin(token); // refetch the user with the new role
    } catch {
      // keep the dialog open so the choice isn't silently lost
    } finally {
      setIsSavingRole(false);
    }
  }

  if (!isAuthenticated || !user) {
    return <AuthModal />;
  }

  return (
    <>
      <AppLayout user={user}>
        <Routes>
        <Route path="/dashboard" element={<DashboardPage user={user} />} />
        <Route path="/tasks" element={<TasksPage user={user} />} />
        <Route path="/todo" element={<TodoPage />} />
        <Route path="/family" element={<FamilyPage user={user} />} />
        <Route path="/exbucks" element={<ExBucksPage user={user} />} />
        <Route path="/shop" element={<ShopPage user={user} />} />
        <Route path="/profile" element={<ProfilePage user={user} />} />
        <Route path="/profile/:childId" element={<ProfilePage user={user} />} />
        <Route path="/admin-settings" element={<AdminSettingsPage user={user} />} />
        <Route path="/avatar-items" element={<AvatarItemsPage user={user} />} />
        <Route path="/leaderboard" element={<LeaderboardPage user={user} />} />
        <Route path="/sizepass" element={<SizePassPage user={user} />} />
        <Route path="/settings" element={<SettingsPage user={user} />} />
        <Route
          path="*"
          element={
            <Navigate
              to={user.role === "child" ? "/tasks" : "/dashboard"}
              replace
            />
          }
        />
        </Routes>
      </AppLayout>
      <RoleChoiceDialog
        open={roleChoiceOpen}
        isSaving={isSavingRole}
        onChoose={chooseRole}
      />
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
