import {
  bowlPriceRate,
  FRESH_PRICE_RATE,
  isSoggy,
  MIN_PRICE_RATE,
  roundPrice,
  SOGGY_START_RATIO,
  soggyLimitMs,
} from "@/client/lib/ramen-bowl";
import { CLOSING_RUSH_PRICE_RATE } from "@/client/lib/ramen-closing-rush";
import { COURSES, type Course } from "@/client/lib/ramen-course";
import { PRICE_PER_KANA } from "@/client/lib/ramen-result";
import { SPECIAL_BOWL_PRICE_RATE } from "@/client/lib/ramen-special-bowl";
import { STREAK_PRICE_RATES } from "@/client/lib/ramen-streak";
import { TITLE_RULES, type TitleRule } from "@/client/lib/ramen-title";
import { TOPPING_PRICE_RATE, TOPPINGS } from "@/client/lib/ramen-topping";
import type { Order } from "@/types/order";

/** 紹介の文章に載せる、コースの食券代・制限時間・注文の長さ */
export type CourseGuide = {
  priceLabel: string;
  timeLabel: string;
  readingLengthLabel: string;
};

/**
 * コースの設定を紹介の文章に載せる形にする。
 * 文章に数字を書き写さず、ゲームの設定から作って食い違わないようにする
 */
export function describeCourse(course: Course): CourseGuide {
  const { minReadingLength, maxReadingLength } = course;
  return {
    priceLabel: `${course.price.toLocaleString("ja-JP")} 円`,
    timeLabel: `${course.timeLimitMs / 1000} 秒`,
    readingLengthLabel: Number.isFinite(maxReadingLength)
      ? `よみ ${minReadingLength}〜${maxReadingLength} 文字`
      : `よみ ${minReadingLength} 文字以上`,
  };
}

/** 連続ボーナスの倍率を、少ない杯数から順に「3 杯目から ×1.1」の形で並べる */
export function describeStreakBonus(
  rates: readonly { from: number; rate: number }[] = STREAK_PRICE_RATES,
): string {
  return [...rates]
    .sort((a, b) => a.from - b.from)
    .map(({ from, rate }) => `${from} 杯目から ×${rate.toFixed(1)}`)
    .join("、");
}

/** 小数を、割り切れないときだけ「約」を付けて表す（digits は小数の桁数） */
function approximately(value: number, digits: number): string {
  const rounded = Number(value.toFixed(digits));
  return Number.isInteger(value) || rounded === value
    ? String(rounded)
    : `約 ${rounded}`;
}

/** 食券代の元を取るための、1 秒あたりに稼ぐ金額の目安 */
export type BreakEvenGuide = {
  /** 1 秒あたりに稼ぐ金額（「50 円」「約 56 円」の形） */
  yenPerSecondLabel: string;
  /** 定価の丼で数えた、1 秒あたりに平らげるよみの文字数（「0.5 文字」「約 0.56 文字」の形） */
  kanaPerSecondLabel: string;
};

/**
 * 食券代を制限時間で割った、元を取るための目安。
 * できたての上乗せや各種の倍率は含めず、定価（よみ 1 文字の値段）だけで数える
 */
export function describeBreakEven(course: Course): BreakEvenGuide {
  const yenPerSecond = course.price / (course.timeLimitMs / 1000);
  return {
    yenPerSecondLabel: `${approximately(yenPerSecond, 0)} 円`,
    kanaPerSecondLabel: `${approximately(yenPerSecond / PRICE_PER_KANA, 2)} 文字`,
  };
}

/** 丼の値段が、完食のタイミングで変わっていく 1 点 */
export type BowlPriceStep = {
  /** どのタイミングで平らげたか */
  timingLabel: string;
  rate: number;
  /** その倍率での値段（10 円単位に丸める） */
  price: number;
};

/**
 * よみが readingLength 文字の丼の、完食のタイミングごとの値段。
 * 出てすぐ（できたて）→ のびかけの手前 → のびきる直前の 3 点で見せる
 */
