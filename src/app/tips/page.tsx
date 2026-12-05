import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { pageMetadata, pageTitle, SITE_NAME } from "@/app/site-metadata";
import {
  LegalPage,
  LegalSection,
} from "@/client/components/legal-page/legal-page";
import { SOGGY_BASE_MS, SOGGY_MS_PER_KEY } from "@/client/lib/ramen-bowl";
import { COURSES } from "@/client/lib/ramen-course";
import {
  describeCourse,
  describePace,
  describeStreakBonus,
  titleAccuracyThresholds,
} from "@/client/lib/ramen-guide";
import {
  KAEDAMA_EXTENSION_MS,
  KAEDAMA_GAUGE_MAX,
} from "@/client/lib/ramen-kaedama";
import { GEKIKARA_MISS_PENALTY_MS } from "@/client/lib/ramen-topping";

const PAGE_NAME = "タイピング上達のコツ";
const PAGE_PATH = "/tips";

export function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  return pageMetadata(
    {
      title: pageTitle(PAGE_NAME),
      description: `タイピングゲーム「${SITE_NAME}」で上達するコツです。ミスをしない打ち方、連続ボーナスや替え玉を切らさないリズム、コースごとの練習の進め方を、ゲームの仕組みと結びつけて紹介します。`,
      path: PAGE_PATH,
    },
    parent,
  );
}

/** 速さと値段の例に使う、ローマ字で打つキー数と、打つ速さ（毎秒のキー数） */
const PACE_EXAMPLE_KEY_COUNT = 10;
const PACE_EXAMPLE_SPEEDS = [1, 2, 3, 5] as const;

