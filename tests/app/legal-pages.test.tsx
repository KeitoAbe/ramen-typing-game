import type { ResolvedMetadata } from "next";
import { renderToStaticMarkup } from "react-dom/server";
import AboutPage, {
  generateMetadata as generateAboutMetadata,
} from "@/app/about/page";
import ContactPage, {
  generateMetadata as generateContactMetadata,
} from "@/app/contact/page";
import PrivacyPage, {
  generateMetadata as generatePrivacyMetadata,
} from "@/app/privacy/page";
import RomajiPage, {
  generateMetadata as generateRomajiMetadata,
} from "@/app/romaji/page";
import RulesPage, {
  generateMetadata as generateRulesMetadata,
} from "@/app/rules/page";
import TipsPage, {
  generateMetadata as generateTipsMetadata,
} from "@/app/tips/page";
import { CONTRIBUTING_URL, REPOSITORY_URL } from "@/client/lib/repository";

// ルートで解決済みの OGP 画像（opengraph-image.tsx / twitter-image.tsx から入るもの）の代わり
const OG_IMAGES = [{ url: "https://example.com/opengraph-image?abc" }];
const TWITTER_IMAGES = [{ url: "https://example.com/twitter-image?def" }];

function resolveMetadata(generate: typeof generateAboutMetadata) {
  const parent = Promise.resolve({
    openGraph: { images: OG_IMAGES },
    twitter: { images: TWITTER_IMAGES },
  } as unknown as ResolvedMetadata);
  return generate({}, parent);
}

function h1Of(html: string): string {
  expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  return html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1] ?? "";
}

describe.each([
  ["ゲームのルール", RulesPage, generateRulesMetadata, "/rules"],
  ["ローマ字の早見表", RomajiPage, generateRomajiMetadata, "/romaji"],
  ["タイピング上達のコツ", TipsPage, generateTipsMetadata, "/tips"],
  ["プライバシーポリシー", PrivacyPage, generatePrivacyMetadata, "/privacy"],
  ["運営者情報", AboutPage, generateAboutMetadata, "/about"],
  ["お問い合わせ", ContactPage, generateContactMetadata, "/contact"],
])("%s のページ", (name, Page, generateMetadata, path) => {
  const html = renderToStaticMarkup(<Page />);

  it("自分のパスを正規 URL と og:url にしている", async () => {
    const metadata = await resolveMetadata(generateMetadata);
    expect(metadata.alternates?.canonical).toBe(path);
    expect(metadata.openGraph?.url).toBe(path);
  });

  it("h1 と、ページ名を含む title・description がある", async () => {
    const metadata = await resolveMetadata(generateMetadata);
    expect(h1Of(html)).toBe(name);
    expect(metadata.title).toBe(`${name} | ラーメン屋台タイピング`);
    expect(metadata.description).toEqual(expect.any(String));
  });

  it("OGP と Twitter カードの title・description が、ページの title・description と同じ", async () => {
    const metadata = await resolveMetadata(generateMetadata);
    expect(metadata.openGraph).toMatchObject({
      title: metadata.title,
      description: metadata.description,
    });
    expect(metadata.twitter).toMatchObject({
      title: metadata.title,
      description: metadata.description,
    });
  });

  it("サイト共通の OGP の項目と、ルートの OGP 画像を引き継ぐ", async () => {
    const metadata = await resolveMetadata(generateMetadata);
    expect(metadata.openGraph).toMatchObject({
      siteName: "ラーメン屋台タイピング",
      locale: "ja_JP",
      type: "website",
      images: OG_IMAGES,
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      images: TWITTER_IMAGES,
    });
  });

  it("トップページと同じヘッダーとフッター、トップページへ戻るリンクがある", () => {
    expect(html).toContain('href="/"');
    expect(html).toContain("<header");
    expect(html).toContain("noren-fringe");
    expect(html).toContain("<footer");
  });
});

