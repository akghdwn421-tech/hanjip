// GenRank.com 주소. 만들 때와 브라우저가 같이 쓴다
export const GENRANK = 'https://www.genrank.com/ko-kr';

const plain = (slug) => {
  try {
    return decodeURIComponent(slug);
  } catch {
    return String(slug);
  }
};
export const genrank = {
  question: (slug) => `${GENRANK}/q/${slug}`,
  category: (key) => `${GENRANK}/c/${key}`,
  brand: (slug) => `${GENRANK}/e/${encodeURIComponent(plain(slug))}`,
};
