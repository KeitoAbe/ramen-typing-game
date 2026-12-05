import type { Metadata, ResolvingMetadata } from "next";
import { pageMetadata, pageTitle, SITE_NAME } from "@/app/site-metadata";
import {
  LegalPage,
  LegalSection,
} from "@/client/components/legal-page/legal-page";
import {
  SOGGY_BASE_MS,
  SOGGY_MS_PER_KEY,
  SOGGY_START_RATIO,
} from "@/client/lib/ramen-bowl";
import {
  CLOSING_RUSH_PRICE_RATE,
  CLOSING_RUSH_SOGGY_RATE,
  CLOSING_RUSH_THRESHOLD_MS,
} from "@/client/lib/ramen-closing-rush";
import { COURSES } from "@/client/lib/ramen-course";
import {
  describeBowlPrice,
  describeBreakEven,
  describeCourse,
  describeStreakBonus,
  describeTitles,
  maxPriceRate,
} from "@/client/lib/ramen-guide";
import {
  KAEDAMA_EXTENSION_MS,
  KAEDAMA_GAUGE_MAX,
} from "@/client/lib/ramen-kaedama";
import { PRICE_PER_KANA } from "@/client/lib/ramen-result";
import {
  SPECIAL_BOWL_CHANCE,
  SPECIAL_BOWL_PRICE_RATE,
} from "@/client/lib/ramen-special-bowl";
import {
  GEKIKARA_MISS_PENALTY_MS,
  NINNIKU_SOGGY_RATE,
  TOPPING_PRICE_RATE,
} from "@/client/lib/ramen-topping";

const PAGE_NAME = "ゲームのルール";
const PAGE_PATH = "/rules";

export function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  return pageMetadata(
    {
      title: pageTitle(PAGE_NAME),
      description: `タイピングゲーム「${SITE_NAME}」のルールを詳しく解説します。コースの違い、丼の値段とのびる時間、連続ボーナスや替え玉、トッピング、結果の称号の条件まで。`,
      path: PAGE_PATH,
    },
    parent,
  );
}

/** 解説に例として出す丼のよみの文字数 */
const EXAMPLE_READING_LENGTH = 5;
/** 解説に例として出す注文を、ローマ字で打つキー数 */
const EXAMPLE_KEY_COUNT = 10;

