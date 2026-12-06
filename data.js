/* ==========================================================================
   材料工学アトラス (Materials Engineering Atlas) — Scientific Datasets
   ========================================================================== */

window.MAT_ATLAS_DATA = (function () {
  "use strict";

  const TETRAHEDRON = {
    process: {
      id: "process",
      code: "PROCESSING · プロセス",
      title: "プロセス（製法・加工・熱処理）",
      summary:
        "溶解・鋳造・圧延・鍛造・焼入れ・焼結・蒸着・3D積層造形など、材料にエネルギーと変形を与えて内部の「構造」をつくり込む工程",
      relation:
        "プロセスが結晶構造・粒径・相の分布・欠陥密度を決める。同じ組成の鋼でも、焼入れ（急冷）か焼なまし（徐冷）かで硬さは3倍以上変わる。",
      examples: [
        "日本刀の「土置き焼入れ」：刃先を急冷して硬いマルテンサイト、棟を緩冷して粘り強いパーライトに作り分ける",
        "一方向凝固・単結晶鋳造：ジェットエンジンタービン翼から結晶粒界を排除し、高温クリープ破壊を防ぐ",
        "チョクラルスキー（CZ）法：半導体用シリコンを無転位の巨大単結晶インゴットへ引き上げる"
      ]
    },
    structure: {
      id: "structure",
      code: "STRUCTURE · 構造",
      title: "構造（原子結合・結晶構造・ミクロ組織）",
      summary:
        "サブナノメートルの電子構造・原子結合から、結晶格子（BCC/FCC/HCP）、転位や粒界、数μmの相分布（パーライト・析出物）に至る階層構造",
      relation:
        "材料工学の中核。「構造」を電子顕微鏡（SEM/TEM）やX線回折（XRD）で読み解き、狙った特性へ制御することが材料設計の本質。",
      examples: [
        "炭素の同素体：同じ炭素原子でも共有結合の立体構造で「ダイヤモンド（超硬・絶縁）」と「グラファイト（軟質・導電）」に分かれる",
        "FCC金属とBCC金属：すべり系とパイエルス応力の違いが低温脆性の有無を決める",
        "ジュラルミンの微細析出物（GPゾーン）：転位の運動をピン止めし、軽量なアルミニウムを鋼並みの強度へ引き上げる"
      ]
    },
    properties: {
      id: "properties",
      code: "PROPERTIES · 特性",
      title: "特性（力学・熱・電気・磁気・光学・化学）",
      summary:
        "外力・熱・電場・光・腐食環境などの刺激に対する材料固有の応答。ヤング率、降伏強さ、破壊靭性、熱伝導率、バンドギャップ、耐食性などで定量化する。",
      relation:
        "特性は「構造」の直接の結果。強度と靭性、電気伝導性と透明性などトレードオフの特性を両立させるのが材料開発の課題。",
      examples: [
        "力学特性：応力-ひずみ線図でヤング率・耐力・引張強さ・伸び・靭性を評価する",
        "機能特性：SiCやGaNのワイドバンドギャップが次世代パワー半導体の高耐圧・低損失を生む",
        "耐環境特性：ステンレス鋼のCr（10.5%以上）が表面に数nmの不動態皮膜 Cr2O3 を自動修復し、錆を防ぐ"
      ]
    },
    performance: {
      id: "performance",
      code: "PERFORMANCE · 性能",
      title: "性能（製品信頼性・寿命・コスト・環境負荷）",
      summary:
        "製品・構造物として使われたときの総合的な価値。軽量化、燃費、疲労寿命、安全性、製造コスト、リサイクル性・LCA（ライフサイクル評価）を含む。",
      relation:
        "単体特性に加え、設計形状・使用環境・製造コスト・持続可能性との最適化で最終的な製品性能が決まる。",
      examples: [
        "旅客機（B787 / A350）：胴体・主翼の約50%にCFRPを採用し、高比強度・耐疲労性により燃費を約20%改善",
        "EV用トラクションモーター：ネオジム磁石（Nd2Fe14B）と低鉄損電磁鋼板の組合せで高効率・小型化を達成",
        "LNG貯蔵タンク：-162°Cの極低温でも脆性破壊しないFCC系オーステナイトステンレス鋼や9%Ni鋼を選定"
      ]
    }
  };

  const MATERIAL_CLASSES = [
    {
      id: "metals",
      code: "METALS",
      tone: "steel",
      name: "金属材料",
      en: "Metals & Alloys",
      bond: "金属結合（自由電子の海）",
      desc: "高強度で延性・靭性があり、加工性・電気伝導性・熱伝導性に優れる構造材料の主役。合金化と熱処理で特性を制御できる。",
      examples: "炭素鋼・ステンレス鋼・Al合金・Ti合金・Ni基超合金",
      strengths: "高靭性・塑性加工性・リサイクル性",
      limits: "密度が大きい・腐食（酸化）しやすい"
    },
    {
      id: "ceramics",
      code: "CERAMICS",
      tone: "copper",
      name: "セラミックス",
      en: "Ceramics & Glasses",
      bond: "イオン結合・共有結合",
      desc: "金属と非金属（O, N, C）の化合物。結合が強く、高硬度・超耐熱・耐摩耗・絶縁性・化学的安定性に優れるが、引張応力に脆い。",
      examples: "アルミナ(Al2O3)・ジルコニア(ZrO2)・SiC・窒化ケイ素",
      strengths: "超耐熱・高硬度・耐食性・高剛性",
      limits: "低破壊靭性（脆性破壊）・難加工性"
    },
    {
      id: "polymers",
      code: "POLYMERS",
      tone: "teal",
      name: "高分子材料",
      en: "Polymers & Elastomers",
      bond: "共有結合鎖＋分子間力",
      desc: "炭素骨格の長い分子鎖が絡み合う材料。軽量、射出成形による量産性、耐薬品性、電気絶縁性を持ち、熱可塑性・熱硬化性・エラストマーに分類される。",
      examples: "PE・PP・PC・ナイロン・エポキシ・PEEK・PTFE",
      strengths: "軽量（約0.9–1.5 g/cm3）・成形容易・安価",
      limits: "耐熱温度が低い・剛性が小さい・クリープ大"
    },
    {
      id: "composites",
      code: "COMPOSITES",
      tone: "amber",
      name: "複合材料",
      en: "Composites",
      bond: "母材（マトリックス）＋強化材",
      desc: "2種類以上の材料をマクロに組み合わせ、単一材料にない高比強度・高比剛性・異方性設計を実現する材料",
      examples: "CFRP・GFRP・金属基複合材(MMC)・セラミック基(CMC)",
      strengths: "驚異的な比強度・比剛性・設計自由度",
      limits: "層間剥離・製造コスト高・リサイクル課題"
    },
    {
      id: "semiconductors",
      code: "FUNCTIONAL",
      tone: "steel",
      name: "半導体・機能性材料",
      en: "Semiconductors & Functional",
      bond: "共有結合（バンドギャップ制御）",
      desc: "導体と絶縁体の中間の伝導性を持ち、微量不純物のドーピングで電子・正孔密度を桁違いに制御できる。磁性・超伝導・圧電・光電変換材料も含む。",
      examples: "単結晶Si・SiC・GaN・NdFeB磁石・YBCO超伝導体",
      strengths: "電子・光・磁気機能の精密制御",
      limits: "超高純度（99.999999999%）精製とクリーン製造が必要"
    }
  ];

  const BONDING_TABLE = [
    {
      type: "イオン結合",
      en: "Ionic",
      mechanism: "陽イオンと陰イオン間の静電引力（電子の完全移動・無方向性）",
      energy: "600 – 1,500 kJ/mol",
      melting: "高い（800 – 2,800°C）",
      ductility: "脆い（すべりで同符号イオンが反発）",
      conductivity: "固体は絶縁体（融液はイオン伝導）",
      examples: "NaCl, MgO, Al2O3"
    },
    {
      type: "共有結合",
      en: "Covalent",
      mechanism: "隣接原子どうしの価電子共有（強い方向性を持つ）",
      energy: "200 – 800 kJ/mol",
      melting: "極めて高い〜中程度",
      ductility: "硬く脆い（結合角の制約が強い）",
      conductivity: "絶縁体〜半導体（グラファイトは例外）",
      examples: "ダイヤモンド, Si, SiC, 高分子主鎖"
    },
    {
      type: "金属結合",
      en: "Metallic",
      mechanism: "陽イオン格子と非局在化した自由電子の海（無方向性）",
      energy: "70 – 850 kJ/mol",
      melting: "広い（Hg -39°C 〜 W 3,422°C）",
      ductility: "高い（原子面がすべっても結合維持）",
      conductivity: "非常に高い（自由電子による電気・熱伝導）",
      examples: "Fe, Cu, Al, Ti, W"
    },
    {
      type: "ファンデルワールス / 水素結合",
      en: "Secondary",
      mechanism: "永久双極子・誘起双極子間の弱い静電引力",
      energy: "4 – 50 kJ/mol",
      melting: "低い（融点・ガラス転移点が低い）",
      ductility: "柔軟・粘弾性（分子鎖が滑りやすい）",
      conductivity: "絶縁体",
      examples: "ポリエチレン鎖間, 氷(H2O), グラファイト層間"
    }
  ];

  const LATTICES = {
    bcc: {
      id: "bcc",
      name: "BCC（体心立方格子）",
      en: "Body-Centered Cubic",
      cn: 8,
      apf: "68%",
      apfVal: 0.6802,
      z: 2,
      relation: "a = 4r / √3",
      slip: "{110}⟨111⟩ など（主12系・最大48系）",
      examples: "α-Fe（常温の鉄）, Cr, W, Mo, V, Nb",
      note:
        "立方体の8頂点と中心に1原子を配置。最密面がないため転位の移動抵抗（パイエルス応力）が温度依存し、低温で急に脆くなる「延性-脆性遷移（DBTT）」を示す。",
      defaultA: 2.866,
      defaultMetal: "α-Fe (鉄)"
    },
    fcc: {
      id: "fcc",
      name: "FCC（面心立方格子）",
      en: "Face-Centered Cubic",
      cn: 12,
      apf: "74%",
      apfVal: 0.7405,
      z: 4,
      relation: "a = 2√2 r",
      slip: "{111}⟨110⟩（12すべり系）",
      examples: "Cu, Al, γ-Fe（高温鉄）, Ni, Au, Ag, SUS304",
      note:
        "最密面 {111} が ABCABC… と積層する最密構造。12のすべり系により極低温でも延性を保ち、LNGタンク・導線・展伸材に使われる。",
      defaultA: 3.615,
      defaultMetal: "Cu (銅)"
    },
    hcp: {
      id: "hcp",
      name: "HCP（六方最密格子）",
      en: "Hexagonal Close-Packed",
      cn: 12,
      apf: "74%",
      apfVal: 0.7405,
      z: 6,
      relation: "c/a ≈ 1.633",
      slip: "{0001}⟨112̄0⟩（底面3すべり系）",
      examples: "α-Ti, Mg, Zn, Co, Be, Zr",
      note:
        "最密面が ABAB… と2層周期で積層。充填率はFCCと同じ74%だが、常温の主すべり系が底面の3系に限られるため塑性加工性が低く、双晶変形が重要。",
      defaultA: 2.951,
      defaultC: 4.684,
      defaultMetal: "α-Ti (チタン)"
    }
  };

  const XRD_PRESETS = {
    cu: { label: "Cu (銅 · FCC)", lattice: "fcc", a: 3.615, c: 3.615 },
    al: { label: "Al (アルミ · FCC)", lattice: "fcc", a: 4.05, c: 4.05 },
    fe: { label: "α-Fe (鉄 · BCC)", lattice: "bcc", a: 2.866, c: 2.866 },
    w: { label: "W (タングステン · BCC)", lattice: "bcc", a: 3.165, c: 3.165 },
    ti: { label: "α-Ti (チタン · HCP)", lattice: "hcp", a: 2.951, c: 4.684 }
  };

  const TENSILE_MATERIALS = {
    ss400: {
      id: "ss400",
      name: "SS400（低炭素鋼）",
      short: "SS400 低炭素鋼",
      category: "金属（炭素鋼）",
      color: "#225f8f",
      E: 205,          // GPa
      sy: 265,         // MPa
      uts: 430,        // MPa
      eu: 0.18,        // uniform elongation (strain)
      ef: 0.28,        // fracture strain
      yieldPlateau: true,
      brittle: false,
      density: 7.85,
      note:
        "炭素量約0.15–0.2%の一般構造用鋼。炭素原子が転位を固着する「コットレル雰囲気」により明瞭な上・下降伏点と降伏棚を示し、伸びが大きく靭性も高い。"
    },
    scm435: {
      id: "scm435",
      name: "SCM435（調質クロモリ鋼）",
      short: "SCM435 調質鋼",
      category: "金属（合金鋼）",
      color: "#c25420",
      E: 210,
      sy: 820,
      uts: 980,
      eu: 0.08,
      ef: 0.15,
      yieldPlateau: false,
      brittle: false,
      density: 7.85,
      note:
        "焼入れ・焼戻しを施した高強度ボルト・軸材。ヤング率（直線の傾き）は低炭素鋼とほぼ同じ約210 GPaだが、微細な焼戻しマルテンサイト組織で降伏強さが3倍以上に向上する。"
    },
    al6061: {
      id: "al6061",
      name: "A6061-T6（アルミ合金）",
      short: "A6061-T6 アルミ",
      category: "金属（軽金属）",
      color: "#23826c",
      E: 69,
      sy: 276,
      uts: 310,
      eu: 0.085,
      ef: 0.14,
      yieldPlateau: false,
      brittle: false,
      density: 2.7,
      note:
        "Mg2Si微細析出による時効硬化（T6処理）を施した代表的構造用アルミ。鋼の約1/3の軽さでSS400並みの0.2%耐力を持ち、航空機・自転車フレーム・半導体装置に多用される。"
    },
    ti64: {
      id: "ti64",
      name: "Ti-6Al-4V（チタン合金）",
      short: "Ti-6Al-4V チタン",
      category: "金属（軽金属）",
      color: "#8a5a19",
      E: 114,
      sy: 880,
      uts: 960,
      eu: 0.07,
      ef: 0.13,
      yieldPlateau: false,
      brittle: false,
      density: 4.43,
      note:
        "航空宇宙と生体インプラントの代表合金（α+β型）。密度は鉄の約56%で、調質鋼に匹敵する強度と優れた耐食性を持つ。"
    },
    al2o3: {
      id: "al2o3",
      name: "Al2O3（アルミナセラミックス）",
      short: "Al2O3 セラミックス",
      category: "セラミックス",
      color: "#b33a3a",
      E: 380,
      sy: 320,
      uts: 320,
      eu: 0.00084,
      ef: 0.00085,
      yieldPlateau: false,
      brittle: true,
      density: 3.95,
      note:
        "ヤング率380 GPaと鋼の約2倍の剛性。転位が室温で動けず塑性変形せず、0.1%未満の微小ひずみで脆性破壊する（圧縮には非常に強い）。"
    },
    pc: {
      id: "pc",
      name: "ポリカーボネート（PC樹脂）",
      short: "PC 樹脂",
      category: "高分子",
      color: "#4d7a2b",
      E: 2.4,
      sy: 62,
      uts: 68,
      eu: 0.06,
      ef: 0.30,
      yieldPlateau: false,
      polymerDraw: true,
      brittle: false,
      density: 1.2,
      note:
        "耐衝撃性の高い透明エンジニアリングプラスチック。降伏後に分子鎖が引張方向へ配向しながら伸びる冷延伸（ネッキング伝播）を起こし、破断伸びが大きい。"
    },
    cfrp: {
      id: "cfrp",
      name: "CFRP（一方向炭素繊維複合材）",
      short: "CFRP (UD)",
      category: "複合材料",
      color: "#2b3a4a",
      E: 140,
      sy: 1500,
      uts: 1500,
      eu: 0.0107,
      ef: 0.0108,
      yieldPlateau: false,
      brittle: true,
      density: 1.58,
      note:
        "繊維方向に引張るとほぼ直線弾性のまま1,500 MPa超まで耐え、突然繊維破断に至る。密度1.58 g/cm3で、比強度は鋼の約6〜10倍。"
    }
  };

  const PHASE_PRESETS = [
    { label: "純鉄 (0.01% C)", c: 0.01, t: 650 },
    { label: "亜共析鋼 S45C (0.45% C)", c: 0.45, t: 650 },
    { label: "共析鋼 (0.77% C)", c: 0.77, t: 700 },
    { label: "焼入れ加熱 (0.77% C · 840°C)", c: 0.77, t: 840 },
    { label: "過共析鋼 SK3 (1.10% C)", c: 1.1, t: 650 },
    { label: "共晶鋳鉄 (4.30% C)", c: 4.3, t: 1050 }
  ];

  const HEAT_TREATMENTS = {
    anneal: {
      id: "anneal",
      name: "完全焼なまし（炉冷）",
      en: "Full Annealing",
      coolingRate: "極めて緩慢（約 0.05°C/s · 炉内放冷）",
      microstructure: "粗大パーライト（層間隔が広い α + Fe3C）",
      hrc: "HRC 12 – 18 (HV ~200)",
      uts: "約 680 MPa",
      toughness: "高い（延性・被削性が良好）",
      color: "#23826c",
      curvePoints: [
        [0.4, 800],
        [4, 770],
        [30, 730],
        [200, 695],
        [1200, 645],
        [6000, 500],
        [25000, 220]
      ],
      mechanism:
        "オーステナイト化温度（A1+50°C）から炉中で徐冷する。炭素が十分に拡散するため層間隔の広い粗大パーライトが形成され、内部応力が除去されて軟化する。"
    },
    normalize: {
      id: "normalize",
      name: "焼ならし（空冷）",
      en: "Normalizing",
      coolingRate: "中程度（約 1–3°C/s · 大気放冷）",
      microstructure: "微細パーライト（均一・微細な結晶粒）",
      hrc: "HRC 22 – 28 (HV ~260)",
      uts: "約 850 MPa",
      toughness: "バランス良好（標準化組織）",
      color: "#225f8f",
      curvePoints: [
        [0.4, 800],
        [2.5, 760],
        [10, 680],
        [45, 600],
        [180, 480],
        [800, 220]
      ],
      mechanism:
        "大気中で放冷して適度な過冷度を与え、核生成頻度を上げて微細なパーライト組織を得る。鍛造や鋳造で粗大化した結晶粒を均一・微細化する前処理に不可欠。"
    },
    oil: {
      id: "oil",
      name: "油焼入れ（油冷）",
      en: "Oil Quenching",
      coolingRate: "速い（約 30–60°C/s）",
      microstructure: "マルテンサイト主体 ＋ 少量ベイナイト",
      hrc: "HRC 54 – 60 (HV ~620)",
      uts: "約 1,750 MPa",
      toughness: "低〜中（焼割れリスクは水冷より低い）",
      color: "#b87a1a",
      curvePoints: [
        [0.3, 800],
        [0.9, 700],
        [2.2, 560],
        [5.5, 400],
        [15, 220],
        [45, 110]
      ],
      mechanism:
        "TTT曲線のノーズ（約550°C・約1秒）付近を回避またはかすめて冷却する。水冷より熱衝撃と変態ひずみが小さく、複雑な歯車やシャフトの焼入れに使われる。"
    },
    water: {
      id: "water",
      name: "水焼入れ（急冷）",
      en: "Water Quenching",
      coolingRate: "極めて速い（> 150°C/s）",
      microstructure: "マルテンサイト（BCT過飽和固溶体）",
      hrc: "HRC 63 – 66 (HV ~800)",
      uts: "約 2,200 MPa（ただし非常に脆い）",
      toughness: "極めて低い（そのままでは割れやすい）",
      color: "#c25420",
      curvePoints: [
        [0.2, 800],
        [0.4, 650],
        [0.7, 450],
        [1.3, 250],
        [2.4, 120],
        [5, 60]
      ],
      mechanism:
        "臨界冷却速度以上で急冷し、炭素拡散を阻止する。Ms点（約230°C）以下でオーステナイト（FCC）が無拡散せん断変態を起こし、炭素を閉じ込めた正方晶（BCT）マルテンサイトが瞬時に生成する。"
    },
    austemper: {
      id: "austemper",
      name: "オーステンパ（恒温変態）",
      en: "Austempering",
      coolingRate: "急冷後 300–350°C の塩浴で恒温保持",
      microstructure: "100% 下部ベイナイト（針状フェライト＋微細炭化物）",
      hrc: "HRC 48 – 54 (HV ~520)",
      uts: "約 1,650 MPa",
      toughness: "非常に高い（高強度と高靭性を両立）",
      color: "#6b4c9a",
      curvePoints: [
        [0.2, 800],
        [0.5, 580],
        [1.1, 340],
        [10, 330],
        [120, 330],
        [1200, 330],
        [4500, 120]
      ],
      mechanism:
        "ノーズを回避してMs点直上の塩浴へ急冷し、一定時間保持して下部ベイナイトへ変態させる。マルテンサイト変態の急激な体積膨張を避けるため歪みが少なく、強靭なバネ鋼やクリップ材に最適。"
    },
    qt: {
      id: "qt",
      name: "焼入れ＋焼戻し（調質）",
      en: "Quenching & Tempering",
      coolingRate: "急冷後に 450–600°C へ再加熱",
      microstructure: "焼戻しマルテンサイト（微細球状セメンタイト分散）",
      hrc: "HRC 32 – 42 (HV ~350)",
      uts: "約 1,100 – 1,350 MPa",
      toughness: "非常に高い（構造用高強度鋼の最適解）",
      color: "#0e7a8a",
      curvePoints: [
        [0.2, 800],
        [0.45, 620],
        [0.8, 380],
        [1.8, 120],
        [8, 90],
        [40, 520],
        [400, 520],
        [2500, 120]
      ],
      mechanism:
        "水・油焼入れで得た硬く脆いマルテンサイトをA1点以下（200–600°C）で再加熱する。過飽和炭素が微細な炭化物として析出し、内部ひずみが緩和されて強度と靭性のバランスが得られる。"
    }
  };

  const ASHBY_MATERIALS = [
    {
      id: "steel",
      name: "炭素鋼・低合金鋼",
      en: "Carbon / Alloy Steel",
      family: "metals",
      familyLabel: "金属",
      rho: 7.85,
      E: 210,
      sy: 550,
      kic: 85,
      apps: "橋梁、建築鉄骨、自動車ボディ、歯車、鉄道レール",
      summary: "剛性・強度・破壊靭性・コストの総合力が高く、世界の構造材料消費量の9割以上を占める"
    },
    {
      id: "stainless",
      name: "ステンレス鋼 (SUS304)",
      en: "Austenitic Stainless",
      family: "metals",
      familyLabel: "金属",
      rho: 7.93,
      E: 193,
      sy: 290,
      kic: 120,
      apps: "化学プラント、LNGタンク、医療器具、厨房設備",
      summary: "Cr不動態皮膜による耐食性と、FCC構造由来の極低温靭性を併せ持つ"
    },
    {
      id: "ti64",
      name: "チタン合金 (Ti-6Al-4V)",
      en: "Titanium Alloy",
      family: "metals",
      familyLabel: "金属",
      rho: 4.43,
      E: 114,
      sy: 880,
      kic: 75,
      apps: "航空機着陸脚・ファンブレード、人工関節、海水熱交換器",
      summary: "高比強度・高耐食性・生体適合性を持つが、精錬（クロール法）と切削加工のコストが高い"
    },
    {
      id: "al6061",
      name: "アルミ合金 (A6061/7075)",
      en: "Aluminum Alloy",
      family: "metals",
      familyLabel: "金属",
      rho: 2.75,
      E: 71,
      sy: 350,
      kic: 32,
      apps: "航空機機体、新幹線車両、EVバッテリーケース、放熱器",
      summary: "軽量・高熱伝導・リサイクル容易。析出硬化で鋼に迫る強度を実現する"
    },
    {
      id: "mg",
      name: "マグネシウム合金 (AZ91)",
      en: "Magnesium Alloy",
      family: "metals",
      familyLabel: "金属",
      rho: 1.81,
      E: 45,
      sy: 180,
      kic: 15,
      apps: "ノートPC筐体、カメラボディ、ステアリング芯金",
      summary: "実用構造金属で最軽量。比剛性と振動減衰能に優れるが、耐食性とHCP由来の加工性に注意が必要"
    },
    {
      id: "cu",
      name: "銅・黄銅 (Cu / Brass)",
      en: "Copper Alloys",
      family: "metals",
      familyLabel: "金属",
      rho: 8.9,
      E: 120,
      sy: 220,
      kic: 70,
      apps: "送電線、モーター巻線、ヒートパイプ、プリント基板配線",
      summary: "銀に次ぐ高い電気・熱伝導性を持つFCC金属。延性も極めて高い"
    },
    {
      id: "cfrp",
      name: "CFRP（炭素繊維複合材）",
      en: "Carbon Fiber Composite",
      family: "composites",
      familyLabel: "複合材料",
      rho: 1.58,
      E: 135,
      sy: 1150,
      kic: 25,
      apps: "旅客機主翼・胴体、F1モノコック、水素圧力容器、風力ブレード",
      summary: "比強度・比剛性が全材料でトップクラス。繊維配向を最適化して必要な方向だけ強化できる"
    },
    {
      id: "gfrp",
      name: "GFRP（ガラス繊維複合材）",
      en: "Glass Fiber Composite",
      family: "composites",
      familyLabel: "複合材料",
      rho: 1.9,
      E: 28,
      sy: 450,
      kic: 18,
      apps: "船舶ハル、風力タービン、ユニットバス、プリント基板(FR-4)",
      summary: "CFRPより大幅に安価で耐食性・絶縁性に優れ、大型構造物から電子基板まで使われる"
    },
    {
      id: "al2o3",
      name: "アルミナ (Al2O3)",
      en: "Alumina Ceramic",
      family: "ceramics",
      familyLabel: "セラミックス",
      rho: 3.95,
      E: 380,
      sy: 320,
      kic: 4.0,
      apps: "ICパッケージ基板、スパークプラグ碍子、耐摩耗ライナー",
      summary: "高剛性・高硬度・高絶縁性・耐熱性を安価に提供。脆性破壊するため引張設計に配慮が必要"
    },
    {
      id: "sic",
      name: "炭化ケイ素 (SiC)",
      en: "Silicon Carbide",
      family: "ceramics",
      familyLabel: "セラミックス",
      rho: 3.15,
      E: 430,
      sy: 450,
      kic: 4.5,
      apps: "次世代EVパワー半導体、半導体製造炉治具、高温メカニカルシール",
      summary: "強い共有結合により超硬・超高剛性・1600°C耐熱・高熱伝導を兼ね備える先端材料"
    },
    {
      id: "zro2",
      name: "ジルコニア (ZrO2)",
      en: "Zirconia (YSZ)",
      family: "ceramics",
      familyLabel: "セラミックス",
      rho: 6.0,
      E: 210,
      sy: 650,
      kic: 9.5,
      apps: "歯科クラウン、セラミック包丁、固体酸化物燃料電池(SOFC)電解質",
      summary: "応力誘起相変態による「変態強化」で、セラミックスとして異例の高破壊靭性を示す"
    },
    {
      id: "glass",
      name: "ソーダライムガラス",
      en: "Soda-Lime Glass",
      family: "ceramics",
      familyLabel: "セラミックス",
      rho: 2.5,
      E: 70,
      sy: 65,
      kic: 0.75,
      apps: "建築窓ガラス、スマホカバー（化学強化ガラス）、光ファイバー母材",
      summary: "非晶質（アモルファス）構造で透明かつ化学的に安定。表面の微小き裂が強度を支配するため化学強化が有効"
    },
    {
      id: "peek",
      name: "PEEK（スーパーエンプラ）",
      en: "PEEK Polymer",
      family: "polymers",
      familyLabel: "高分子",
      rho: 1.31,
      E: 4.0,
      sy: 100,
      kic: 4.5,
      apps: "航空機軽量ブラケット、半導体ウェハキャリア、脊椎インプラント",
      summary: "連続使用温度250°C・耐薬品性・高強度の結晶性スーパーエンジニアリングプラスチック"
    },
    {
      id: "pc",
      name: "ポリカーボネート (PC)",
      en: "Polycarbonate",
      family: "polymers",
      familyLabel: "高分子",
      rho: 1.2,
      E: 2.4,
      sy: 62,
      kic: 3.2,
      apps: "自動車ヘッドランプ、保護メガネ、防弾シールド、電子機器筐体",
      summary: "非晶性で透明性が高く、ガラスの約200倍の耐衝撃強度を持つ代表的なエンプラ"
    },
    {
      id: "pe",
      name: "高密度ポリエチレン (HDPE)",
      en: "High-Density Polyethylene",
      family: "polymers",
      familyLabel: "高分子",
      rho: 0.95,
      E: 1.1,
      sy: 28,
      kic: 2.2,
      apps: "水道・ガス管、薬品タンク、包装容器、超高分子量人工関節ライナー",
      summary: "水より軽く耐薬品性と成形性に優れる汎用プラスチック。繊維化（ダイニーマ）すると超強度になる"
    },
    {
      id: "wood",
      name: "構造用木材（スギ・ヒノキ）",
      en: "Timber (Parallel to Grain)",
      family: "natural",
      familyLabel: "天然・発泡",
      rho: 0.5,
      E: 11,
      sy: 45,
      kic: 6.5,
      apps: "木造建築、集成材（CLT）中層ビル、楽器共鳴板",
      summary: "セルロース繊維と細胞構造が生む高い比剛性（E^(1/2)/ρ）と、カーボンニュートラルな環境性能"
    }
  ];

  const COMPOSITE_FIBERS = {
    pan_cf: { name: "PAN系炭素繊維 (T800級)", E: 294, rho: 1.8, uts: 5490 },
    pitch_cf: { name: "ピッチ系高弾性炭素繊維", E: 640, rho: 2.12, uts: 3400 },
    eglass: { name: "E-ガラス繊維", E: 73, rho: 2.55, uts: 3400 },
    aramid: { name: "アラミド繊維（ケブラー49）", E: 131, rho: 1.44, uts: 3600 }
  };

  const COMPOSITE_MATRICES = {
    epoxy: { name: "エポキシ樹脂（熱硬化性）", E: 3.5, rho: 1.2 },
    peek: { name: "PEEK樹脂（熱可塑性）", E: 4.0, rho: 1.31 },
    al: { name: "アルミニウム合金 (MMC)", E: 70, rho: 2.7 }
  };

  const QUIZ_QUESTIONS = [
    {
      cat: "結晶・拡散",
      q: "常温の鉄（α-Fe）やタングステンがとる結晶構造と、その原子充填率（APF）の正しい組み合わせはどれか？",
      options: [
        "BCC（体心立方格子）・約68%",
        "FCC（面心立方格子）・約74%",
        "HCP（六方最密格子）・約74%",
        "単純立方格子（SC）・約52%"
      ],
      answer: 0,
      explain:
        "α-Fe（912°C以下）やCr、W、Moは体心立方格子（BCC）をとる。単位格子あたりの原子数は Z = 2、配位数は 8、原子充填率は π√3/8 ≈ 68%。"
    },
    {
      cat: "結晶・拡散",
      q: "極低温のLNG（-162°C）タンク材として、FCC構造のオーステナイト系ステンレス鋼（SUS304）が選ばれる主な理由はどれか？",
      options: [
        "融点がタングステンより高いため",
        "延性-脆性遷移温度（DBTT）を示さず、極低温でも高い靭性を保つため",
        "原子充填率がBCCより低いため",
        "密度がアルミニウムより軽いため"
      ],
      answer: 1,
      explain:
        "BCC金属（一般の炭素鋼など）は低温で転位移動抵抗が急増し、DBTT以下で脆性破壊する。FCC金属は最密面 {111} に12のすべり系を持ち、絶対零度近くまで延性を維持する。"
    },
    {
      cat: "結晶・拡散",
      q: "X線回折（XRD）において、結晶面間隔 d と回折角 θ を結ぶ「ブラッグの法則」として正しい式はどれか？",
      options: [
        "nλ = d cos θ",
        "nλ = 2d sin θ",
        "λ = 2d tan θ",
        "d = nλ sin 2θ"
      ],
      answer: 1,
      explain:
        "隣接する結晶面で反射したX線の光路差が 2d sin θ となり、波長 λ の整数倍 nλ と一致すると強め合って鋭い回折ピークが現れる。"
    },
    {
      cat: "結晶・拡散",
      q: "鋼の浸炭（表面硬化）プロセスで温度を 800°C から 950°C へ上げると、炭素の拡散速度はどうなるか？",
      options: [
        "温度に比例して約1.2倍になる",
        "アレニウス式に従い指数関数的に大きく増加する",
        "結晶格子が膨張するため逆に遅くなる",
        "温度には依存せず時間だけで決まる"
      ],
      answer: 1,
      explain:
        "拡散係数 D = D0 exp(-Q / RT) は絶対温度 T に対して指数関数的に増加する。わずかな昇温でも熱振動エネルギーが増え、侵入型炭素原子がエネルギー障壁 Q を越える頻度が大きく上がる。"
    },
    {
      cat: "力学・破壊",
      q: "同じ寸法の丸棒を引張るとき、低炭素鋼（SS400）と調質合金鋼（SCM435）の「弾性域でのたわみ・伸びにくさ（ヤング率 E）」を比較するとどうか？",
      options: [
        "調質鋼のほうが約3倍大きい",
        "どちらも約 205–210 GPa でほぼ同じ",
        "低炭素鋼のほうが大きい",
        "熱処理によって50%以上増減する"
      ],
      answer: 1,
      explain:
        "ヤング率 E は原子間結合ポテンシャルの曲率で決まる「構造鈍感な特性」。熱処理や微量合金添加で降伏強さは3倍以上変えられるが、鋼のヤング率は約205–210 GPaでほぼ一定。"
    },
    {
      cat: "力学・破壊",
      q: "応力-ひずみ線図において、破断するまでに材料が単位体積あたりに吸収する総エネルギー（曲線の全面積）が表す指標はどれか？",
      options: [
        "ヤング率（剛性）",
        "ポアソン比",
        "靭性（タフネス）",
        "クリープ速度"
      ],
      answer: 2,
      explain:
        "弾性域の三角形面積はレジリエンス（弾性エネルギー）、破断までの曲線下面積全体が「靭性（破壊までに吸収できるエネルギー）」。強度と延性の両方が高くないと靭性は大きくならない。"
    },
    {
      cat: "力学・破壊",
      q: "金属材料が降伏強さよりはるかに低い応力でも、繰り返し荷重を受け続けると破断する現象を何というか？",
      options: [
        "クリープ（Creep）",
        "疲労（Fatigue）",
        "加工硬化（Work Hardening）",
        "時効硬化（Age Hardening）"
      ],
      answer: 1,
      explain:
        "機械部品の破損原因の7〜8割を占めるのが疲労破壊。表面の微小な応力集中部からき裂が発生・進展し、破面に「ビーチマーク」や「ストライエーション」が観察される。"
    },
    {
      cat: "力学・破壊",
      q: "破壊力学の応力拡大係数 K_I = Y σ √(πa) において、き裂長さ a が 4倍になると、脆性破壊を起こす限界応力 σ_c はどう変化するか？",
      options: [
        "4倍になる",
        "2倍になる",
        "1/2（半分）になる",
        "1/4 になる"
      ],
      answer: 2,
      explain:
        "破壊条件 K_I = K_IC より σ_c = K_IC / (Y √(πa))。限界応力はき裂長さの平方根に反比例し、き裂長さが4倍になると強度は 1/√4 = 1/2 に低下する。"
    },
    {
      cat: "状態図・熱処理",
      q: "鉄-炭素（Fe-Fe3C）平衡状態図において、共析点（727°C・0.77 wt% C）でオーステナイト（γ）が変態してできる、フェライトとセメンタイトの層状組織を何というか？",
      options: [
        "マルテンサイト",
        "パーライト",
        "レデブライト",
        "オーステナイト"
      ],
      answer: 1,
      explain:
        "共析反応 γ(0.77% C) → α(0.022% C) + Fe3C(6.67% C) で生じる層状（ラメラ）組織がパーライト。顕微鏡で真珠光沢を示すことから名付けられた。"
    },
    {
      cat: "状態図・熱処理",
      q: "鋼をオーステナイト域から水冷などで急冷したときに生成する、極めて硬いマルテンサイト組織の特徴として正しいものはどれか？",
      options: [
        "炭素が完全に拡散してセメンタイトが粗大化した組織",
        "無拡散せん断変態によって炭素が過飽和固溶した体心正方晶（BCT）",
        "純鉄と同じFCC構造で非常に軟らかい",
        "共晶反応によって液相から直接生じる組織"
      ],
      answer: 1,
      explain:
        "急冷で炭素が拡散できず、FCCから体心正方晶（BCT）へ無拡散せん断変態する。格子が強く歪み高密度の転位を含むため非常に硬いが脆く、通常は焼戻しとセットで行う。"
    },
    {
      cat: "状態図・熱処理",
      q: "鉄-炭素状態図において、炭素濃度 2.11 wt% を境に分類される「鋼（スチール）」と「鋳鉄（キャストアイアン）」の違いとして正しいものはどれか？",
      options: [
        "2.11% 未満が鋼、2.11% 以上が鋳鉄",
        "0.77% 未満が鋼、0.77% 以上が鋳鉄",
        "2.11% 未満が鋳鉄、2.11% 以上が鋼",
        "4.30% 未満が鋼、4.30% 以上が鋳鉄"
      ],
      answer: 0,
      explain:
        "境界はオーステナイトの最大炭素固溶限 2.11 wt% C。鋼（<2.11% C）は高温で均一なγ単相にでき圧延・鍛造しやすい。鋳鉄（2.11–6.67% C）は融点が低く流動性が高いため鋳造に適する。"
    },
    {
      cat: "強化と破壊",
      q: "結晶粒微細化強化を表す「ホール・ペッチ（Hall-Petch）の式」σ_y = σ_0 + k_y d^(-1/2) が示す重要な特徴はどれか？",
      options: [
        "結晶粒径 d を大きくするほど降伏強さが上がる",
        "結晶粒を微細化するほど強度と靭性の両方を同時に高められる",
        "転位を完全に消滅させて軟化させる効果がある",
        "セラミックスにのみ成立し金属には当てはまらない"
      ],
      answer: 1,
      explain:
        "結晶粒界が転位運動の障壁（パイルアップ）となり、粒径 d が小さいほど降伏強さが向上する。他の強化法は靭性を下げやすいが、結晶粒微細化は強度と靭性を両立できる唯一の強化機構とされる。"
    },
    {
      cat: "強化と破壊",
      q: "ジュラルミン（Al-Cu系合金）を溶体化処理・急冷後に時効処理すると強度が飛躍的に上がるメカニズムはどれか？",
      options: [
        "マルテンサイト変態",
        "析出強化（ナノサイズの微細析出物が転位をピン止めする）",
        "繊維強化（複合則）",
        "再結晶軟化"
      ],
      answer: 1,
      explain:
        "過飽和固溶体からナノスケールのCu富化クラスター（GPゾーン）や整合析出相が微細分散し、転位が通過する際のせん断抵抗やオロワンループ形成抵抗で劇的に強化される。"
    },
    {
      cat: "先端材料",
      q: "一方向繊維強化複合材料（CFRP）において、繊維体積率 V_f、繊維ヤング率 E_f、母材ヤング率 E_m のとき、繊維方向のヤング率 E_1 を表す複合則（Voigtモデル）はどれか？",
      options: [
        "E_1 = V_f E_f + (1 - V_f) E_m",
        "1 / E_1 = V_f / E_f + (1 - V_f) / E_m",
        "E_1 = √(E_f E_m)",
        "E_1 = V_f (E_f - E_m)"
      ],
      answer: 0,
      explain:
        "繊維方向に引張ると繊維と母材が等ひずみで並列に荷重を分担するため、線形加重平均 E_1 = V_f E_f + (1 - V_f) E_m（Voigtモデル）が成立する。繊維直角方向は等応力直列モデル（Reuss）。"
    },
    {
      cat: "先端材料",
      q: "ステンレス鋼が一般の炭素鋼に比べて圧倒的に錆びにくい根本的な理由はどれか？",
      options: [
        "鉄原子を全く含まないため",
        "約10.5%以上のCrが表面に緻密で自己修復性のある酸化クロム不動態皮膜をつくるため",
        "表面にプラスチック塗料が焼き付けられているため",
        "電気伝導率がゼロだから"
      ],
      answer: 1,
      explain:
        "クロム（Cr ≧ 10.5 wt%）が大気中や水中の酸素と瞬時に結合し、厚さ数nmの緻密な不動態皮膜（Cr2O3）を形成する。傷がついても酸素があれば即座に再生する。"
    }
  ];

  const GLOSSARY = [
    { term: "材料工学の正四面体", en: "Materials Tetrahedron", cat: "基礎・材料体系", def: "プロセス・構造・特性・性能の4要素の相互連関を示す、材料科学・工学の基本フレームワーク" },
    { term: "単位格子", en: "Unit Cell", cat: "結晶・欠陥", def: "結晶の周期構造を繰り返す最小の立体ブロック。格子定数 (a, b, c) と角度 (α, β, γ) で定義する" },
    { term: "原子充填率 (APF)", en: "Atomic Packing Factor", cat: "結晶・欠陥", def: "単位格子体積のうち剛体球とみなした原子が占める割合。BCCは68%、FCCとHCPは最密の74%" },
    { term: "ミラー指数", en: "Miller Indices (hkl)", cat: "結晶・欠陥", def: "結晶面や結晶方位を表す整数表記。各軸の切片の逆数を最小整数化して丸括弧 (hkl)、方位は角括弧 [uvw] で示す" },
    { term: "ブラッグの法則", en: "Bragg's Law", cat: "結晶・欠陥", def: "結晶によるX線回折条件 nλ = 2d sin θ。XRD測定から結晶構造・格子定数・残留応力を同定できる" },
    { term: "同素体 / 多形", en: "Allotropy / Polymorphism", cat: "結晶・欠陥", def: "同一組成でも温度や圧力により異なる結晶構造をとる性質。鉄の α(BCC) ⇄ γ(FCC) ⇄ δ(BCC) 変態が代表例" },
    { term: "点欠陥（空孔・固溶原子）", en: "Point Defects", cat: "結晶・欠陥", def: "格子点の空席（空孔）や異種原子の置換・侵入。熱平衡空孔は拡散の担い手となり、固溶原子は強度や導電性を変える" },
    { term: "転位", en: "Dislocation", cat: "結晶・欠陥", def: "結晶内の1次元線欠陥（刃状転位・らせん転位）。転位がすべり面上を移動することで、金属は理論強度の数百分の一の応力で塑性変形する" },
    { term: "結晶粒界", en: "Grain Boundary", cat: "結晶・欠陥", def: "多結晶体で結晶方位の異なる結晶粒どうしの境界面。転位の運動を妨げて強化に寄与する一方、高温ではクリープや腐食の起点になる" },
    { term: "フィックの法則", en: "Fick's Laws of Diffusion", cat: "結晶・欠陥", def: "濃度勾配による原子拡散の法則。第1法則は定常流束 J = -D(∂C/∂x)、第2法則は非定常濃度変化 ∂C/∂t = D(∂²C/∂x²)" },
    { term: "アレニウスの式", en: "Arrhenius Equation", cat: "結晶・欠陥", def: "拡散係数や反応速度の温度依存性 D = D0 exp(-Q/RT)。活性化エネルギー Q を熱振動で越える確率を表す" },
    { term: "公称応力・公称ひずみ", en: "Engineering Stress & Strain", cat: "力学・試験", def: "初期断面積 A0 と初期標点距離 L0 を基準にした σ = F/A0、ε = ΔL/L0。設計や規格試験で標準的に使う" },
    { term: "真応力・真ひずみ", en: "True Stress & Strain", cat: "力学・試験", def: "変形中の瞬時断面積に基づく応力 σ_T = σ(1+ε) と対数ひずみ ε_T = ln(1+ε)。塑性変形の構成式に必要" },
    { term: "ヤング率（縦弾性係数）", en: "Young's Modulus (E)", cat: "力学・試験", def: "弾性域での応力とひずみの比例定数 E = σ/ε。剛性（変形しにくさ）を表し、原子間結合の強さで決まる" },
    { term: "ポアソン比 (ν)", en: "Poisson's Ratio", cat: "力学・試験", def: "軸方向引張ひずみに対する横方向収縮ひずみの比 ν = -ε_x / ε_z。一般の金属は約0.3、ゴムは約0.5" },
    { term: "降伏強さ / 0.2%耐力", en: "Yield Strength / 0.2% Proof Stress", cat: "力学・試験", def: "永久変形（塑性変形）が始まる限界応力。明瞭な降伏点がない材料では0.2%永久ひずみを生じる応力を耐力とする" },
    { term: "引張強さ (UTS)", en: "Ultimate Tensile Strength", cat: "力学・試験", def: "公称応力-ひずみ線図の最大応力。これを超えると局部収縮（ネッキング）が始まり荷重が低下する" },
    { term: "靭性（タフネス）", en: "Toughness", cat: "力学・試験", def: "き裂の進展や衝撃に対し、破壊せずにエネルギーを吸収できる能力。S-S曲線下面積・シャルピー衝撃値・K_ICで評価する" },
    { term: "延性-脆性遷移温度 (DBTT)", en: "Ductile-to-Brittle Transition Temp.", cat: "力学・試験", def: "温度低下に伴い破壊様式が延性から脆性へ急変する温度域。BCC鋼で顕著で、寒冷地構造物や船舶設計の最重要指標" },
    { term: "硬さ試験 (HV / HRC)", en: "Hardness Test", cat: "力学・試験", def: "圧子を押し込んで表面の塑性変形抵抗を測る簡便な試験。ビッカース(HV)は微小域から高硬度材まで使え、ロックウェル(HRC)は焼入れ鋼で常用する" },
    { term: "平衡状態図", en: "Phase Diagram", cat: "状態図・熱処理", def: "温度・組成（・圧力）に対して熱力学的に安定な相を示す地図。ギブズの相律 F = C - P + 1（定圧）に従う" },
    { term: "てこの規則", en: "Lever Rule", cat: "状態図・熱処理", def: "2相共存領域で、タイライン（連結線）の長さの逆比から各相の質量分率を求める計算法" },
    { term: "オーステナイト (γ相)", en: "Austenite", cat: "状態図・熱処理", def: "高温で安定なFCC構造の鉄-炭素固溶体。最大2.11 wt% Cを固溶でき、非磁性で加工性が高い" },
    { term: "フェライト (α相)", en: "Ferrite", cat: "状態図・熱処理", def: "常温で安定なBCC構造の鉄-炭素固溶体。炭素固溶限は最大0.022%と小さく、軟質で強磁性" },
    { term: "セメンタイト (Fe3C)", en: "Cementite", cat: "状態図・熱処理", def: "炭素濃度6.67 wt%の鉄炭化物（金属間化合物）。硬く脆く、その分散形態が鋼の特性を支配する" },
    { term: "パーライト", en: "Pearlite", cat: "状態図・熱処理", def: "共析点（727°C・0.77% C）で生成するフェライトとセメンタイトの層状複合組織。" },
    { term: "マルテンサイト", en: "Martensite", cat: "状態図・熱処理", def: "オーステナイトを臨界冷却速度以上で急冷して生じる無拡散せん断変態組織（BCT）。非常に硬いが脆い" },
    { term: "TTT線図 / CCT線図", en: "TTT / CCT Diagram", cat: "状態図・熱処理", def: "恒温保持（TTT）または連続冷却（CCT）での変態開始・終了時間を、温度と対数時間でプロットした熱処理設計図" },
    { term: "焼入れ・焼戻し（調質）", en: "Quenching & Tempering", cat: "状態図・熱処理", def: "急冷で硬いマルテンサイトを得た後、A1点以下へ再加熱して炭化物を微細析出させ、高強度と高靭性を両立させる熱処理" },
    { term: "ホール・ペッチの関係", en: "Hall-Petch Relation", cat: "強化・破壊", def: "σ_y = σ_0 + k_y d^(-1/2)。結晶粒径 d を微細化すると降伏強さが上昇する法則。靭性も同時に改善できる" },
    { term: "固溶強化", en: "Solid Solution Strengthening", cat: "強化・破壊", def: "母相と原子半径の異なる溶質原子が作る局所格子ひずみ場が転位と相互作用し、変形抵抗を高める強化機構" },
    { term: "析出強化（時効硬化）", en: "Precipitation Hardening", cat: "強化・破壊", def: "過飽和固溶体からナノサイズの第2相粒子を微細析出させ、転位をピン止め（オロワン機構等）して強化する手法" },
    { term: "加工硬化と再結晶", en: "Work Hardening & Recrystallization", cat: "強化・破壊", def: "冷間加工で転位密度が増えて硬化する現象と、その後の焼なましで無ひずみの新結晶粒が生まれて軟化する現象" },
    { term: "S-N曲線（ウェーラー曲線）", en: "S-N Curve", cat: "強化・破壊", def: "繰り返し応力振幅 S と破断繰り返し数 N の関係。鉄鋼には疲労限度があるが、アルミ合金など非鉄金属には明瞭な限度がない" },
    { term: "破壊靭性 (K_IC)", en: "Fracture Toughness", cat: "強化・破壊", def: "き裂がある状態で急激な脆性破壊が生じる臨界応力拡大係数。材料固有の耐き裂進展性能（単位 MPa√m）" },
    { term: "クリープ", en: "Creep", cat: "強化・破壊", def: "絶対融点の約0.4倍以上の高温で、降伏強さ以下の一定荷重を長時間受けると変形が徐々に進行し破断する現象" },
    { term: "不動態皮膜", en: "Passive Film", cat: "強化・破壊", def: "ステンレス鋼のCr2O3やアルミのAl2O3のように、金属表面を覆って内部の酸化・腐食を遮断する緻密な極薄酸化膜" },
    { term: "アシュビーマップ", en: "Ashby Chart", cat: "先端・材料選定", def: "密度・ヤング率・強度・破壊靭性などの物性を両対数軸にプロットし、性能指数直線から最適材料を選ぶ図表" },
    { term: "複合則 (Rule of Mixtures)", en: "Rule of Mixtures", cat: "先端・材料選定", def: "複合材料の密度や弾性率を、繊維と母材の体積率から予測する理論式（繊維方向：Voigt、直角方向：Reuss）" },
    { term: "ガラス転移温度 (T_g)", en: "Glass Transition Temp.", cat: "先端・材料選定", def: "非晶性高分子やガラスが、硬いガラス状態から軟らかいゴム状態へ転移する温度。プラスチックの使用上限温度の目安" }
  ];

  const SEARCH_CHAPTERS = [
    { title: "Chapter 01: 材料工学の4要素と5大材料", href: "#overview", desc: "正四面体（プロセス・構造・特性・性能）、金属・セラミックス・高分子・複合材料・半導体、原子結合比較" },
    { title: "Chapter 02: 結晶構造・XRD・結晶欠陥・拡散", href: "#crystal", desc: "BCC/FCC/HCP、ミラー指数、ブラッグの法則XRDシミュレーター、0D〜3D欠陥、フィックの法則浸炭シミュレーター" },
    { title: "Chapter 03: 力学特性と応力-ひずみ線図", href: "#mechanics", desc: "引張試験シミュレーター（7材料比較）、ヤング率・降伏強さ・靭性・ネッキング、硬さ試験とDBTT" },
    { title: "Chapter 04: 鉄-炭素状態図と熱処理（TTT）", href: "#phase", desc: "Fe-Fe3C平衡状態図、てこの規則、リアルタイム顕微鏡組織、TTT線図・焼入れ・焼戻し・焼なまし" },
    { title: "Chapter 05: 強化機構・破壊・疲労・腐食", href: "#strengthening", desc: "金属強化4大機構、Hall-Petch計算機、S-N疲労曲線、破壊力学（限界き裂長さ）、クリープと不動態防食" },
    { title: "Chapter 06: 材料選定ラボ（アシュビーマップ＆複合則）", href: "#lab", desc: "両対数Ashbyチャート、軽量化性能指数、CFRP/GFRP複合則シミュレーター" },
    { title: "Chapter 07: 材料工学 理解度クイズ＆用語辞書", href: "#quiz-glossary", desc: "全15問の4択確認テストと全40語の検索対応用語辞書" }
  ];

  return {
    TETRAHEDRON,
    MATERIAL_CLASSES,
    BONDING_TABLE,
    LATTICES,
    XRD_PRESETS,
    TENSILE_MATERIALS,
    PHASE_PRESETS,
    HEAT_TREATMENTS,
    ASHBY_MATERIALS,
    COMPOSITE_FIBERS,
    COMPOSITE_MATRICES,
    QUIZ_QUESTIONS,
    GLOSSARY,
    SEARCH_CHAPTERS
  };
})();
