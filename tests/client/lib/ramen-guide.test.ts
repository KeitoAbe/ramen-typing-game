import { COURSES, type Course } from "@/client/lib/ramen-course";
import {
  describeBowlPrice,
  describeBreakEven,
  describeCourse,
  describePace,
  describeStreakBonus,
  describeTitles,
  maxPriceRate,
  titleAccuracyThresholds,
} from "@/client/lib/ramen-guide";

function courseOf(id: Course["id"]): Course {
  const course = COURSES.find((c) => c.id === id);
  if (!course) throw new Error(`unknown course: ${id}`);
  return course;
}

describe("describeCourse", () => {
  it("食券代を桁区切りの円で、制限時間を秒で表す", () => {
    expect(describeCourse(courseOf("nami"))).toEqual({
      priceLabel: "3,000 円",
      timeLabel: "60 秒",
      readingLengthLabel: "よみ 2〜7 文字",
    });
  });

  it("注文の長さに上限がないコースは「◯文字以上」と表す", () => {
    expect(describeCourse(courseOf("tokumori"))).toEqual({
      priceLabel: "10,000 円",
      timeLabel: "120 秒",
      readingLengthLabel: "よみ 9 文字以上",
    });
  });
});

describe("describeStreakBonus", () => {
  it("ゲームの倍率を少ない杯数から順に並べる", () => {
    expect(describeStreakBonus()).toBe(
      "3 杯目から ×1.1、5 杯目から ×1.2、10 杯目から ×1.5",
    );
  });

  it("渡した順にかかわらず杯数の少ない順に並べ、倍率は小数 1 桁で表す", () => {
    expect(
      describeStreakBonus([
        { from: 4, rate: 2 },
        { from: 2, rate: 1.5 },
      ]),
    ).toBe("2 杯目から ×1.5、4 杯目から ×2.0");
  });
});

describe("describeBreakEven", () => {
  it("食券代を制限時間で割った、1 秒あたりの金額とよみの文字数を表す", () => {
    expect(describeBreakEven(courseOf("nami"))).toEqual({
      yenPerSecondLabel: "50 円",
      kanaPerSecondLabel: "0.5 文字",
    });
  });

  it("割り切れないときは「約」を付けて丸める", () => {
    expect(describeBreakEven(courseOf("oomori"))).toEqual({
      yenPerSecondLabel: "約 56 円",
      kanaPerSecondLabel: "約 0.56 文字",
    });
    expect(describeBreakEven(courseOf("tokumori"))).toEqual({
      yenPerSecondLabel: "約 83 円",
      kanaPerSecondLabel: "約 0.83 文字",
    });
  });
});

describe("describeBowlPrice", () => {
  it("よみの文字数から定価を決め、できたて・のびかけ・のびきる直前の値段を並べる", () => {
    expect(describeBowlPrice(5)).toEqual({
      basePrice: 500,
      steps: [
        { timingLabel: "出てすぐ（できたて）", rate: 1.2, price: 600 },
        {
          timingLabel: "のびきるまでの時間の 50% が過ぎるころ",
          rate: 1,
          price: 500,
        },
        { timingLabel: "のびきる直前", rate: 0.5, price: 250 },
      ],
    });
  });

  it("値段は 10 円単位に丸める", () => {
    expect(describeBowlPrice(7).steps.map((step) => step.price)).toEqual([
      840, 700, 350,
    ]);
    expect(describeBowlPrice(3).steps[2]?.price).toBe(150);
  });
});

describe("maxPriceRate", () => {
  it("できたて・店主のおすすめ・連続の最大・閉店間際・全トッピングを掛け合わせる", () => {
    // 1.2 × 2 × 1.5 × 1.5 × 1.3 × 1.3 = 9.126
    expect(maxPriceRate()).toBe(9.1);
  });
});

describe("describeTitles", () => {
  const titles = describeTitles();

  it("称号を上の段から順に並べる", () => {
    expect(titles.map((title) => title.name)).toEqual([
      "屋台の伝説",
      "ラーメン評論家",
      "麺通",
      "常連さん",
      "腹ぺこの客",
      "通りすがりの客",
    ]);
  });

  it("お得額の下限を食券代から円にして、正確率の下限と並べる", () => {
    expect(titles[1]?.condition).toBe(
      "お得額が 並 39,000 円以上・大盛り 60,000 円以上・特盛り 50,000 円以上、かつ正確率 95% 以上",
    );
  });

  it("載っていないコースは条件に出さず、正確率の小数も落とさない", () => {
    expect(titles[0]?.condition).toBe(
      "お得額が 特盛り 70,000 円以上、かつ正確率 97.5% 以上",
    );
  });

  it("正確率の下限がない称号は、お得額だけを条件にする（下限 0 円は元が取れること）", () => {
    expect(titles[4]?.condition).toBe(
      "お得額が 並 0 円以上・大盛り 0 円以上・特盛り 0 円以上",
    );
  });

  it("どのコースにも下限がない称号は、条件なしと表す", () => {
    expect(titles[5]?.condition).toBe("なし（どの成績でも出ます）");
  });

  it("渡した規則から作る", () => {
    const [only] = describeTitles(
      [
        {
          id: "regular",
          name: "常連さん",
          remark: "毎度あり",
          minBalanceRates: { nami: 2 },
          minAccuracy: 0,
        },
      ],
      COURSES,
    );
    expect(only?.condition).toBe("お得額が 並 6,000 円以上");
  });
});

describe("describePace", () => {
  it("のびきる時間（基本 2 秒 + 1 キーにつき 1 秒）と比べた、完食の速さに応じた倍率を返す", () => {
    // 10 キーの注文は 12 秒でのびきる。毎秒 2 キーなら 5 秒（40% 過ぎ）で、できたての上乗せがまだ残る
    const pace = describePace(10, 2);
    expect(pace.seconds).toBe(5);
    expect(pace.rate).toBeCloseTo(1.2 - 0.2 * (5 / 12 / 0.5), 10);
    expect(pace.isSoggy).toBe(false);
  });

  it("のびかけに入ると定価より安く、毎秒 1 キーなら 10 秒で 0.67 倍になる", () => {
    const pace = describePace(10, 1);
    expect(pace.seconds).toBe(10);
    expect(pace.rate).toBeCloseTo(1 - 0.5 * ((10 / 12 - 0.5) / 0.5), 10);
    expect(pace.rate).toBeLessThan(1);
  });

  it("速くなるほど倍率は上がるが、できたての倍率（1.2）を超えない", () => {
    const rates = [1, 2, 3, 5, 10].map((speed) => describePace(10, speed).rate);
    expect([...rates].sort((a, b) => a - b)).toEqual(rates);
    expect(Math.max(...rates)).toBeLessThanOrEqual(1.2);
  });

  it("のびきる時間より遅いと、のびきって倍率は 0 になる", () => {
    // 毎秒 0.5 キーなら 20 秒かかり、12 秒でのびきる
    const pace = describePace(10, 0.5);
    expect(pace.isSoggy).toBe(true);
    expect(pace.rate).toBe(0);
  });
});

describe("titleAccuracyThresholds", () => {
  it("正確率の条件がある称号だけを、上の称号から順に、% で返す", () => {
    expect(titleAccuracyThresholds()).toEqual([
      { name: "屋台の伝説", percent: 97.5 },
      { name: "ラーメン評論家", percent: 95 },
      { name: "麺通", percent: 90 },
    ]);
  });
});
