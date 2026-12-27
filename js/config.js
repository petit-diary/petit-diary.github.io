const SUPABASE_URL = "https://rcryjeoxfbxkltwglzyq.supabase.co";
const SUPABASE_KEY = "sb_publishable_d3oEXZo2OyTSxrhsubwZIA_q6am6aX2";
let cloud = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY) || null;
let _supaLoadPromise = null;
function loadSupabaseSdk() {
  if (cloud) return Promise.resolve(cloud);
  if (window.supabase) {
    cloud = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    return Promise.resolve(cloud);
  }
  if (_supaLoadPromise) return _supaLoadPromise;
  _supaLoadPromise = new Promise(resolve => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    s.async = true;
    s.onload = () => {
      cloud = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY) || null;
      resolve(cloud);
    };
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return _supaLoadPromise;
}

/* ----------------------------------------------------------
   Icons (uniform 16px, stroke 1.5)
---------------------------------------------------------- */
const ICONS = {
  home: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/></svg>',
  neighbors: '<svg viewBox="0 0 24 24" class="icon-chunky" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 4.5C13.2 4.5 13.9 5.5 14 6.6C15.5 4.2 17.6 2.8 18.9 3.4C20.4 4.1 20.9 7.8 20.1 11.5C21.6 12.3 22.3 13.4 22.1 14.3C21.9 15.1 20.9 15.4 20 15.4C20.5 17.1 19.2 18.8 17.1 19.6C15.6 20.2 13.8 20.4 12 20.4C10.2 20.4 8.4 20.2 6.9 19.6C4.8 18.8 3.5 17.1 4 15.4C3.1 15.4 2.1 15.1 1.9 14.3C1.7 13.4 2.4 12.3 3.9 11.5C3.1 7.8 3.6 4.1 5.1 3.4C6.4 2.8 8.5 4.2 10 6.6C10.1 5.5 10.8 4.5 12 4.5ZM8.2 13.05a1.55 1.55 0 1 0 0 3.1 1.55 1.55 0 1 0 0-3.1Zm7.6 0a1.55 1.55 0 1 0 0 3.1 1.55 1.55 0 1 0 0-3.1ZM12 15.05a1.1 0.75 0 1 0 0 1.5 1.1 0.75 0 1 0 0-1.5Z"/></svg>',
  flowers: '<svg viewBox="0 0 24 24" class="icon-chunky" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M9.30 8.38 C7.35 2.57 16.65 2.57 14.70 8.38 C19.63 4.74 22.50 13.58 16.37 13.52 C21.36 17.08 13.84 22.54 12.00 16.70 C10.16 22.54 2.64 17.08 7.63 13.52 C1.50 13.58 4.37 4.74 9.30 8.38 Z M12 9.55A2.55 2.55 0 1 0 12 14.65A2.55 2.55 0 1 0 12 9.55Z"/></svg>',
  creatures: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12s3.5-5.5 9.5-5.5c3.5 0 6.5 3.5 6.5 5.5s-3 5.5-6.5 5.5C7.5 17.5 4 12 4 12Z"/><path d="M4 12 2 9v6l2-3Z"/><circle cx="16" cy="11" r=".8" fill="currentColor" stroke="none"/></svg>',
  plants: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V11"/><path d="M12 13C7.5 13 5 10.2 5 6.5c3.8 0 6.6 2.1 7 6.5Z"/><path d="M12 11c0-4.2 2.8-6.5 7-6.5 0 3.8-2.6 6.5-7 6.5Z"/></svg>',
  cooking: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-3Z"/><path d="M2 11h2M20 11h2"/><path d="M9 5c0 1.4 1 1.8 1 3M13 4c0 1.4 1 1.8 1 3M17 5.5c0 1.1.8 1.5.8 2.5"/></svg>',
  furniture: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5"/><path d="M4 12a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v2h8v-2a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v5H4v-5Z"/><path d="M6 17v2M18 17v2"/></svg>',
  clothing: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 5 7l2 3.5L9 9v11h6V9l2 1.5L19 7l-4-3a3 3 0 0 1-6 0Z"/></svg>',
  other: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M12 12 4 7.5M12 12l8-4.5M12 12v9"/></svg>',
  achievements: '<svg viewBox="0 0 24 24" class="icon-chunky" fill="currentColor" aria-hidden="true"><ellipse cx="5.2" cy="10.4" rx="2.15" ry="2.7" transform="rotate(-24 5.2 10.4)"/><ellipse cx="9.45" cy="6.4" rx="2.3" ry="2.85" transform="rotate(-10 9.45 6.4)"/><ellipse cx="14.55" cy="6.4" rx="2.3" ry="2.85" transform="rotate(10 14.55 6.4)"/><ellipse cx="18.8" cy="10.4" rx="2.15" ry="2.7" transform="rotate(24 18.8 10.4)"/><path d="M12 10.9c2.5 0 4.2 1.8 5.1 3.7.7 1.5 1.1 3.4-.3 4.5-1.1.9-2.5.4-3.7.1a4 4 0 0 0-2.2 0c-1.2.3-2.6.8-3.7-.1-1.4-1.1-1-3-.3-4.5.9-1.9 2.6-3.7 5.1-3.7Z"/></svg>',
  sources: '<svg viewBox="0 0 24 24" class="icon-chunky" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M6.6 3.5h10.8a2.8 2.8 0 0 1 2.8 2.8v11.4a2.8 2.8 0 0 1-2.8 2.8H6.8A3 3 0 0 1 3.8 17.5V6.3a2.8 2.8 0 0 1 2.8-2.8Zm.4 2.7a.8.8 0 0 1 1.6 0v7.6a.8.8 0 0 1-1.6 0V6.2Zm6.2-.5h3.2v5.4l-1.6-1.3-1.6 1.3V5.7Zm-6 10.1h10.3a1 1 0 1 1 0 2H7.2a1 1 0 0 1 0-2Z"/></svg>',
  gifts: '<svg viewBox="0 0 24 24" class="icon-chunky" fill="currentColor" aria-hidden="true"><path d="M20 7h-2.18A3 3 0 0 0 15 3c-1.36 0-2.46.9-2.85 2.13L12 5.6l-.15-.47A3 3 0 0 0 9 3a3 3 0 0 0-2.82 4H4a2 2 0 0 0-2 2v2a1 1 0 0 0 1 1h1v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7h1a1 1 0 0 0 1-1V9a2 2 0 0 0-2-2M9 5a1 1 0 0 1 1 1v1H9a1 1 0 0 1 0-2m6 0a1 1 0 0 1 0 2h-1V6a1 1 0 0 1 1-1M4 9h7v2H4zm2 3h5v7H6zm7 7v-7h5v7zm7-8h-7V9h7z"/></svg>',
  voyage: '<svg viewBox="0 0 24 24" class="icon-chunky" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8" fill="currentColor" stroke="none"/></svg>',
  share: '<svg viewBox="0 0 24 24" class="icon-chunky" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.6 5.2h12.8a3.2 3.2 0 0 1 3.2 3.2v7.2a3.2 3.2 0 0 1-3.2 3.2H5.6a3.2 3.2 0 0 1-3.2-3.2V8.4a3.2 3.2 0 0 1 3.2-3.2Zm2.5 4.3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Zm4.8 0h5.2a.85.85 0 1 1 0 1.7h-5.2a.85.85 0 1 1 0-1.7Zm0 3.3h3.7a.85.85 0 1 1 0 1.7h-3.7a.85.85 0 1 1 0-1.7Z"/></svg>',
  games: '<svg viewBox="0 0 24 24" class="icon-chunky" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M7.2 6.8h9.6c2.6 0 4.6 2 4.9 4.6l.5 4.2c.2 1.8-1 3.2-2.7 3.2-1 0-1.9-.5-2.5-1.3l-1.1-1.5H8.1l-1.1 1.5c-.6.8-1.5 1.3-2.5 1.3-1.7 0-2.9-1.4-2.7-3.2l.5-4.2C2.6 8.8 4.6 6.8 7.2 6.8Zm.4 3.2a.9.9 0 0 0-.9.9v.9h-.9a.9.9 0 1 0 0 1.8h.9v.9a.9.9 0 1 0 1.8 0v-.9h.9a.9.9 0 1 0 0-1.8h-.9v-.9a.9.9 0 0 0-.9-.9Zm9.3.1a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 1 0 0-2.3Zm-2.1 2.2a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 1 0 0-2.3Z"/></svg>',
  search: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  info: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  plus: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  external: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5h5v5M19 5l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>',
  download: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>',
  upload: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7 9l5-5 5 5M5 19h14"/></svg>',
  sun: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></svg>',
  dynamic: '<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16h18"/><path d="M7 16a5 5 0 0 1 10 0"/><path d="M12 4v2M5.6 8.2l1.4 1.4M18.4 8.2l-1.4 1.4"/><path d="M6.5 19.5h11"/></svg>'
};
