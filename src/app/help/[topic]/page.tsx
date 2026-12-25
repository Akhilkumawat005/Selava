"use client";

import React from "react";
import Link from "next/link";
import { useParams, notFound } from "next/navigation";
import { HELP_TOPICS, SIZE_CHART } from "@/constants/store";
import { SizeRecommender } from "@/components/product/SizeRecommender";
import { cn } from "@/lib/utils";

export default function HelpTopicPage() {
  const params = useParams<{ topic: string }>();
  const topic = HELP_TOPICS[params.topic];
  if (!topic) notFound();

  const topicKeys = Object.keys(HELP_TOPICS);

  return (
    <div className="px-4 lg:px-8 pt-6 pb-24 max-w-[1100px] mx-auto">
      <div className="flex flex-wrap gap-2 pb-8">
        {topicKeys.map((key) => (
          <Link
            key={key}
            href={`/help/${key}`}
            className={cn(
              "h-9 inline-flex items-center rounded-pill px-4 text-xs font-semibold capitalize transition-colors",
              key === topic.slug
                ? "bg-fg text-bg"
                : "border border-line-soft text-fg hover:border-fg"
            )}
          >
            {HELP_TOPICS[key].title}
          </Link>
        ))}
      </div>

      <div className="pb-10 border-b border-line-soft">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
          Client Care
        </p>
        <h1
          className="font-display-condensed text-fg"
          style={{ fontSize: "min(170px, 16vw)" }}
        >
          {topic.word}
        </h1>
        <p className="mt-4 text-[15px] text-muted max-w-[60ch] leading-relaxed">
          {topic.summary}
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-10">
        {topic.slug === "sizing" && (
          <section>
            <h2 className="font-display-title text-[30px] text-fg mb-4">
              INTERACTIVE FIT CALCULATOR
            </h2>
            <SizeRecommender />
          </section>
        )}

        {topic.sections.map((s) => (
          <section key={s.heading} className="max-w-[68ch]">
            <h2 className="font-display-title text-[30px] text-fg mb-2">
              {s.heading}
            </h2>
            <p className="text-[15px] text-muted leading-relaxed">{s.body}</p>
          </section>
        ))}

        {topic.slug === "sizing" && (
          <section className="rounded-section border border-line-soft bg-panel p-6 sm:p-8 overflow-x-auto">
            <h2 className="font-display-title text-[26px] text-fg mb-4">
              FLAT GARMENT MEASUREMENTS (CM)
            </h2>
            <table className="w-full text-sm border-collapse min-w-[480px]">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-[0.06em] text-muted">
                  <th className="py-2.5 pr-4">Size</th>
                  <th className="py-2.5 px-3">Chest</th>
                  <th className="py-2.5 px-3">Shoulder</th>
                  <th className="py-2.5 px-3">Back Length</th>
                  <th className="py-2.5 pl-3">Sleeve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft tabular-nums">
                {SIZE_CHART.map((row) => (
                  <tr key={row.size}>
                    <td className="py-3 pr-4 font-semibold">{row.size}</td>
                    <td className="py-3 px-3">{row.chestCm} cm</td>
                    <td className="py-3 px-3">{row.shoulderCm} cm</td>
                    <td className="py-3 px-3">{row.lengthCm} cm</td>
                    <td className="py-3 pl-3">{row.sleeveCm} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </div>
  );
}
