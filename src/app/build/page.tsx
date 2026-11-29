"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { BuilderLoader, type BuilderSource } from "@/components/builder/BuilderLoader";

function BuildPage() {
  const params = useSearchParams();
  const source = useMemo<BuilderSource>(() => {
    const saved = params.get("saved");
    const from = params.get("from");
    if (saved) return { kind: "saved", id: saved };
    if (from) return { kind: "fork", code: from };
    return {
      kind: "new",
      league: params.get("league") ?? "liga-profesional",
      season: Number(params.get("season") ?? 2026),
      club: params.get("club") ?? "",
    };
  }, [params]);
  return <BuilderLoader source={source} />;
}

export default function Page() {
  return (
    <Suspense>
      <BuildPage />
    </Suspense>
  );
}
