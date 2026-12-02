/**
 * 六爻断语 —— 综合用神、旺衰、世应、动爻、六神成断
 *
 * 依据《增删卜易》《卜筮正宗》通行断法
 */
(function (global) {
  'use strict';

  var WX_KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
  var WX_SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  var ZHI_WX = { '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火',
                 '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水' };

  var YONGSHEN_MEAN = {
    '父母': '主文书、房屋、车辆、长辈、学业、契约',
    '兄弟': '主同辈、朋友、竞争、分夺、阻隔',
    '子孙': '主晚辈、福气、医药、僧道、解厄；亦主克官',
    '妻财': '主财物、妻妾、交易、薪俸',
    '官鬼': '主官府、功名、疾病、丈夫、忧患'
  };

  var LIUSHEN_MEAN = {
    '青龙': '主喜庆、财帛、婚姻、酒食',
    '朱雀': '主口舌、文书、信息、争讼',
    '勾陈': '主田土、房产、勾连、拖延',
    '螣蛇': '主惊怪、虚诈、缠绕、怪异之事',
    '白虎': '主凶伤、疾病、丧服、道路',
    '玄武': '主暗昧、盗贼、欺瞒、私情'
  };

  /** 取月建、日辰五行 */
  function wxOf(z) { return ZHI_WX[z] || ''; }

  /** 某爻在月建日辰下的旺衰（复用引擎的 strength 若可用） */
  function strengthOf(line, monthZhi, dayZhi, engine) {
    if (engine && engine.strength) {
      try { return engine.strength(line, monthZhi, dayZhi); } catch (e) {}
    }
    var wx = line.wx, mWx = wxOf(monthZhi), dWx = wxOf(dayZhi), s = 0, notes = [];
    if (wx === mWx) { s += 3; notes.push('临月建'); }
    else if (WX_SHENG[mWx] === wx) { s += 2; notes.push('月生'); }
    else if (WX_KE[mWx] === wx) { s -= 2; notes.push('月克'); }
    if (wx === dWx) { s += 2; notes.push('临日辰'); }
    else if (WX_SHENG[dWx] === wx) { s += 1; notes.push('日生'); }
    else if (WX_KE[dWx] === wx) { s -= 1; notes.push('日克'); }
    if (line.kong) { s -= 2; notes.push('旬空'); }
    if (line.changing) { s += 1; notes.push('发动'); }
    var lv = s >= 4 ? '旺' : s >= 2 ? '偏旺' : s >= -1 ? '平' : s >= -3 ? '偏弱' : '弱';
    return { score: s, level: lv, notes: notes };
  }

  /**
   * @param r divinate 返回
   * @param monthZhi 月建地支
   * @param engine {strength, pickYongshen} 可选，复用引擎实现
   */
  function interpret(r, monthZhi, engine) {
    if (!r || !r.lines) return null;
    var lines = r.lines, dayZhi = r.dayZhi || '';
    var items = [], score = 55;

    // ── 1. 用神 ──
    var ysName = null;
    if (engine && engine.pickYongshen && r.question) {
      try { ysName = engine.pickYongshen(r.question); } catch (e) {}
    }
    if (ysName === '世爻') ysName = null;

    var ysLines = ysName ? lines.filter(function (l) { return l.liuqin === ysName; }) : [];
    var ys = null;

    if (ysLines.length) {
      // 多现取旺者；同旺取持世或临应者
      var best = null, bestScore = -99;
      ysLines.forEach(function (l) {
        var s = strengthOf(l, monthZhi, dayZhi, engine).score + (l.shi ? 2 : 0);
        if (s > bestScore) { best = l; bestScore = s; }
      });
      ys = best;
    } else {
      // 用神不上卦，退取世爻
      ys = lines.filter(function (l) { return l.shi; })[0] || lines[0];
      if (ysName) {
        items.push({
          type: '用神',
          title: '用神「' + ysName + '」不上卦',
          text: '所问之事的用神未出现在本卦，古法称「用神伏藏」，主事体不明朗、' +
                '所求难应，或须另寻他途。以下按世爻论断。'
        });
        score -= 8;
      }
    }

    if (ys) {
      var st = strengthOf(ys, monthZhi, dayZhi, engine);
      score += st.score * 3;
      var extra = [];
      if (ys.shi) extra.push('用神持世（所求即自身，事在人为）');
      if (ys.ying) extra.push('用神临应（事在对方，须待彼动）');
      if (ys.kong) extra.push('用神旬空（事虚不实，须待出空）');
      if (ys.changing) extra.push('用神发动（事有变动）');
      items.push({
        type: '用神',
        title: (ysName || '世爻') + '　第' + ys.pos + '爻 ' + ys.zhi + '(' + ys.wx + ')' +
               (ys.liuqin ? ' · ' + ys.liuqin : '') + '　' + st.level,
        text: (ysName ? YONGSHEN_MEAN[ysName] + '。' : '') +
              '旺衰：' + (st.notes.length ? st.notes.join('、') : '无特殊') +
              (extra.length ? '。' + extra.join('；') : '')
      });
    }

    // ── 2. 世应 ──
    var shi = lines.filter(function (l) { return l.shi; })[0];
    var ying = lines.filter(function (l) { return l.ying; })[0];
    if (shi && ying) {
      var wr = '平', wtxt = '';
      if (shi.wx === ying.wx) { wr = '比和'; wtxt = '世应比和，双方势均，宜协商'; }
      else if (WX_SHENG[shi.wx] === ying.wx) { wr = '世生应'; wtxt = '世生应，我主动付出、求人费力'; score -= 4; }
      else if (WX_SHENG[ying.wx] === shi.wx) { wr = '应生世'; wtxt = '应生世，对方助我，事易成'; score += 8; }
      else if (WX_KE[shi.wx] === ying.wx) { wr = '世克应'; wtxt = '世克应，我能制人，主动则利'; score += 4; }
      else { wr = '应克世'; wtxt = '应克世，受制于人，阻力较大'; score -= 8; }
      items.push({
        type: '世应',
        title: '世' + shi.zhi + '(' + shi.wx + ')　应' + ying.zhi + '(' + ying.wx + ')　' + wr,
        text: wtxt + '。世爻为求测人自身，应爻为对方或所测之事。'
      });
    }

    // ── 3. 动爻生克用神 ──
    var movers = lines.filter(function (l) { return l.changing; });
    if (movers.length) {
      var effects = [];
      movers.forEach(function (m) {
        if (ys && m.pos === ys.pos) return;
        if (!ys) return;
        if (WX_SHENG[m.wx] === ys.wx) {
          effects.push('第' + m.pos + '爻' + m.zhi + '(' + m.wx + ')动而生用神，主助力');
          score += 6;
        } else if (WX_KE[m.wx] === ys.wx) {
          effects.push('第' + m.pos + '爻' + m.zhi + '(' + m.wx + ')动而克用神，主阻挠');
          score -= 8;
        } else if (WX_SHENG[ys.wx] === m.wx) {
          effects.push('用神生第' + m.pos + '爻，主耗泄');
          score -= 3;
        }
      });
      items.push({
        type: '动爻',
        title: movers.length + ' 个动爻：' + movers.map(function (m) { return m.zhi; }).join('、'),
        text: effects.length ? effects.join('；')
                              : '动爻与用神无生克，事之变化不涉主线'
      });
    } else {
      items.push({
        type: '动爻',
        title: '六爻安静',
        text: '无动爻，事态平稳少变，宜守成不宜妄动。古法「静卦看旺衰」，全凭用神本身强弱定吉凶。'
      });
    }

    // ── 4. 六神（取用神所乘）──
    if (ys && ys.liushen) {
      items.push({
        type: '六神',
        title: '用神乘' + ys.liushen,
        text: (LIUSHEN_MEAN[ys.liushen] || '') + '。六神为辅助之象，须与旺衰合看，不可单断。'
      });
    }

    // ── 5. 变卦 ──
    if (r.hasChange && r.bian && ys && ys.bian) {
      var b = ys.bian;
      var bh = '';
      if (WX_SHENG[ys.wx] === b.wx) bh = '化进神，事向前发展，吉';
      else if (WX_SHENG[b.wx] === ys.wx) bh = '化退神，事渐消退，凶';
      else if (WX_KE[b.wx] === ys.wx) bh = '化回头克，主反覆受损，凶';
      else if (WX_KE[ys.wx] === b.wx) bh = '化回头生（我克彼），力有耗';
      if (bh) {
        score += bh.indexOf('吉') >= 0 ? 8 : bh.indexOf('凶') >= 0 ? -8 : 0;
        items.push({
          type: '变卦',
          title: '用神化' + b.zhi + '(' + b.wx + ')',
          text: bh + '。变卦为事之后势，' + r.bian.name + '（' + (r.bianPalace ? r.bianPalace.name : '') + '宫）'
        });
      }
    }

    score = Math.max(0, Math.min(100, score));
    // 六爻评分项多（用神旺衰×3、世应、动爻、变卦），分数易堆高，阈值相应上移
    var level = score >= 80 ? '大吉' : score >= 64 ? '吉' : score >= 46 ? '平' : score >= 30 ? '凶' : '大凶';
    return { score: score, level: level, items: items, yongshen: ysName };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { interpret: interpret };
  else global.bzLiuyaoInterpret = { interpret: interpret };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
