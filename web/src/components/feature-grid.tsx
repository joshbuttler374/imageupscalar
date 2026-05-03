import * as Icons from "lucide-react";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

type Feature = {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
};

export function FeatureGrid({ features }: { features: Feature[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {features.map((f) => {
        const I = (Icons[f.icon as keyof typeof Icons] ??
          Icons.Sparkles) as React.ComponentType<{ className?: string }>;
        return (
          <Card key={f.id} className="hover:border-border-strong transition-colors">
            <CardContent>
              <div className="grid h-9 w-9 place-items-center rounded-md bg-accent-gradient mb-4 shadow-glow">
                <I className="h-5 w-5 text-white" />
              </div>
              <CardTitle>{f.title}</CardTitle>
              <CardDescription>{f.description}</CardDescription>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
