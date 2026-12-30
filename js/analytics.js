/* ==========================================================================
   NOVA_83LAB — analytics.js
   問い合わせ導線のクリックを dataLayer に送る(GTM-53X4PKRM が各HTMLの<head>で読み込み済み)。
   GA4 は GTM 側で設定する。下の GA4_ID は GTM を使わない場合の予備なので空のままにする
   (両方入れると二重計測になる)。
   ========================================================================== */
(() => {
  "use strict";

  /* ---- ここにIDを入れるだけで有効になる ---- */
  const GA4_ID = "";      // GTM を使っている間は空のまま
  const CLARITY_ID = "";  // 例: "abcd1234ef"    (clarity.microsoft.com → 設定 → 概要)

  // ローカル確認(file:// や localhost)では計測しない
  const isLocal = location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (isLocal) return;

  /* ------------------------------ 動作確認モード ------------------------------ */
  // URL に ?test を付けて開くと、その端末(ブラウザ)では以後ずっとボタンのクリックを数えない。
  // ?test=off で開くと元に戻る。オン中は画面の左上に小さく「動作確認モード」と出る。
  // ページの閲覧(page_view)は GTM が送るので数えられたまま。止めるのは問い合わせなどのクリックだけ
  let testMode = false;
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("test")){
      if (q.get("test") === "off") localStorage.removeItem("nova_test");
      else localStorage.setItem("nova_test", "1");
    }
    testMode = localStorage.getItem("nova_test") === "1";
  } catch (e){}
  window.NOVA_TEST = testMode;
  if (testMode){
    const showBadge = () => {
      const b = document.createElement("a");
      b.href = location.pathname + "?test=off";
      b.textContent = "動作確認モード（数えません）× 解除";
      b.style.cssText = "position:fixed;top:6px;left:6px;z-index:99999;padding:4px 8px;border-radius:6px;" +
        "background:#e84a9a;color:#fff;font:12px/1.4 sans-serif;text-decoration:none;opacity:.9;";
      document.body.appendChild(b);
    };
    if (document.body) showBadge(); else document.addEventListener("DOMContentLoaded", showBadge);
  }

  /* ------------------------------ GA4 ------------------------------ */
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };

  if (GA4_ID){
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
    document.head.appendChild(s);
    window.gtag("js", new Date());
    window.gtag("config", GA4_ID);
  }

  /* ------------------------------ Clarity ------------------------------ */
  if (CLARITY_ID){
    (function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", CLARITY_ID);
  }

  /* ------------------------------ click tracking ------------------------------ */
  // 電話・メール・LINE WORKS・LINE公式 = 問い合わせ(generate_lead)、それ以外の外部リンクは click_outbound
  // GTM では「カスタム イベント」トリガーでイベント名を指定して GA4 に送る
  function track(name, params){
    if (testMode){ console.info("[動作確認モード] 数えません:", name, params); return; }
    window.dataLayer.push(Object.assign({ event: name }, params));
    if (GA4_ID) window.gtag("event", name, params);
    if (CLARITY_ID && window.clarity) window.clarity("event", name);
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    const where = a.dataset.track || location.pathname.split("/").pop() || "index.html";

    if (href.startsWith("tel:")){
      track("generate_lead", { method: "phone", link_location: where });
    } else if (href.startsWith("mailto:")){
      track("generate_lead", { method: "email", link_location: where });
    } else if (/works\.do|worksmobile\.com/.test(href)){
      track("generate_lead", { method: "lineworks", link_location: where });
    } else if (/line\.me\/|lin\.ee\//.test(href)){
      track("generate_lead", { method: "line_official", link_location: where });
    } else if (/instagram\.com/.test(href)){
      track("click_instagram", { link_url: href, link_location: where });
    } else if (a.hostname && a.hostname !== location.hostname){
      track("click_outbound", { link_url: href, link_location: where });
    } else if (/#contact$/.test(href)){
      track("click_contact_nav", { link_location: where });
    }
  }, true);

  /* ------------------------------ video ------------------------------ */
  // 記事の解説動画: 最初の再生(video_play)と最後まで見た(video_complete)を、それぞれ 1 回だけ送る。
  // GTM 経由で送る(GTM の Google タグは gtag("event") を拾わないので dataLayer の event にする)。
  // GTM 側で、外部リンククリックと同じトリガーに video_play / video_complete を足して GA4 に送っている
  document.querySelectorAll("video[data-track]").forEach((v) => {
    const where = v.dataset.track;
    v.addEventListener("play", () => track("video_play", { link_location: where }), { once: true });
    v.addEventListener("ended", () => track("video_complete", { link_location: where }), { once: true });
  });
})();
