export type ConversionAction =
  | 'whatsapp_click'
  | 'contact_email_prepare'
  | 'booking_email_prepare'
  | 'booking_page_open';

export function trackConversion(action: ConversionAction, location: string) {
  if (typeof window === 'undefined') return;

  const event = {
    event: 'bengula_conversion',
    conversion_action: action,
    conversion_location: location,
  };

  const analyticsWindow = window as Window & {
    dataLayer?: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
  };

  analyticsWindow.dataLayer?.push(event);
  analyticsWindow.gtag?.('event', action, { conversion_location: location });
  window.dispatchEvent(new CustomEvent('bengula:conversion', { detail: event }));

  // Count it in the site's own Worker (worker/index.ts, "Conversion counter").
  // sendBeacon survives the page being left, which is exactly what a WhatsApp
  // or mailto click does. Totals are on the private /stats/ page.
  try {
    const payload = JSON.stringify({ action, location });
    const sent = navigator.sendBeacon?.('/api/event', new Blob([payload], { type: 'text/plain' }));
    if (!sent) {
      void fetch('/api/event', { method: 'POST', body: payload, keepalive: true }).catch(() => {});
    }
  } catch {
    // Never let measurement get in the way of the click itself.
  }
}
