import {
  hatsuonSpellings,
  romajiChart,
  sokuonSpellings,
} from "@/client/lib/romaji/chart";
import { KANA_TABLE } from "@/client/lib/romaji/kana-table";
import {
  createTypingState,
  inputKey,
  isComplete,
} from "@/client/lib/romaji/typing";

/** keys を順に打ち、すべて受け付けられて打ち終わったか */
function canType(reading: string, keys: string): boolean {
  let state = createTypingState(reading);
  for (const key of keys) {
    const result = inputKey(state, key);
    if (!result.accepted) return false;
    state = result.state;
  }
  return isComplete(state);
}

describe("romajiChart", () => {
  const chart = romajiChart();
  const entries = chart.flatMap((section) => section.entries);

  it("かなの種類ごとの表を、五十音から記号の順に返す", () => {
    expect(chart.map((section) => section.id)).toEqual([
      "seion",
      "dakuon",
      "youon",
      "foreign",
      "small",
      "symbol",
    ]);
  });

  it("かな表のかなを、空白を除いてすべて 1 回ずつ載せる", () => {
    const expected = Object.keys(KANA_TABLE)
      .filter((kana) => kana.trim() !== "")
      .sort();
    expect(entries.map((entry) => entry.kana).sort()).toEqual(expected);
  });

  it("どのかなにも、かな表と同じつづりが並ぶ（先頭が標準のつづり）", () => {
    const mismatched = entries
      .filter(
        ({ kana, spellings }) =>
          spellings.length === 0 ||
          spellings.join() !== KANA_TABLE[kana]?.join(),
      )
      .map((entry) => entry.kana);
    expect(mismatched).toEqual([]);
  });

  it("表に載っているつづりは、すべてゲームの入力判定で打ち切れる", () => {
    const untypable = entries.flatMap(({ kana, spellings }) =>
      spellings
        .filter((spelling) => !canType(kana, spelling))
        .map((spelling) => `${kana} → ${spelling}`),
    );
    expect(untypable).toEqual([]);
  });
});

describe("hatsuonSpellings", () => {
  it("次がか行などなら n 1 打も使え、母音・な行・や行・語末なら nn などに限る", () => {
    expect(hatsuonSpellings()).toEqual({
      beforeConsonant: ["n", "nn", "n'", "xn"],
      otherwise: ["nn", "n'", "xn"],
    });
  });

  it("説明どおりに、ゲームで打てる", () => {
    expect(canType("こんか", "konka")).toBe(true);
    expect(canType("こんや", "konya")).toBe(false);
    expect(canType("こんや", "konnya")).toBe(true);
    expect(canType("らーめん", "ra-men")).toBe(false);
    expect(canType("らーめん", "ra-menn")).toBe(true);
  });
});

describe("sokuonSpellings", () => {
  it("次のかなの最初の子音を重ねるつづりと、「っ」を単独で打つつづりを返す", () => {
    expect(sokuonSpellings("か")).toEqual({
      doubled: ["kka", "cca"],
      single: ["xtu", "ltu", "xtsu", "ltsu"],
    });
    expect(sokuonSpellings("し").doubled).toEqual(["sshi", "ssi", "cci"]);
    expect(sokuonSpellings("ち").doubled).toEqual(["cchi", "tti"]);
  });

  it("母音で始まるかなの前では、子音を重ねられない", () => {
    expect(sokuonSpellings("あ").doubled).toEqual([]);
  });

  it("重ねて打つつづりも、単独のつづりも、ゲームで打てる", () => {
    expect(canType("っか", "kka")).toBe(true);
    expect(canType("っか", "xtuka")).toBe(true);
    expect(canType("あっあ", "axtua")).toBe(true);
    expect(canType("あっあ", "aaa")).toBe(false);
  });
});
