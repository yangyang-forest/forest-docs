// 숲가꾸기 원가계산 — 2026년 숲가꾸기사업(9차) 원가계산서·완료내역서와 같은 계산 방법
// © 산림청 양양국유림관리소 류진 (만든 날짜 2026.12.13.)
(function (root) {
  const E = 1e-7;
  const down = x => Math.floor(x + E);            // ROUNDDOWN(x,0)·INT (양수)
  const pct = (x, r) => down(x * r / 100);
  const thou = x => Math.floor((x + E) / 1000) * 1000; // 천원 미만 절사
  const up6 = x => Math.ceil(x * 1e6 - 1e-6) / 1e6;    // ROUNDUP(x,6)

  const RATES = { 간접노무비: 18.4, 고용보험료: 1.15, 산재보험료: 5.86, 건강보험료: 3.595, 노인장기요양보험료: 13.14,
    국민연금: 4.75, 산업안전보건관리비: 2.07, 임금채권부담금: 0.09, 기타경비: 4.9, 일반관리비: 8, 부가가치세: 10 };

  // 원가계산서 한 장 계산 (profit: 이윤율 %)
  function sheet(m, l, k, days, R, profit) {
    const o = {};
    o.직접재료비 = m; o.재료비 = m;
    o.직접노무비 = l; o.간접노무비 = pct(l, R.간접노무비); o.노무비 = l + o.간접노무비;
    o.기계경비 = k;
    o.고용보험료 = pct(o.노무비, R.고용보험료);
    o.산재보험료 = pct(o.노무비, R.산재보험료);
    const ok30 = days >= 30;
    o.건강보험료 = ok30 ? pct(l, R.건강보험료) : 0;
    o.노인장기요양보험료 = ok30 ? pct(o.건강보험료, R.노인장기요양보험료) : 0;
    o.국민연금 = ok30 ? pct(l, R.국민연금) : 0;
    o.산업안전보건관리비 = pct(m + l, R.산업안전보건관리비);
    o.임금채권부담금 = pct(o.노무비, R.임금채권부담금);
    o.기타경비 = pct(m + o.노무비, R.기타경비);
    o.경비 = o.기계경비 + o.고용보험료 + o.산재보험료 + o.건강보험료 + o.노인장기요양보험료 + o.국민연금 +
      o.산업안전보건관리비 + o.임금채권부담금 + o.기타경비;
    o.순공사원가 = o.재료비 + o.노무비 + o.경비;
    o.일반관리비 = pct(o.순공사원가, R.일반관리비);
    o.이윤기준 = o.노무비 + o.경비 + o.일반관리비;
    o.이윤율 = profit;
    o.이윤 = down(o.이윤기준 * profit / 100);
    o.총원가 = o.순공사원가 + o.일반관리비 + o.이윤;
    o.부가가치세 = down(o.총원가 * R.부가가치세 / 100);
    o.도급사업비 = thou(o.총원가 + o.부가가치세);
    o.ok30 = ok30;
    return o;
  }

  // 도급금액이 나오는 가장 작은 총원가
  function targetCost(g) {
    const n0 = Math.ceil(g / 1.1 - 1e-9);
    for (let n = n0; n < n0 + 3; n++) if (n + Math.floor(n / 10) >= g) return n;
    return n0 + 2;
  }

  function all(p) {
    const R = Object.assign({}, RATES, p.rates || {});
    const m = +p.재료비 || 0, l = +p.노무비 || 0, k = +p.기계경비 || 0, d = +p.공사기간 || 0;
    const 설계 = sheet(m, l, k, d, R, p.설계이윤율 === "" || p.설계이윤율 == null ? 15 : +p.설계이윤율);
    const g = +p.도급금액 || 0;
    let rate = 설계.이윤율;
    if (g > 0) {
      rate = 설계.이윤기준 > 0 ? up6((targetCost(g) - 설계.순공사원가 - 설계.일반관리비) / 설계.이윤기준 * 100) : 0;
    }
    const 계약 = sheet(m, l, k, d, R, rate);
    const pick = (v, def) => (v === "" || v == null) ? def : +v;
    const 준공 = sheet(pick(p.준공재료비, m), pick(p.준공노무비, l), pick(p.준공기계경비, k), d, R, rate);
    const warn = [];
    if (g > 0 && 계약.도급사업비 !== g) warn.push("계약 결과가 도급금액과 다릅니다. 도급금액(천원 단위)을 확인하세요.");
    if (rate < 0) warn.push("이윤율이 0% 아래입니다. 도급금액이 너무 적습니다.");
    if (rate > 15) warn.push("이윤율이 15%를 넘습니다.");
    return { R, 설계, 계약, 준공, 낙찰률: 설계.도급사업비 ? 계약.도급사업비 / 설계.도급사업비 * 100 : 0, warn };
  }
  root.Cost = { all, RATES, sheet, targetCost };
  if (typeof module !== "undefined") module.exports = root.Cost;
})(typeof window !== "undefined" ? window : globalThis);
