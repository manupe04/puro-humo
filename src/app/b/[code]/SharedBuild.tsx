"use client";
import { useMemo } from "react";
import { BuilderLoader } from "@/components/builder/BuilderLoader";

export function SharedBuild({ code }: { code: string }) {
  const source = useMemo(() => ({ kind: "shared" as const, code }), [code]);
  return <BuilderLoader source={source} />;
}
