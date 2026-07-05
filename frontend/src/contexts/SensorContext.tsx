import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { io, Socket } from "socket.io-client";
import { SensorData, Device, Alert } from "@/types/sensor";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

interface SensorContextType {
  devices: Device[];
  currentReadings: Map<string, SensorData>;
  alerts: Alert[];
  historicalData: Map<string, SensorData[]>;
  isConnected: boolean;
  acknowledgeAlert: (alertId: string) => void;
  getDeviceReading: (deviceId: string) => SensorData | undefined;
  getDeviceHistory: (deviceId: string) => SensorData[];
}

const SensorContext = createContext<SensorContextType | undefined>(undefined);

function authHeader() {
  const token = localStorage.getItem("auth_token") ?? "";
  return { Authorization: `Bearer ${token}` };
}

export function SensorProvider({ children }: { children: ReactNode }) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [currentReadings, setCurrentReadings] = useState<
    Map<string, SensorData>
  >(new Map());
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [historicalData, setHistoricalData] = useState<
    Map<string, SensorData[]>
  >(new Map());
  const [isConnected, setIsConnected] = useState(false);

  // ── initial fetch ───────────────────────────────────────
  useEffect(() => {
    const h = authHeader();

    fetch(`${API}/api/devices`, { headers: h })
      .then((r) => r.json())
      .then((devs: Device[]) => {
        setDevices(devs);

        // fetch latest reading + history for each device
        devs.forEach((d) => {
          fetch(`${API}/api/devices/${d.id}/reading`, { headers: h })
            .then((r) => (r.ok ? r.json() : null))
            .then((rd: SensorData | null) => {
              if (rd) setCurrentReadings((prev) => new Map(prev).set(d.id, rd));
            });

          fetch(`${API}/api/devices/${d.id}/history?hours=24`, { headers: h })
            .then((r) => r.json())
            .then((hist: SensorData[]) => {
              setHistoricalData((prev) => new Map(prev).set(d.id, hist));
            });
        });
      })
      .catch(console.error);

    fetch(`${API}/api/alerts`, { headers: h })
      .then((r) => r.json())
      .then(setAlerts)
      .catch(console.error);
  }, []);

  // ── Socket.IO real-time updates ─────────────────────────
  useEffect(() => {
    const socket: Socket = io(API, { transports: ["websocket"] });

    socket.on("connection_status", ({ connected }: { connected: boolean }) => {
      setIsConnected(connected);
    });

    socket.on("sensor_update", (reading: SensorData) => {
      const id = reading.deviceId;
      setCurrentReadings((prev) => new Map(prev).set(id, reading));
      setHistoricalData((prev) => {
        const hist = [...(prev.get(id) ?? []), reading].slice(-288);
        return new Map(prev).set(id, hist);
      });
    });

    socket.on("alert", (alert: Alert) => {
      setAlerts((prev) => {
  const exists = prev.some((a) => a.id === alert.id);
  if (exists) return prev;

  return [alert, ...prev].slice(0, 100); // keep only latest 100
});
    });

    socket.on("connect", () => setIsConnected(true));
    socket.on("disconnect", () => setIsConnected(false));

    return () => {
      socket.disconnect();
    };
  }, []);

  // ── acknowledge alert (optimistic + server) ─────────────
  const acknowledgeAlert = useCallback(async (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
    );
    await fetch(`${API}/api/alerts/${alertId}/acknowledge`, {
      method: "POST",
      headers: authHeader(),
    }).catch(console.error);
  }, []);

  const getDeviceReading = useCallback(
    (deviceId: string) => currentReadings.get(deviceId),
    [currentReadings],
  );

  const getDeviceHistory = useCallback(
    (deviceId: string) => historicalData.get(deviceId) ?? [],
    [historicalData],
  );

  return (
    <SensorContext.Provider
      value={{
        devices,
        currentReadings,
        alerts,
        historicalData,
        isConnected,
        acknowledgeAlert,
        getDeviceReading,
        getDeviceHistory,
      }}
    >
      {children}
    </SensorContext.Provider>
  );
}

export function useSensors() {
  const ctx = useContext(SensorContext);
  if (!ctx) throw new Error("useSensors must be used within SensorProvider");
  return ctx;
}
