import QRCode from 'qrcode';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RemoteHost } from '../useRemoteHost';
import { HelpPopover } from './HelpPopover';

interface Info {
  port: number;
  addresses: string[];
  /** Tailscale Serve bu sunucuyu yayınlıyorsa adı ve portu */
  serve: { host: string; port: number } | null;
}

/** Üst çubukta 📱 iPad düğmesi: özelliği açıp kapatır, iPad'in okutacağı QR kodu gösterir */
export function RemotePanel({ remote }: { remote: RemoteHost }) {
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [info, setInfo] = useState<Info | null>(null);
  const [infoError, setInfoError] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [svg, setSvg] = useState('');

  useEffect(() => {
    if (!open || !remote.enabled) return;
    let cancelled = false;
    fetch('/api/remote/info')
      .then((r) => (r.ok ? (r.json() as Promise<Info>) : Promise.reject(new Error(String(r.status)))))
      .then((i) => {
        if (cancelled) return;
        setInfo(i);
        setInfoError(false);
        const all = [...i.addresses, ...(i.serve ? [i.serve.host] : [])];
        setAddress((a) => (a && all.includes(a) ? a : (all[0] ?? null)));
      })
      .catch(() => { if (!cancelled) setInfoError(true); });
    return () => { cancelled = true; };
  }, [open, remote.enabled]);

  // Tailscale Serve adı seçiliyse onun portu (güvenlik duvarı doğrudan bağlantıyı kesiyorsa bu yol çalışır)
  const port = info?.serve && address === info.serve.host ? info.serve.port : info?.port;
  const url = info && address ? `http://${address}:${port}/remote.html?key=${remote.key}` : null;
  const choices = info ? [...info.addresses, ...(info.serve ? [info.serve.host] : [])] : [];
  useEffect(() => {
    if (!url) return setSvg('');
    let cancelled = false;
    void QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#000', light: '#fff' } })
      .then((s) => { if (!cancelled) setSvg(s); });
    return () => { cancelled = true; };
  }, [url]);

  const toggle = () => {
    const on = !remote.enabled;
    remote.setEnabled(on);
    if (on) setOpen(true);
  };

  const status = !remote.enabled ? 'kapalı' : remote.replaced ? 'başka sekmede' : remote.remotes > 0 ? `bağlı (${remote.remotes})` : 'bekliyor';

  return (
    <>
      <button
        ref={btn}
        className={`remote-btn ${remote.enabled ? 'on' : ''} ${remote.remotes > 0 ? 'linked' : ''}`}
        title={`iPad kumandası: ${status}`}
        aria-label={`iPad kumandası: ${status}`}
        onClick={() => setOpen((o) => !o)}
      >
        📱 <span className="remote-dot" aria-hidden />{remote.remotes > 0 && <small>{remote.remotes}</small>}
      </button>
      {open && btn.current && (
        <HelpPopover anchor={btn.current} onClose={close} width={340} className="remote-popover">
          <strong className="help-title">iPad kumandası</strong>
          <label className="remote-switch">
            <input type="checkbox" checked={remote.enabled} onChange={toggle} />
            {remote.enabled ? 'Açık: iPad bağlanabilir' : 'Kapalı: ağdan kimse bağlanamaz'}
          </label>
          {remote.enabled && (
            <>
              {remote.replaced
                ? <p className="remote-warn">Kumanda başka bir DJ sekmesine geçti. Bu sekmede kullanmak için anahtarı kapatıp açın.</p>
                : !remote.connected && <p className="dim">Sunucuya bağlanılıyor…</p>}
              {infoError && <p className="remote-warn">Adres alınamadı. Sayfayı bu bilgisayarda localhost üzerinden açtığınızdan emin olun.</p>}
              {info && choices.length === 0 && <p className="remote-warn">Bu bilgisayar bir yerel ağa (Wi-Fi) bağlı görünmüyor.</p>}
              {info && choices.length > 1 && (
                <label className="remote-address">
                  Ağ:
                  <select value={address ?? ''} onChange={(e) => setAddress(e.target.value)}>
                    {choices.map((a) => <option key={a} value={a}>{a}{a.endsWith('.ts.net') || a.startsWith('100.') ? ' (Tailscale)' : a.startsWith('192.168.') ? ' (Wi-Fi)' : ''}</option>)}
                  </select>
                </label>
              )}
              {svg && <div className="remote-qr" dangerouslySetInnerHTML={{ __html: svg }} />}
              {url && (
                <>
                  <p>iPad'in kamerasıyla QR kodu okutun. iPad aynı Wi-Fi'da olmalı.</p>
                  <code className="remote-url">{url.replace(/key=.*/, 'key=…')}</code>
                </>
              )}
              <p className="dim">
                İlk seferde Safari'de Paylaş → Ana Ekrana Ekle deyin. Ekran kararmasın diye iPad'de
                Ayarlar → Ekran ve Parlaklık → Otomatik Kilit → Hiçbir Zaman seçin.
                Windows Güvenlik Duvarı izin isterse "Özel ağlar"a izin verin.
              </p>
              <button
                className="remote-rekey"
                title="Eski QR ve ana ekran simgesi artık bağlanamaz"
                onClick={() => { if (confirm('Yeni anahtar üretilsin mi? iPad QR kodu yeniden okutmalı.')) remote.regenerateKey(); }}
              >
                Yeni anahtar
              </button>
            </>
          )}
        </HelpPopover>
      )}
    </>
  );
}
