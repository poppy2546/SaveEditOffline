  function isDummyDbName(name) {
    if (!name) return true;
    const t = String(name).trim();
    if (t === '' || /^[-=_*#■◆▼▲・─━]+/.test(t)) return true;
    return /^(?:\(unnamed\)|unnamed|dummy|unused|blank|empty|reserved|none|n\/a|ダミー|未使用|予備|空き|なし)$/i.test(t);
  }

  function cleanRpgText(str) {
    return String(str || '')
      .replace(/<br\s*\/?>/gi, ' / ')
      .replace(/\\(?:c|n|v|i)\[\d+\]|\\[{}]/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeFullWidth(str) {
    return String(str || '')
      .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/＋/g, '+')
      .replace(/－/g, '-')
      .replace(/ー(?=[0-9])/g, '-')
      .replace(/％/g, '%')
      .replace(/＝/g, '=')
      .replace(/：/g, ':')
      .replace(/[、。]/g, ' ');
  }

  function parseMaxItemTag(note) {
    const m = String(note || '').match(/<max\s*item\s*:\s*(\d+)>/i);
    return m ? Math.max(1, parseInt(m[1], 10)) : null;
  }

  function isEventDummyItem(entry) {
    if (!entry) return false;
    const name = String(entry.name || '');
    const desc = String(entry.description || '');
    const note = String(entry.note || '');
    return entry.itypeId === 3 || entry.itypeId === 4 ||
      /<SGカテゴリ|<SG説明/i.test(note) ||
      /イベント用|ダミー|未使用|^[\s？?]+$/.test(name) ||
      /イベント用|ダミー|未使用/.test(desc);
  }

  function isKeyOrEventItem(entry) {
    if (!entry) return false;
    const name = String(entry.name || '').trim();
    const desc = String(entry.description || '');
    return entry.itypeId === 2 || /イベントアイテム|貴重品|システム/.test(desc) || /^★/.test(name);
  }

  const JP_GLOSS_MAP = [
    ['イベント用ダミー', 'Event Dummy'],
    ['イベントアイテム', 'Event Item '],
    ['イベント用', 'Event Use'],
    ['ダミー', 'Dummy'],
    ['未使用', 'Unused'],
    ['貴重品', 'Key Item '],
    ['換金', 'Cash Item '],
    ['改造', 'Upgrade Mat '],
    ['採掘', 'Mining '],
    ['説明書', 'Manual '],
    ['使用者', 'Self '],
    ['良いリスナー', 'Good Listeners '],
    ['悪いリスナー', 'Bad Listeners '],
    ['リスナー増加率', 'Listener Rate '],
    ['リスナー', 'Listeners '],
    ['淫乱な気持ち', 'Lewdness '],
    ['淫乱', 'Lewd '],
    ['毎日', 'Daily '],
    ['確率で', ' Chance '],
    ['確率', ' Chance '],
    ['増加率', ' Rate '],
    ['意欲度', 'Motivation '],
    ['やる気', 'Motivation '],
    ['メンタル', 'Mental '],
    ['ストレス', 'Stress '],
    ['好感度', 'Affection '],
    ['堕落度', 'Corruption '],
    ['お金', 'Money '],
    ['所持金', 'Gold '],
    ['円', ' Yen'],
    ['最高級回復薬', 'Max Potion'],
    ['高級回復薬', 'Hi-Potion'],
    ['回復薬', 'Potion'],
    ['最高級霊薬', 'Max Ether'],
    ['高級霊薬', 'Hi-Ether'],
    ['霊薬', 'Ether'],
    ['蘇生薬', 'Revive Potion'],
    ['毒消し', 'Antidote'],
    ['媚薬', 'Aphrodisiac'],
    ['浄化草', 'Purify Herb'],
    ['忘却葉', 'Reset Herb'],
    ['釣り竿', 'Fishing Rod'],
    ['強化石', 'Upgrade Stone'],
    ['鉱石', 'Ore'],
    ['攻撃を', 'Attack '],
    ['防御する', ' Block'],
    ['最大HP', 'Max HP '],
    ['最大MP', 'Max MP '],
    ['攻撃力', 'ATK '],
    ['防御力', 'DEF '],
    ['魔法力', 'MAT '],
    ['魔法防御', 'MDF '],
    ['敏捷性', 'AGI '],
    ['経験値', 'EXP '],
    ['消費MP', 'MP Cost '],
    ['被ダメージ', 'DMG Taken '],
    ['特大ダメージ', 'Massive DMG'],
    ['大ダメージ', 'Heavy DMG'],
    ['中ダメージ', 'Med DMG'],
    ['小ダメージ', 'Light DMG'],
    ['物理系', 'Physical '],
    ['魔術系', 'Magic '],
    ['回避率', 'EVA '],
    ['必殺率', 'CRIT '],
    ['上昇させる', ' Up'],
    ['上昇', ' Up'],
    ['低下させる', ' Down'],
    ['低下', ' Down'],
    ['治療する', ' Cure'],
    ['治療', ' Cure'],
    ['回復させる', ' Heal'],
    ['全回復', 'Full Heal'],
    ['回復する', ' Heal'],
    ['回復', ' Heal'],
    ['蘇生', 'Revive '],
    ['戦闘不能', 'KO '],
    ['封印', 'Seal '],
    ['火球', 'Fireball '],
    ['攻撃', 'ATK '],
    ['防御', 'DEF '],
    ['運', 'Luck '],
    ['普段着', 'Casual Wear'],
    ['衣装', 'Costume'],
    ['カメラ', 'Camera'],
    ['マイク', 'Mic'],
    ['照明', 'Light'],
    ['広告', 'Ad'],
    ['大鎌', 'Scythe '],
    ['大杖', 'Staff '],
    ['軽鎧', 'Light Armor'],
    ['重鎧', 'Heavy Armor'],
    ['兜', 'Helm'],
    ['帽子', 'Hat'],
    ['お守り', 'Charm'],
    ['ラーメン', 'Ramen'],
    ['ソフトクリーム', 'Soft Serve'],
    ['ハンバーガー', 'Burger'],
    ['ポテト', 'Fries'],
    ['ブタの貯金箱', 'Piggy Bank'],
    ['貯金箱', 'Piggy Bank'],
    ['花瓶', 'Vase'],
    ['写真額', 'Photo Frame'],
    ['フィギュア', 'Figure'],
    ['貞操帯', 'Chastity Belt'],
    ['同人誌', 'Doujinshi'],
    ['薬', 'Medicine'],
    ['鍵', 'Key'],
    ['剣', 'Sword'],
    ['盾', 'Shield'],
    ['鎧', 'Armor'],
    ['指輪', 'Ring'],
    ['書', 'Book'],
    ['胸回数', 'Breast Count'],
    ['口淫回数', 'Oral Count'],
    ['秘肛回数', 'Anal Count'],
    ['膣交回数', 'Vaginal Count'],
    ['自慰回数', 'Masturbation Count'],
    ['絶頂回数', 'Climax Count'],
    ['経験人数', 'Partners'],
    ['クリア階層', 'Cleared Floor'],
    ['サブクエスト', 'Subquest '],
    ['進行変数', 'Progress'],
    ['レベル', 'Level'],
    ['乱数', 'RNG'],
    ['登場', ' Appeared'],
    ['討伐済み', ' Defeated'],
    ['クリア済', ' Cleared'],
    ['経験済み', ' Experienced'],
    ['移動禁止', 'No Move'],
    ['転移結晶', 'Teleport Crystal'],
    ['アルバイト', 'Part-time Job'],
    ['魔法少女', 'Magical Girl'],
    ['勝利した', ' Victory'],
    ['ラウンド', ' Round '],
    ['歓楽街', 'Entertainment District'],
    ['室内', 'Indoors'],
    ['昼夜', 'Day/Night'],
    ['回想', 'Recollection'],
    ['パソコン', 'PC'],
    ['物理攻撃', 'Phys ATK '],
    ['魔法攻撃', 'Mag ATK '],
    ['物理防御', 'Phys DEF '],
    ['魔法防御', 'Mag DEF '],
    ['命中率', 'HIT '],
    ['会心', 'CRIT '],
    ['行動回数', 'Actions '],
    ['先制', 'Preemptive '],
    ['逃走', 'Escape '],
    ['無効', 'Immune '],
    ['耐性', 'Resist '],
    ['弱点', 'Weak '],
    ['吸収', 'Drain '],
    ['反射', 'Reflect '],
    ['再生', 'Regen '],
    ['消費', 'Cost '],
    ['威力', 'Power '],
    ['継続', 'Duration '],
    ['ターン', 'Turn '],
    ['状態異常', 'Ailment '],
    ['石化', 'Petrify '],
    ['呪い', 'Curse '],
    ['火傷', 'Burn '],
    ['凍傷', 'Freeze '],
    ['感電', 'Shock '],
    ['出血', 'Bleed '],
    ['恐怖', 'Fear '],
    ['魅了', 'Charm '],
    ['暴走', 'Berserk '],
    ['スタン', 'Stun '],
    ['万能薬', 'Panacea'],
    ['解毒薬', 'Antidote'],
    ['聖水', 'Holy Water'],
    ['たいまつ', 'Torch'],
    ['テント', 'Tent'],
    ['魔石', 'Magic Stone'],
    ['宝珠', 'Orb'],
    ['結晶', 'Crystal'],
    ['素材', 'Material'],
    ['料理', 'Food'],
    ['食材', 'Ingredient'],
    ['大剣', 'Greatsword'],
    ['短剣', 'Dagger'],
    ['刀', 'Katana'],
    ['槍', 'Spear'],
    ['斧', 'Axe'],
    ['弓', 'Bow'],
    ['銃', 'Gun'],
    ['鞭', 'Whip'],
    ['拳', 'Fist'],
    ['爪', 'Claw'],
    ['首飾り', 'Necklace'],
    ['腕輪', 'Bracelet'],
    ['耳飾り', 'Earring'],
    ['外套', 'Cloak'],
    ['マント', 'Cape'],
    ['ローブ', 'Robe'],
    ['ブーツ', 'Boots'],
    ['靴', 'Shoes'],
    ['手袋', 'Gloves'],
    ['小手', 'Gauntlet'],
    ['下着', 'Underwear'],
    ['体力', 'Stamina '],
    ['気力', 'Energy '],
    ['理性', 'Sanity '],
    ['発情', 'Estrous '],
    ['感度', 'Sensitivity '],
    ['露出', 'Exposure '],
    ['奉仕', 'Service '],
    ['被虐', 'Masochism '],
    ['嗜虐', 'Sadism '],
    ['処女', 'Virgin '],
    ['信仰', 'Faith '],
    ['知名度', 'Fame '],
    ['人気', 'Popularity '],
    ['評判', 'Reputation '],
    ['クエスト', 'Quest '],
    ['依頼', 'Request '],
    ['討伐', 'Subjugation '],
    ['探索', 'Explore '],
    ['採取', 'Gather '],
    ['調合', 'Alchemy '],
    ['鍛冶', 'Smithing '],
    ['合成', 'Synthesis '],
    ['称号', 'Title '],
    ['実績', 'Achievement '],
    ['図鑑', 'Encyclopedia '],
    ['難易度', 'Difficulty '],
    ['周回', 'New Game+ '],
    ['引き継ぎ', 'Carryover '],
    ['宿屋', 'Inn'],
    ['酒場', 'Tavern'],
    ['教会', 'Church'],
    ['ギルド', 'Guild'],
    ['迷宮', 'Labyrinth'],
    ['ダンジョン', 'Dungeon'],
    ['洞窟', 'Cave'],
    ['遺跡', 'Ruins'],
    ['森', 'Forest'],
    ['城', 'Castle'],
    ['塔', 'Tower'],
    ['地下', 'Underground'],
    ['ボス', 'Boss'],
    ['宝箱', 'Chest'],
    ['罠', 'Trap'],
    ['通行証', 'Pass'],
    ['許可証', 'Permit'],
    ['地図', 'Map'],
    ['全体', 'All '],
    ['単体', 'Single '],
    ['味方', 'Ally '],
    ['敵', 'Enemy '],
    ['物理', 'Physical '],
    ['魔法', 'Magic '],
    ['必中', 'Certain Hit '],
    ['炎', 'Fire '],
    ['氷', 'Ice '],
    ['雷', 'Thunder '],
    ['毒', 'Poison '],
    ['麻痺', 'Paralysis '],
    ['睡眠', 'Sleep '],
    ['混乱', 'Confusion '],
    ['暗闇', 'Blind '],
    ['沈黙', 'Silence ']
  ];

  function decodeJpSnippet(str) {
    const raw = String(str || '').trim();
    if (!raw) return '';
    if (gameData.aiTrans) {
      const direct = gameData.aiTrans[raw] || gameData.aiTrans[cleanRpgText(raw)];
      if (direct) return direct;
    }
    let out = normalizeFullWidth(cleanRpgText(raw));
    for (let i = 0; i < JP_GLOSS_MAP.length; i++) {
      const pair = JP_GLOSS_MAP[i];
      if (out.includes(pair[0])) out = out.split(pair[0]).join(pair[1]);
    }
    out = out.replace(/(\d+)回/g, '$1x').replace(/(\d+)点/g, '$1').replace(/[「」『』\[\]・！？]/g, ' ').replace(/\s+/g, ' ').trim();
    return out;
  }

  function decodeEntitySummary(entry, cat) {
    if (!entry || typeof entry !== 'object') {
      return { badgeParts: [], badgeText: '', cleanDesc: '', enNameHint: '', searchBlob: '', maxItem: null, isDummy: false };
    }
    const name = String(entry.name || '');
    const rawDesc = String(entry.description || '');
    const rawNote = String(entry.note || '');
    const cleanDesc = cleanRpgText(rawDesc);
    const maxItem = parseMaxItemTag(rawNote);
    const isHiddenGlossary = cat === 'items' && (entry.itypeId === 3 || entry.itypeId === 4 || /<SGカテゴリ/i.test(rawNote));
    const isDummy = isEventDummyItem(entry);
    const badgeParts = [];

    if (isHiddenGlossary) badgeParts.push('⚠ Hidden/Glossary (Skip)');
    else if (isDummy) badgeParts.push('⚠ Event Dummy');
    if (cat === 'items' && isKeyOrEventItem(entry)) badgeParts.push('Key/Event Item');
    if (maxItem) badgeParts.push('Max:' + maxItem);

    const spMatch = rawNote.match(/<STS\s+Get\s+Sp\s*:\s*(\d+)>/i);
    if (spMatch) badgeParts.push('SP +' + spMatch[1]);
    if (/<STS\s+Reset\s+Tree/i.test(rawNote)) badgeParts.push('Reset Skill Tree');
    const grantSkMatch = rawNote.match(/<skill_id\s*:\s*(\d+)>/i);
    if (grantSkMatch) badgeParts.push('Grant Skill #' + grantSkMatch[1]);
    const passiveMatch = rawNote.match(/<Passive\s+State\s*:\s*(\d+)>/i);
    if (passiveMatch) badgeParts.push('Passive State #' + passiveMatch[1]);
    const cdMatch = rawNote.match(/<Cooldown\s*:\s*(\d+)>/i);
    if (cdMatch) badgeParts.push('CD:' + cdMatch[1] + 'T');
    if (/<(?:Cannot\s+Sell|禁止売却)>/i.test(rawNote)) badgeParts.push('No Sell');

    if ((cat === 'items' || cat === 'skills') && entry.scope > 0) {
      const scopeMap = { 1: '1 Enemy', 2: 'All Enemies', 3: 'Rnd Enemies', 4: 'Rnd Enemies', 5: 'Rnd Enemies', 6: 'Rnd Enemies', 7: '1 Ally', 8: 'All Allies', 9: 'Revive', 10: 'Revive', 11: 'Self' };
      if (scopeMap[entry.scope]) badgeParts.push(scopeMap[entry.scope]);
    }

    if (Array.isArray(entry.params) && !Array.isArray(entry.params[0])) {
      const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
      const pTags = [];
      for (let i = 0; i < 8; i++) {
        const val = Number(entry.params[i]) || 0;
        if (val !== 0) pTags.push(pNames[i] + (val > 0 ? '+' + val : val));
      }
      if (pTags.length > 0) badgeParts.push(pTags.slice(0, 3).join(' '));
    }

    if (Array.isArray(entry.traits)) {
      const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
      const exNames = ['HIT', 'EVA', 'CRIT', 'CRIT-EVA', 'M-EVA', 'M-REFL', 'CNT', 'HP-REGEN', 'MP-REGEN', 'TP-REGEN'];
      const spNames = { 0: 'Aggro ', 1: 'Guard ', 2: 'Recovery ', 3: 'Pharmacology ', 4: 'MP Cost ', 5: 'TP Charge ', 6: 'Phys DMG ', 7: 'Mag DMG ', 8: 'Floor DMG ', 9: 'EXP x' };
      const partyNames = ['Half Encounter', 'No Encounter', 'No Surprise', 'Preemptive Up', 'Gold x2', 'Drop x2'];
      const specialFlags = ['Auto Battle', 'Guard', 'Substitute', 'Preserve TP'];
      entry.traits.forEach(t => {
        if (!t || typeof t !== 'object') return;
        if (t.code === 11 && t.value !== 1 && t.dataId) badgeParts.push(getElementLabel(t.dataId) + ' x' + Math.round(t.value * 100) + '%');
        else if (t.code === 13 && t.value !== 1 && t.dataId) badgeParts.push('Resist ' + getStateLabel(t.dataId) + ' ' + Math.round(t.value * 100) + '%');
        else if (t.code === 14 && t.dataId) badgeParts.push('Immune ' + getStateLabel(t.dataId));
        else if (t.code === 21 && t.value !== 1 && pNames[t.dataId]) badgeParts.push(pNames[t.dataId] + ' x' + Math.round(t.value * 100) + '%');
        else if (t.code === 22 && t.value !== 0 && exNames[t.dataId]) {
          const pct = Math.round(t.value * 100);
          badgeParts.push(exNames[t.dataId] + ' ' + (pct > 0 ? '+' + pct : pct) + '%');
        } else if (t.code === 23 && t.value !== 1 && spNames[t.dataId]) {
          badgeParts.push(spNames[t.dataId] + Math.round(t.value * 100) + '%');
        } else if (t.code === 31 && t.dataId) badgeParts.push('Atk Elem: ' + getElementLabel(t.dataId));
        else if (t.code === 32 && t.dataId) badgeParts.push('Atk ' + getStateLabel(t.dataId) + (t.value ? ' ' + Math.round(t.value * 100) + '%' : ''));
        else if (t.code === 34 && t.value > 0) badgeParts.push('Hits +' + t.value);
        else if (t.code === 43 && t.dataId) {
          const skName = (gameData.skills && gameData.skills[t.dataId]) ? `${gameData.skills[t.dataId]} (#${t.dataId})` : `Skill #${t.dataId}`;
          badgeParts.push('Grant ' + skName);
        }
        else if (t.code === 53 && t.dataId !== undefined && t.dataId !== null) badgeParts.push('Lock ' + getEquipTypeLabel(t.dataId));
        else if (t.code === 54 && t.dataId !== undefined && t.dataId !== null) badgeParts.push('Seal ' + getEquipTypeLabel(t.dataId));
        else if (t.code === 55 && t.dataId === 1) badgeParts.push('Dual Wield');
        else if (t.code === 61 && t.value > 0) badgeParts.push('Extra Turn +' + Math.round(t.value * 100) + '%');
        else if (t.code === 62 && specialFlags[t.dataId]) badgeParts.push(specialFlags[t.dataId]);
        else if (t.code === 64 && partyNames[t.dataId]) badgeParts.push(partyNames[t.dataId]);
      });
    }

    if (Array.isArray(entry.effects)) {
      entry.effects.forEach(e => {
        if (!e || typeof e !== 'object') return;
        if (e.code === 11) {
          const pct = Math.round((e.value1 || 0) * 100);
          const flat = e.value2 || 0;
          if (pct || flat) badgeParts.push(`HP +${pct ? pct + '%' : ''}${pct && flat ? '+' : ''}${flat || ''}`);
        } else if (e.code === 12) {
          const pct = Math.round((e.value1 || 0) * 100);
          const flat = e.value2 || 0;
          if (pct || flat) badgeParts.push(`MP +${pct ? pct + '%' : ''}${pct && flat ? '+' : ''}${flat || ''}`);
        } else if (e.code === 13 && e.value1) {
          badgeParts.push('TP +' + e.value1);
        } else if (e.code === 21 && e.dataId) {
          badgeParts.push('Add ' + getStateLabel(e.dataId));
        } else if (e.code === 22 && e.dataId) {
          badgeParts.push('Cure ' + getStateLabel(e.dataId));
        } else if (e.code === 42 && e.value1) {
          const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
          badgeParts.push('Grow ' + (pNames[e.dataId] || 'Stat') + ' +' + e.value1);
        } else if (e.code === 43 && e.dataId) {
          badgeParts.push('Learn Skill #' + e.dataId);
        } else if (e.code === 44 && e.dataId) {
          badgeParts.push('Event #' + e.dataId);
        }
      });
    }

    if (cat === 'skills') {
      if (entry.mpCost) badgeParts.push('MP:' + entry.mpCost);
      if (entry.tpCost) badgeParts.push('TP:' + entry.tpCost);
      if (entry.damage && entry.damage.type > 0 && entry.damage.formula && entry.damage.formula !== '0') {
        badgeParts.push('DMG: ' + String(entry.damage.formula).slice(0, 24));
      }
    }

    const aiName = (gameData.aiTrans && (gameData.aiTrans[name] || gameData.aiTrans[cleanRpgText(name)])) || '';
    const aiDesc = (gameData.aiTrans && (gameData.aiTrans[rawDesc] || gameData.aiTrans[cleanDesc])) || '';
    if (aiName && !badgeParts.includes(aiName)) badgeParts.push(aiName);
    if (aiDesc && !badgeParts.includes(aiDesc)) badgeParts.push(aiDesc);

    const hasJpName = /[\u3040-\u30ff\u3400-\u9fff]/.test(name);
    const enNameHint = hasJpName ? decodeJpSnippet(name) : '';
    const hasAsciiWord = (s) => /[A-Za-z]/.test(s);
    if (!aiName && enNameHint && hasAsciiWord(enNameHint) && !isDummy) {
      const asciiOnly = enNameHint.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
      if (asciiOnly && !badgeParts.includes(asciiOnly)) badgeParts.push(asciiOnly);
    }

    if (!aiDesc && rawDesc && !isDummy) {
      const segments = rawDesc.split(/<br\s*\/?>|\r?\n/i).map(s => s.trim()).filter(Boolean);
      const effectSeg = segments.length > 1 ? segments[segments.length - 1] : segments[0];
      if (effectSeg) {
        const glossed = decodeJpSnippet(effectSeg);
        let asciiEffect = glossed.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
        if (badgeParts.some(b => b === 'Self' || b === '1 Ally' || b === 'All Allies')) {
          asciiEffect = asciiEffect.replace(/^Self\s+/i, '').trim();
        }
        if (asciiEffect && /[A-Za-z]/.test(asciiEffect) && !badgeParts.includes(asciiEffect)) {
          badgeParts.push(asciiEffect);
        }
      }
    }

    const badgeText = badgeParts.join(' · ');
    const searchBlob = [entry.id, name, cleanDesc, enNameHint, badgeText, aiName, aiDesc].join(' ').toLowerCase();

    const iconIndex = Number(entry.iconIndex) || 0;
    return { badgeParts, badgeText, cleanDesc, enNameHint, searchBlob, maxItem, isDummy, iconIndex };
  }

  function syncGameDataFromArray(cat, jsonArr) {
    if (!gameData[cat] || !Array.isArray(jsonArr)) return;
    gameData[cat] = {};
    if (cat === 'items') gameData.itemTypes = {};
    if (gameData.meta && gameData.meta[cat]) gameData.meta[cat] = {};
    if (gameData.rawArrays && cat in gameData.rawArrays) gameData.rawArrays[cat] = jsonArr;
    const target = gameData[cat];
    const metaTarget = gameData.meta && gameData.meta[cat] ? gameData.meta[cat] : null;
    jsonArr.forEach(x => {
      if (x && x.id && x.name && isSafeKey(x.id)) {
        target[x.id] = x.name;
        if (cat === 'items') gameData.itemTypes[x.id] = isKeyOrEventItem(x) ? 2 : (x.itypeId || 1);
        if (metaTarget) metaTarget[x.id] = decodeEntitySummary(x, cat);
      }
    });
  }

  async function runOfflineJpTranslationHelper() {
    const jpRe = /[\u3040-\u30ff\u3400-\u9fff]/;
    const candidates = new Set();

    ['items', 'weapons', 'armors', 'skills'].forEach(cat => {
      const store = dbStore[cat];
      const srcItems = (store && Array.isArray(store.items)) ? store.items : (gameData.rawArrays && gameData.rawArrays[cat]);
      if (Array.isArray(srcItems)) {
        srcItems.forEach(x => {
          if (!x || !x.id) return;
          if (x.name && jpRe.test(x.name)) candidates.add(String(x.name).trim());
          const cd = cleanRpgText(x.description || '');
          if (cd && jpRe.test(cd)) candidates.add(cd);
        });
      } else if (gameData[cat]) {
        Object.values(gameData[cat]).forEach(nm => { if (nm && jpRe.test(nm)) candidates.add(String(nm).trim()); });
      }
    });
    ['variables', 'switches'].forEach(cat => {
      Object.values(gameData[cat] || {}).forEach(nm => { if (nm && jpRe.test(nm)) candidates.add(String(nm).trim()); });
    });

    const refreshDecodedViews = () => {
      refreshLoadedGameDataMeta();
      if (currentFile && currentFile.parsedRoot) setupVisualEditor();
      if (currentAppMode === 'database') renderDbMasterList();
    };

    refreshDecodedViews();
    showToast(`Decoded ${candidates.size} Japanese entries (offline glossary).`, 'success');

    if (typeof window !== 'undefined' && window.Translator && typeof window.Translator.availability === 'function' && candidates.size > 0) {
      try {
        const avail = await Promise.race([
          window.Translator.availability({ sourceLanguage: 'ja', targetLanguage: 'en' }),
          new Promise(r => setTimeout(() => r('timeout'), 400))
        ]);
        if (avail === 'available' && typeof window.Translator.create === 'function') {
          const tr = await Promise.race([
            window.Translator.create({ sourceLanguage: 'ja', targetLanguage: 'en' }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000))
          ]);
          const list = Array.from(candidates).slice(0, 80);
          for (const text of list) {
            if (!gameData.aiTrans[text]) {
              gameData.aiTrans[text] = await tr.translate(text);
            }
          }
          refreshDecodedViews();
          showToast(`Decoded ${candidates.size} Japanese text entries (Glossary + On-Device Browser AI).`, 'success');
        }
      } catch (e) {}
    }
  }
