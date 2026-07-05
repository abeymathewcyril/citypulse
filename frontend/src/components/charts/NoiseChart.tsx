import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { SensorData } from "@/types/sensor";
import { format } from "date-fns";

interface NoiseChartProps {
  data: SensorData[];
  threshold?: number;
  height?: number;
}

export function NoiseChart({
  data,
  threshold = 80,
  height = 300,
}: NoiseChartProps) {
  const chartData = useMemo(() => {
    return data
      .slice(-72)
      .filter(d => d.noiseDb != null)
      .map((d) => ({
        time:  format(new Date(d.timestamp), "HH:mm"),
        noise: d.noiseDb,
        label: d.soundDetected,
      }));
  }, [data]);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart
        data={chartData}
        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
      >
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
          domain={[30, 100]}
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value}`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            boxShadow: "var(--shadow-md)",
          }}
          labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 500 }}
          formatter={(value: number) => [`${value} dB`, "Noise Level"]}
        />
        <ReferenceLine
          y={threshold}
          stroke="hsl(var(--status-critical))"
          strokeDasharray="5 5"
          strokeWidth={2}
          label={{
            value: `Threshold: ${threshold} dB`,
            position: "insideTopRight",
            fill: "hsl(var(--status-critical))",
            fontSize: 11,
          }}
        />
        <Line
          type="monotone"
          dataKey="noise"
          stroke="hsl(var(--chart-1))"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: "hsl(var(--chart-1))" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