describe("ゲームのルールのページ", () => {
  const html = renderToStaticMarkup(<RulesPage />);
  const text = html.replace(/<[^>]*>/g, "");

  it("本文が 2,000 字以上ある", () => {
    expect(Array.from(text).length).toBeGreaterThanOrEqual(2000);
  });

  it("コース・丼の値段・のびる時間・ボーナス・替え玉・ミス・トッピング・称号の節に分かれている", () => {
    const headings = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(
      (match) => match[1],
    );
    expect(headings).toEqual([
      "コースの選び方",
      "丼の値段は、完食の速さで変わる",
      "麺がのびるまでの時間",
      "値段が上がるボーナス",
      "替え玉で制限時間を延ばす",
      "ミスをすると起きること",
      "トッピングで難しくする",
      "結果の称号",
    ]);
  });

  it("コースの食券代・制限時間と、元を取る目安を、ゲームの設定から出している", () => {
    expect(text).toContain("食券代は 3,000 円、食べ放題は 60 秒");
    expect(text).toContain("食券代は 5,000 円、食べ放題は 90 秒");
    expect(text).toContain("食券代は 10,000 円、食べ放題は 120 秒");
    expect(text).toContain("1 秒あたり 50 円");
    expect(text).toContain("1 秒あたり 約 56 円");
  });

  it("丼の値段・のびる時間・各種の倍率を、ゲームの設定から出している", () => {
    // よみ 5 文字の定価 500 円。できたて 1.2 倍で 600 円、のびきる直前は 0.5 倍で 250 円
    expect(text).toContain("定価は 500 円");
    expect(text).toContain("定価の 1.2 倍で 600 円");
    expect(text).toContain("定価の 0.5 倍で 250 円");
    // 基本 2 秒 + 1 キーにつき 1 秒。10 キーなら 12 秒
    expect(text).toContain("12 秒でのびきります");
    expect(text).toContain(
      "3 杯目から ×1.1、5 杯目から ×1.2、10 杯目から ×1.5",
    );
    expect(text).toContain("30 キー続けて打つと、替え玉になります");
    expect(text).toContain("およそ 9.1 倍");
  });

  it("称号をすべて、上の段から順に載せる", () => {
    const titles = [
      "屋台の伝説",
      "ラーメン評論家",
      "麺通",
      "常連さん",
      "腹ぺこの客",
      "通りすがりの客",
    ];
    const positions = titles.map((title) => text.indexOf(`${title}条件:`));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});

describe("タイピング上達のコツのページ", () => {
  const html = renderToStaticMarkup(<TipsPage />);
  const text = html.replace(/<[^>]*>/g, "");

  it("本文が 2,000 字以上ある", () => {
    expect(Array.from(text).length).toBeGreaterThanOrEqual(2000);
  });

  it("正確さ・速さと値段・連続・替え玉・基本の打ち方・コース・振り返りの節に分かれている", () => {
    const headings = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(
      (match) => match[1],
    );
    expect(headings).toEqual([
      "まずは正確さ、速さはそのあとでいい",
      "速さと値段の関係を知っておく",
      "連続ボーナスを切らさない",
      "替え玉をためるリズム",
      "基本の打ち方を見直す",
      "コースごとの練習の進め方",
      "結果の画面で振り返る",
      "あわせて読みたい",
    ]);
  });

  it("ゲームの仕組みの数字を、ゲームの設定から出している", () => {
    expect(text).toContain(
      "3 杯目から ×1.1、5 杯目から ×1.2、10 杯目から ×1.5",
    );
    expect(text).toContain(
      "30 キー続けて打つと、替え玉で制限時間が 2 秒延びます",
    );
    expect(text).toContain("ノーミスで 3 杯続けると 1 回の替え玉になります");
    expect(text).toContain(
      "屋台の伝説は 97.5% 以上、ラーメン評論家は 95% 以上、麺通は 90% 以上です",
    );
    expect(text).toContain("残り時間が 1 秒減ります");
  });

  it("打つ速さごとの値段を、ゲームの計算から出している", () => {
    // 10 キーの注文は、のびきるまで 12 秒
    expect(text).toContain(
      "毎秒 1 キーなら、10 秒で平らげて、定価の 0.67 倍です",
    );
    expect(text).toContain(
      "毎秒 2 キーなら、5 秒で平らげて、定価の 1.03 倍です",
    );
    expect(text).toContain(
      "毎秒 3 キーなら、3.3 秒で平らげて、定価の 1.09 倍です",
    );
    expect(text).toContain(
      "毎秒 5 キーなら、2 秒で平らげて、定価の 1.13 倍です",
    );
  });

  it("3 つのコースを、並・大盛り・特盛りの順に、食券代・時間・注文の長さとともに載せる", () => {
    const nami = text.indexOf("並（食券代 3,000 円、60 秒、よみ 2〜7 文字）");
    const oomori = text.indexOf(
      "大盛り（食券代 5,000 円、90 秒、よみ 5〜10 文字）",
    );
    const tokumori = text.indexOf(
      "特盛り（食券代 10,000 円、120 秒、よみ 9 文字以上）",
    );
    expect(nami).toBeGreaterThanOrEqual(0);
    expect(oomori).toBeGreaterThan(nami);
    expect(tokumori).toBeGreaterThan(oomori);
  });

  it("ルールの解説と早見表のページへのリンクがある", () => {
    expect(html).toContain('href="/rules"');
    expect(html).toContain('href="/romaji"');
  });
});

describe("ローマ字の早見表のページ", () => {
  const html = renderToStaticMarkup(<RomajiPage />);
  // 表（dl）を除いた、説明の文章
  const prose = html
    .replace(/<dl[\s\S]*?<\/dl>/g, "")
    .replace(/<[^>]*>/g, "")
    .replaceAll("&#x27;", "'");

  it("表を除いた説明が 1,500 字以上ある", () => {
    expect(Array.from(prose).length).toBeGreaterThanOrEqual(1500);
  });

  it("打ち方の基本・かなの種類ごとの表・「ん」「っ」などの説明の節に分かれている", () => {
    const headings = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(
      (match) => match[1],
    );
    expect(headings).toEqual([
      "打ち方の基本",
      "五十音",
      "濁音・半濁音",
      "拗音（きゃ・しゅ・ちょなど）",
      "外来語などに使う音（ふぁ・てぃ・ゔぁなど）",
      "小さい文字を単独で打つ",
      "長音・句読点・記号",
      "「ん」の打ち方",
      "「っ」（小さい「つ」）の打ち方",
      "つまずきやすい例",
    ]);
  });

  it("表に、複数のつづりを持つかなのつづりをすべて載せる", () => {
    expect(html).toContain("<dt");
    expect(html).toContain("shi / si / ci");
    expect(html).toContain("cha / tya / cya");
    expect(html).toContain("ja / zya / jya");
  });

  it("「ん」と「っ」のつづりを、入力判定から出して説明している", () => {
    expect(prose).toContain("n / nn / n' / xn のどれでも打てます");
    expect(prose).toContain("nn / n' / xn のどれかで打ちます");
    expect(prose).toContain("「っか」は kka / cca");
    expect(prose).toContain("「っし」は sshi / ssi / cci");
    expect(prose).toContain("xtu / ltu / xtsu / ltsu のどれかで単独で打ちます");
  });
});

describe("プライバシーポリシーのページ", () => {
  const html = renderToStaticMarkup(<PrivacyPage />);

  it("localStorage に保存し、サーバーには送らないことが書かれている", () => {
    expect(html).toContain("localStorage");
    expect(html).toContain("サーバーには送りません");
  });

  it("Google アナリティクスと Cookie、オプトアウトの方法が書かれている", () => {
    expect(html).toContain("アナリティクス");
    expect(html).toContain("Cookie");
    expect(html).toContain("https://tools.google.com/dlpage/gaoptout?hl=ja");
  });

  it("Google アドセンスと第三者配信、広告設定へのリンクが書かれている", () => {
    expect(html).toContain("アドセンス");
    expect(html).toContain("第三者配信事業者");
    expect(html).toContain("https://adssettings.google.com/");
  });

  it("免責事項、ポリシーの変更、制定日が書かれている", () => {
    expect(html).toContain(">免責事項</h2>");
    expect(html).toContain(">プライバシーポリシーの変更</h2>");
    expect(html).toContain("制定日");
  });
});

describe("運営者情報のページ", () => {
  it("運営者名と、個人で運営していることが書かれている", () => {
    const html = renderToStaticMarkup(<AboutPage />);
    expect(html).toContain("阿部 圭杜");
    expect(html).toContain("個人で開発・運営しています");
  });

  it("開発への参加の仕方と、取り込み・収益の方針が書かれている", () => {
    const html = renderToStaticMarkup(<AboutPage />);
    expect(html).toContain(">開発に参加する</h2>");
    expect(html).toContain("不具合の報告（Issue）や改善の提案（PR）");
    expect(html).toContain("取り込むかどうかは、運営者が判断します");
    expect(html).toContain("広告収益は運営者に帰属します");
    expect(html).toContain("収益の分配はありません");
    expect(html).toContain(`href="${CONTRIBUTING_URL}"`);
    expect(html).toContain(`href="${REPOSITORY_URL}"`);
  });
});

describe("お問い合わせのページ", () => {
  const original = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  afterEach(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    else process.env.NEXT_PUBLIC_CONTACT_EMAIL = original;
  });

  it("メールで受け付けることと、返信に時間がかかる場合があることが書かれている", () => {
    const html = renderToStaticMarkup(<ContactPage />);
    expect(html).toContain("メールでお送りください");
    expect(html).toContain("お返事にお時間をいただく");
  });

  it("メールアドレスがあるときは、HTML にアドレスを平文で載せずに、メールの手段を出す", () => {
    process.env.NEXT_PUBLIC_CONTACT_EMAIL = "contact@example.com";
    const html = renderToStaticMarkup(<ContactPage />);
    expect(html).not.toContain("contact@example.com");
    expect(html).not.toContain("mailto:");
    expect(html).toContain("メールアドレスを表示しています");
    expect(html).not.toContain("準備中");
  });

  it("メールアドレスが無いときは、手段を出さずに「準備中」と出す", () => {
    delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    const html = renderToStaticMarkup(<ContactPage />);
    expect(html).toContain("準備中");
    expect(html).not.toContain("メールアドレスを表示しています");
  });

  it("メールアドレスの形でないときは、手段を出さずに「準備中」と出す", () => {
    process.env.NEXT_PUBLIC_CONTACT_EMAIL = "not-an-email";
    const html = renderToStaticMarkup(<ContactPage />);
    expect(html).toContain("準備中");
    expect(html).not.toContain("not-an-email");
    expect(html).not.toContain("メールアドレスを表示しています");
  });
});
