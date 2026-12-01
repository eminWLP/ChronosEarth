import React from 'react';
import { Keyboard, ShieldCheck, X } from 'lucide-react';

interface ShortcutsHelpModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_ITEMS = [
  { keys: '/', description: 'Ülke, il, şehir, boğaz veya olay aramasına odaklan' },
  { keys: 'A', description: 'Küresel Olay Akışı ve İzlenenler panelini aç / kapat' },
  { keys: 'Space', description: '3B küre otomatik dönüşünü durdur / başlat' },
  { keys: '+ / -', description: 'Küre kamerasını yakınlaştır / uzaklaştır' },
  { keys: 'Esc', description: 'Açık pencereyi veya seçimi kapat; seçim yoksa başlangıca dön' },
  { keys: '?', description: 'Bu kısayol ve veri metodolojisi rehberini aç / kapat' },
];

export const ShortcutsHelpModal: React.FC<ShortcutsHelpModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="chronos-help-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl obsidian-panel p-5 text-slate-100 shadow-2xl animate-panel-enter"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <h2 id="chronos-help-title" className="text-sm font-bold tracking-apple-tight text-white">
              Kısayollar &amp; Veri Metodolojisi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yardım penceresini kapat"
            className="rounded-full p-1.5 text-slate-300 apple-interactive hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <section>
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Masaüstü Klavye Kısayolları
            </h3>
            <div className="grid grid-cols-1 gap-1.5">
              {SHORTCUT_ITEMS.map((item) => (
                <div
                  key={item.keys}
                  className="flex items-center justify-between gap-3 rounded-xl content-item-surface px-3 py-2 text-xs"
                >
                  <span className="text-slate-200">{item.description}</span>
                  <kbd className="shrink-0 rounded-md border border-white/20 bg-black/60 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-200">
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl content-solid-layer p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Veri ve Konum Dürüstlüğü İlkeleri (P-01..P-04)</span>
            </div>
            <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-300">
              <li>
                <strong className="text-white">Ücretsiz &amp; Anahtarsız:</strong> Tüm canlı akışlar doğrudan tarayıcıdan kamusal kaynaklara gider; CORS ve hız sınırları nedeniyle kısmi kesintiler yaşanabilir.
              </li>
              <li>
                <strong className="text-white">Pimsiz Haberler (GDELT &amp; SWPC):</strong> Haber başlığında ülke adı geçmesi olay yerini kanıtlamaz; bu kayıtlar kürede sahte pim oluşturmaz, listelerde ayrı gösterilir.
              </li>
              <li>
                <strong className="text-white">Yaklaşık Uyarı Noktaları:</strong> NWS ve GDACS noktaları uyarı alanının yaklaşık merkezidir; kesin olay yeri değildir.
              </li>
              <li>
                <strong className="text-white">SourceScore:</strong> Sağlayıcı/alan adı katmanını gösteren kaba bir göstergedir; olayın doğruluk olasılığı değildir.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
