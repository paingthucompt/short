import { useEffect, useState } from "react";
import { api, TopLink, DailyClick } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, TrendingUp, MousePointerClick, Link2 } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface AnalyticsData {
  totalClicks: number;
  clicks24h: number;
  topLinks: TopLink[];
  dailyClicks: DailyClick[];
}

interface AnalyticsSectionProps {
  isAdmin?: boolean;
}

export const AnalyticsSection = ({ isAdmin = false }: AnalyticsSectionProps) => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      // Fetch analytics summary
      const { data: summary, error: summaryError } = await api.getAnalyticsSummary();
      if (summaryError) throw summaryError;

      // Fetch top links
      const { data: topLinks, error: topLinksError } = await api.getTopLinks(10);
      if (topLinksError) throw topLinksError;

      // Fetch daily clicks
      const { data: daily, error: dailyError } = await api.getDailyAnalytics(7);
      if (dailyError) throw dailyError;

      // Format daily clicks for chart
      const formattedDaily = (daily || []).map(d => ({
        date: new Date(d.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
        clicks: d.clicks,
      }));

      setData({
        totalClicks: summary?.totalClicks || 0,
        clicks24h: summary?.clicks24h || 0,
        topLinks: topLinks || [],
        dailyClicks: formattedDaily,
      });
    } catch (err) {
      console.error("Analytics error:", err);
      setError("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-16" />
            </Card>
          ))}
        </div>
        <Card className="p-4">
          <Skeleton className="h-4 w-32 mb-4" />
          <Skeleton className="h-48 w-full" />
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-6 text-center">
        <BarChart3 className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-muted-foreground">{error || "No analytics data available"}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <MousePointerClick className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{data.totalClicks.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Total Clicks</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{data.clicks24h.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Last 24h</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 col-span-2 sm:col-span-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Link2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{data.topLinks.length}</p>
              <p className="text-xs text-muted-foreground">Active Links</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Daily Clicks Chart */}
      <Card className="p-4 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
            <BarChart3 className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Clicks (Last 7 Days)</h3>
            <p className="text-xs text-muted-foreground">Daily click activity</p>
          </div>
        </div>
        {data.dailyClicks.every(d => d.clicks === 0) ? (
          <div className="h-48 flex items-center justify-center text-muted-foreground">
            <p>No click data for the last 7 days</p>
          </div>
        ) : (
          <div className="h-48 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailyClicks} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 11 }} 
                  className="text-muted-foreground"
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 11 }} 
                  className="text-muted-foreground"
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))" }}
                />
                <Bar 
                  dataKey="clicks" 
                  fill="hsl(var(--primary))" 
                  radius={[4, 4, 0, 0]}
                  name="Clicks"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Top Links Table */}
      {data.topLinks.length > 0 && (
        <Card className="p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center">
              <TrendingUp className="h-4 w-4 text-accent" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Top Links</h3>
              <p className="text-xs text-muted-foreground">By total clicks</p>
            </div>
          </div>
          <div className="space-y-2">
            {data.topLinks.slice(0, 5).map((link, index) => (
              <div
                key={link.code}
                className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Badge variant="outline" className="shrink-0 w-6 h-6 flex items-center justify-center p-0 text-xs">
                    {index + 1}
                  </Badge>
                  <div className="min-w-0">
                    <code className="font-mono text-sm font-medium text-foreground">
                      /{link.code}
                    </code>
                    <p className="text-xs text-muted-foreground truncate" title={link.original_url}>
                      {link.original_url}
                    </p>
                  </div>
                </div>
                <Badge className={link.click_count > 10 ? "gradient-primary text-white border-0" : ""}>
                  {link.click_count.toLocaleString()}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
