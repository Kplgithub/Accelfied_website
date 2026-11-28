import { CHOICE_COOKIE, GEO_COOKIE, INDIA_TIME_ZONES, UNKNOWN_COUNTRY } from '@/lib/currency';

/**
 * Runs before the page is painted, so the right prices show at once with no flash:
 * the visitor's ₹ / $ choice, else the country found earlier, else the time zone, else $.
 * Every price on the page is in the HTML in both currencies; CSS shows the one picked here.
 */
const SCRIPT = `(function(){try{var d=document.documentElement,c=document.cookie;function g(n){var m=new RegExp('(?:^|; )'+n+'=([^;]*)').exec(c);return m?decodeURIComponent(m[1]):''}var v=g('${CHOICE_COOKIE}');if(v!=='INR'&&v!=='USD'){var k=g('${GEO_COOKIE}');if(/^[A-Z]{2}$/.test(k)&&k!=='${UNKNOWN_COUNTRY}'){v=k==='IN'?'INR':'USD'}else{var z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}v=${JSON.stringify(INDIA_TIME_ZONES)}.indexOf(z)>=0?'INR':'USD'}}d.setAttribute('data-currency',v)}catch(e){}})();`;

export function CurrencyScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
