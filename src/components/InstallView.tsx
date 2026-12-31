import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
} from 'lucide-react';

interface InstallViewProps {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
  isOnline: boolean;
}

export function InstallView({
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
  isOnline,
}: InstallViewProps) {
  return (
    <section className="mx-auto w-full max-w-2xl space-y-6 pb-8">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          ফোনে সরাসরি ইনস্টল করুন
        </h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          কোনো GitHub ঝামেলা বা APK নামানো ছাড়াই সরাসরি আপনার ফোনের হোম স্ক্রিনে ওরা প্লে ইনস্টল করুন। অনেক হালকা, দ্রুত এবং অফলাইনেও কাজ করে।
        </p>
      </div>

      {!isOnline && (
        <div className="liquid-glass flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-[var(--accent)]">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>আপনি অফলাইনে আছেন — সেভ করা অডিও ও ভিডিও স্বাভাবিকভাবেই চলবে।</span>
        </div>
      )}

      {isInstalled ? (
        <div className="liquid-glass flex items-start gap-4 rounded-[28px] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              অ্যাপটি ফোনে ইনস্টল করা আছে
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              আপনি এখন সরাসরি অ্যাপ মোডে ওরা প্লে ব্যবহার করছেন।
            </p>
          </div>
        </div>
      ) : (
        <div className="liquid-glass space-y-5 rounded-[28px] p-5">
          <div className="flex items-center gap-4">
            <img
              src="/pwa-192x192.png"
              alt="Aura Play আইকন"
              referrerPolicy="no-referrer"
              className="h-14 w-14 shrink-0 rounded-2xl border border-[var(--glass-stroke)] object-cover"
            />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                ওরা প্লে (Aura Play)
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                অডিও ও ভিডিও · লিকুইড গ্লাস · স্লিপ টাইমার
              </p>
            </div>
          </div>

          {isInstallable ? (
            <button
              type="button"
              onClick={onInstall}
              className="jelly-btn liquid-cta flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-[#0A0C11]"
            >
              <Download className="h-4 w-4" />
              এখনই ফোনে ইনস্টল করুন
            </button>
          ) : (
            <div className="rounded-2xl border border-[var(--glass-stroke)] bg-black/10 px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              {isIOS
                ? 'নিচের ধাপগুলো অনুসরণ করে Safari থেকে হোম স্ক্রিনে যোগ করুন।'
                : 'ব্রাউজার সরাসরি ইনস্টল বাটন না দেখালে নিচের ৩টি সহজ ধাপ অনুসরণ করুন:'}
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Smartphone className="h-4 w-4 text-[var(--accent)]" />
          <span>{isIOS ? 'iPhone / iPad (Safari)' : 'Android ফোন (Chrome)'}</span>
        </div>

        <ol className="liquid-glass divide-y divide-[var(--glass-stroke)] rounded-[28px]">
          {(isIOS
            ? [
                {
                  step: '1',
                  title: 'নিচের Share বাটনে চাপ দিন',
                  desc: 'Safari-এর নিচের মাঝখানের তীর চিহ্ন আইকন',
                  Icon: Share,
                },
                {
                  step: '2',
                  title: 'Add to Home Screen চাপুন',
                  desc: 'তালিকা একটু নিচে স্ক্রল করলেই পাবেন',
                  Icon: PlusSquare,
                },
                {
                  step: '3',
                  title: 'উপরের Add বাটনে চাপ দিন',
                  desc: 'হোম স্ক্রিনে ওরা প্লে অ্যাপ হিসেবে চলে আসবে',
                  Icon: CheckCircle2,
                },
              ]
            : [
                {
                  step: '1',
                  title: 'Chrome-এর উপরের ডানদিকের ৩টি ফোঁটা (⋮) মেনুতে চাপুন',
                  desc: 'অ্যাপটি সরাসরি Chrome-এ খোলা রাখুন',
                  Icon: MoreVertical,
                },
                {
                  step: '2',
                  title: '“Install app” অথবা “Add to Home screen” চাপুন',
                  desc: 'কোনো APK ফাইল বা এক্সট্রা পারমিশনের ঝামেলা নেই',
                  Icon: PlusSquare,
                },
                {
                  step: '3',
                  title: '“Install” চাপলেই শেষ',
                  desc: 'ফোনের অ্যাপ তালিকায় ওরা প্লে চলে আসবে',
                  Icon: CheckCircle2,
                },
              ]
          ).map(({ step, title, desc, Icon }) => (
            <li key={step} className="flex items-start gap-4 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                {step}
              </span>
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-[var(--text-primary)]">{title}</p>
                <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {desc}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
