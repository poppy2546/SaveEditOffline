  function getEffectValue(item, code, field) {
    if (!Array.isArray(item.effects)) return 0;
    const eff = item.effects.find(e => e && e.code === code && (!e.dataId || e.dataId === 0));
    if (!eff) return 0;
    if (field === 'pct') return Math.round((eff.value1 || 0) * 100);
    if (code === 13) return eff.value1 ?? 0;
    return eff.value2 ?? 0;
  }

  function setEffectValue(item, code, pctVal, flatVal) {
    if (!Array.isArray(item.effects)) item.effects = [];
    let eff = item.effects.find(e => e && e.code === code && (!e.dataId || e.dataId === 0));
    if (!eff) {
      eff = { code: code, dataId: 0, value1: 0, value2: 0 };
      item.effects.push(eff);
    }
    if (code === 13) {
      eff.value1 = Number(pctVal) || 0;
      eff.value2 = 0;
    } else {
      eff.value1 = (Number(pctVal) || 0) / 100;
      eff.value2 = Number(flatVal) || 0;
    }
  }

  function getTraitValue(item, code, dataId, defaultVal = 0) {
    if (!item || !Array.isArray(item.traits)) return defaultVal;
    const t = item.traits.find(x => x && x.code === code && x.dataId === dataId);
    return t ? Number(t.value) : defaultVal;
  }

  function setTraitValue(item, code, dataId, value, removeIfDefault = true, defaultVal = 0) {
    if (!item) return;
    if (!Array.isArray(item.traits)) item.traits = [];
    const numVal = Number(value);
    const idx = item.traits.findIndex(x => x && x.code === code && x.dataId === dataId);
    if (removeIfDefault && (!Number.isFinite(numVal) || Math.abs(numVal - defaultVal) < 1e-6)) {
      if (idx >= 0) item.traits.splice(idx, 1);
      return;
    }
    if (idx >= 0) {
      item.traits[idx].value = numVal;
    } else {
      item.traits.push({ code, dataId, value: numVal });
    }
  }

  function scanNoteTagSchemas(cat, jsonArr) {
    if (!gameData.noteTagSchemas || (cat !== 'weapons' && cat !== 'armors') || !Array.isArray(jsonArr)) return;
    const tagMap = new Map();
    const tagRe = /<([A-Za-z0-9][A-Za-z0-9 _-]{1,40}):\s*([+-]?\d+(?:\.\d+)?)\s*(%)?>/g;
    const priorityRe = /crit|dmg|damage|heal|regen|life\s*steal|drain|absorb|passive|state|weight|eva|hit|counter|reflect|tp|mp|hp|atk|def|mat|mdf|agi|luk|rate|mult|boost|power/i;

    jsonArr.forEach(entry => {
      if (!entry || typeof entry.note !== 'string' || !entry.note) return;
      let m;
      tagRe.lastIndex = 0;
      while ((m = tagRe.exec(entry.note)) !== null) {
        const rawTag = m[1].trim();
        const key = rawTag.toLowerCase();
        const numStr = m[2];
        const hasPct = Boolean(m[3]);
        const hasPlus = numStr.startsWith('+');
        const cur = tagMap.get(key) || {
          key,
          tagName: rawTag,
          count: 0,
          hasPct: false,
          hasPlus: false,
          priority: priorityRe.test(rawTag)
        };
        cur.count += 1;
        if (hasPct) cur.hasPct = true;
        if (hasPlus) cur.hasPlus = true;
        tagMap.set(key, cur);
      }
    });

    const schemas = Array.from(tagMap.values())
      .filter(s => s.priority || s.count >= 2)
      .sort((a, b) => (Number(b.priority) - Number(a.priority)) || (b.count - a.count))
      .slice(0, 16);

    gameData.noteTagSchemas[cat] = schemas;
  }

  function getNoteTagNumber(note, schema) {
    if (typeof note !== 'string' || !note || !schema) return '';
    const esc = schema.tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<${esc}:\\s*([+-]?\\d+(?:\\.\\d+)?)\\s*%?>`, 'i');
    const m = note.match(re);
    return m ? m[1].replace(/^\+/, '') : '';
  }

  function setNoteTagNumber(note, schema, rawVal) {
    const text = typeof note === 'string' ? note : '';
    const esc = schema.tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<${esc}:\\s*[+-]?\\d+(?:\\.\\d+)?\\s*%?>`, 'ig');
    const trimmed = String(rawVal == null ? '' : rawVal).trim();
    if (trimmed === '') {
      return text.replace(re, '').replace(/\n{3,}/g, '\n\n').trim();
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return text;
    const sign = (schema.hasPlus && num > 0) ? '+' : '';
    const pct = schema.hasPct ? '%' : '';
    const formatted = `<${schema.tagName}: ${sign}${num}${pct}>`;
    if (re.test(text)) {
      return text.replace(re, formatted);
    }
    return text ? `${text.trimEnd()}\n${formatted}` : formatted;
  }

  function buildEquipTraitsMeta(t) {
    const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
    const spNames = { 0: 'Aggro Rate', 1: 'Guard Effect', 2: 'Recovery Rate', 3: 'Pharmacology', 4: 'MP Cost Rate', 5: 'TP Charge Rate', 6: 'Physical DMG Rate', 7: 'Magical DMG Rate', 8: 'Floor DMG Rate', 9: 'EXP Rate' };
    const exNames = ['Hit Rate', 'Evasion', 'Crit Rate', 'Crit Evasion', 'Magic Evasion', 'Magic Reflect', 'Counter Attack', 'HP Regen', 'MP Regen', 'TP Regen'];
    const partyNames = ['Half Encounter', 'No Encounter', 'No Surprise', 'Preemptive Up', 'Gold x2', 'Drop x2'];
    if (!t || typeof t !== 'object') return { label: 'Unknown Trait', unit: '', isPct: false, editable: false };
    const getMappedLabel = (dict, prefix, id) => (dict && dict[id]) ? `${dict[id]} (#${id})` : `${prefix} #${id}`;
    switch (t.code) {
      case 11: return { label: `Element Rate: ${getElementLabel(t.dataId)}`, unit: '%', isPct: true, editable: true };
      case 12: return { label: `Debuff Rate: ${pNames[t.dataId] || '#' + t.dataId}`, unit: '%', isPct: true, editable: true };
      case 13: return { label: `State Resist: ${getStateLabel(t.dataId)}`, unit: '%', isPct: true, editable: true };
      case 14: return { label: `State Immunity: ${getStateLabel(t.dataId)}`, unit: '', isPct: false, editable: false };
      case 21: return { label: `Param Rate: ${pNames[t.dataId] || '#' + t.dataId}`, unit: '%', isPct: true, editable: true };
      case 22: return { label: `${exNames[t.dataId] || 'Ex-Param #' + t.dataId}`, unit: '%', isPct: true, editable: true };
      case 23: return { label: `${spNames[t.dataId] || 'Sp-Param #' + t.dataId}`, unit: '%', isPct: true, editable: true };
      case 31: return { label: `Attack Element: ${getElementLabel(t.dataId)}`, unit: '', isPct: false, editable: false };
      case 32: return { label: `Attack State: ${getStateLabel(t.dataId)}`, unit: '%', isPct: true, editable: true };
      case 33: return { label: 'Attack Speed', unit: '', isPct: false, editable: true };
      case 34: return { label: 'Attack Times+', unit: 'hits', isPct: false, editable: true };
      case 35: return { label: `Attack Skill: ${getMappedLabel(gameData.skills, 'Skill', t.dataId)}`, unit: '', isPct: false, editable: false };
      case 41: return { label: `Add Skill Type: ${getMappedLabel(gameData.skillTypes, 'Skill Type', t.dataId)}`, unit: '', isPct: false, editable: false };
      case 42: return { label: `Seal Skill Type: ${getMappedLabel(gameData.skillTypes, 'Skill Type', t.dataId)}`, unit: '', isPct: false, editable: false };
      case 43: return { label: `Add Skill: ${getMappedLabel(gameData.skills, 'Skill', t.dataId)}`, unit: '', isPct: false, editable: false };
      case 44: return { label: `Seal Skill: ${getMappedLabel(gameData.skills, 'Skill', t.dataId)}`, unit: '', isPct: false, editable: false };
      case 51: return { label: `Equip Weapon: ${getMappedLabel(gameData.weaponTypes, 'Weapon Type', t.dataId)}`, unit: '', isPct: false, editable: false };
      case 52: return { label: `Equip Armor: ${getMappedLabel(gameData.armorTypes, 'Armor Type', t.dataId)}`, unit: '', isPct: false, editable: false };
      case 53: return { label: `Lock Equip: ${getEquipTypeLabel(t.dataId)}`, unit: '', isPct: false, editable: false };
      case 54: return { label: `Seal Equip: ${getEquipTypeLabel(t.dataId)}`, unit: '', isPct: false, editable: false };
      case 55: return { label: t.dataId === 1 ? 'Slot Type: Dual Wield' : `Slot Type #${t.dataId}`, unit: '', isPct: false, editable: false };
      case 61: return { label: 'Action Times+', unit: '%', isPct: true, editable: true };
      case 62: {
        const flags = ['Auto Battle', 'Guard', 'Substitute', 'Preserve TP'];
        return { label: `Special Flag: ${flags[t.dataId] || '#' + t.dataId}`, unit: '', isPct: false, editable: false };
      }
      case 63: {
        const collapseNames = ['Normal', 'Boss', 'Instant', 'No Disappear'];
        return { label: `Collapse Effect: ${collapseNames[t.dataId] || '#' + t.dataId}`, unit: '', isPct: false, editable: false };
      }
      case 64: return { label: `Party Ability: ${partyNames[t.dataId] || '#' + t.dataId}`, unit: '', isPct: false, editable: false };
      default: return { label: `Trait Code ${t.code} (ID #${t.dataId})`, unit: '', isPct: false, editable: true };
    }
  }
