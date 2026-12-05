  const RENPY_PRIORITY_RE = /(?:money|gold|cash|coin|energy|stamina|week|level|lvl|point|trust|love|affection|lust|relation|score|karma|reputation)|(?:^|[._])(?:hp|mp|day|exp)(?:$|[._0-9])/i;

  function getRenpyRoots(root) {
    if (!Array.isArray(root) || root.length < 1) return null;
    const roots = root[0];
    return (roots && typeof roots === 'object' && !Array.isArray(roots)) ? roots : null;
  }

  function isRenpyPriorityKey(shortName) { return RENPY_PRIORITY_RE.test(shortName); }
  function isRenpyEditableKind(kind) { return kind === 'number' || kind === 'boolean' || kind === 'string'; }

  function compareRenpyKeys(a, b) {
    const aShort = a.slice(6), bShort = b.slice(6);
    const aPri = isRenpyPriorityKey(aShort) ? 0 : 1, bPri = isRenpyPriorityKey(bShort) ? 0 : 1;
    if (aPri !== bPri) return aPri - bPri;
    return aShort < bShort ? -1 : (aShort > bShort ? 1 : 0);
  }

  const RENPY_BADGE_RULES = [
    { re: /(?:money|gold|cash|coin|gem|dollar|yen|baht)|(?:^|[._])credit(?:$|[._0-9])/i, tag: 'Money', color: 'var(--accent-sand)', rank: 1 },
    { re: /(?:week|month|year|hour)|(?:^|[._])(?:day|time|date|turn)(?:$|[._0-9])/i, tag: 'Time / Day', color: '#7dd3fc', rank: 2 },
    { re: /(?:love|affection|lust|trust|relation|heart|mood|crush)|(?:^|[._])like(?:$|[._0-9])/i, tag: 'Affection / Relation', color: '#f9a8d4', rank: 3 },
    { re: /(?:energy|stamina|health|mana|hunger|fatigue|stress)|(?:^|[._])(?:hp|mp)(?:$|[._0-9])/i, tag: 'Energy / Stats', color: '#86efac', rank: 4 },
    { re: /(?:level|lvl|skill|point|rank|tier)|(?:^|[._])(?:exp|xp|sp)(?:$|[._0-9])/i, tag: 'Level / Points', color: '#fcd34d', rank: 5 },
    { re: /(?:karma|reputation|fame|honor|respect|corrupt|purity)/i, tag: 'Reputation / Karma', color: '#c4b5fd', rank: 6 },
    { re: /(?:unlock|unlocked|completed|seen|route|ending|flag|quest)/i, tag: 'Unlock / Event', color: '#94a3b8', rank: 7 }
  ];

  const RENPY_NOISE_KEY_RE = /(?:_total|_counter|_last_day|_last_|_max$|_min$|_spent|_reward|_turn|_frame_time|_update_time|_game_time|_timer|_choice$|^last_|^first_time_|^win_|^shop_|^item_)/i;
  const RENPY_CHAR_INTERNAL_RE = /^(?:pKey|id|uid|guid|vlocation|pos_x|pos_y|location_t\d+|location_r\d+|location_random.*|.*_icon)$/i;
  const RENPY_NON_CHAR_PREFIXES = new Set([
    'player', 'game', 'sys', 'system', 'ui', 'menu', 'btn', 'temp', 'tmp',
    'last', 'cur', 'current', 'next', 'prev', 'max', 'min', 'total', 'num',
    'count', 'is', 'has', 'can', 'show', 'hide', 'use', 'enable', 'disable',
    'active', 'main', 'global', 'config', 'save', 'load', 'audio', 'sound',
    'music', 'voice', 'bg', 'cg', 'img', 'var', 'flag', 'quest', 'shop',
    'item', 'coin', 'gold', 'money', 'day', 'week', 'month', 'year', 'time',
    'date', 'default', 'auto', 'debug', 'test', 'screen', 'bus', 'bubble',
    'mission', 'persuasion', 'persuasionnodegroup', 'liestory', 'dice',
    'golden', 'slot', 'exchange', 'choicegem', 'prison', 'bookshop', 'electricpuzzle'
  ]);

  function getRenpyVarBadge(shortName) {
    for (let i = 0; i < RENPY_BADGE_RULES.length; i++) {
      if (RENPY_BADGE_RULES[i].re.test(shortName)) {
        return RENPY_BADGE_RULES[i];
      }
    }
    return null;
  }

  function isRenpyPrimitive(val) {
    return typeof val === 'number' || typeof val === 'boolean' || typeof val === 'string';
  }

  function formatRenpyCharTitle(raw) {
    return raw.replace(/_/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase());
  }

  function buildRenpyObjectCharGroup(id, name, changePrefix, val, origVal) {
    if (!val || typeof val !== 'object' || val.__pickle__ !== 'object' || !val.state || typeof val.state !== 'object') return null;
    const mod = val.cls && val.cls.module ? val.cls.module : '';
    const clsName = val.cls && val.cls.name ? val.cls.name : 'Object';
    if (mod.startsWith('renpy.display') || mod.startsWith('renpy.audio') || mod.startsWith('renpy.rollback') || mod.startsWith('renpy.character')) return null;
    if (/^(?:ADVCharacter|NVLCharacter|Character)$/i.test(clsName)) return null;
    const attrs = Object.keys(val.state).filter(a => !a.startsWith('_') && !RENPY_CHAR_INTERNAL_RE.test(a) && isRenpyPrimitive(val.state[a]));
    if (attrs.length === 0) return null;
    const isCharClass = /(?:actor|char|character|person|npc|player|hero|stats)/i.test(clsName);
    const hasCharAttr = attrs.some(a => { const b = getRenpyVarBadge(a); return b && b.rank <= 5; });
    if (!isCharClass && !hasCharAttr) return null;
    attrs.sort((a, b) => {
      const ba = getRenpyVarBadge(a), bb = getRenpyVarBadge(b);
      const ra = ba ? ba.rank : 99, rb = bb ? bb.rank : 99;
      return (ra - rb) || (a < b ? -1 : a > b ? 1 : 0);
    });
    const isRomance = attrs.some(a => /^(?:love|affection|lust|trust|relation|relationship|duress|mood|heart|count_)/i.test(a));
    return {
      id,
      name,
      isRomance,
      subtitle: `${clsName} · ${attrs.length} fields`,
      entries: attrs.map(attr => ({
        label: attr,
        changeKey: `${changePrefix}.state.${attr}`,
        badge: getRenpyVarBadge(attr),
        get: () => val.state[attr],
        set: (next) => { val.state[attr] = next; },
        getOrig: () => (origVal && origVal.state ? origVal.state[attr] : undefined)
      }))
    };
  }

  function extractRenpyCharacters(roots, origRoots) {
    if (!roots) return [];
    const groups = [];
    const flatByPrefix = new Map();
    const keys = Object.keys(roots).filter(k => k.startsWith('store.')).sort();

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const shortName = key.slice(6);
      if (shortName.startsWith('_')) continue;
      const val = roots[key];
      const origVal = origRoots ? origRoots[key] : undefined;

      if (val && typeof val === 'object' && val.__pickle__ === 'object' && Array.isArray(val.dictItems)) {
        const origMap = new Map(origVal && Array.isArray(origVal.dictItems) ? origVal.dictItems : []);
        for (let j = 0; j < val.dictItems.length; j++) {
          const [dk, dv] = val.dictItems[j];
          if ((typeof dk !== 'string' && typeof dk !== 'number') || dk === '') continue;
          const labelName = typeof dk === 'number' ? `Character #${dk}` : formatRenpyCharTitle(dk);
          const grp = buildRenpyObjectCharGroup(
            `dict:${shortName}:${dk}`,
            labelName,
            `${key}[${dk}]`,
            dv,
            origMap.get(dk)
          );
          if (grp) { groups.push(grp); continue; }
          if (dv && typeof dv === 'object' && Array.isArray(dv.dictItems)) {
            const origDv = origMap.get(dk);
            const origDvMap = new Map(origDv && Array.isArray(origDv.dictItems) ? origDv.dictItems : []);
            const statPairs = dv.dictItems.filter(([sk, sv]) => typeof sk === 'string' && !sk.startsWith('_') && isRenpyPrimitive(sv));
            const isStatDict = statPairs.some(([sk]) => { const b = getRenpyVarBadge(sk); return b && b.rank <= 5; });
            if (statPairs.length > 0 && isStatDict) {
              const isRomance = statPairs.some(([sk]) => /^(?:love|affection|lust|trust|relation|mood|heart)/i.test(sk));
              groups.push({
                id: `dict:${shortName}:${dk}`,
                name: labelName,
                isRomance,
                subtitle: `${shortName} · ${statPairs.length} stats`,
                entries: statPairs.map(([sk]) => {
                  const pairRef = dv.dictItems.find(p => p[0] === sk);
                  return {
                    label: sk,
                    changeKey: `${key}[${dk}].${sk}`,
                    badge: getRenpyVarBadge(sk),
                    get: () => pairRef[1],
                    set: (next) => { pairRef[1] = next; },
                    getOrig: () => origDvMap.get(sk)
                  };
                })
              });
            }
          }
        }
        continue;
      }

      const objGrp = buildRenpyObjectCharGroup(`obj:${shortName}`, formatRenpyCharTitle(shortName), key, val, origVal);
      if (objGrp) { groups.push(objGrp); continue; }

      if (!isRenpyPrimitive(val)) continue;
      const base = shortName.startsWith('g_') ? shortName.slice(2) : shortName;
      const parts = base.split('_');
      if (parts.length < 2) continue;
      const prefix = parts[0].toLowerCase();
      if (prefix.length < 2 || RENPY_NON_CHAR_PREFIXES.has(prefix)) continue;
      if (!flatByPrefix.has(prefix)) flatByPrefix.set(prefix, []);
      flatByPrefix.get(prefix).push({ key, shortName, val, origVal });
    }

    flatByPrefix.forEach((items, prefix) => {
      const hasCharStat = items.some(it => {
        const b = getRenpyVarBadge(it.shortName);
        return b && (b.rank === 3 || b.rank === 4 || b.rank === 5 || b.rank === 1);
      });
      if (items.length < 2 && !hasCharStat) return;
      const isRomance = items.some(it => {
        const b = getRenpyVarBadge(it.shortName);
        return b && b.rank === 3;
      });
      groups.push({
        id: `prefix:${prefix}`,
        name: formatRenpyCharTitle(prefix),
        isRomance,
        subtitle: `store.* (${items.length} vars)`,
        entries: items.map(it => ({
          label: it.shortName,
          changeKey: it.key,
          badge: getRenpyVarBadge(it.shortName),
          get: () => roots[it.key],
          set: (next) => { roots[it.key] = next; },
          getOrig: () => (origRoots ? origRoots[it.key] : undefined)
        }))
      });
    });

    groups.sort((a, b) => (Number(b.isRomance) - Number(a.isRomance)) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return groups;
  }

  function extractRenpyQuickEdit(roots, origRoots) {
    if (!roots) return [];
    const items = [];
    const keys = Object.keys(roots).filter(k => k.startsWith('store.')).sort();
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const shortName = key.slice(6);
      if (shortName.startsWith('_')) continue;
      const val = roots[key];
      if (typeof val !== 'number') continue;
      if (RENPY_NOISE_KEY_RE.test(shortName)) continue;
      const badge = getRenpyVarBadge(shortName);
      if (!badge || badge.rank > 6) continue;
      if (badge.rank === 2 && val > 1000000000) continue;
      items.push({
        label: shortName,
        changeKey: key,
        badge,
        get: () => roots[key],
        set: (next) => { roots[key] = next; },
        getOrig: () => (origRoots ? origRoots[key] : undefined)
      });
    }
    const playerObj = roots['store.mc'] || roots['store.player'];
    const origPlayerObj = origRoots ? (origRoots['store.mc'] || origRoots['store.player']) : null;
    if (playerObj && playerObj.state && typeof playerObj.state === 'object') {
      const pPrefix = roots['store.mc'] ? 'store.mc' : 'store.player';
      ['money', 'gold', 'summonToken', 'level', 'experience', 'hp', 'energy'].forEach(attr => {
        if (typeof playerObj.state[attr] !== 'number') return;
        const badge = getRenpyVarBadge(attr) || (/summon|token/i.test(attr) ? { tag: 'Money', color: 'var(--accent-sand)', rank: 1 } : null);
        if (!badge) return;
        items.push({
          label: `${pPrefix.slice(6)}.${attr}`, changeKey: `${pPrefix}.state.${attr}`, badge,
          get: () => playerObj.state[attr],
          set: (next) => { playerObj.state[attr] = next; },
          getOrig: () => (origPlayerObj && origPlayerObj.state ? origPlayerObj.state[attr] : undefined)
        });
      });
    }
    items.sort((a, b) => (a.badge.rank - b.badge.rank) || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0));
    return items.slice(0, 24);
  }

  function extractRenpyCombatCards(roots, origRoots) {
    if (!roots) return [];
    const candidates = [];
    if (roots['store.mc'] && roots['store.mc'].state && roots['store.mc'].state.charactersInventory) {
      candidates.push({ listKey: 'store.mc.state.charactersInventory', list: roots['store.mc'].state.charactersInventory, origList: origRoots && origRoots['store.mc'] && origRoots['store.mc'].state ? origRoots['store.mc'].state.charactersInventory : null });
    }
    const cards = [];
    for (let c = 0; c < candidates.length; c++) {
      const { listKey, list, origList } = candidates[c];
      const arr = Array.isArray(list) ? list : (list && Array.isArray(list.items) ? list.items : []);
      const origArr = Array.isArray(origList) ? origList : (origList && Array.isArray(origList.items) ? origList.items : []);
      for (let i = 0; i < arr.length; i++) {
        const card = arr[i];
        const origCard = origArr[i];
        if (!card || !card.state || typeof card.state !== 'object') continue;
        const attrs = Object.keys(card.state).filter(a => !a.startsWith('_') && isRenpyPrimitive(card.state[a]) && !/^(?:maxExperience|levelEarnt)$/i.test(a));
        if (!attrs.some(a => /^(?:level|star|affinity|hp|atk|def)$/i.test(a))) continue;
        const charId = card.state.charID !== undefined ? card.state.charID : i;
        const title = card.state.name ? String(card.state.name) : `Card #${i + 1} (ID ${charId})`;
        cards.push({
          id: `${listKey}[${i}]`,
          name: title,
          subtitle: `${card.cls && card.cls.name ? card.cls.name : 'Card'} · ${attrs.length} stats`,
          entries: attrs.filter(a => a !== 'charID' && a !== 'name').map(attr => ({
            label: attr,
            changeKey: `${listKey}[${i}].state.${attr}`,
            badge: getRenpyVarBadge(attr),
            get: () => card.state[attr],
            set: (next) => { card.state[attr] = next; },
            getOrig: () => (origCard && origCard.state ? origCard.state[attr] : undefined)
          }))
        });
      }
    }
    return cards;
  }

  function extractRenpyInventory(roots, origRoots) {
    if (!roots) return [];
    const bagKeys = ['store.items_inventory', 'store.inventory', 'store.inventario', 'store.bag'];
    const items = [];
    for (let b = 0; b < bagKeys.length; b++) {
      const key = bagKeys[b];
      const bag = roots[key];
      if (!bag || typeof bag !== 'object' || !Array.isArray(bag.dictItems)) continue;
      const origBag = origRoots ? origRoots[key] : null;
      const origMap = new Map(origBag && Array.isArray(origBag.dictItems) ? origBag.dictItems : []);
      for (let i = 0; i < bag.dictItems.length; i++) {
        const pair = bag.dictItems[i];
        const itemName = String(pair[0]);
        const val = pair[1];
        const origVal = origMap.get(pair[0]);
        if (typeof val === 'number') {
          items.push({
            name: itemName, changeKey: `${key}[${itemName}]`,
            get: () => pair[1], set: (n) => { pair[1] = n; },
            getOrig: () => (typeof origVal === 'number' ? origVal : undefined)
          });
        } else if (val && typeof val === 'object' && Array.isArray(val.dictItems)) {
          const amtPair = val.dictItems.find(([dk, dv]) => /^(?:amount|count|qty)$/i.test(String(dk)) && typeof dv === 'number');
          if (amtPair) {
            const origAmt = origVal && Array.isArray(origVal.dictItems) ? origVal.dictItems.find(([dk]) => dk === amtPair[0]) : null;
            items.push({
              name: itemName, changeKey: `${key}[${itemName}].${amtPair[0]}`,
              get: () => amtPair[1], set: (n) => { amtPair[1] = n; },
              getOrig: () => (origAmt ? origAmt[1] : undefined)
            });
          }
        }
      }
    }
    return items;
  }

  function findRenpyMoneyTarget(roots, origRoots) {
    if (!roots) return null;
    const preferred = ['store.g_gold', 'store.gold', 'store.AllMoney', 'store.player_coins', 'store.money', 'store.cash', 'store.coins'];
    for (let i = 0; i < preferred.length; i++) {
      const k = preferred[i];
      if (typeof roots[k] === 'number') {
        return { key: k, get: () => roots[k], set: (n) => { roots[k] = n; }, getOrig: () => (origRoots ? origRoots[k] : undefined) };
      }
    }
    for (const pk of ['store.mc', 'store.player']) {
      if (roots[pk] && roots[pk].state && typeof roots[pk].state.money === 'number') {
        return {
          key: `${pk}.state.money`,
          get: () => roots[pk].state.money,
          set: (n) => { roots[pk].state.money = n; },
          getOrig: () => (origRoots && origRoots[pk] && origRoots[pk].state ? origRoots[pk].state.money : undefined)
        };
      }
    }
    const quick = extractRenpyQuickEdit(roots, origRoots);
    const match = quick.find(q => q.badge && q.badge.rank === 1);
    return match ? { key: match.changeKey, get: match.get, set: match.set, getOrig: match.getOrig } : null;
  }

  function applyMaxRenpyAffection(chars, selectedId) {
    const romance = chars.filter(c => c.isRomance);
    const pool = selectedId && selectedId !== 'all'
      ? chars.filter(c => c.id === selectedId)
      : (romance.length > 0 ? romance : chars);
    let updated = 0;
    for (let i = 0; i < pool.length; i++) {
      const ch = pool[i];
      const maxEntry = ch.entries.find(e => /^max_love$/i.test(e.label) && typeof e.get() === 'number');
      const targetCap = maxEntry ? Math.max(12, maxEntry.get()) : 99;
      for (let j = 0; j < ch.entries.length; j++) {
        const e = ch.entries[j];
        if (typeof e.get() !== 'number') continue;
        if (/^(?:love|affection|lust|trust|relation)$|_(?:love|affection|lust|trust)_?(?:level)?$/i.test(e.label)) {
          const next = maxEntry && /^love$/i.test(e.label) ? maxEntry.get() : targetCap;
          if (e.get() !== next) {
            e.set(next);
            markSaveModified(e.changeKey);
            updated++;
          }
        }
      }
    }
    return updated;
  }
