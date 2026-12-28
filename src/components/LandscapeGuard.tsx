import { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';

export function LandscapeGuard() {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    function checkOrientation() {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
      if (!portrait) setDismissed(false);
    }
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  if (!isPortraitMobile || dismissed) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0D212A]/85 p-6 text-center text-[#FAF8F3]">
      <div className="max-w-xs space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF8F3]/12">
          <RotateCw className="h-7 w-7 text-[#E8A94F]" />
        </div>
        <h2 className="font-display text-xl font-semibold">Rotate to Landscape</h2>
        <p className="text-sm leading-relaxed text-[#D8E2DC]">
          Turn your phone sideways for first-person movement, mobile joystick controls, and the full 3D island view.
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-lg border border-[#FAF8F3]/25 px-4 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-[#FAF8F3]/12"
        >
          Continue anyway
        </button>
      </div>
    </div>
  );
}
