"use client";

import {
  ReactCompareSlider,
  ReactCompareSliderImage,
} from "react-compare-slider";

type Example = {
  id: string;
  title: string;
  beforeUrl: string;
  afterUrl: string;
};

export function ExampleGallery({ examples }: { examples: Example[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {examples.map((ex) => (
        <div
          key={ex.id}
          className="rounded-xl overflow-hidden border border-border bg-bg-elevated"
        >
          <ReactCompareSlider
            itemOne={
              <ReactCompareSliderImage src={ex.beforeUrl} alt={`${ex.title} before`} />
            }
            itemTwo={
              <ReactCompareSliderImage src={ex.afterUrl} alt={`${ex.title} after`} />
            }
            style={{ height: 320, width: "100%" }}
          />
          <div className="p-3 text-sm text-white/80 border-t border-border">
            {ex.title}
          </div>
        </div>
      ))}
    </div>
  );
}
