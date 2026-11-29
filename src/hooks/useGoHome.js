// useGoHome.js — go back to the Home screen safely.
// router.back() fails if there is no previous screen (e.g. the app was opened
// straight on /game from a link or after a web refresh), so fall back to replace.
import { useCallback } from 'react';
import { useRouter } from 'expo-router';

export function useGoHome() {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);
}
