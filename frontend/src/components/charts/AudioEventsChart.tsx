import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { SensorData, AudioLabel } from "@/types/sensor";
import { getAudioLabelDisplay } from "@/lib/aqi";

interface AudioEventsChartProps {
  data: SensorData[];
  height?: number;
}

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--noise-siren))",
  "hsl(var(--noise-ambient))",
];

export function AudioEventsChart({
  data,
  height = 250,
}: AudioEventsChartProps) {
  const chartData = useMemo(() => {
    const counts: Record<string, number> = {};

    data.forEach((d) => {
      if (!d.soundDetected) return;
      counts[d.soundDetected] = (counts[d.soundDetected] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([label, count]) => ({
        label,
        name: getAudioLabelDisplay(label).name,
        icon: getAudioLabelDisplay(label).icon,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [data]);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="hsl(var(--border))"
          opacity={0.5}
          horizontal={false}
        />
        <XAxis
          type="number"
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          width={100}
          tickFormatter={(value, index) => `${chartData[index]?.icon} ${value}`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            boxShadow: "var(--shadow-md)",
          }}
          labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 500 }}
          formatter={(value: number) => [`${value} events`, "Count"]}
        />
        <Bar dataKey="count" radius={[0, 4, 4, 0]}>
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
