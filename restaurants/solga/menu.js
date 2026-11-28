// 솔가숯불갈비 하노이 미딩점 메뉴 데이터 — 출처: 구글 지도 메뉴판 사진 14장(2026-11-28), 가격은 높은 쪽
window.RESTAURANT = {
  brand: { ko: "솔가숯불갈비 미딩점", en: "SOLGA Charcoal Galbi" },
  phone: "0917111583",
  address: "Lo60 TT4 Nam Từ Liêm, Mỹ Đình, Hà Nội",
  wifi: null,
  hours: "11:00 – 22:00",
};

window.MENU = [
  {
    "id": "beef",
    "name": {
      "ko": "소고기 · 수제갈비",
      "en": "Beef & House-made Galbi",
      "zh": "牛肉 · 手工排骨",
      "ja": "牛肉・手作りカルビ",
      "vi": "Bò nướng · Sườn tẩm gia vị"
    },
    "note": {
      "ko": "숯불에 구워 드세요 · 가격은 1인분 기준(g)",
      "en": "Grilled over charcoal · Price per portion (g)",
      "zh": "炭火烤制 · 价格为每份(g)",
      "ja": "炭火焼き · 価格は1人前(g)",
      "vi": "Nướng than hoa · Giá mỗi phần (g)"
    },
    "items": [
      {
        "name": {
          "ko": "수제 소 양념갈비 250g",
          "en": "Signature Marinated Beef Ribs 250g",
          "zh": "手工腌制牛排骨 250g",
          "ja": "手作り味付け牛カルビ 250g",
          "vi": "Sườn bò nướng tẩm gia vị 250g"
        },
        "price": 650000,
        "tag": "best",
        "photo": "img/f26.jpg"
      },
      {
        "name": {
          "ko": "수제 LA양념갈비 200g",
          "en": "Signature LA Galbi (Beef Ribs) 200g",
          "zh": "手工LA牛排骨 200g",
          "ja": "手作りLAカルビ 200g",
          "vi": "Sườn bò LA nướng tẩm gia vị 200g"
        },
        "price": 480000,
        "photo": "img/f02.jpg"
      },
      {
        "name": {
          "ko": "꽃살(살치살) 150g",
          "en": "Prime Beef Chuck Flap 150g",
          "zh": "牛肩胛雪花肉 150g",
          "ja": "ザブトン(サルチサル) 150g",
          "vi": "Thăn vai bò cao cấp 150g"
        },
        "price": 700000
      },
      {
        "name": {
          "ko": "치맛살 150g",
          "en": "Flank Steak 150g",
          "zh": "牛腹肉(裙肉) 150g",
          "ja": "牛ハラミ(スカート) 150g",
          "vi": "Thịt diềm bò 150g"
        },
        "price": 550000
      },
      {
        "name": {
          "ko": "차돌박이 150g",
          "en": "Grilled Beef Brisket 150g",
          "zh": "烤牛胸肉片 150g",
          "ja": "牛バラ薄切り(チャドルバギ) 150g",
          "vi": "Gầu bò thái mỏng 150g"
        },
        "price": 300000
      },
      {
        "name": {
          "ko": "육회 180g",
          "en": "Beef Tartare (Yukhoe) 180g",
          "zh": "生拌牛肉(肉脍) 180g",
          "ja": "ユッケ 180g",
          "vi": "Gỏi bò sống kiểu Hàn (Yukhoe) 180g"
        },
        "price": 350000,
        "photo": "img/f36.jpg"
      }
    ]
  },
  {
    "id": "pork",
    "name": {
      "ko": "돼지고기",
      "en": "Pork",
      "zh": "猪肉",
      "ja": "豚肉",
      "vi": "Thịt heo"
    },
    "items": [
      {
        "name": {
          "ko": "수제 돼지숯불구이 200g",
          "en": "Signature Marinated Pork Ribs 200g",
          "zh": "手工炭烤猪肉 200g",
          "ja": "手作り豚の炭火焼き 200g",
          "vi": "Sườn lợn nướng tẩm gia vị 200g"
        },
        "price": 280000,
        "tag": "best"
      },
      {
        "name": {
          "ko": "삼겹살 180g",
          "en": "Grilled Pork Belly 180g",
          "zh": "烤五花肉 180g",
          "ja": "サムギョプサル 180g",
          "vi": "Thịt ba chỉ nướng 180g"
        },
        "price": 230000,
        "photo": "img/f25.jpg"
      },
      {
        "name": {
          "ko": "냉동꽃삼겹살 180g",
          "en": "Thin-sliced Pork Belly 180g",
          "zh": "冷冻花形五花肉片 180g",
          "ja": "冷凍花サムギョプサル(薄切り) 180g",
          "vi": "Thịt ba chỉ thái mỏng 180g"
        },
        "price": 230000
      },
      {
        "name": {
          "ko": "항정살 150g",
          "en": "Grilled Pork Jowl 150g",
          "zh": "烤猪颈肉 150g",
          "ja": "豚トロ(ハンジョンサル) 150g",
          "vi": "Nạc nọng heo nướng 150g"
        },
        "price": 250000
      }
    ]
  },
  {
    "id": "lunch",
    "name": {
      "ko": "점심특선 (11:00~14:00)",
      "en": "Lunch Special (11:00–14:00)",
      "zh": "午餐特惠 (11:00–14:00)",
      "ja": "ランチ特選 (11:00–14:00)",
      "vi": "Thực đơn trưa (11:00–14:00)"
    },
    "note": {
      "ko": "세트는 물냉면 · 비빔냉면 · 차돌된장찌개 중 택 1 (갈비세트는 2인분 이상 주문)",
      "en": "Sets come with one of: cold noodles (broth / spicy) or beef brisket soybean stew (Galbi set: min. 2 servings)",
      "zh": "套餐可从水冷面、拌冷面、牛胸肉大酱汤中任选一样(排骨套餐须点2份以上)",
      "ja": "セットは水冷麺・ビビン冷麺・チャドル味噌チゲから1品選択(カルビセットは2人前以上のご注文)",
      "vi": "Set kèm 1 món: mì lạnh nước / trộn cay hoặc canh tương gầu bò (set sườn: từ 2 phần)"
    },
    "items": [
      {
        "name": {
          "ko": "갈비세트 180g",
          "en": "Korean BBQ Galbi Lunch Set 180g",
          "zh": "排骨套餐 180g",
          "ja": "カルビセット 180g",
          "vi": "Set trưa sườn nướng 180g"
        },
        "price": 250000
      },
      {
        "name": {
          "ko": "LA갈비세트 180g",
          "en": "LA Galbi Lunch Set 180g",
          "zh": "LA排骨套餐 180g",
          "ja": "LAカルビセット 180g",
          "vi": "Set trưa sườn bò LA nướng 180g"
        },
        "price": 350000
      },
      {
        "name": {
          "ko": "삼겹살세트 120g",
          "en": "Grilled Pork Belly Lunch Set 120g",
          "zh": "五花肉套餐 120g",
          "ja": "サムギョプサルセット 120g",
          "vi": "Set trưa thịt ba chỉ nướng 120g"
        },
        "price": 250000
      },
      {
        "name": {
          "ko": "소 뚝배기 불고기 (점심)",
          "en": "Beef Bulgogi in Hot Pot (Lunch)",
          "zh": "牛肉砂锅烤肉(午餐)",
          "ja": "牛プルコギ土鍋(ランチ)",
          "vi": "Bulgogi bò nồi đất (trưa)"
        },
        "price": 200000
      },
      {
        "name": {
          "ko": "갈비탕 (점심)",
          "en": "Short Rib Soup (Lunch)",
          "zh": "排骨汤(午餐)",
          "ja": "カルビタン(ランチ)",
          "vi": "Canh sườn bò đặc biệt (trưa)"
        },
        "price": 240000
      },
      {
        "name": {
          "ko": "육회비빔밥 (점심)",
          "en": "Beef Tartare Bibimbap (Lunch)",
          "zh": "生拌牛肉拌饭(午餐)",
          "ja": "ユッケビビンバ(ランチ)",
          "vi": "Cơm trộn gỏi bò sống (trưa)"
        },
        "price": 180000
      },
      {
        "name": {
          "ko": "돌솥비빔밥 (점심)",
          "en": "Hot Stone Pot Bibimbap (Lunch)",
          "zh": "石锅拌饭(午餐)",
          "ja": "石焼ビビンバ(ランチ)",
          "vi": "Cơm trộn thố đá (trưa)"
        },
        "price": 160000
      }
    ]
  },
  {
    "id": "meal",
    "name": {
      "ko": "일품식사",
      "en": "Rice & Noodle Dishes",
      "zh": "主食 · 饭面",
      "ja": "ご飯・麺類",
      "vi": "Cơm & Mì"
    },
    "items": [
      {
        "name": {
          "ko": "함흥냉면 [물 / 비빔]",
          "en": "Cold Noodles [Broth / Spicy]",
          "zh": "咸兴冷面 [水冷面 / 拌冷面]",
          "ja": "咸興冷麺 [水 / ビビン]",
          "vi": "Mì lạnh [nước / trộn cay]"
        },
        "price": 160000,
        "photo": "img/f08.jpg"
      },
      {
        "name": {
          "ko": "갈비탕",
          "en": "Short Rib Soup",
          "zh": "排骨汤",
          "ja": "カルビタン",
          "vi": "Canh sườn bò đặc biệt"
        },
        "price": 280000
      },
      {
        "name": {
          "ko": "소 뚝배기 불고기",
          "en": "Beef Bulgogi in Hot Pot",
          "zh": "牛肉砂锅烤肉",
          "ja": "牛プルコギ土鍋",
          "vi": "Bulgogi bò nồi đất"
        },
        "price": 250000
      },
      {
        "name": {
          "ko": "육회비빔밥",
          "en": "Beef Tartare Bibimbap",
          "zh": "生拌牛肉拌饭",
          "ja": "ユッケビビンバ",
          "vi": "Cơm trộn gỏi bò sống"
        },
        "price": 200000,
        "photo": "img/f13.jpg"
      },
      {
        "name": {
          "ko": "돌솥비빔밥",
          "en": "Hot Stone Pot Bibimbap",
          "zh": "石锅拌饭",
          "ja": "石焼ビビンバ",
          "vi": "Cơm trộn thố đá"
        },
        "price": 180000
      },
      {
        "name": {
          "ko": "차돌된장찌개",
          "en": "Beef Brisket Soybean Paste Stew",
          "zh": "牛胸肉大酱汤",
          "ja": "チャドル味噌チゲ",
          "vi": "Canh tương đậu với gầu bò"
        },
        "price": 160000
      },
      {
        "name": {
          "ko": "돼지김치찌개",
          "en": "Pork Kimchi Stew",
          "zh": "猪肉泡菜汤",
          "ja": "豚キムチチゲ",
          "vi": "Canh kimchi thịt lợn"
        },
        "price": 160000
      },
      {
        "name": {
          "ko": "공기밥",
          "en": "Steamed Rice",
          "zh": "米饭",
          "ja": "ご飯",
          "vi": "Cơm trắng"
        },
        "price": 20000
      }
    ]
  },
  {
    "id": "side",
    "name": {
      "ko": "일품요리 · 후식",
      "en": "Specialties & Desserts",
      "zh": "特色料理 · 饭后小食",
      "ja": "一品料理・デザート",
      "vi": "Món đặc biệt & Tráng miệng"
    },
    "items": [
      {
        "name": {
          "ko": "불낙전골 M (3인)",
          "en": "Beef and Octopus Hot Pot M (serves 3)",
          "zh": "牛肉章鱼火锅 M (3人份)",
          "ja": "プルナク鍋(牛肉とテナガダコ) M (3人前)",
          "vi": "Lẩu thịt bò và bạch tuộc M (3 người)"
        },
        "price": 600000
      },
      {
        "name": {
          "ko": "불낙전골 L (4인)",
          "en": "Beef and Octopus Hot Pot L (serves 4)",
          "zh": "牛肉章鱼火锅 L (4人份)",
          "ja": "プルナク鍋(牛肉とテナガダコ) L (4人前)",
          "vi": "Lẩu thịt bò và bạch tuộc L (4 người)"
        },
        "price": 750000
      },
      {
        "name": {
          "ko": "철판 낙지 볶음",
          "en": "Stir-fried Octopus",
          "zh": "铁板炒章鱼",
          "ja": "鉄板ナクチポックム(テナガダコ炒め)",
          "vi": "Bạch tuộc xào cay"
        },
        "price": 350000,
        "spicy": true
      },
      {
        "name": {
          "ko": "전복 버터 구이",
          "en": "Grilled Abalone with Butter",
          "zh": "黄油烤鲍鱼",
          "ja": "アワビのバター焼き",
          "vi": "Bào ngư nướng bơ tỏi"
        },
        "price": 500000
      },
      {
        "name": {
          "ko": "해물파전",
          "en": "Seafood Green Onion Pancake",
          "zh": "海鲜葱饼",
          "ja": "海鮮チヂミ(パジョン)",
          "vi": "Bánh xèo hải sản kiểu Hàn"
        },
        "price": 220000
      },
      {
        "name": {
          "ko": "후식냉면 [물 / 비빔]",
          "en": "Mini Cold Noodles [Broth / Spicy]",
          "zh": "迷你冷面 [水冷面 / 拌冷面]",
          "ja": "ミニ冷麺 [水 / ビビン]",
          "vi": "Mì lạnh (phần nhỏ) [nước / trộn cay]"
        },
        "price": 100000
      },
      {
        "name": {
          "ko": "온소면",
          "en": "Korean Noodle Soup",
          "zh": "热汤面线",
          "ja": "温そうめん",
          "vi": "Mì sợi mảnh nước dùng nóng"
        },
        "price": 100000
      },
      {
        "name": {
          "ko": "해물신라면",
          "en": "Seafood Ramen",
          "zh": "海鲜辛拉面",
          "ja": "海鮮辛ラーメン",
          "vi": "Mì Ramen hải sản"
        },
        "price": 150000,
        "spicy": true
      },
      {
        "name": {
          "ko": "후식 누룽지 (10분)",
          "en": "Scorched Rice Soup (10 min)",
          "zh": "锅巴汤(10分钟)",
          "ja": "おこげスープ(ヌルンジ) (10分)",
          "vi": "Cơm cháy Hàn Quốc (10 phút)"
        },
        "price": 80000
      }
    ]
  },
  {
    "id": "drink",
    "name": {
      "ko": "주류 · 음료",
      "en": "Drinks",
      "zh": "酒水 · 饮料",
      "ja": "お酒・ドリンク",
      "vi": "Đồ uống"
    },
    "items": [
      {
        "name": {
          "ko": "소주 (새로·진로·참이슬)",
          "en": "Soju (Saero, Jinro, Chamisul)",
          "zh": "烧酒 (Saero·真露·Chamisul)",
          "ja": "焼酎 (セロ・ジンロ・チャミスル)",
          "vi": "Soju (Saero, Jinro, Chamisul)"
        },
        "price": 150000
      },
      {
        "name": {
          "ko": "선양소주",
          "en": "Sunyang Soju",
          "zh": "鲜阳烧酒",
          "ja": "ソンヤン焼酎",
          "vi": "Sunyang Soju"
        },
        "price": 150000
      },
      {
        "name": {
          "ko": "청하",
          "en": "Cheongha (Korean Rice Wine)",
          "zh": "清河(韩国清酒)",
          "ja": "チョンハ(韓国清酒)",
          "vi": "Cheongha (Rượu gạo Hàn Quốc)"
        },
        "price": 220000
      },
      {
        "name": {
          "ko": "막걸리",
          "en": "Makgeolli (Korean Rice Wine)",
          "zh": "马格利(韩国米酒)",
          "ja": "マッコリ(韓国のお米のお酒)",
          "vi": "Makgeolli (Rượu gạo Hàn Quốc)"
        },
        "price": 180000
      },
      {
        "name": {
          "ko": "화요25",
          "en": "Hwayo 25 (Premium Korean Soju)",
          "zh": "火尧25(韩国高端烧酒)",
          "ja": "火堯25(韓国プレミアム焼酎)",
          "vi": "Hwayo 25 (Soju cao cấp Hàn Quốc)"
        },
        "price": 600000
      },
      {
        "name": {
          "ko": "보드카맨",
          "en": "Vodka Man",
          "zh": "伏特加人(Vodka Man)",
          "ja": "ウォッカマン(Vodka Man)",
          "vi": "Vodka Man"
        },
        "price": 130000
      },
      {
        "name": {
          "ko": "복분자",
          "en": "Korean Black Raspberry Wine",
          "zh": "覆盆子酒(韩国)",
          "ja": "覆盆子酒(ポクブンジャ)",
          "vi": "Rượu phúc bồn tử Hàn Quốc"
        },
        "price": 400000
      },
      {
        "name": {
          "ko": "생맥주 (삿포로 500ml)",
          "en": "Draft Beer (Sapporo, 500ml)",
          "zh": "生啤 (札幌 500ml)",
          "ja": "生ビール (サッポロ 500ml)",
          "vi": "Bia tươi Sapporo (500ml)"
        },
        "price": 70000
      },
      {
        "name": {
          "ko": "맥주 (타이거·사이공)",
          "en": "Beer (Tiger · Saigon)",
          "zh": "啤酒 (虎牌 · 西贡)",
          "ja": "ビール (タイガー・サイゴン)",
          "vi": "Bia (Tiger · Sài Gòn)"
        },
        "price": 50000
      },
      {
        "name": {
          "ko": "탄산음료 (콜라·환타·제로콜라·스프라이트)",
          "en": "Soft Drinks (Coke, Fanta, Coke Zero, Sprite)",
          "zh": "碳酸饮料 (可乐·芬达·零度可乐·雪碧)",
          "ja": "炭酸飲料 (コーラ・ファンタ・コーラゼロ・スプライト)",
          "vi": "Nước ngọt (Coca-Cola, Fanta, Coca-Cola Zero, Sprite)"
        },
        "price": 30000
      }
    ]
  }
];
