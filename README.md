# しばいぬ日和

ブラウザで遊べる3Dの柴犬育成ゲームです。外部ライブラリや画像素材は使わず、WebGL2とJavaScriptで描画します。

## 遊び方

| 操作 | 内容 |
|---|---|
| ごはん | おなかが回復 |
| あそぶ | ボール遊び。きげんが上がる |
| おふろ | きれいになる |
| ねる / おこす | げんきが回復 |
| 犬をタップ・こする | なでる |
| 背景をドラッグ | カメラを回す |
| ピンチ / ホイール | 拡大・縮小 |
| 名前をタップ | 名前の変更 |
| お店 | ごはん、ボールを買う |
| きせかえ | アクセサリー12種、毛色5種 |
| おでかけ | おさんぽ、ミニゲーム2種、写真、場所5か所 |
| きろく | 毎日のミッション、実績27個、アルバム、日記 |
| せってい | BGM、時間帯、画質、データの引っ越し、やり直し |

経験値がたまるとレベルアップします。Lv.4で若犬、Lv.8で成犬に成長します。
芸は「おすわり」(Lv.1)、「おて」(Lv.2)、「くるん」(Lv.3)、「ジャンプ」(Lv.5)、「ふせ」(Lv.4)、「ごろん」(Lv.6)、「ダンス」(Lv.8)です。
データはブラウザに自動保存されます。

## ローカルで動かす

`index.html` をブラウザで開くだけです。

## GitHub Pagesで公開する

1. このフォルダの中身をリポジトリ直下にアップロード
2. Settings → Pages
3. Source を「Deploy from a branch」、Branch を `main` / `(root)` にして保存
4. 表示されたURLにアクセス

## ファイル構成

- `index.html` 画面
- `css/style.css` 見た目
- `js/data.js` アイテム・場所・実績などの定義
- `js/audio.js` 効果音・BGM・環境音の再生
- `sounds/` 音声ファイル(MP3)
- `js/world.js` 背景の小物と着せ替え
- `js/extras.js` メニュー・ミニゲーム・おさんぽ・記録・写真
- `js/math.js` 行列計算
- `js/mesh.js` なめらかなメッシュ生成
- `js/fur.js` 毛を1本ずつ生成
- `js/dog.js` 柴犬の形と毛色
- `js/renderer.js` 描画(影・毛並み・芝生・空・背景ぼかし)
- `js/game.js` 育成システム・アニメーション・操作

## 音のクレジット

- "Puppy Barking" / "Dog Panting Fast" by Daniel Simon — SoundBible.com — [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- "Leaves in the wind" by Gravity Sound — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

上記は切り出し・音量調整・ループ加工をしています。全音声の入手元とライセンスは [sounds/CREDITS.md](sounds/CREDITS.md) を参照してください。
