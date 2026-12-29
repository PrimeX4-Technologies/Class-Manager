"use client";

import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toaster } from "@/components/ui/Toaster";
import { toast } from "@/lib/toast";

/** What a mutation can say about its notification. Without it, a general one is shown. */
declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      success?:
        | string
        | false
        | ((data: unknown, vars: unknown) => string | null);
      error?: false;
    };
  }
}

/** One place that notifies after every save, add, delete and other change. */
const mutationCache = () =>
  new MutationCache({
    onSuccess: (data, vars, _context, mutation) => {
      const m = mutation.meta?.success;
      if (m === false) return;
      const text = typeof m === "function" ? m(data, vars) : (m ?? "Done.");
      if (text) toast(text);
    },
    onError: (_error, _vars, _context, mutation) => {
      if (mutation.meta?.error !== false)
        toast("The action could not be completed.", "danger");
    },
  });

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        mutationCache: mutationCache(),
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      {children}
      <ConfirmDialog />
      <Toaster />
    </QueryClientProvider>
  );
}
