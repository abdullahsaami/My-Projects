"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type DeviceMode = "desktop" | "tablet" | "mobile";

interface DeviceContextType {
  deviceMode: DeviceMode;
  setDeviceMode: (mode: DeviceMode) => void;
  isMobileDevice: boolean;
}

const DeviceContext = createContext<DeviceContextType>({
  deviceMode: "desktop",
  setDeviceMode: () => {},
  isMobileDevice: false,
});

export const DeviceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deviceMode, setDeviceModeState] = useState<DeviceMode>("desktop");
  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(false);

  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 768;
      setIsMobileDevice(isMobile);
      if (isMobile) {
        setDeviceModeState("mobile");
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const setDeviceMode = (mode: DeviceMode) => {
    // Mobile users are locked to mobile view mode and cannot switch
    if (isMobileDevice) {
      setDeviceModeState("mobile");
      return;
    }
    setDeviceModeState(mode);
  };

  return (
    <DeviceContext.Provider value={{ deviceMode, setDeviceMode, isMobileDevice }}>
      {children}
    </DeviceContext.Provider>
  );
};

export const useDevice = () => useContext(DeviceContext);
