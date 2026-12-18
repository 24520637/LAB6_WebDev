import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './auth';

export function useSession() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    if (auth) return onAuthStateChanged(auth, setUser);
  }, []);
  return user;
}
