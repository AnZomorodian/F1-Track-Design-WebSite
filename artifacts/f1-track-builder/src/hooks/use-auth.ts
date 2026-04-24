import { useState, useEffect } from "react";
import { getAuthUser, setAuthUser, clearAuthUser } from "../lib/auth";
import type { User } from "@workspace/api-client-react";

export function useAuth() {
  const [user, setUserState] = useState<User | null>(getAuthUser());

  const login = (newUser: User) => {
    setAuthUser(newUser);
    setUserState(newUser);
  };

  const logout = () => {
    clearAuthUser();
    setUserState(null);
  };

  return { user, login, logout };
}