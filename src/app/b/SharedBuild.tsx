"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { BuilderLoader } from "@/components/builder/BuilderLoader";

function Shared() {
  const code = useSearchParams().get("c") ?? "";
  const source = useMemo(() => ({ kind: "shared" as const, code }), [code]);
  return <BuilderLoader source={source} />;
}

export function SharedBuild() {
  return (
    <Suspense>
      <Shared />
    </Suspense>
  );
}