export default function RulesPage() {
  const bowl = describeBowlPrice(EXAMPLE_READING_LENGTH);
  const soggyBaseSeconds = SOGGY_BASE_MS / 1000;
  const soggyPerKeySeconds = SOGGY_MS_PER_KEY / 1000;
  const exampleSoggySeconds =
    soggyBaseSeconds + EXAMPLE_KEY_COUNT * soggyPerKeySeconds;
  const startPercent = SOGGY_START_RATIO * 100;
  const specialBowlInterval = Math.round(1 / SPECIAL_BOWL_CHANCE);

  return (
    <LegalPage siteName={SITE_NAME} title={PAGE_NAME}>
      <p>
        {SITE_NAME}
        は、夜のラーメン屋台に出てくる注文をローマ字で打って、丼を平らげていくタイピングゲームです。最初に券売機で食券（コース）を買うと、制限時間のあいだ食べ放題。閉店までに平らげた丼の値段の合計が「お会計」になり、お会計が食券代を上回れば「お得」、届かなければ「損」になります。
      </p>
      <p>
        このページでは、お会計がどう決まるのか、どのコースを選べばよいのか、結果の称号がどんな条件で出るのかを、ゲームの設定のとおりに説明します。数字はゲームの設定から出しているので、遊んでいる内容と食い違いません。
      </p>

      <LegalSection title="コースの選び方">
        <p>
          コースは並・大盛り・特盛りの 3
          つです。食券代が高いコースほど制限時間が長く、出てくる注文も長くなります。
        </p>
        <ul className="space-y-3">
          {COURSES.map((course) => {
            const guide = describeCourse(course);
            const breakEven = describeBreakEven(course);
            return (
              <li key={course.id}>
                <h3 className="leading-heading font-bold">{course.name}</h3>
                <p className="mt-1">
                  食券代は {guide.priceLabel}、食べ放題は {guide.timeLabel}
                  、注文は{guide.readingLengthLabel}
                  です。元を取るには、1 秒あたり {breakEven.yenPerSecondLabel}
                  、定価の丼にして 1 秒あたりよみ {breakEven.kanaPerSecondLabel}
                  ぶんを平らげる必要があります。
                </p>
              </li>
            );
          })}
        </ul>
        <p>
          この目安は、できたての上乗せや各種のボーナスを含めない、定価だけで数えた値です。実際には次に説明する倍率がかかるので、目安より少ないペースでも元が取れることがあります。逆に、ミスが多くて連続が続かないと、目安より多く打たないと届きません。
        </p>
        <p>
          長い注文は 1
          杯の値段が高い反面、打ち切るまでに時間がかかります。短い注文を次々に平らげるほうが得なのか、長い注文でまとめて稼ぐほうが得なのかは、コースの注文の長さと、自分の打つ速さで変わります。まずは並で、ミスをしない打ち方を身につけるのがおすすめです。
        </p>
      </LegalSection>

      <LegalSection title="丼の値段は、完食の速さで変わる">
        <p>
          丼の定価は、よみ 1 文字につき {PRICE_PER_KANA} 円です。たとえばよみが{" "}
          {EXAMPLE_READING_LENGTH} 文字の注文なら、定価は{" "}
          {bowl.basePrice.toLocaleString("ja-JP")}{" "}
          円。ただし、実際に売れる値段は、丼が出てから平らげるまでの速さで上下します。
        </p>
        <ul className="space-y-2">
          {bowl.steps.map((step) => (
            <li key={step.timingLabel}>
              {step.timingLabel}に平らげると、定価の {step.rate} 倍で{" "}
              {step.price.toLocaleString("ja-JP")} 円です。
            </li>
          ))}
        </ul>
        <p>
          できたてのうちは定価より高く、のびきるまでの時間の {startPercent}%
          を過ぎると定価より安くなっていきます。のびきった丼は下げられて、お会計には入りません。しかも下げられると連続ボーナスが途切れます。出てすぐに打ち始めることが、いちばんの得になります。
        </p>
      </LegalSection>

      <LegalSection title="麺がのびるまでの時間">
        <p>
          丼がのびきるまでの時間は、ローマ字で打つキー数に比例します。基本の{" "}
          {soggyBaseSeconds} 秒に、1 キーにつき {soggyPerKeySeconds}{" "}
          秒を足した時間です。たとえばローマ字で {EXAMPLE_KEY_COUNT}{" "}
          キーの注文なら、{exampleSoggySeconds} 秒でのびきります。
        </p>
        <p>
          打つキー数に合わせて猶予が増えるので、長い注文でも、毎秒 1
          キーのペースで打てれば間に合うように作られています。ただし、閉店間際やニンニクマシマシでは、この時間が短くなります（後述）。
        </p>
      </LegalSection>

      <LegalSection title="値段が上がるボーナス">
        <p>
          丼の値段には、次の倍率がかかることがあります。倍率は足し算ではなく、掛け算で重なります。
        </p>
        <ul className="space-y-3">
          <li>
            <h3 className="leading-heading font-bold">連続ボーナス</h3>
            <p className="mt-1">
              ミスをせず、丼も下げられずに続けて平らげた杯数が増えると、値段に倍率がかかります（
              {describeStreakBonus()}）。ミスを 1
              回でもした丼は、平らげても連続に数えません。
            </p>
          </li>
          <li>
            <h3 className="leading-heading font-bold">店主のおすすめ</h3>
            <p className="mt-1">
              およそ {specialBowlInterval} 杯に 1
              杯、「店主のおすすめ」の特別な丼が出ます。値段は{" "}
              {SPECIAL_BOWL_PRICE_RATE}{" "}
              倍です。見つけたら、できたてのうちに平らげるのが得です。
            </p>
          </li>
          <li>
            <h3 className="leading-heading font-bold">閉店間際</h3>
            <p className="mt-1">
              残り時間が {CLOSING_RUSH_THRESHOLD_MS / 1000}{" "}
              秒以下になると「閉店間際」です。このあいだに平らげた丼は{" "}
              {CLOSING_RUSH_PRICE_RATE}{" "}
              倍で売れます。一方で、閉店間際に出た丼は、のびきるまでの時間が{" "}
              {CLOSING_RUSH_SOGGY_RATE}{" "}
              倍に短くなります。稼ぎどきですが、焦ってミスをすると連続が途切れます。
            </p>
          </li>
          <li>
            <h3 className="leading-heading font-bold">できたての上乗せ</h3>
            <p className="mt-1">
              出てすぐに平らげると、定価の {bowl.steps[0]?.rate} 倍になります。
            </p>
          </li>
        </ul>
        <p>
          これらがすべて重なると、定価のおよそ {maxPriceRate()}{" "}
          倍まで値段が上がります。連続ボーナスはミスをしないことが条件なので、正確に打つことがそのまま稼ぎに結びつきます。
        </p>
      </LegalSection>

      <LegalSection title="替え玉で制限時間を延ばす">
        <p>
          ミスをせずに {KAEDAMA_GAUGE_MAX}{" "}
          キー続けて打つと、替え玉になります。替え玉では、制限時間が{" "}
          {KAEDAMA_EXTENSION_MS / 1000}{" "}
          秒延びます。ミスをすると、たまったゲージは 0
          に戻ります。何度でも替え玉は繰り返せるので、ミスの少ない人ほど、長く食べ続けられます。
        </p>
        <p>
          閉店間際に入っていても、替え玉で残り時間が戻れば、通常の状態に戻ります。
        </p>
      </LegalSection>

      <LegalSection title="ミスをすると起きること">
        <p>
          間違ったキーは入力されず、状態は変わりません。正しいキーを打ち直せば、そのまま続けられます。ただし、ミスにはペナルティがあります。
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>連続ボーナスが途切れ、その丼は連続に数えません</li>
          <li>替え玉のゲージが 0 に戻ります</li>
          <li>結果画面で、打ち間違えの多いキーとして数えられます</li>
        </ul>
        <p>
          日本語入力がオンのままキーを押したときは、ミスには数えません。案内が出るので、半角英数に切り替えてください。
        </p>
      </LegalSection>

      <LegalSection title="トッピングで難しくする">
        <p>
          食券を買ったあとに、トッピングを足せます。難しくなる代わりに、平らげた丼がどれも{" "}
          {TOPPING_PRICE_RATE} 倍で売れます。2 つ選ぶと {TOPPING_PRICE_RATE}{" "}
          倍が 2 回かかります。
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            激辛: ミスをするたびに、残り時間が {GEKIKARA_MISS_PENALTY_MS / 1000}{" "}
            秒減ります。使い切るとその場で閉店です
          </li>
          <li>
            ニンニクマシマシ: どの丼も、のびきるまでの時間が{" "}
            {NINNIKU_SOGGY_RATE} 倍になります
          </li>
        </ul>
        <p>
          ミスの少ない人には激辛が、速く打てる人にはニンニクマシマシが向いています。慣れないうちは、トッピングなしで遊んで、自分の正確さと速さを確かめましょう。
        </p>
      </LegalSection>

      <LegalSection title="結果の称号">
        <p>
          閉店すると伝票が出て、損得・速さ・苦手なキーと一緒に、称号が 1
          つ贈られます。称号は、食券代に対するお得額と、正確率で決まります。お得額とは、お会計から食券代を引いた金額のことです。
        </p>
        <ul className="space-y-3">
          {describeTitles().map((title) => (
            <li key={title.name}>
              <h3 className="leading-heading font-bold">{title.name}</h3>
              <p className="mt-1">
                条件: {title.condition}。店主の一言は「{title.remark}」。
              </p>
            </li>
          ))}
        </ul>
        <p>
          条件に挙がっていないコースでは、その称号は出ません。上の称号ほど、お得額と正確率の両方が必要です。ミスなく連続を伸ばして、閉店間際に稼ぐのが近道です。
        </p>
      </LegalSection>
    </LegalPage>
  );
}