export function describeBowlPrice(readingLength: number): {
  basePrice: number;
  steps: BowlPriceStep[];
} {
  const basePrice = readingLength * PRICE_PER_KANA;
  const startPercent = SOGGY_START_RATIO * 100;
  const points = [
    { timingLabel: "出てすぐ（できたて）", rate: FRESH_PRICE_RATE },
    {
      timingLabel: `のびきるまでの時間の ${startPercent}% が過ぎるころ`,
      rate: 1,
    },
    { timingLabel: "のびきる直前", rate: MIN_PRICE_RATE },
  ];
  return {
    basePrice,
    steps: points.map(({ timingLabel, rate }) => ({
      timingLabel,
      rate,
      price: roundPrice(basePrice * rate),
    })),
  };
}

/**
 * 値段の倍率がすべて重なったときの、定価に対する倍率（小数 1 桁に丸める）。
 * できたて・店主のおすすめ・連続ボーナスの最大・閉店間際・全トッピングを掛け合わせる
 */
export function maxPriceRate(): number {
  const maxStreakRate = Math.max(...STREAK_PRICE_RATES.map((r) => r.rate));
  const rate =
    FRESH_PRICE_RATE *
    SPECIAL_BOWL_PRICE_RATE *
    maxStreakRate *
    CLOSING_RUSH_PRICE_RATE *
    TOPPING_PRICE_RATE ** TOPPINGS.length;
  return Number(rate.toFixed(1));
}

/** 結果の称号と、その称号が出る条件 */
export type TitleGuide = {
  name: string;
  remark: string;
  condition: string;
};

/**
 * 称号の条件を、コースごとのお得額の下限（食券代に対する割合を円にしたもの）と、正確率の下限の文章にする。
 * お得額の下限が 0 円なら元が取れること、どのコースにも下限がなければ条件なしを表す
 */
function describeTitleCondition(rule: TitleRule, courses: readonly Course[]) {
  const balances = courses.flatMap((course) => {
    const rate = rule.minBalanceRates[course.id];
    if (rate === undefined || !Number.isFinite(rate)) return [];
    return [
      `${course.name} ${(rate * course.price).toLocaleString("ja-JP")} 円以上`,
    ];
  });
  if (balances.length === 0) return "なし（どの成績でも出ます）";
  const accuracy =
    rule.minAccuracy > 0
      ? `、かつ正確率 ${Number((rule.minAccuracy * 100).toFixed(1))}% 以上`
      : "";
  return `お得額が ${balances.join("・")}${accuracy}`;
}

/** 称号を、上の段から順に、条件の文章と並べる */
export function describeTitles(
  rules: readonly TitleRule[] = TITLE_RULES,
  courses: readonly Course[] = COURSES,
): TitleGuide[] {
  return rules.map((rule) => ({
    name: rule.name,
    remark: rule.remark,
    condition: describeTitleCondition(rule, courses),
  }));
}

/** 打つ速さごとの、1 杯を平らげるまでの時間と値段の倍率 */
export type PaceGuide = {
  keysPerSecond: number;
  /** 出てから平らげるまでの時間（秒） */
  seconds: number;
  /** 定価に対する値段の倍率。のびきっていたら 0 */
  rate: number;
  /** のびきって下げられるか */
  isSoggy: boolean;
};

/**
 * ローマ字で keyCount キー打つ丼を、毎秒 keysPerSecond キーで打ち続けて平らげたときの値段の倍率。
 * 丼が出てすぐに打ち始め、ミスはしないものとする。倍率はゲームの計算（bowlPriceRate）で求める
 */
export function describePace(
  keyCount: number,
  keysPerSecond: number,
): PaceGuide {
  // 「あ」は 1 キー（a）で打てるので、keyCount 個並べればちょうど keyCount キーの注文になる
  const order: Order = {
    id: "pace-example",
    text: "",
    reading: "あ".repeat(keyCount),
  };
  const elapsedMs = (keyCount / keysPerSecond) * 1000;
  const limitMs = soggyLimitMs(order);
  return {
    keysPerSecond,
    seconds: elapsedMs / 1000,
    rate: bowlPriceRate(order, elapsedMs, limitMs),
    isSoggy: isSoggy(order, elapsedMs, limitMs),
  };
}

/** 称号ごとの、必要な正確率（%）。条件のない称号は載せない。上の称号から順に並べる */
export function titleAccuracyThresholds(
  rules: readonly TitleRule[] = TITLE_RULES,
): { name: string; percent: number }[] {
  return rules
    .filter((rule) => rule.minAccuracy > 0)
    .map((rule) => ({
      name: rule.name,
      percent: Number((rule.minAccuracy * 100).toFixed(1)),
    }));
}
