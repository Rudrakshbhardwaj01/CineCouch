import Image from "next/image";

type AppBackgroundProps = {
  children: React.ReactNode;
};

export function AppBackground({ children }: AppBackgroundProps) {
  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <Image
          src="/bg-mountain.jpg"
          alt=""
          fill
          priority
          className="object-cover object-[center_38%] sm:object-[55%_36%]"
          sizes="100vw"
          quality={90}
        />
        {/* Base wash — cold, dark, cinematic */}
        <div className="absolute inset-0 bg-[#08080a]/55" />
        {/* Peak highlight — subtle lift behind hero zone */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_62%_28%,rgba(255,255,255,0.07)_0%,transparent_62%)]" />
        {/* Content-side readability — left-weighted shadow */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#060608]/85 via-[#060608]/35 to-transparent" />
        {/* Vertical atmosphere */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#08080a]/40 via-transparent to-[#060608]/90" />
        {/* Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_42%,rgba(0,0,0,0.62)_100%)]" />
        {/* Warm undertone — barely there */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_20%_80%,rgba(180,160,140,0.04)_0%,transparent_70%)]" />
        {/* Film grain */}
        <div className="film-grain absolute inset-0 opacity-[0.35]" aria-hidden />
      </div>
      {children}
    </div>
  );
}
