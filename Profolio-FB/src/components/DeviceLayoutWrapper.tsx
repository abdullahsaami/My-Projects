"use client";

import React from "react";
import { useDevice } from "@/context/DeviceContext";

export function DeviceLayoutWrapper({ children }: { children: React.ReactNode }) {
  const { deviceMode, isMobileDevice } = useDevice();

  if (!isMobileDevice && deviceMode === "mobile") {
    return (
      <div className="w-full min-h-screen bg-zinc-950 py-8 px-4 flex flex-col items-center justify-start overflow-x-hidden">
        <div className="text-center mb-3 space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
            📱 Simulated Mobile View (390px Viewport)
          </span>
        </div>
        <div className="w-full max-w-[390px] min-h-[780px] bg-background text-foreground rounded-[40px] border-[8px] border-zinc-800 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden relative transition-all">
          {children}
        </div>
      </div>
    );
  }

  if (!isMobileDevice && deviceMode === "tablet") {
    return (
      <div className="w-full min-h-screen bg-zinc-950 py-8 px-4 flex flex-col items-center justify-start overflow-x-hidden">
        <div className="text-center mb-3 space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
            📱 Simulated Tablet View (768px Viewport)
          </span>
        </div>
        <div className="w-full max-w-[768px] min-h-[850px] bg-background text-foreground rounded-[32px] border-[8px] border-zinc-800 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden relative transition-all">
          {children}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
