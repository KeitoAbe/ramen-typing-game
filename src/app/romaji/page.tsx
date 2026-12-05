import type { Metadata, ResolvingMetadata } from "next";
import { pageMetadata, pageTitle, SITE_NAME } from "@/app/site-metadata";
import {
  LegalPage,
  LegalSection,
} from "@/client/components/legal-page/legal-page";
import {
  hatsuonSpellings,
  romajiChart,
  sokuonSpellings,
} from "@/client/lib/romaji/chart";

const PAGE_NAME = "ローマ字の早見表";
const PAGE_PATH = "/romaji";

export function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  return pageMetadata(
    {
      title: pageTitle(PAGE_NAME),
      description: `タイピングゲーム「${SITE_NAME}」で打てるローマ字のつづりの早見表です。「し」は shi・si・ci のどれでも打てる、「ん」「っ」はどう打つか、といった疑問に答えます。`,
      path: PAGE_PATH,
    },
    parent,
  );
}

/** 表の前に置く、かなの種類ごとの説明 */
const SECTION_NOTES = {
  seion:
    "いちばん基本になる表です。「し」「ち」「つ」「ふ」のように、1 つの音を複数のつづりで打てるものがあります。左のつづりが画面に出る標準のつづりで、右に並ぶつづりも同じように使えます。",
  dakuon:
    "濁点・半濁点のつくかなです。「じ」は ji でも zi でも打てます。「ぢ」と「づ」は、「じ」「ず」とは別のつづり（di・du）なので、取り違えないようにしてください。",
  youon:
    "「ゃ」「ゅ」「ょ」がつくかなです。「きゃ」は kya のように、子音 + y + 母音の形で打てます。「しゃ」は sha でも sya でも、「ちゃ」は cha でも tya でも打てます。",
  foreign:
    "「ふぁ」「てぃ」「ゔぁ」のように、外来語や擬音に使うかなです。注文にあまり出てこない音もありますが、打てるつづりはすべて載せています。",
  small:
    "小さい「ぁ」「ゃ」などを、単独で打つときのつづりです。x か l で始めます。たとえば小さい「ゃ」は xya でも lya でも打てます。ふつうは「きゃ」のように前のかなと一緒に打つので、単独で使う場面は多くありません。",
  symbol:
    "伸ばす音「ー」はハイフン（-）で打ちます。句読点と記号は、それぞれ半角の , . ! ? を打ちます。",
} as const;

