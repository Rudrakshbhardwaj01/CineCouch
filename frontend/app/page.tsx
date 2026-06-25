import { Suspense } from "react";
import { LandingHero } from "@/components/landing/landing-hero";

export default function HomePage() {
  return (
    <Suspense>
      <LandingHero />
    </Suspense>
  );
}
