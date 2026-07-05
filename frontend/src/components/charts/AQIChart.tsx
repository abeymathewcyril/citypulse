import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { SensorData } from "@/types/sensor";
import { format } from "date-fns";
import { calculateAQI } from "@/lib/aqi";

interface AQIChartProps {
  data: SensorData[];
  height?: number;
}

export function AQIChart({ data, height = 300 }: AQIChartProps) {
  const chartData = useMemo(() => {
    return data.slice(-72).map((d) => ({
      time:       format(new Date(d.timestamp), "HH:mm"),
      pm25:       d.pm25 > 0       ? d.pm25       : null,
      gasVoltage: d.mq135Analog > 0 ? d.mq135Analog : null,
      aqi:        d.pm25 > 0       ? calculateAQI(d.pm25) : null,
    }));
  }, [data]);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart
        data={chartData}
        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
      >
        <defs>
          <linearGradient id="pm25Gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gasGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="hsl(var(--chart-3))" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(var(--chart-3))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="hsl(var(--border))"
          opacity={0.5}
        />
        <XAxis
          dataKey="time"
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            boxShadow: "var(--shadow-md)",
          }}
          labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 500 }}
        />
        <Legend
          wrapperStyle={{ fontSize: 12 }}
          formatter={(value) => (
            <span style={{ color: "hsl(var(--foreground))" }}>{value}</span>
          )}
        />
        <Area
          type="monotone"
          dataKey="pm25"
          name="PM2.5 (µg/m³)"
          stroke="hsl(var(--chart-1))"
          fill="url(#pm25Gradient)"
          strokeWidth={2}
          connectNulls={false}
        />
        <Area
          type="monotone"
          dataKey="gasVoltage"
          name="Gas Sensor (V)"
          stroke="hsl(var(--chart-3))"
          fill="url(#gasGradient)"
          strokeWidth={2}
          connectNulls={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
