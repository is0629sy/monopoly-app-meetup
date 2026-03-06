import { type SquareConfig, type Property } from '../types';

export const INITIAL_BOARD: (SquareConfig | Property)[] = [
    { id: 0, name: "GO", type: "GO", price: 0 },
    {
        id: 1, name: "メディテレーニアン通り", type: "PROPERTY", price: 60, rent: 2, group: "ブラウン", color: "#955438",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 50, rentSchedule: [2, 10, 30, 90, 160, 250]
    },
    { id: 2, name: "共同基金", type: "COMMUNITY_CHEST" },
    {
        id: 3, name: "バルティック通り", type: "PROPERTY", price: 60, rent: 4, group: "ブラウン", color: "#955438",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 50, rentSchedule: [4, 20, 60, 180, 320, 450]
    },
    { id: 4, name: "所得税", type: "TAX", price: 200 },
    {
        id: 5, name: "リーディング鉄道", type: "RAILROAD", price: 200, rent: 25, group: "鉄道",
        ownerId: null, houses: 0, mortgaged: false
    },
    {
        id: 6, name: "オリエンタル通り", type: "PROPERTY", price: 100, rent: 6, group: "ライトブルー", color: "#aae0fa",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 50, rentSchedule: [6, 30, 90, 270, 400, 550]
    },
    { id: 7, name: "チャンス", type: "CHANCE" },
    {
        id: 8, name: "バーモント通り", type: "PROPERTY", price: 100, rent: 6, group: "ライトブルー", color: "#aae0fa",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 50, rentSchedule: [6, 30, 90, 270, 400, 550]
    },
    {
        id: 9, name: "コネチカット通り", type: "PROPERTY", price: 120, rent: 8, group: "ライトブルー", color: "#aae0fa",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 50, rentSchedule: [8, 40, 100, 300, 450, 600]
    },
    { id: 10, name: "刑務所", type: "JAIL" },
    {
        id: 11, name: "セントチャールズプレース", type: "PROPERTY", price: 140, rent: 10, group: "ピンク", color: "#d93a96",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 100, rentSchedule: [10, 50, 150, 450, 625, 750]
    },
    { id: 12, name: "電力会社", type: "UTILITY", price: 150, group: "公共会社", ownerId: null, houses: 0, mortgaged: false },
    {
        id: 13, name: "ステーツ通り", type: "PROPERTY", price: 140, rent: 10, group: "ピンク", color: "#d93a96",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 100, rentSchedule: [10, 50, 150, 450, 625, 750]
    },
    {
        id: 14, name: "バージニア通り", type: "PROPERTY", price: 160, rent: 12, group: "ピンク", color: "#d93a96",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 100, rentSchedule: [12, 60, 180, 500, 700, 900]
    },
    {
        id: 15, name: "ペンシルバニア鉄道", type: "RAILROAD", price: 200, rent: 25, group: "鉄道",
        ownerId: null, houses: 0, mortgaged: false
    },
    {
        id: 16, name: "セントジェームスプレース", type: "PROPERTY", price: 180, rent: 14, group: "オレンジ", color: "#f7941d",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 100, rentSchedule: [14, 70, 200, 550, 750, 950]
    },
    { id: 17, name: "共同基金", type: "COMMUNITY_CHEST" },
    {
        id: 18, name: "テネシー通り", type: "PROPERTY", price: 180, rent: 14, group: "オレンジ", color: "#f7941d",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 100, rentSchedule: [14, 70, 200, 550, 750, 950]
    },
    {
        id: 19, name: "ニューヨーク通り", type: "PROPERTY", price: 200, rent: 16, group: "オレンジ", color: "#f7941d",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 100, rentSchedule: [16, 80, 220, 600, 800, 1000]
    },
    { id: 20, name: "フリーパーキング", type: "FREE_PARKING" },
    {
        id: 21, name: "ケンタッキー通り", type: "PROPERTY", price: 220, rent: 18, group: "レッド", color: "#ed1b24",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 150, rentSchedule: [18, 90, 250, 700, 875, 1050]
    },
    { id: 22, name: "チャンス", type: "CHANCE" },
    {
        id: 23, name: "インディアナ通り", type: "PROPERTY", price: 220, rent: 18, group: "レッド", color: "#ed1b24",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 150, rentSchedule: [18, 90, 250, 700, 875, 1050]
    },
    {
        id: 24, name: "イリノイ通り", type: "PROPERTY", price: 240, rent: 20, group: "レッド", color: "#ed1b24",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 150, rentSchedule: [20, 100, 300, 750, 925, 1100]
    },
    {
        id: 25, name: "B&O 鉄道", type: "RAILROAD", price: 200, rent: 25, group: "鉄道",
        ownerId: null, houses: 0, mortgaged: false
    },
    {
        id: 26, name: "アトランティック通り", type: "PROPERTY", price: 260, rent: 22, group: "イエロー", color: "#fef200",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 150, rentSchedule: [22, 110, 330, 800, 975, 1150]
    },
    {
        id: 27, name: "ベントノール通り", type: "PROPERTY", price: 260, rent: 22, group: "イエロー", color: "#fef200",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 150, rentSchedule: [22, 110, 330, 800, 975, 1150]
    },
    { id: 28, name: "水道会社", type: "UTILITY", price: 150, group: "公共会社", ownerId: null, houses: 0, mortgaged: false },
    {
        id: 29, name: "マーヴィンガーデン", type: "PROPERTY", price: 280, rent: 24, group: "イエロー", color: "#fef200",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 150, rentSchedule: [24, 120, 360, 850, 1025, 1200]
    },
    { id: 30, name: "刑務所へ行け", type: "GO_TO_JAIL" },
    {
        id: 31, name: "パシフィック通り", type: "PROPERTY", price: 300, rent: 26, group: "グリーン", color: "#1fb25a",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 200, rentSchedule: [26, 130, 390, 900, 1100, 1275]
    },
    {
        id: 32, name: "ノースキャロライナ通り", type: "PROPERTY", price: 300, rent: 26, group: "グリーン", color: "#1fb25a",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 200, rentSchedule: [26, 130, 390, 900, 1100, 1275]
    },
    { id: 33, name: "共同基金", type: "COMMUNITY_CHEST" },
    {
        id: 34, name: "ペンシルバニア通り", type: "PROPERTY", price: 320, rent: 28, group: "グリーン", color: "#1fb25a",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 200, rentSchedule: [28, 150, 450, 1000, 1200, 1400]
    },
    {
        id: 35, name: "ショートライン鉄道", type: "RAILROAD", price: 200, rent: 25, group: "鉄道",
        ownerId: null, houses: 0, mortgaged: false
    },
    { id: 36, name: "チャンス", type: "CHANCE" },
    {
        id: 37, name: "パークプレース", type: "PROPERTY", price: 350, rent: 35, group: "ダークブルー", color: "#0072bb",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 200, rentSchedule: [35, 175, 500, 1100, 1300, 1500]
    },
    { id: 38, name: "物品税", type: "TAX", price: 100 },
    {
        id: 39, name: "ボードウォーク", type: "PROPERTY", price: 400, rent: 50, group: "ダークブルー", color: "#0072bb",
        ownerId: null, houses: 0, mortgaged: false, houseCost: 200, rentSchedule: [50, 200, 600, 1400, 1700, 2000]
    },
];