export default function TipsPage() {
  const soggyBaseSeconds = SOGGY_BASE_MS / 1000;
  const soggyPerKeySeconds = SOGGY_MS_PER_KEY / 1000;
  const paces = PACE_EXAMPLE_SPEEDS.map((speed) =>
    describePace(PACE_EXAMPLE_KEY_COUNT, speed),
  );
  const accuracyThresholds = titleAccuracyThresholds();
  const [nami, oomori, tokumori] = COURSES.map((course) => ({
    name: course.name,
    ...describeCourse(course),
  }));

  return (
    <LegalPage siteName={SITE_NAME} title={PAGE_NAME}>
      <p>
        {SITE_NAME}
        で稼ぐコツは、実は「速く打つこと」だけではありません。ゲームの仕組みは、ミスをせずに打ち続けた人ほど得をするように作られています。このページでは、ゲームの仕組みと結びつけて、上達のための考え方と練習の進め方を紹介します。
      </p>

      <LegalSection title="まずは正確さ、速さはそのあとでいい">
        <p>ミスをすると、ゲームの中で次のことが同時に起きます。</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>連続ボーナスが途切れ、その丼は連続に数えられません</li>
          <li>替え玉のゲージが 0 に戻ります</li>
          <li>
            激辛のトッピングを選んでいると、残り時間が{" "}
            {GEKIKARA_MISS_PENALTY_MS / 1000} 秒減ります
          </li>
        </ul>
        <p>
          打つ速さが同じでも、ミスの数で、倍率のかかり方も、時間の延び方も変わります。遅くてもミスの少ない人のほうが、速くてもミスの多い人より稼げることは珍しくありません。
        </p>
        <p>
          結果の称号にも、正確率が条件に入っています。
          {accuracyThresholds
            .map(
              (threshold) => `${threshold.name}は ${threshold.percent}% 以上`,
            )
            .join("、")}
          です。上の称号を目指すなら、正確さは避けて通れません。
        </p>
      </LegalSection>

      <LegalSection title="速さと値段の関係を知っておく">
        <p>
          丼がのびきるまでの時間は、基本の {soggyBaseSeconds} 秒に、ローマ字 1
          キーにつき {soggyPerKeySeconds}{" "}
          秒を足した時間です。ここでは、ローマ字で {PACE_EXAMPLE_KEY_COUNT}{" "}
          キーの注文を、丼が出てすぐに打ち始めて、ミスなく打ち続けた場合の値段を見てみます。
        </p>
        <ul className="list-disc space-y-2 pl-6">
          {paces.map((pace) => (
            <li key={pace.keysPerSecond}>
              毎秒 {pace.keysPerSecond} キーなら、
              {Number(pace.seconds.toFixed(1))} 秒で平らげて、定価の{" "}
              {pace.rate.toFixed(2)} 倍です
            </li>
          ))}
        </ul>
        <p>
          毎秒 1
          キーのペースだと、間に合いはしますが、定価より安くなります。毎秒 2
          キー以上なら、定価より高く売れます。ただし、速くなるほど倍率は伸びにくくなるので、速さを追いかけてミスが増えるのは、割に合いません。
        </p>
        <p>
          できたての上乗せは、出てすぐに打ち切ったときにだけ大きく効きます。丼が出たら、迷わず最初のキーから打ち始めるのが、いちばん確実な稼ぎ方です。
        </p>
      </LegalSection>

      <LegalSection title="連続ボーナスを切らさない">
        <p>
          連続ボーナスは、ミスをせず、丼も下げられずに続けて平らげた杯数で決まります（
          {describeStreakBonus()}）。連続は 1 回のミスで 0
          に戻り、倍率のかからない状態からやり直しになります。
        </p>
        <p>連続を伸ばすためのコツは、次の 3 つです。</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            打つ速さを一定に保ちます。難しいつづりの前で急に遅くなったり、簡単なつづりで急に速くなったりすると、ミスが出ます。
          </li>
          <li>
            ミスをしたら、すぐに正しいキーだけを打ちます。間違ったキーは入力されず、状態は変わらないので、焦って連打する必要はありません。
          </li>
          <li>
            のびきるまでに間に合う見込みなら、焦ってミスをするより、落ち着いて打ち切ります。ミスは連続も替え玉のゲージも失うからです。
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="替え玉をためるリズム">
        <p>
          ミスをせずに {KAEDAMA_GAUGE_MAX} キー続けて打つと、替え玉で制限時間が{" "}
          {KAEDAMA_EXTENSION_MS / 1000}{" "}
          秒延びます。ゲージは丼をまたいでたまり続けるので、
          {PACE_EXAMPLE_KEY_COUNT} キーの注文なら、ノーミスで{" "}
          {KAEDAMA_GAUGE_MAX / PACE_EXAMPLE_KEY_COUNT} 杯続けると 1
          回の替え玉になります。
        </p>
        <p>
          ミスをするとゲージは 0
          に戻るので、替え玉をためるのは、連続ボーナスを伸ばすのと同じ打ち方です。ノーミスで打ち続けるほど、倍率も、制限時間も、同時に増えていきます。
        </p>
      </LegalSection>

      <LegalSection title="基本の打ち方を見直す">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            ホームポジションに指を置きます。左手の人差し指を F、右手の人差し指を
            J
            に置くと、指の位置を手元を見ずに確かめられます（多くのキーボードで、F
            と J には小さな突起があります）。
          </li>
          <li>
            キーボードを見ずに、画面の注文を見て打ちます。手元と画面を行き来すると、そのたびに打つリズムが崩れます。
          </li>
          <li>
            打ちながら、次の 1〜2
            区切りのつづりを目で先に追います。目が打っているところに追いつくと、迷って止まります。
          </li>
          <li>
            1
            つのキーは、決まった指で打ちます。同じキーを毎回違う指で打つと、覚えられません。
          </li>
          <li>
            日本語入力はオフにして、半角英数にしてから始めます。オンのままだと、打ってもローマ字として受け付けません。
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="コースごとの練習の進め方">
        <p>コースは、次の順に進めるのがおすすめです。</p>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            {nami?.name}（食券代 {nami?.priceLabel}、{nami?.timeLabel}、
            {nami?.readingLengthLabel}
            ）:
            短い注文で、ミスをしない打ち方を身につけます。連続ボーナスと替え玉を、狙って出せるようになるのが目標です。
          </li>
          <li>
            {oomori?.name}（食券代 {oomori?.priceLabel}、{oomori?.timeLabel}、
            {oomori?.readingLengthLabel}
            ）:
            注文が長くなるので、先読みの練習になります。ミスなく打ち切るために、つづりを迷わず選べるようにします。
          </li>
          <li>
            {tokumori?.name}（食券代 {tokumori?.priceLabel}、
            {tokumori?.timeLabel}、{tokumori?.readingLengthLabel}
            ）:
            長い注文が続きます。のびるまでの時間も、打つキー数に比例して長くなるので、焦る必要はありません。ペースを一定に保って、最後まで集中を切らさない練習になります。
          </li>
        </ol>
        <p>
          慣れてきたら、トッピングで難しくします。ミスが少ない人には激辛、速く打てる人にはニンニクマシマシが向いています。
        </p>
      </LegalSection>

      <LegalSection title="結果の画面で振り返る">
        <p>
          閉店後の伝票には、次の数字が出ます。1 回遊んだら、気になった項目を 1
          つだけ決めて、次のプレイで改善します。
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            正確率が低いとき:
            ミスタイプ数を見ます。速さを少し落として、正確さを優先して遊びます
          </li>
          <li>
            のびて下げられた丼が多いとき:
            打ち始めが遅い可能性があります。丼が出たら、すぐ最初のキーを打ちます
          </li>
          <li>
            最大連続杯数が伸びないとき:
            ミスの出る場所に偏りがないかを、苦手なキーで確かめます
          </li>
          <li>
            平均打鍵数が伸びないとき:
            正確率が十分高いことを確かめてから、速さを少しずつ上げます
          </li>
        </ul>
        <p>
          結果画面には、打ち間違えの多いキーが多い順に出ます。同じキーで何度もミスをするなら、そのかなには別のつづりがないかを、早見表で探してみてください。たとえば「し」は
          shi だけでなく si
          でも打てます。打ちやすいつづりに変えるだけで、ミスが減ることがあります。
        </p>
      </LegalSection>

      <LegalSection title="あわせて読みたい">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <Link
              href="/rules"
              className="underline underline-offset-4 hover:text-yatai-amber"
            >
              ゲームのルール
            </Link>
          </li>
          <li>
            <Link
              href="/romaji"
              className="underline underline-offset-4 hover:text-yatai-amber"
            >
              ローマ字の早見表
            </Link>
          </li>
        </ul>
      </LegalSection>
    </LegalPage>
  );
}
