// 쿠팡 파트너스 배너 공용 로더 — CoupangBanner·CoupangAnchor가 함께 쓴다.
//
// g.js는 한 페이지에 한 번만 불러온다. 배너 하나하나는 `new PartnersCoupang.G({...container})`로
// 각자 iframe을 띄운다 (g.js가 인스턴스마다 "id-난수" gid를 붙이므로 같은 id를 여러 번 써도 충돌하지 않는다).
const SRC = "https://ads-partners.coupang.com/g.js";
type Coupang = { G: new (opts: Record<string, unknown>) => unknown };
let lib: Promise<Coupang> | null = null;

function loadLib(): Promise<Coupang> {
  const w = window as unknown as { PartnersCoupang?: Coupang };
  if (w.PartnersCoupang) return Promise.resolve(w.PartnersCoupang);
  lib ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => (w.PartnersCoupang ? resolve(w.PartnersCoupang) : reject(new Error("PartnersCoupang missing")));
    s.onerror = () => reject(new Error("coupang g.js failed to load"));
    document.head.appendChild(s);
  });
  return lib;
}

/** data-coupang(JSON)을 가진 자리에 배너를 띄운다. 같은 자리에 두 번 띄우지 않는다. */
export function renderCoupang(slot: HTMLElement) {
  if (slot.dataset.loaded) return;
  slot.dataset.loaded = "1";
  const opts = JSON.parse(slot.dataset.coupang!);
  loadLib()
    .then((P) => new P.G({ ...opts, container: slot }))
    // 광고 차단기 등으로 못 불러오면 빈 자리만 남긴다 (본문에는 영향 없음)
    .catch(() => {});
}

/** 본문 배너: 자리가 화면 400px 안쪽으로 다가왔을 때 불러온다. 숨겨진(display:none) 자리는 불러오지 않는다. */
export function observeCoupang(slots: Iterable<HTMLElement>) {
  if (!("IntersectionObserver" in window)) {
    window.addEventListener("load", () => {
      for (const s of slots) if (s.offsetParent) renderCoupang(s);
    });
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          io.unobserve(e.target);
          renderCoupang(e.target as HTMLElement);
        }
      }
    },
    { rootMargin: "400px 0px" },
  );
  for (const s of slots) io.observe(s);
}
