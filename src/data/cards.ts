import type { Card } from '../types';

export const CHANCE_CARDS: Card[] = [
    { id: 1, type: 'CHANCE', text: "GOへ進む（$200受け取る）", action: 'MOVE', targetId: 0 },
    { id: 2, type: 'CHANCE', text: "イリノイ通りへ進む。GOを通れば$200受け取る", action: 'MOVE', targetId: 24 },
    { id: 3, type: 'CHANCE', text: "セントチャールズプレースへ進む。GOを通れば$200受け取る", action: 'MOVE', targetId: 11 },
    { id: 4, type: 'CHANCE', text: "最寄りの公共会社へ進む。所有者がいない場合は銀行から購入できる。所有者がいる場合は、サイコロを振り出た目の10倍を所有者に支払う。", action: 'MOVE', subAction: 'NEAREST_UTILITY' },
    { id: 5, type: 'CHANCE', text: "最寄りの鉄道へ進む。通常支払う額の2倍を所有者に支払う。所有者がいない場合は銀行から購入できる。", action: 'MOVE', subAction: 'NEAREST_RAILROAD' },
    { id: 6, type: 'CHANCE', text: "銀行より$50受け取る", action: 'COLLECT', value: 50 },
    { id: 7, type: 'CHANCE', text: "刑務所から釈放（このカードは使われるか売られるまで手元に残る）", action: 'GET_OUT_OF_JAIL' },
    { id: 8, type: 'CHANCE', text: "3マス戻る", action: 'BACK', value: 3 },
    { id: 9, type: 'CHANCE', text: "刑務所へ行く。GOを通らず、200ドルも受け取らない", action: 'JAIL' },
    { id: 10, type: 'CHANCE', text: "全物件の修理費を支払う。家1軒につき$25、ホテル1軒につき$100", action: 'REPAIR', value: 25, hotelCost: 100 },
    { id: 11, type: 'CHANCE', text: "スピード違反の罰金$15支払う", action: 'PAY', value: 15 },
    { id: 12, type: 'CHANCE', text: "リーディング鉄道へ進む。GOを通れば$200受け取る", action: 'MOVE', targetId: 5 },
    { id: 13, type: 'CHANCE', text: "理事長に選出された。各プレイヤーに$50支払う", action: 'PAY_ALL', value: 50 },
    { id: 14, type: 'CHANCE', text: "住宅ローン満期により$150受け取る", action: 'COLLECT', value: 150 },
    { id: 15, type: 'CHANCE', text: "ボードウォークへ進む", action: 'MOVE', targetId: 39 },
];

export const COMMUNITY_CHEST_CARDS: Card[] = [
    { id: 1, type: 'COMMUNITY_CHEST', text: "GOへ進む（$200受け取る）", action: 'MOVE', targetId: 0 },
    { id: 2, type: 'COMMUNITY_CHEST', text: "銀行より$200受け取る", action: 'COLLECT', value: 200 },
    { id: 3, type: 'COMMUNITY_CHEST', text: "治療費$50を支払う", action: 'PAY', value: 50 },
    { id: 4, type: 'COMMUNITY_CHEST', text: "株式売却により$50受け取る", action: 'COLLECT', value: 50 },
    { id: 5, type: 'COMMUNITY_CHEST', text: "刑務所から釈放（このカードは使われるか売られるまで手元に残る）", action: 'GET_OUT_OF_JAIL' },
    { id: 6, type: 'COMMUNITY_CHEST', text: "刑務所へ行く。GOを通らず、200ドルも受け取らない", action: 'JAIL' },
    { id: 7, type: 'COMMUNITY_CHEST', text: "クリスマス基金満期により$100受け取る", action: 'COLLECT', value: 100 },
    { id: 8, type: 'COMMUNITY_CHEST', text: "所得税の戻り。$20受け取る", action: 'COLLECT', value: 20 },
    { id: 9, type: 'COMMUNITY_CHEST', text: "誕生日のため、各プレイヤーから$10受け取る", action: 'COLLECT_ALL', value: 10 },
    { id: 10, type: 'COMMUNITY_CHEST', text: "養老保険満期により$100受け取る", action: 'COLLECT', value: 100 },
    { id: 11, type: 'COMMUNITY_CHEST', text: "入院費$100を支払う", action: 'PAY', value: 100 },
    { id: 12, type: 'COMMUNITY_CHEST', text: "学費$50を支払う", action: 'PAY', value: 50 },
    { id: 13, type: 'COMMUNITY_CHEST', text: "コンサルティング料$25を受け取る", action: 'COLLECT', value: 25 },
    { id: 14, type: 'COMMUNITY_CHEST', text: "道路の修理費を支払う。家1軒につき$40、ホテル1軒につき$115", action: 'REPAIR', value: 40, hotelCost: 115 },
    { id: 15, type: 'COMMUNITY_CHEST', text: "ビューティーコンテスト準優勝。$10受け取る", action: 'COLLECT', value: 10 },
    { id: 16, type: 'COMMUNITY_CHEST', text: "遺産相続により$100受け取る", action: 'COLLECT', value: 100 },
];
