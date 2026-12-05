import { NextRequest, NextResponse } from 'next/server';

interface RakutenItem {
  itemName: string;
  itemPrice: number;
  itemUrl: string;
  affiliateUrl?: string;
  imageUrl?: string;
  shopName?: string;
  reviewAverage?: number;
  reviewCount?: number;
  categoryKeyword?: string;
}

function extractKeywords(raw: string): string[] {
  if (raw.includes('ススキ') && raw.includes('月見')) {
    return ['ススキ', 'お月見 花'];
  }
  const parts = raw
    .split(/[＆&、,／/]|(?:\s+and\s+)/)
    .map((p) => p.replace(/（.*?）|\(.*?\)/g, '').trim())
    .filter((p) => p.length > 0);
  return parts.length > 0 ? Array.from(new Set(parts)) : ['誕生花'];
}

const FRUIT_FOOD_QUERY_MAP: Record<string, string[]> = {
  'レモン': ['国産 レモン 果物', 'レモン フルーツ', '瀬戸内 レモン'],
  'ナシ': ['梨 フルーツ', '和梨 果物', '梨 ギフト'],
  'なし': ['梨 フルーツ', '和梨 果物', '梨 ギフト'],
  'リンゴ': ['りんご フルーツ', '青森 りんご 果物', 'りんご ギフト'],
  'ヒメリンゴ': ['姫りんご 果物', 'アルプス乙女 りんご', '姫りんご'],
  'さくらんぼ': ['さくらんぼ フルーツ', '佐藤錦 さくらんぼ', 'さくらんぼ ギフト'],
  'モモ': ['桃 フルーツ', '白桃 果物', '桃 ギフト'],
  'スモモ': ['すもも フルーツ', 'プラム 果物', 'すもも'],
  'ブドウ': ['ぶどう フルーツ', 'シャインマスカット ぶどう', 'ぶどう 果物'],
  'メロン': ['メロン フルーツ', 'マスクメロン 果物', 'メロン ギフト'],
  'イチゴ': ['いちご フルーツ', 'あまおう いちご', '苺 ギフト'],
  'ワイルドストロベリー': ['ワイルドストロベリー ジャム', '野いちご ジャム', 'ワイルドストロベリー'],
  'キンカン': ['きんかん 果物', '完熟金柑 たまたま', '金柑 フルーツ'],
  'イチジク': ['いちじく フルーツ', '無花果 果物', 'いちじく スイーツ'],
  'ザクロ': ['ざくろ フルーツ', 'ザクロ ジュース', 'ざくろ 果実'],
  'アンズ': ['あんず 果物', 'アプリコット ドライフルーツ', 'あんず ジャム'],
  'カリン': ['かりん 果実', 'カリン 果物', 'かりん はちみつ'],
  'ヤマモモ': ['やまもも 果実', 'ヤマモモ ジャム', 'やまもも フルーツ'],
  'ラズベリー': ['ラズベリー フルーツ', '木苺 スイーツ', 'ラズベリー ジャム'],
  'ブラックベリー': ['ブラックベリー フルーツ', 'ブラックベリー ジャム', 'ブラックベリー'],
  'フェイジョア': ['フェイジョア 果実', 'フェイジョア フルーツ', 'フェイジョア'],
  'スグリ': ['赤すぐり フルーツ', 'カシス フルーツ', 'スグリ ジャム'],
  'びっくりグミ': ['グミの実 果実', 'びっくりグミ', 'グミ ジャム'],
  'カカオ': ['カカオ チョコレート', 'ハイカカオ チョコ', 'カカオ スイーツ'],
  'パイナップル': ['パイナップル フルーツ', '沖縄 パイナップル', 'パイナップル 果物'],
  '文旦': ['土佐文旦 果物', '文旦 フルーツ', '文旦'],
  'バナナ': ['バナナ フルーツ', 'バナナ スイーツ', '国産 バナナ'],
  'ジューンベリー': ['ジューンベリー ジャム', 'ジューンベリー 果実', 'ジューンベリー'],
  'ナツメ': ['なつめ ドライフルーツ', 'なつめ 食べる', 'なつめ 薬膳'],
  'サンザシ': ['さんざし フルーツ', 'さんざし ドリンク', 'サンザシ 菓子'],
  'トマト': ['フルーツトマト 野菜', 'トマト 食品', 'ミニトマト'],
  'ナス': ['なす 野菜', '水なす グルメ', '茄子 食品'],
  'カボチャ': ['かぼちゃ 野菜', 'かぼちゃ スイーツ', '栗かぼちゃ'],
  'ジャガイモ': ['じゃがいも 野菜', 'インカのめざめ じゃがいも', '北海道 じゃがいも'],
  'とうもろこし': ['とうもろこし 野菜', '北海道 とうもろこし', 'スイートコーン'],
  'えんどう豆': ['えんどう豆 食品', 'スナップえんどう 野菜', 'うぐいす豆'],
};

