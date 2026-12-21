// Generated from registry.json; do not edit independently.
export const useCategories = [
  {
    "id": "waiting",
    "label": "待機・ローディング"
  },
  {
    "id": "background",
    "label": "背景・装飾"
  },
  {
    "id": "transition",
    "label": "画面遷移・操作"
  },
  {
    "id": "status",
    "label": "通信・進捗・案内"
  },
  {
    "id": "optics",
    "label": "光学・空間演出"
  },
  {
    "id": "education",
    "label": "図解・教育"
  },
  {
    "id": "retro",
    "label": "レトロ表示"
  }
];
export const works = [
  {
    "key": "liquid",
    "record_id": "AW-001",
    "name": "水滴の融合・分裂",
    "family": "legacy",
    "gallery": "site/previous.html#part-liquid",
    "param_label": "融合の強さ",
    "default_param": 0.58,
    "default_time": 0,
    "action_label": "水滴を集める",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "waiting",
      "background"
    ]
  },
  {
    "key": "morph",
    "record_id": "AW-002",
    "name": "点群モーフィング",
    "family": "legacy",
    "gallery": "site/previous.html#part-morph",
    "param_label": "変形速度",
    "default_param": 0.45,
    "default_time": 0,
    "action_label": "次の形へ",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "waiting",
      "background",
      "transition"
    ]
  },
  {
    "key": "aurora",
    "record_id": "AW-003",
    "name": "流動オーロラ",
    "family": "legacy",
    "gallery": "site/previous.html#part-aurora",
    "param_label": "流れる速さ",
    "default_param": 0.38,
    "default_time": 0,
    "action_label": "配色を変更",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "waiting",
      "background"
    ]
  },
  {
    "key": "beam",
    "record_id": "AW-004",
    "name": "光の伝送経路",
    "family": "legacy",
    "gallery": "site/previous.html#beam-exhibit",
    "param_label": "伝送速度",
    "default_param": 0.46,
    "default_time": 0,
    "action_label": "信号を送る",
    "modes": [
      {
        "value": "branch",
        "label": "分岐配信"
      },
      {
        "value": "serial",
        "label": "直列処理"
      },
      {
        "value": "join",
        "label": "合流待ち"
      },
      {
        "value": "duplex",
        "label": "要求・応答"
      }
    ],
    "default_mode": "branch",
    "mode_label_kind": "current",
    "use_categories": [
      "status",
      "waiting"
    ]
  },
  {
    "key": "spring",
    "record_id": "AW-005",
    "name": "バネ・弾性運動",
    "family": "legacy",
    "gallery": "site/previous.html#spring-exhibit",
    "param_label": "減衰の強さ",
    "default_param": 0.28,
    "default_time": 0,
    "action_label": "目標を移動",
    "modes": [
      {
        "value": "chain",
        "label": "連結バネ"
      },
      {
        "value": "single",
        "label": "単振動"
      },
      {
        "value": "card",
        "label": "カード吸着"
      },
      {
        "value": "panel",
        "label": "パネル展開"
      }
    ],
    "default_mode": "chain",
    "mode_label_kind": "current",
    "extra": {
      "default": 0.48,
      "label": "バネの強さ"
    },
    "use_categories": [
      "transition",
      "waiting"
    ]
  },
  {
    "key": "flock",
    "record_id": "AW-006",
    "name": "粒子の群れ",
    "family": "legacy",
    "gallery": "site/previous.html#part-flock",
    "param_label": "集団のまとまり",
    "default_param": 0.52,
    "default_time": 0,
    "action_label": "群れを散らす",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "waiting",
      "background"
    ]
  },
  {
    "key": "splitflap",
    "record_id": "AW-030",
    "name": "パタパタ式文字表示",
    "family": "legacy",
    "gallery": "site/previous.html#part-splitflap",
    "param_label": "回転速度",
    "default_param": 0.67,
    "default_time": 0,
    "action_label": "行き先を変更",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "status",
      "retro"
    ]
  },
  {
    "key": "crt",
    "record_id": "AW-031",
    "name": "ブラウン管の残光",
    "family": "legacy",
    "gallery": "site/previous.html#part-crt",
    "param_label": "残光時間",
    "default_param": 0.6,
    "default_time": 0,
    "action_label": "電源を切替",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "retro",
      "status"
    ]
  },
  {
    "key": "glass",
    "record_id": "AW-028",
    "name": "液体ガラスレンズ",
    "family": "legacy",
    "gallery": "site/previous.html#optics-new",
    "param_label": "屈折の強さ",
    "default_param": 0.65,
    "default_time": 0,
    "action_label": "レンズを移動",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "optics",
      "transition"
    ]
  },
  {
    "key": "ferro",
    "record_id": "AW-027",
    "name": "磁性流体",
    "family": "legacy",
    "gallery": "site/previous.html#part-ferro",
    "param_label": "磁力",
    "default_param": 0.76,
    "default_time": 0,
    "action_label": "磁石を移動",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "background",
      "education"
    ]
  },
  {
    "key": "gravity",
    "record_id": "AW-033",
    "name": "重力レンズ",
    "family": "legacy",
    "gallery": "site/previous.html#part-gravity",
    "param_label": "重力レンズの強さ",
    "default_param": 0.66,
    "default_time": 0,
    "action_label": "中心を移動",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "optics",
      "education"
    ]
  },
  {
    "key": "sticker",
    "record_id": "AW-032",
    "name": "シール剥がし",
    "family": "legacy",
    "gallery": "site/previous.html#motion-new",
    "param_label": "めくる速さ",
    "default_param": 0.55,
    "default_time": 0,
    "action_label": "めくる・貼る",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "transition"
    ]
  },
  {
    "key": "origami",
    "record_id": "AW-034",
    "name": "折り紙式画面遷移",
    "family": "legacy",
    "gallery": "site/previous.html#part-origami",
    "param_label": "遷移速度",
    "default_param": 0.45,
    "default_time": 0,
    "action_label": "次の画面へ",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "transition"
    ]
  },
  {
    "key": "dissolve",
    "record_id": "AW-002",
    "name": "粒子分解・再構成",
    "family": "legacy",
    "gallery": "site/previous.html#part-dissolve",
    "param_label": "拡散の大きさ",
    "default_param": 0.72,
    "default_time": 0,
    "action_label": "分解して変形",
    "modes": [],
    "default_mode": null,
    "variant_of": "morph",
    "use_categories": [
      "transition",
      "waiting",
      "background"
    ]
  },
  {
    "key": "photoelastic",
    "record_id": "AW-045",
    "name": "光弾性模様",
    "family": "wave4",
    "gallery": "site/index.html#AW-045",
    "param_label": "荷重の大きさ",
    "default_param": 0.65,
    "default_time": 1.2,
    "action_label": "直線偏光に切替",
    "modes": [
      {
        "value": 0,
        "label": "直線偏光に切替"
      },
      {
        "value": 1,
        "label": "円偏光に切替"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "optics",
      "background",
      "education"
    ]
  },
  {
    "key": "fourier",
    "record_id": "AW-046",
    "name": "フーリエ円運動描画",
    "family": "wave4",
    "gallery": "site/index.html#AW-046",
    "param_label": "回転円の項数",
    "default_param": 0.58,
    "default_time": 6.4,
    "action_label": "ハートに切替",
    "modes": [
      {
        "value": 0,
        "label": "ハートに切替"
      },
      {
        "value": 1,
        "label": "花形に切替"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "education",
      "background",
      "waiting"
    ]
  },
  {
    "key": "pantograph",
    "record_id": "AW-047",
    "name": "パンタグラフ機構",
    "family": "wave4",
    "gallery": "site/index.html#AW-047",
    "param_label": "相似倍率",
    "default_param": 0.52,
    "default_time": 2.3,
    "action_label": "軌跡を隠す",
    "modes": [
      {
        "value": 0,
        "label": "軌跡を隠す"
      },
      {
        "value": 1,
        "label": "軌跡を表示"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "transition",
      "education"
    ]
  },
  {
    "key": "granular",
    "record_id": "AW-048",
    "name": "粉体のなだれ",
    "family": "wave4",
    "gallery": "site/index.html#AW-048",
    "param_label": "横滑りの抑制",
    "default_param": 0.58,
    "default_time": 1,
    "action_label": "供給口を移動",
    "modes": [
      {
        "value": 0,
        "label": "供給口を移動"
      },
      {
        "value": 1,
        "label": "供給口を固定"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "background",
      "education"
    ]
  },
  {
    "key": "coriolis",
    "record_id": "AW-049",
    "name": "コリオリ効果",
    "family": "wave4",
    "gallery": "site/index.html#AW-049",
    "param_label": "回転の強さ",
    "default_param": 0.65,
    "default_time": 3.4,
    "action_label": "回転方向を逆に",
    "modes": [
      {
        "value": 0,
        "label": "回転方向を逆に"
      },
      {
        "value": 1,
        "label": "回転方向を戻す"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "education",
      "background"
    ]
  },
  {
    "key": "contrast",
    "record_id": "AW-050",
    "name": "色の同時対比",
    "family": "wave4",
    "gallery": "site/index.html#AW-050",
    "param_label": "周囲色の差",
    "default_param": 0.8,
    "default_time": 1.5,
    "action_label": "色相対比に切替",
    "modes": [
      {
        "value": 0,
        "label": "色相対比に切替"
      },
      {
        "value": 1,
        "label": "同じ背景で比較"
      },
      {
        "value": 2,
        "label": "明度対比に切替"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "transition",
      "education"
    ]
  },
  {
    "key": "moire",
    "record_id": "AW-039",
    "name": "モアレ模様",
    "family": "wave3",
    "gallery": "site/index.html#AW-039",
    "param_label": "間隔・角度",
    "default_param": 0.56,
    "default_time": 1.3,
    "action_label": "直線縞に切替",
    "modes": [
      {
        "value": 0,
        "label": "直線縞に切替"
      },
      {
        "value": 1,
        "label": "同心円に切替"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "background",
      "education"
    ]
  },
  {
    "key": "shadow",
    "record_id": "AW-040",
    "name": "動的な影と半影",
    "family": "wave3",
    "gallery": "site/index.html#AW-040",
    "param_label": "光源の大きさ",
    "default_param": 0.65,
    "default_time": 1.1,
    "action_label": "点光源に切替",
    "modes": [
      {
        "value": 0,
        "label": "点光源に切替"
      },
      {
        "value": 1,
        "label": "面光源に切替"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "optics",
      "transition"
    ]
  },
  {
    "key": "slice",
    "record_id": "AW-041",
    "name": "断面スキャン",
    "family": "wave3",
    "gallery": "site/index.html#AW-041",
    "param_label": "切断位置",
    "default_param": 0.5,
    "default_time": 0,
    "action_label": "",
    "modes": [
      {
        "value": 0,
        "label": "切り欠き（強調あり）"
      },
      {
        "value": 1,
        "label": "横輪切り（下→上）"
      },
      {
        "value": 2,
        "label": "縦輪切り（左→右）"
      },
      {
        "value": 3,
        "label": "縦輪切り（奥→手前）"
      },
      {
        "value": 4,
        "label": "切り欠き（強調なし）"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "current",
    "use_categories": [
      "education",
      "optics"
    ]
  },
  {
    "key": "cam",
    "record_id": "AW-042",
    "name": "カム機構",
    "family": "wave3",
    "gallery": "site/index.html#AW-042",
    "param_label": "偏心量・長径",
    "default_param": 0.62,
    "default_time": 1,
    "action_label": "楕円カムに切替",
    "modes": [
      {
        "value": 0,
        "label": "楕円カムに切替"
      },
      {
        "value": 1,
        "label": "偏心円に切替"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "transition",
      "education"
    ]
  },
  {
    "key": "rolling",
    "record_id": "AW-043",
    "name": "ローリングシャッター",
    "family": "wave3",
    "gallery": "site/index.html#AW-043",
    "param_label": "読み取り時間",
    "default_param": 0.72,
    "default_time": 1.3,
    "action_label": "下→上走査に切替",
    "modes": [
      {
        "value": 0,
        "label": "下→上走査に切替"
      },
      {
        "value": 1,
        "label": "上→下走査に切替"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "education",
      "optics"
    ]
  },
  {
    "key": "depth",
    "record_id": "AW-044",
    "name": "被写界深度・焦点移動",
    "family": "wave3",
    "gallery": "site/index.html#AW-044",
    "param_label": "焦点位置（近→遠）",
    "default_param": 0.49,
    "default_time": 0,
    "action_label": "焦点を固定",
    "modes": [
      {
        "value": 0,
        "label": "焦点を固定"
      },
      {
        "value": 1,
        "label": "自動焦点移動に切替"
      }
    ],
    "default_mode": 0,
    "mode_label_kind": "next_action",
    "use_categories": [
      "optics",
      "transition"
    ]
  },
  {
    "key": "reaction",
    "record_id": "AW-007",
    "name": "反応拡散模様",
    "family": "wave2",
    "gallery": "site/index.html#AW-007",
    "param_label": "反応条件",
    "default_param": 0.5,
    "default_time": 0,
    "action_label": "模様の型を切替",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "background",
      "waiting"
    ]
  },
  {
    "key": "film",
    "record_id": "AW-008",
    "name": "薄膜干渉",
    "family": "wave2",
    "gallery": "site/index.html#AW-008",
    "param_label": "膜の厚さ",
    "default_param": 0.5,
    "default_time": 0,
    "action_label": "膜厚分布を切替",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "background",
      "optics"
    ]
  },
  {
    "key": "caustics",
    "record_id": "AW-009",
    "name": "コースティクス",
    "family": "wave2",
    "gallery": "site/index.html#AW-009",
    "param_label": "集光の強さ",
    "default_param": 0.5,
    "default_time": 0,
    "action_label": "水中／淡色切替",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "background",
      "optics",
      "waiting"
    ]
  },
  {
    "key": "voronoi",
    "record_id": "AW-010",
    "name": "ボロノイ分割",
    "family": "wave2",
    "gallery": "site/index.html#AW-010",
    "param_label": "母点の移動幅",
    "default_param": 0.5,
    "default_time": 0,
    "action_label": "母点の表示切替",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "background",
      "education"
    ]
  },
  {
    "key": "iris",
    "record_id": "AW-011",
    "name": "絞り羽根",
    "family": "wave2",
    "gallery": "site/index.html#AW-011",
    "param_label": "開閉の追従速度",
    "default_param": 0.5,
    "default_time": 0,
    "action_label": "開く／閉じる",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "transition",
      "optics"
    ]
  },
  {
    "key": "flipdot",
    "record_id": "AW-012",
    "name": "フリップドット",
    "family": "wave2",
    "gallery": "site/index.html#AW-012",
    "param_label": "反転速度",
    "default_param": 0.5,
    "default_time": 0,
    "action_label": "次の表示へ",
    "modes": [],
    "default_mode": null,
    "use_categories": [
      "status",
      "retro"
    ]
  }
];
