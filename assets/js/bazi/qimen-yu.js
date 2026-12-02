/**
 * 奇门断语 —— 给盘加解读
 *
 * 覆盖：用神落宫、门迫门制、六仪击刑、三奇升殿、入墓、空亡、格局
 * 依据《烟波钓叟歌》《奇门遁甲统宗》通行断法
 */
(function (global) {
  'use strict';

  var WX_KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
  var WX_SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };

  var STAR_WX = {
    '天蓬': '水', '天芮': '土', '天冲': '木', '天辅': '木', '天禽': '土',
    '天心': '金', '天柱': '金', '天任': '土', '天英': '火'
  };
  var DOOR_WX = {
    '休门': '水', '生门': '土', '伤门': '木', '杜门': '木',
    '景门': '火', '死门': '土', '惊门': '金', '开门': '金'
  };

  // 六仪击刑：仪仗之神落于刑地
  var JIXING = { '戊': 3, '己': 2, '庚': 8, '辛': 9, '壬': 4, '癸': 4 };

  // 三奇升殿：乙临震、丙临离、丁临兑，各得本位
  var SHENGDIAN = { '乙': 3, '丙': 9, '丁': 7 };

  // 入墓：天干临其墓宫（甲乙墓未、丙丁墓戌、戊己墓戌、庚辛墓丑、壬癸墓辰）
  var MU = { '甲': 2, '乙': 2, '丙': 6, '丁': 6, '戊': 6, '己': 6, '庚': 8, '辛': 8, '壬': 4, '癸': 4 };

  var GAN_WX = { '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
                 '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' };

  var STAR_LUCK = {
    '天蓬': '凶', '天芮': '凶', '天冲': '吉', '天辅': '吉', '天禽': '吉',
    '天心': '吉', '天柱': '凶', '天任': '吉', '天英': '平'
  };
  var DOOR_LUCK = {
    '休门': '吉', '生门': '大吉', '伤门': '凶', '杜门': '平',
    '景门': '平', '死门': '凶', '惊门': '凶', '开门': '大吉'
  };
  var GOD_LUCK = {
    '值符': '吉', '螣蛇': '凶', '太阴': '吉', '六合': '吉',
    '白虎': '凶', '玄武': '凶', '九地': '吉', '九天': '吉'
  };

  var STAR_MEAN = {
    '天蓬': '水贼之星，主盗贼、水厄，宜守不宜攻',
    '天芮': '病星，主疾病、拖延，诸事不宜急进',
    '天冲': '武星，主勇猛、快速，利出兵、竞逐',
    '天辅': '文星，主文化、教化，利考试、文书',
    '天禽': '中正之星，主调和、居中，百事皆宜',
    '天心': '主医药、谋略，利求医、问计',
    '天柱': '主口舌、破坏，利守旧、拆改',
    '天任': '主稳厚、蓄藏，利田产、婚姻',
    '天英': '主文明、虚华，利文书、宴乐，忌浮夸'
  };
  var DOOR_MEAN = {
    '休门': '休养生息，利见贵、求安，不利争讼',
    '生门': '生机之门，利求财、谋事、婚嫁，最吉',
    '伤门': '主伤损、争斗，利捕猎、讨债，余事不宜',
    '杜门': '主闭塞、隐藏，利躲避、技术，不利出行',
    '景门': '主文书、信息，利考试、宣传，不利久事',
    '死门': '主死丧、终止，惟利吊丧、刑戮',
    '惊门': '主惊恐、口舌，利词讼、捉贼，余事忧疑',
    '开门': '开畅通达，利开业、求官、远行，大吉'
  };

  /** 两宫五行关系 */
  function rel(a, b) {
    if (a === b) return '比和';
    if (WX_SHENG[a] === b) return '生';
    if (WX_KE[a] === b) return '克';
    if (WX_SHENG[b] === a) return '被生';
    return '被克';
  }

  function interpret(r) {
    if (!r || !r.cells) return null;
    var cells = r.cells;
    var items = [];
    var score = 55;

    // ── 1. 用神落宫：日干为求测人，时干为事体 ──
    var dayGan = (r.fourPillars.day || '')[0];
    var hourGan = (r.fourPillars.hour || '')[0];
    // 落宫以天盘为准；天盘不见该干时再退查地盘
    var dayPalace = null, hourPalace = null;
    for (var p in cells) if (cells[p].heavenGan === dayGan) dayPalace = +p;
    for (var p in cells) if (cells[p].heavenGan === hourGan) hourPalace = +p;
    for (var p in cells) if (!dayPalace && cells[p].earthGan === dayGan) dayPalace = +p;
    for (var p in cells) if (!hourPalace && cells[p].earthGan === hourGan) hourPalace = +p;

    if (dayPalace && hourPalace) {
      var dp = cells[dayPalace], hp = cells[hourPalace];
      var rr = rel(dp.wx, hp.wx);
      var txt;
      if (rr === '比和') { txt = '同气相求，事情顺遂，彼此同心'; score += 8; }
      else if (rr === '生') { txt = '日干宫生时干宫，我主动付出，事可成但费力'; score += 4; }
      else if (rr === '被生') { txt = '时干宫生日干宫，外来助力，事易成而得利'; score += 12; }
      else if (rr === '克') { txt = '日干宫克时干宫，我能掌控局面，主动则吉'; score += 2; }
      else { txt = '时干宫克日干宫，事来克我，阻力较大，宜守'; score -= 12; }

      items.push({
        type: '用神',
        title: '日干' + dayGan + '落' + dp.name + '宫（' + dp.dir + '），时干' + hourGan + '落' + hp.name + '宫',
        text: txt
      });
    }

    // ── 2. 逐宫门迫、击刑、升殿、入墓 ──
    // 只对「关键宫」计分（日干、时干、值符、值使），其余宫仅列出供参考，
    // 否则一盘平均两三处门迫，任何局都会被压成「凶」
    var keyPalaces = [];
    [dayPalace, hourPalace,
     r.zhifu && r.zhifu.palace, r.zhishi && r.zhishi.palace].forEach(function (x) {
      if (x && keyPalaces.indexOf(+x) < 0) keyPalaces.push(+x);
    });

    for (var k in cells) {
      var c = cells[k];
      if (+k === 5) continue;
      var isKey = keyPalaces.indexOf(+k) >= 0;
      var tags = [];

      // 门迫：门克宫，事倍功半
      if (c.door && DOOR_WX[c.door] && WX_KE[DOOR_WX[c.door]] === c.wx) {
        tags.push({ t: '门迫', d: c.door + '克' + c.name + '宫，事多阻滞、徒劳', s: -5 });
      }
      // 门制：宫克门
      else if (c.door && DOOR_WX[c.door] && WX_KE[c.wx] === DOOR_WX[c.door]) {
        tags.push({ t: '门制', d: c.name + '宫克' + c.door + '，力有未逮', s: -2 });
      }

      // 六仪击刑
      if (c.heavenGan && JIXING[c.heavenGan] === +k) {
        tags.push({ t: '击刑', d: c.heavenGan + '仪落' + c.name + '宫，自刑之地，主内耗、自伤', s: -7 });
      }

      // 三奇升殿
      if (c.heavenGan && SHENGDIAN[c.heavenGan] === +k) {
        tags.push({ t: '三奇升殿', d: c.heavenGan + '奇临' + c.name + '宫本殿，吉庆加倍', s: +10 });
      }

      // 入墓
      if (c.heavenGan && MU[c.heavenGan] === +k) {
        tags.push({ t: '入墓', d: c.heavenGan + '落' + c.name + '宫，入墓无力，事难施展', s: -4 });
      }

      tags.forEach(function (x) {
        if (isKey) score += x.s;
        items.push({
          type: x.t,
          title: c.name + '宫（' + (+k) + '）' + (isKey ? '·用神相关' : ''),
          text: x.d
        });
      });
    }

    // ── 3. 值符值使 ──
    if (r.zhifu && r.zhifu.star) {
      var zp = cells[r.zhifu.palace];
      if (zp) {
        items.push({
          type: '值符',
          title: r.zhifu.star + '临' + zp.name + '宫',
          text: '值符为事之主导，' + (STAR_MEAN[r.zhifu.star] || '') + '。' +
                (zp.door ? '会' + zp.door + '，' + (DOOR_MEAN[zp.door] || '') : '')
        });
      }
    }

    // ── 4. 门星神组合评价（取用神宫） ──
    var focus = dayPalace ? cells[dayPalace] : null;
    if (focus && focus.door && focus.star && focus.god) {
      var s1 = DOOR_LUCK[focus.door] || '平';
      var s2 = STAR_LUCK[focus.star] || '平';
      var s3 = GOD_LUCK[focus.god] || '平';
      var good = [s1, s2, s3].filter(function (x) { return x === '吉' || x === '大吉'; }).length;
      var bad = [s1, s2, s3].filter(function (x) { return x === '凶'; }).length;
      score += good * 4 - bad * 4;
      items.push({
        type: '组合',
        title: '用神宫 ' + focus.door + ' · ' + focus.star + ' · ' + focus.god,
        text: focus.door + '——' + (DOOR_MEAN[focus.door] || '') + '；' +
              focus.star + '——' + (STAR_MEAN[focus.star] || '')
      });
    }

    // ── 5. 格局 ──
    if (r.patterns && r.patterns.length) {
      r.patterns.forEach(function (pt) {
        score += (pt.luck === '吉' ? 8 : pt.luck === '凶' ? -8 : 0);
        items.push({ type: '格局', title: pt.name, text: pt.desc || '' });
      });
    }

    score = Math.max(0, Math.min(100, score));
    var level = score >= 75 ? '大吉' : score >= 60 ? '吉' : score >= 45 ? '平' : score >= 30 ? '凶' : '大凶';

    return { score: score, level: level, items: items };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { interpret: interpret };
  else global.bzQimenInterpret = { interpret: interpret };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
