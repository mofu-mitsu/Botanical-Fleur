'use client';

import React, { useEffect, useState } from 'react';
import { ShoppingBag, ExternalLink, Star, Sparkles, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import Image from 'next/image';

interface RakutenItem {
  itemName: string;
  itemPrice: number;
  itemUrl: string;
  affiliateUrl?: string;
  imageUrl?: string;
  shopName?: string;
  reviewAverage?: number;
  reviewCount?: number;
}

interface RakutenItemSectionProps {
  flowerName: string;
  subFlowerNames?: string[];
}

const FRUIT_FOOD_MALL_QUERY: Record<string, string> = {
  'レモン': 'レモン 果物',
  'ナシ': '梨 フルーツ',
  'なし': '梨 フルーツ',
  'リンゴ': 'りんご フルーツ',
  'ヒメリンゴ': '姫りんご',
  'さくらんぼ': 'さくらんぼ フルーツ',
  'モモ': '桃 フルーツ',
  'スモモ': 'すもも フルーツ',
  'ブドウ': 'ぶどう フルーツ',
  'メロン': 'メロン フルーツ',
  'イチゴ': 'いちご フルーツ',
  'ワイルドストロベリー': 'ワイルドストロベリー ジャム',
  'キンカン': 'きんかん 果物',
  'イチジク': 'いちじく フルーツ',
  'ザクロ': 'ざくろ フルーツ',
  'アンズ': 'あんず 果物',
  'カリン': 'かりん 果実',
  'ヤマモモ': 'やまもも 果実',
  'ラズベリー': 'ラズベリー フルーツ',
  'ブラックベリー': 'ブラックベリー フルーツ',
  'フェイジョア': 'フェイジョア 果実',
  'スグリ': 'カシス フルーツ',
  'びっくりグミ': 'グミの実',
  'カカオ': 'カカオ チョコレート',
  'パイナップル': 'パイナップル フルーツ',
  '文旦': '土佐文旦 果物',
  'バナナ': 'バナナ フルーツ',
  'ジューンベリー': 'ジューンベリー ジャム',
  'ナツメ': 'なつめ ドライフルーツ',
  'サンザシ': 'さんざし フルーツ',
  'トマト': 'フルーツトマト',
  'ナス': 'なす 野菜',
  'カボチャ': 'かぼちゃ 野菜',
  'ジャガイモ': 'じゃがいも 野菜',
  'とうもろこし': 'とうもろこし 野菜',
  'えんどう豆': 'えんどう豆 食品',
};

function isFruitOrFood(kw: string): boolean {
  return !kw.includes('の花') && Boolean(FRUIT_FOOD_MALL_QUERY[kw]);
}

function extractFlowerKeywords(rawName: string, subNames?: string[]): string[] {
  const result: string[] = [];
  if (rawName.includes('ススキ') && rawName.includes('月見')) {
    result.push('ススキ', 'お月見 花');
  } else {
    const parts = rawName
      .split(/[＆&、,／/]|(?:\s+and\s+)/)
      .map((t) => t.replace(/（.*?）|\(.*?\)/g, '').trim())
      .filter((t) => t.length > 0);

    if (parts.length > 1) {
      result.push(...parts);
    } else {
      const mainName = rawName.replace(/（.*?）|\(.*?\)/g, '').trim();
      result.push(mainName || rawName);
    }
  }

  if (subNames && subNames.length > 0) {
    subNames.forEach((s) => {
      const cleaned = s.replace(/（.*?）|\(.*?\)/g, '').trim();
      if (cleaned && !result.includes(cleaned)) {
        result.push(cleaned);
      }
    });
  }

  return Array.from(new Set(result));
}

export const RakutenItemSection: React.FC<RakutenItemSectionProps> = ({ flowerName, subFlowerNames }) => {
  const [items, setItems] = useState<RakutenItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isLive, setIsLive] = useState(false);

  // 花の名前から検索キーワード候補（複数花や補足植物の場合は分割してそれぞれ検索・表示）
  const keywords = extractFlowerKeywords(flowerName, subFlowerNames);
  const primaryKeyword = keywords[0] || flowerName;
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const [prevFlowerName, setPrevFlowerName] = useState(flowerName);

  // flowerNameが変わったらフィルターをリセット
  if (prevFlowerName !== flowerName) {
    setPrevFlowerName(flowerName);
    setSelectedFilter(null);
  }

  // デフォルトではメイン花（primaryKeyword）を優先検索し、タブ切替時のみ選択した花名で個別検索
  const activeSearchKeyword = selectedFilter || primaryKeyword;
  const isFoodActive = isFruitOrFood(activeSearchKeyword);

  useEffect(() => {
    let isMounted = true;

    async function fetchItems() {
      setLoading(true);
      try {
        // 「〇〇＆△△」のまま検索せず、メイン花（または選択中の花）1つに絞って確実に検索
        const res = await fetch(`/api/rakuten?keyword=${encodeURIComponent(activeSearchKeyword)}`);
        const data = await res.json();
        console.log('🌸 [Rakuten API Debug]:', {
          flowerName,
          activeSearchKeyword,
          status: res.status,
          isLiveApi: data.isLiveApi,
          debug: data.debug,
          itemsCount: data.items?.length || 0,
          firstItem: data.items?.[0]
        });
        if (isMounted) {
          setItems(data.items || []);
          setIsLive(data.isLiveApi || false);
        }
      } catch (err) {
        console.error('Rakuten fetch error:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchItems();

    return () => {
      isMounted = false;
    };
  }, [activeSearchKeyword, flowerName]);

  const displayedItems = items;

  return (
    <div className="w-full mt-10 pt-8 border-t border-emerald-100">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <ShoppingBag className="w-5 h-5 text-emerald-700" />
            </span>
            <h3 className="text-lg sm:text-xl font-bold text-emerald-950">
              {isFoodActive
                ? `「${activeSearchKeyword}」の旬のフルーツ・グルメ & ギフト`
                : keywords.length > 1
                  ? `「${keywords.join('」「')}」のお花ギフト & 関連商品`
                  : `「${keywords[0]}」のお花ギフト & 関連商品`}
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-emerald-800/70 mt-1 ml-9">
            {isFoodActive
              ? '楽天市場で探せる旬のフルーツ・お取り寄せグルメやスイーツギフト'
              : '楽天市場で探せる旬のフラワーアレンジメントや鉢植え・ギフト'}
          </p>
        </div>

        {/* 楽天市場への直通検索ボタン（複数花の場合はそれぞれのお花ボタンを表示！） */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {keywords.map((kw) => {
            const mallQuery = FRUIT_FOOD_MALL_QUERY[kw] || kw;
            return (
              <a
                key={kw}
                href={`https://search.rakuten.co.jp/search/mall/${encodeURIComponent(mallQuery)}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-medium text-xs shadow-sm hover:shadow transition-all shrink-0"
              >
                <span>楽天市場で「{kw}」を探す</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            );
          })}
        </div>
      </div>

      {/* 複数のお花がある場合の検索対象切り替えタブ（初期状態はメイン花を優先検索） */}
      {keywords.length > 1 && (
        <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-xs font-bold text-emerald-900 shrink-0">表示切替:</span>
          {keywords.map((kw, idx) => {
            const isActive =
              idx === 0
                ? selectedFilter === null || selectedFilter === kw
                : selectedFilter === kw;
            return (
              <button
                key={kw}
                onClick={() => setSelectedFilter(idx === 0 ? null : kw)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                {idx === 0 ? `🌟 ${kw}（メイン）` : `🌸 ${kw}`}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100 animate-pulse h-44" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {displayedItems.map((item, idx) => (
            <motion.a
              key={idx}
              href={item.affiliateUrl || item.itemUrl}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="group bg-white rounded-2xl p-4 border border-emerald-100/80 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                {item.imageUrl ? (
                  <div className="w-full h-32 rounded-xl overflow-hidden mb-3 bg-emerald-50 flex items-center justify-center relative">
                    <Image
                      src={item.imageUrl}
                      alt={item.itemName}
                      fill
                      unoptimized
                      referrerPolicy="no-referrer"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                ) : (
                  <div className="w-full h-24 rounded-xl mb-3 bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center text-emerald-600 text-3xl">
                    🌿
                  </div>
                )}

                <h4 className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-2 group-hover:text-emerald-700 transition-colors">
                  {item.itemName}
                </h4>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-600 block">{item.shopName}</span>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    <span className="text-xs font-bold text-slate-700">{item.reviewAverage || 4.8}</span>
                    <span className="text-[10px] text-slate-600">({item.reviewCount || 90}+)</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-600 block">税込・参考</span>
                  <span className="text-sm font-bold text-red-600">
                    ¥{item.itemPrice.toLocaleString()}
                  </span>
                </div>
              </div>
            </motion.a>
          ))}
        </div>
      )}
    </div>
  );
};
