/**
 * 大六壬断语 —— 给三传加解读
 *
 * 覆盖：三传六亲、三传五行关系、课体倾向、天将吉凶、空亡
 * 依据《六壬大全》《大六壬指南》通行断法
 */
(function (global) {
  'use strict';

  var WX_KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
  var WX_SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  var ZHI_WX = { '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火',
                 '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水' };
  var GAN_WX = { '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
                 '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' };

  var LIUQIN_MEAN = {
    '父母': '主文书、长辈、庇荫、房宅；问病主药石',
    '子孙': '主晚辈、解厄、财源、僧道；问讼主散',
    '官鬼': '主官府、疾病、压力、夫星；问官主升迁',
    '妻财': '主财物、妻妾、交易；问婚主成',
    '兄弟': '主同辈、竞争、分夺、阻隔'
  };

  var JIANG_LUCK = {
    '贵人': ['吉', '贵人相助，逢凶化吉'],
    '螣蛇': ['凶', '虚惊怪异，心神不宁'],
    '朱雀': ['凶', '口舌文书，是非争讼'],
    '六合': ['吉', '婚姻合作，和合之事'],
    '勾陈': ['凶', '田土争讼，牵连拖拉'],
    '青龙': ['吉', '财喜临门，婚姻喜庆'],
    '天空': ['凶', '虚诈不实，空耗心力'],
    '白虎': ['凶', '伤病丧服，道路凶险'],
    '太常': ['吉', '宴会喜庆，衣食丰足'],
    '玄武': ['凶', '盗贼暗昧，失脱欺瞒'],
    '太阴': ['吉', '阴私暗助，暗中得力'],
    '天后': ['吉', '妇女恩泽，柔顺之事']
  };

  var KETI_MEAN = {
    '贼克': '事有阻滞而终可成，宜循理缓行',
    '比用': '有同类相扶，事可为，然须防分权争功',
    '涉害': '事多纠缠，牵一发而动全身，宜先解纠缠',
    '遥克': '事在远处或隔手，力弱难成，宜借力而行',
    '昴星': '事暗昧不明，宜静守待明，妄动招凶',
    '别责': '事不周全，须别求他途，多倚仗他人',
    '八专': '事专一而重叠，内外不分，宜专守本分',
    '伏吟': '天地不动，事迟滞难行，宜守不宜动',
    '返吟': '反复无常，事多变故，宜随机应变'
  };

  /** 以日干为我，判某支的六亲 */
  function liuqin(dayGan, zhi) {
    var me = GAN_WX[dayGan], z = ZHI_WX[zhi];
    if (!me || !z) return null;
    if (me === z) return '兄弟';
    if (WX_SHENG[z] === me) return '父母';
    if (WX_SHENG[me] === z) return '子孙';
    if (WX_KE[z] === me) return '官鬼';
    if (WX_KE[me] === z) return '妻财';
    return null;
  }

  /** 两五行关系 */
  function rel(a, b) {
    if (!a || !b) return '';
    if (a === b) return '比和';
    if (WX_SHENG[a] === b) return '生';
    if (WX_KE[a] === b) return '克';
    if (WX_SHENG[b] === a) return '被生';
    return '被克';
  }

  function interpret(r) {
    if (!r || !r.transmissions || !r.transmissions.chuan) return null;
    var chuan = r.transmissions.chuan;
    var method = r.transmissions.method || '';
    var dayGan = (r.dayGanzhi && r.dayGanzhi.gan) || '';
    var jiangs = (r.jiang && r.jiang.jiangs) || {};
    var kong = r.kong || [];

    var items = [];
    var score = 55;

    // ── 1. 三传六亲 ──
    var names = ['初传', '中传', '末传'];
    var stages = ['事之初 / 当前', '事之中 / 发展', '事之终 / 结果'];
    var lqs = [];
    chuan.forEach(function (z, i) {
      var lq = liuqin(dayGan, z);
      lqs.push(lq);
      var j = jiangs[z] || '';
      var jl = JIANG_LUCK[j] || ['平', ''];
      var empty = kong.indexOf(z) >= 0;
      var desc = (lq ? lq + '（' + LIUQIN_MEAN[lq] + '）' : '');
      if (j) desc += '　乘' + j + '，' + jl[1];
      if (empty) desc += '　【空亡】此传落空，其事虚而不实';
      if (jl[0] === '吉') score += 4;
      if (jl[0] === '凶') score -= 4;
      if (empty) score -= 5;
      items.push({
        type: names[i],
        title: z + '　' + (lq || '') + (j ? ' · ' + j : '') + (empty ? ' · 空' : '') +
               '　（' + stages[i] + '）',
        text: desc
      });
    });

    // ── 2. 三传五行流转 ──
    var w0 = ZHI_WX[chuan[0]], w1 = ZHI_WX[chuan[1]], w2 = ZHI_WX[chuan[2]];
    var r1 = rel(w0, w1), r2 = rel(w1, w2);
    var flow = '';
    if (r1 === '生' && r2 === '生') { flow = '三传递生，事势顺畅，层层推进，吉'; score += 10; }
    else if (r1 === '克' && r2 === '克') { flow = '三传递克，阻力重重，一事未了一事又起'; score -= 10; }
    else if (r1 === '生' && r2 === '克') { flow = '初生中而中克末，先顺后阻，宜防后患'; score -= 3; }
    else if (r1 === '克' && r2 === '生') { flow = '初克中而中生末，先难后易，苦尽甘来'; score += 5; }
    else if (w0 === w1 && w1 === w2) { flow = '三传一气，事体专一，成败皆在一处'; }
    else { flow = '三传生克交错，事有起伏，须按各传分别看'; }

    // 三传全空
    var allEmpty = chuan.every(function (z) { return kong.indexOf(z) >= 0; });
    if (allEmpty) { flow += '。三传皆空，诸事落空，不宜妄动'; score -= 12; }

    items.push({
      type: '三传',
      title: '初' + chuan[0] + ' → 中' + chuan[1] + ' → 末' + chuan[2] + '（' + w0 + '·' + w1 + '·' + w2 + '）',
      text: flow
    });

    // ── 3. 课体 ──
    var ketiKey = null;
    for (var k in KETI_MEAN) if (method.indexOf(k) >= 0) { ketiKey = k; break; }
    if (ketiKey) {
      var kScore = { '贼克': 2, '比用': 0, '涉害': -6, '遥克': -6, '昴星': -8,
                     '别责': -6, '八专': -2, '伏吟': -5, '返吟': -4 }[ketiKey] || 0;
      score += kScore;
      items.push({
        type: '课体',
        title: method,
        text: KETI_MEAN[ketiKey] + (r.transmissions.note ? '。' + r.transmissions.note : '')
      });
    }

    // ── 4. 末传定结果（古法「末传为归宿」）──
    var moJ = jiangs[chuan[2]] || '';
    var moLq = lqs[2];
    var moText = '末传为事之归宿。' + (moLq ? '末传' + moLq + '，' : '');
    if (moLq === '官鬼') moText += '结果多主压力、官非或疾病，宜防';
    else if (moLq === '妻财') moText += '结果归于财利，求财可得';
    else if (moLq === '子孙') moText += '结果顺遂解脱，忧事消散';
    else if (moLq === '父母') moText += '结果系于文书、长辈、房宅';
    else if (moLq === '兄弟') moText += '结果多有分夺、竞争，得中有失';
    if (moJ) moText += '；乘' + moJ + '，' + (JIANG_LUCK[moJ] || ['', ''])[1];
    items.push({ type: '归宿', title: '末传 ' + chuan[2] + (moJ ? ' · ' + moJ : ''), text: moText });

    score = Math.max(0, Math.min(100, score));
    // 六壬三传加四将全吉极难，最高实测仅 74 分，故阈值相应下调
    var level = score >= 70 ? '大吉' : score >= 58 ? '吉' : score >= 44 ? '平' : score >= 28 ? '凶' : '大凶';

    return { score: score, level: level, items: items };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { interpret: interpret };
  else global.bzLiurenInterpret = { interpret: interpret };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
