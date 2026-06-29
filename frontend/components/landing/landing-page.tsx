"use client";

import { Navbar } from "./navbar";
import { HeroSection } from "./hero-section";
import { CreateRoomSection } from "./create-room-section";
import { FriendsJoinSection } from "./friends-join-section";
import { WatchTogetherSection } from "./watch-together-section";
import { ChatSection } from "./chat-section";
import { VideoCallSection } from "./video-call-section";
import { PrivacySection } from "./privacy-section";
import { CtaSection } from "./cta-section";
import { Footer } from "./footer";

export function LandingPage() {
  return (
    <div className="relative min-h-screen">
      <a href="#hero-heading" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      <Navbar />
      <HeroSection />
      <main>
        <CreateRoomSection />
        <FriendsJoinSection />
        <WatchTogetherSection />
        <ChatSection />
        <VideoCallSection />
        <PrivacySection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}