function isFruitOrFoodKeyword(kw: string): boolean {
  if (kw.includes('の花')) return false;
  return Boolean(FRUIT_FOOD_QUERY_MAP[kw]);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawKeyword = searchParams.get('keyword') || '誕生花';
  const keywords = extractKeywords(rawKeyword);
  const primaryKeyword = keywords[0] || '誕生花';

  const appId = process.env.RAKUTEN_APPLICATION_ID || process.env.RAKUTEN_APP_ID;
  const accessKey = process.env.RAKUTEN_ACCESS_KEY;
  const affiliateId = process.env.RAKUTEN_AFFILIATE_ID;

  // If real Rakuten credentials exist, call the Rakuten API for each keyword
  if (appId) {
    try {
      const allItems: RakutenItem[] = [];

      // リクエスト元のURL/Referer（楽天APIのReferer検証用）
      const incomingReferer = request.headers.get('referer');
      let siteOrigin = 'https://mofu-mitsu.github.io';
      try {
        if (incomingReferer) {
          siteOrigin = new URL(incomingReferer).origin;
        } else if (request.nextUrl?.origin) {
          siteOrigin = request.nextUrl.origin;
        }
      } catch {
        // fallback
      }

      // メイン花（primaryKeyword）を最優先で検索！
      // 複数キーワードがあっても「〇〇＆△△」で同時検索せず、1キーワードずつ綺麗に検索し、
      // メイン花で十分な結果が出た場合はAPIレート制限回避のため追加リクエストを控える
      const prioritizedKeywords = keywords.slice(0, 2);

      for (const kw of prioritizedKeywords) {
        if (allItems.length > 0) break;

        // 果物・食べ物の誕生花は果物・グルメとして検索（「レモン 花」等で別の園芸品が出るのを防止）
        let searchQueriesToTry: string[];
        if (FRUIT_FOOD_QUERY_MAP[kw]) {
          searchQueriesToTry = FRUIT_FOOD_QUERY_MAP[kw];
        } else if (kw.includes('クレマチス')) {
          searchQueriesToTry = ['クレマチス スイセイ2号', 'クレマチス 彗星2号', `${kw} 花`, kw];
        } else if (kw.includes('カンタベリー')) {
          searchQueriesToTry = [`${kw} 花`, 'カンパニュラ 花', 'カンタベリーベル', 'カンパニュラ'];
        } else {
          searchQueriesToTry = [`${kw} 花`, kw];
        }

        // 1. まずOpenAPI（accessKeyがある場合）または標準APIエンドポイントを試す
        const endpointsToTry: { url: string; useAccessKey: boolean }[] = [];
        if (accessKey) {
          endpointsToTry.push({
            url: 'https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701',
            useAccessKey: true,
          });
        }
        // 標準エンドポイント（Refererエラー時の確実なフォールバック先）
        endpointsToTry.push({
          url: 'https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601',
          useAccessKey: false,
        });

        let rawItems: any[] = [];

        for (const queryTerm of searchQueriesToTry) {
          if (rawItems.length > 0) break;

          for (const ep of endpointsToTry) {
            try {
              const url = new URL(ep.url);
              url.searchParams.set('applicationId', appId);
              if (affiliateId) {
                url.searchParams.set('affiliateId', affiliateId);
              }
              url.searchParams.set('keyword', queryTerm);
              url.searchParams.set('format', 'json');
              url.searchParams.set('hits', '6');

              const reqHeaders: Record<string, string> = {
                'Referer': incomingReferer || `${siteOrigin}/`,
                'Origin': siteOrigin,
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              };
              if (ep.useAccessKey && accessKey) {
                reqHeaders['accessKey'] = accessKey;
              }

              const res = await fetch(url.toString(), {
                headers: reqHeaders,
                cache: 'no-store',
              });

              console.log(
                `[Rakuten API] Fetching: ${url.origin}${url.pathname}?keyword=${encodeURIComponent(queryTerm)}&appIdExists=${!!appId}&status=${res.status}`
              );

              if (res.ok) {
                const data = await res.json();
                const fetched = data.Items || [];
                if (fetched.length > 0) {
                  rawItems = fetched;
                  break; // エンドポイントループを抜ける
                }
              } else {
                const errText = await res.text().catch(() => '');
                console.warn(`[Rakuten API Warning] Status: ${res.status}, Body: ${errText.slice(0, 160)}`);
              }
            } catch (fetchErr: any) {
              console.warn(`[Rakuten Endpoint Error] ${ep.url}:`, fetchErr?.message || fetchErr);
            }
          }
        }

        const items: RakutenItem[] = rawItems.map((entry: any) => {
          const item = entry.Item || entry;
          // 楽天画像URLの安全な取得
          const img =
            item.mediumImageUrls?.[0]?.imageUrl ||
            (typeof item.mediumImageUrls?.[0] === 'string' ? item.mediumImageUrls[0] : '') ||
            item.smallImageUrls?.[0]?.imageUrl ||
            '';
          return {
            itemName: item.itemName || 'お花アイテム',
            itemPrice: item.itemPrice || 0,
            itemUrl:
              item.affiliateUrl ||
              item.itemUrl ||
              `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(kw)}/`,
            affiliateUrl: item.affiliateUrl,
            imageUrl: img,
            shopName: item.shopName || '楽天市場',
            reviewAverage: item.reviewAverage || 4.5,
            reviewCount: item.reviewCount || 0,
            categoryKeyword: kw,
          };
        });
        allItems.push(...items);
      }

      if (allItems.length > 0) {
        return NextResponse.json({
          status: 'success',
          isLiveApi: true,
          keyword: primaryKeyword,
          keywords,
          items: allItems,
          rakutenSearchUrl: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(primaryKeyword)}/`,
          debug: {
            appIdSet: !!appId,
            accessKeySet: !!accessKey,
            affiliateIdSet: !!affiliateId,
            itemCount: allItems.length,
          },
        });
      }
    } catch (err: any) {
      console.error('[Rakuten API Error]:', err?.message || err);
      console.warn('Rakuten live API error, falling back to curated items:', err);
    }
  }

  // Graceful curated fallback for each flower keyword so both appear!
  const fallbackItems: RakutenItem[] = [];
  keywords.forEach((kw) => {
    const isClematis = kw.includes('クレマチス');
    const isFood = isFruitOrFoodKeyword(kw);
    const mallBase = FRUIT_FOOD_QUERY_MAP[kw]?.[0] || kw;

    if (isFood) {
      fallbackItems.push(
        {
          itemName: `【産地直送・旬の味覚】こだわり${kw} 食べ比べ・ギフトセット`,
          itemPrice: 3680,
          itemUrl: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(mallBase)}/`,
          shopName: '旬のフルーツ・グルメ楽天市場店',
          reviewAverage: 4.9,
          reviewCount: 184,
          categoryKeyword: kw,
        },
        {
          itemName: `【フレッシュ厳選】瑞々しい国産・こだわり${kw} お取り寄せパック`,
          itemPrice: 2980,
          itemUrl: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(FRUIT_FOOD_QUERY_MAP[kw]?.[1] || mallBase)}/`,
          shopName: 'マルシェ・ボタニカ楽天市場店',
          reviewAverage: 4.8,
          reviewCount: 112,
          categoryKeyword: kw,
        },
        {
          itemName: `【スイーツ＆贈り物】${kw}を贅沢に使ったご褒美グルメギフト`,
          itemPrice: 3240,
          itemUrl: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(kw + ' スイーツ ギフト')}/`,
          shopName: 'フルール・マルシェ楽天市場店',
          reviewAverage: 4.9,
          reviewCount: 196,
          categoryKeyword: kw,
        }
      );
      return;
    }

    fallbackItems.push(
      {
        itemName: isClematis
          ? '【極上品種】クレマチス「流星・スイセイ2号」優美な星咲き苗 ポット植え'
          : `【誕生花ギフト】季節の${kw} プレミアムフラワーアレンジメント`,
        itemPrice: isClematis ? 3850 : 4280,
        itemUrl: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(isClematis ? 'クレマチス スイセイ2号' : kw + ' ギフト')}/`,
        shopName: 'ボタニカルフラワー楽天市場店',
        reviewAverage: 4.9,
        reviewCount: 168,
        categoryKeyword: kw,
      },
      {
        itemName: isClematis
          ? '【開花見込み株】クレマチス スイセイ2号（彗星2号）アンドロメダ系 育成キット'
          : `【鉢植え・ガーデン】フレッシュな${kw} ポット苗・育成キット`,
        itemPrice: 2980,
        itemUrl: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(isClematis ? 'クレマチス スイセイ2号 苗' : kw + ' 苗')}/`,
        shopName: '花と緑のガーデン楽天市場店',
        reviewAverage: 4.8,
        reviewCount: 95,
        categoryKeyword: kw,
      },
      {
        itemName: `【花言葉カード付き】${kw}のナチュラルドライフラワーブーケ`,
        itemPrice: 3500,
        itemUrl: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(kw + ' ブーケ')}/`,
        shopName: 'フルール・アトリエ楽天市場店',
        reviewAverage: 4.9,
        reviewCount: 215,
        categoryKeyword: kw,
      }
    );
  });

  return NextResponse.json({
    status: 'fallback',
    isLiveApi: false,
    keyword: primaryKeyword,
    keywords,
    message: appId ? '楽天APIから商品を取得中または代替表示' : '楽天APIキー設定で楽天市場の商品がリアルタイム反映されます',
    items: fallbackItems,
    rakutenSearchUrl: `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(FRUIT_FOOD_QUERY_MAP[primaryKeyword]?.[0] || primaryKeyword)}/`,
  });
}
