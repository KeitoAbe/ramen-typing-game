import { candidatesAt } from "@/client/lib/romaji/candidates";
import { KANA_TABLE } from "@/client/lib/romaji/kana-table";

/** 早見表の 1 マス。かなと、そのかなを打てるつづり（先頭が画面に出る標準のつづり） */
type ChartEntry = {
  kana: string;
  spellings: readonly string[];
};

/** 早見表の 1 つの表。かなの種類ごとに分ける */
export type ChartSection = {
  id: "seion" | "dakuon" | "youon" | "foreign" | "small" | "symbol";
  title: string;
  entries: readonly ChartEntry[];
};

// 表に並べるかなの順序。つづりはかな表（KANA_TABLE）から引くので、ゲームの入力判定と食い違わない。
// 空白（半角・全角）はかなではないので表に載せない。「ん」と「っ」は前後の文字で変わるので別に説明する
const SECTION_KANA: readonly {
  id: ChartSection["id"];
  title: string;
  kana: string;
}[] = [
  {
    id: "seion",
    title: "五十音",
    kana: "あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも やゆよ らりるれろ わを",
  },
  {
    id: "dakuon",
    title: "濁音・半濁音",
    kana: "がぎぐげご ざじずぜぞ だぢづでど ばびぶべぼ ぱぴぷぺぽ ゔ",
  },
  {
    id: "youon",
    title: "拗音（きゃ・しゅ・ちょなど）",
    kana: "きゃきゅきょ しゃしゅしょ ちゃちゅちょ にゃにゅにょ ひゃひゅひょ みゃみゅみょ りゃりゅりょ ぎゃぎゅぎょ じゃじゅじょ ぢゃぢゅぢょ びゃびゅびょ ぴゃぴゅぴょ",
  },
  {
    id: "foreign",
    title: "外来語などに使う音（ふぁ・てぃ・ゔぁなど）",
    kana: "きぇしぇちぇにぇひぇみぇりぇぎぇじぇびぇぴぇ ふぁふぃふぇふぉ てぃでぃとぅどぅ うぃうぇ ゔぁゔぃゔぇゔぉ",
  },
  {
    id: "small",
    title: "小さい文字を単独で打つ",
    kana: "ぁぃぅぇぉ ゃゅょゎ",
  },
  {
    id: "symbol",
    title: "長音・句読点・記号",
    kana: "ー 、。！？",
  },
];

/** かなを、1 文字か拗音などの 2 文字のまとまりに分ける（表に書いた並びのまま） */
function splitKana(kana: string): string[] {
  const units: string[] = [];
  for (const group of kana.split(" ")) {
    const chars = Array.from(group);
    for (let i = 0; i < chars.length; i += 1) {
      const pair = `${chars[i]}${chars[i + 1] ?? ""}`;
      if (KANA_TABLE[pair] !== undefined) {
        units.push(pair);
        i += 1;
      } else {
        units.push(chars[i]);
      }
    }
  }
  return units;
}

/**
 * ローマ字の早見表。ゲームが受け付けるつづりを、かなの種類ごとの表にして返す。
 * つづりはかな表から引くので、入力判定の定義を変えると表も変わる
 */
export function romajiChart(): ChartSection[] {
  return SECTION_KANA.map(({ id, title, kana }) => ({
    id,
    title,
    entries: splitKana(kana).map((unit) => ({
      kana: unit,
      spellings: KANA_TABLE[unit] ?? [],
    })),
  }));
}

/** 「ん」を打てるつづり。次の文字によって、n 1 打で済むかが変わる */
export function hatsuonSpellings(): {
  /** 次がか行・さ行・た行などで、n 1 打でも打てるとき */
  beforeConsonant: string[];
  /** 次が母音・な行・や行のとき、または言葉の最後のとき */
  otherwise: string[];
} {
  const spellingsOf = (reading: string) =>
    candidatesAt(reading, 0)
      .filter((candidate) => candidate.length === 1)
      .map((candidate) => candidate.romaji);
  return {
    beforeConsonant: spellingsOf("んか"),
    otherwise: spellingsOf("んあ"),
  };
}

/** 「っ」の次のかな next が決める、「っ」を打つ 2 通りのつづり */
export function sokuonSpellings(next: string): {
  /** 次のつづりの最初の子音を重ねて、「っ」と次のかなを一緒に打つつづり（空なら重ねられない） */
  doubled: string[];
  /** 「っ」だけを小さい「つ」として単独で打つつづり */
  single: string[];
} {
  return {
    doubled: candidatesAt(`っ${next}`, 0)
      .filter((candidate) => candidate.length > 1)
      .map((candidate) => candidate.romaji),
    single: candidatesAt("っ", 0).map((candidate) => candidate.romaji),
  };
}
