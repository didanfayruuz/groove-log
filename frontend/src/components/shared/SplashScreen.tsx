import logoLogin from "@/assets/logo-login.svg";

export default function SplashScreen() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-page px-6 text-center">
      <div className="flex flex-col items-center gap-5">
        <img
          src={logoLogin}
          alt="GrooveLog - Music Catalog & Community"
          className="h-auto w-56 max-w-full sm:w-64"
        />

        <p className="text-sm font-medium text-slate-600">
          Your next discovery starts here.
        </p>

        {/* 3-segment progress indicator */}
        <div className="flex items-center gap-1.5" aria-label="Loading application">
          <span className="h-1 w-6 animate-pulse rounded-full bg-brand" />
          <span className="h-1 w-6 rounded-full bg-gray-300" />
          <span className="h-1 w-6 rounded-full bg-gray-300" />
        </div>
      </div>

      <p className="absolute bottom-8 text-xs text-slate-500">
        Discover. Collect. Connect.
      </p>
    </div>
  );
}