export default function RomajiPage() {
  const chart = romajiChart();
  const hatsuon = hatsuonSpellings();
  const sokuonExamples = ["か", "ち", "し", "ぱ"].map((next) => ({
    next,
    ...sokuonSpellings(next),
  }));
  const [smallTsu] = sokuonSpellings("あ").single;

  return (
    <LegalPage siteName={SITE_NAME} title={PAGE_NAME}>
      <p>
        {SITE_NAME}
        では、注文のひらがなをローマ字で打ちます。このページは、ゲームが受け付けるローマ字のつづりを一覧にした早見表です。表に載っているつづりは、ゲームの入力判定が使っているかな表から作っているので、載っているとおりに打てば、ゲームでも入力できます。ゲームが受け付けるのは、この表のつづりと、後ろで説明する「ん」「っ」の打ち方だけです。
      </p>

      <LegalSection title="打ち方の基本">
        <p>
          同じ音に複数のつづりがあるときは、どれで打ってもかまいません。たとえば「し」は
          shi・si・ci
          のどれでも打てます。途中まで打ったつづりに合うものがあるあいだは、そのまま続けられます。s
          を打ったあとに h か i のどちらでも続けられる、という具合です。
        </p>
        <p>
          画面に出る注文の下のローマ字は、標準のつづり（表の左端のもの）です。標準と違うつづりで打ち始めると、打ち始めたつづりに合わせて、残りのローマ字の表示が切り替わります。自分が打ちやすいつづりで打って問題ありません。
        </p>
        <p>
          英字は、大文字でも小文字でも同じに扱います。Shift を押していても、Caps
          Lock がオンになっていても、打ったキーの英字として受け付けます。
        </p>
        <p>
          打つ前に、日本語入力（IME）をオフにして、半角英数にしてください。日本語入力がオンのままだと、キーを打ってもローマ字として受け付けず、案内が出ます。この案内は、ミスとしては数えません。
        </p>
      </LegalSection>

      {chart.map((section) => (
        <LegalSection key={section.id} title={section.title}>
          <p>{SECTION_NOTES[section.id]}</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
            {section.entries.map((entry) => (
              <div
                key={entry.kana}
                className="border-yatai-kinari/20 border-b border-dashed pb-2"
              >
                <dt className="text-lg leading-heading font-bold">
                  {entry.kana}
                </dt>
                <dd className="font-mono text-sm break-all tabular-nums">
                  {entry.spellings.join(" / ")}
                </dd>
              </div>
            ))}
          </dl>
        </LegalSection>
      ))}

      <LegalSection title="「ん」の打ち方">
        <p>
          「ん」は、次の文字によって打ち方が変わります。次がか行・さ行・た行・は行・ま行・ら行・わ行などのときは、n
          を 1 回打つだけで「ん」になります（
          {hatsuon.beforeConsonant.join(" / ")} のどれでも打てます）。
        </p>
        <p>
          次が母音（あ・い・う・え・お）・な行・や行のとき、そして言葉の最後に「ん」が来るときは、n
          を 1 回では確定しないので、{hatsuon.otherwise.join(" / ")}{" "}
          のどれかで打ちます。たとえば「こんや」は konnya、「らーめん」は
          ra-menn と、n を 2 回打ちます。n を 1
          回だけ打って次へ進もうとすると、ミスになります。
        </p>
        <p>
          n'
          のアポストロフィは半角です。ふつうは使いませんが、打てるつづりとして用意しています。
        </p>
      </LegalSection>

      <LegalSection title="「っ」（小さい「つ」）の打ち方">
        <p>
          「っ」は、次のかなの最初の子音を重ねて、次のかなと一緒に打てます。たとえば「っか」は
          kka です。例を挙げます。
        </p>
        <ul className="list-disc space-y-2 pl-6">
          {sokuonExamples.map(({ next, doubled }) => (
            <li key={next}>
              「っ{next}」は {doubled.join(" / ")}
            </li>
          ))}
        </ul>
        <p>
          次のかなが母音（あ行）や「な行」「ん」で始まるときは、子音を重ねられません。その場合は、「っ」だけを{" "}
          {sokuonSpellings("あ").single.join(" / ")}{" "}
          のどれかで単独で打ちます。たとえば「あっあ」は a{smallTsu} a
          の順です。重ねて打つつづりは、次のかなの最初のキーを 2
          回打つので、打ち間違いに気をつけてください。
        </p>
      </LegalSection>

      <LegalSection title="つまずきやすい例">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            「ち」は chi と ti、「つ」は tsu と tu、「ふ」は fu と hu、「じ」は
            ji と zi が使えます。ヘボン式でも訓令式でも、慣れたほうで打てます。
          </li>
          <li>「を」は wo です。「お」の o と取り違えないでください。</li>
          <li>
            「ぢ」は di、「づ」は du です。「じ」の ji・「ず」の zu
            と区別して打ちます。
          </li>
          <li>
            「ー」は、ひらがなの注文の中でも -
            で打ちます。ハイフンのキーの位置は、キーボードの配列によって違います。
          </li>
          <li>
            「ゔ」は vu、「ゔぁ」は va です。まれにしか出てきませんが、v
            のキーを使います。
          </li>
        </ul>
        <p>
          打ち間違えたキーは、結果の画面に「苦手なキー」として出ます。苦手なつづりが分かったら、この表で別のつづりを探すと、打ちやすいものが見つかるかもしれません。
        </p>
      </LegalSection>
    </LegalPage>
  );
}
