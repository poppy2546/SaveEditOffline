  function renderCharactersTab(actorsObj) {
    const charDropdown = document.getElementById('char-dropdown');
    charDropdown.innerHTML = '';
    const container = document.getElementById('char-stats-container');
    container.innerHTML = '';
    const skillsPanel = document.getElementById('char-skills-panel');
    if (skillsPanel) skillsPanel.innerHTML = '';
    const btnFullHeal = document.getElementById('btn-char-full-heal');
    const btnPartyHeal = document.getElementById('btn-party-full-heal');
    const btnCureStates = document.getElementById('btn-char-cure-states');
    const btnMaxStats = document.getElementById('btn-char-max-stats');

    const restoreActorVitals = (actor) => {
      if (!actor) return;
      if (actor._hp !== undefined) actor._hp = 9999;
      if (actor['@hp'] !== undefined) actor['@hp'] = 9999;
      if (actor._mp !== undefined) actor._mp = 9999;
      if (actor['@mp'] !== undefined) actor['@mp'] = 9999;
      if (actor['@sp'] !== undefined) actor['@sp'] = 9999;
    };

    const clearActorStates = (actor) => {
      if (!actor) return 0;
      let cleared = 0;
      if (Array.isArray(actor._states)) { cleared += actor._states.length; actor._states = []; }
      else if (actor._states && Array.isArray(actor._states['@a'])) { cleared += actor._states['@a'].length; actor._states['@a'] = []; }
      if (Array.isArray(actor['@states'])) { cleared += actor['@states'].length; actor['@states'] = []; }
      else if (actor['@states'] && Array.isArray(actor['@states']['@a'])) { cleared += actor['@states']['@a'].length; actor['@states']['@a'] = []; }
      return cleared;
    };

    const setEmptyCharState = () => {
      document.getElementById('badge-char-count').textContent = '0';
      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = 'No party members';
      charDropdown.appendChild(emptyOpt);
      charDropdown.disabled = true;
      [btnCureStates, btnFullHeal, btnPartyHeal, btnMaxStats].forEach(b => {
        if (b) { b.disabled = true; b.onclick = null; }
      });
      container.innerHTML = '<div class="empty-state">No party members in this save.</div>';
      if (skillsPanel) skillsPanel.style.display = 'none';
    };

    if (!actorsObj) {
      setEmptyCharState();
      return;
    }

    const actorsData = getJsonExArray(actorsObj._data || actorsObj['@data'] || actorsObj);
    const validActors = [];
    actorsData.forEach((act, idx) => {
      if (act && (act._name || act['@name'] || act._actorId || act['@actor_id'] || act._level || act['@level'])) {
        validActors.push({ actor: act, index: idx });
      }
    });

    if (validActors.length === 0) {
      setEmptyCharState();
      return;
    }

    document.getElementById('badge-char-count').textContent = validActors.length;
    charDropdown.disabled = false;
    [btnCureStates, btnFullHeal, btnPartyHeal, btnMaxStats].forEach(b => {
      if (b) b.disabled = false;
    });
    if (skillsPanel) skillsPanel.style.display = '';

    validActors.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.index;
      const name = item.actor._name || item.actor['@name'] || `Actor #${item.index}`;
      const lvl = item.actor._level || item.actor['@level'] || 1;
      opt.textContent = `#${item.index} — ${name} (Lv. ${lvl})`;
      charDropdown.appendChild(opt);
    });

    const hasCurrentIdx = validActors.some(v => v.index === activeCharacterIndex);
    if (!hasCurrentIdx) activeCharacterIndex = validActors[0].index;
    charDropdown.value = activeCharacterIndex;
    charDropdown.onchange = () => {
      activeCharacterIndex = parseInt(charDropdown.value);
      renderCharacterStats(actorsData[activeCharacterIndex]);
    };
    renderCharacterStats(actorsData[activeCharacterIndex]);

    if (btnFullHeal) {
      btnFullHeal.onclick = () => {
        const actor = actorsData[activeCharacterIndex];
        if (!actor) return;
        restoreActorVitals(actor);
        renderCharacterStats(actor);
        markSaveModified('Full Heal');
        showToast('Full HP/MP restore applied.', 'success');
      };
    }

    if (btnPartyHeal) {
      btnPartyHeal.onclick = () => {
        let clearedTotal = 0;
        validActors.forEach(item => {
          restoreActorVitals(item.actor);
          clearedTotal += clearActorStates(item.actor);
        });
        renderCharacterStats(actorsData[activeCharacterIndex]);
        markSaveModified('Heal & Cure Party');
        showToast(`Restored all ${validActors.length} party member(s) & cleared ${clearedTotal} state(s).`, 'success');
      };
    }

    if (btnCureStates) {
      btnCureStates.onclick = () => {
        const actor = actorsData[activeCharacterIndex];
        if (!actor) return;
        const cleared = clearActorStates(actor);
        renderCharacterStats(actor);
        markSaveModified('Cure States');
        showToast(`Cleared ${cleared} active status effect(s).`, 'success');
      };
    }

    if (btnMaxStats) {
      btnMaxStats.onclick = () => {
        const actor = actorsData[activeCharacterIndex];
        if (!actor) return;
        const paramPlus = actor._paramPlus || actor['@param_plus'];
        const pArr = paramPlus ? getJsonExArray(paramPlus) : null;
        const prev = {
          level: actor._level,
          rubyLevel: actor['@level'],
          exp: getActorExp(actor),
          hp: actor._hp,
          rubyHp: actor['@hp'],
          mp: actor._mp,
          rubyMp: actor['@mp'],
          sp: actor['@sp'],
          paramPlus: pArr ? pArr.slice() : null,
          plusProps: {}
        };
        ['@maxhp_plus', '@maxsp_plus', '@str_plus', '@dex_plus', '@agi_plus', '@int_plus'].forEach(k => {
          if (actor[k] !== undefined) prev.plusProps[k] = actor[k];
        });
        const hadMaxMod = saveChanges.has('Max Stats');

        if (actor._level !== undefined) actor._level = 99;
        if (actor['@level'] !== undefined) actor['@level'] = 99;
        if (getActorExp(actor) < 999999) setActorExp(actor, 9999999);
        if (actor._hp !== undefined) actor._hp = 9999;
        if (actor['@hp'] !== undefined) actor['@hp'] = 9999;
        if (actor._mp !== undefined) actor._mp = 9999;
        if (actor['@mp'] !== undefined) actor['@mp'] = 9999;
        if (actor['@sp'] !== undefined) actor['@sp'] = 9999;
        if (pArr) {
          for (let i = 0; i < 8; i++) pArr[i] = 9999;
        }
        Object.keys(prev.plusProps).forEach(k => {
          actor[k] = 9999;
        });
        renderCharacterStats(actor);
        markSaveModified('Max Stats');
        showToast('All character stats and bonuses set to 9999.', 'success', () => {
          if (prev.level !== undefined) actor._level = prev.level;
          if (prev.rubyLevel !== undefined) actor['@level'] = prev.rubyLevel;
          setActorExp(actor, prev.exp);
          if (prev.hp !== undefined) actor._hp = prev.hp;
          if (prev.rubyHp !== undefined) actor['@hp'] = prev.rubyHp;
          if (prev.mp !== undefined) actor._mp = prev.mp;
          if (prev.rubyMp !== undefined) actor['@mp'] = prev.rubyMp;
          if (prev.sp !== undefined) actor['@sp'] = prev.sp;
          if (pArr && prev.paramPlus) {
            for (let i = 0; i < prev.paramPlus.length; i++) pArr[i] = prev.paramPlus[i];
          }
          Object.keys(prev.plusProps).forEach(k => { actor[k] = prev.plusProps[k]; });
          if (!hadMaxMod) {
            saveChanges.delete('Max Stats');
            updateSaveChangesBadge();
          }
          renderCharacterStats(actor);
        });
      };
    }
  }

  function getActorExp(actor) {
    if (!actor) return 0;
    const raw = actor['@exp'] !== undefined ? actor['@exp'] : actor._exp;
    if (typeof raw === 'number') return raw;
    if (raw && typeof raw === 'object') {
      const classId = actor._classId || actor['@class_id'] || 1;
      if (Array.isArray(raw['@a']) && raw['@a'][classId] !== undefined) return Number(raw['@a'][classId]) || 0;
      if (raw[classId] !== undefined) return Number(raw[classId]) || 0;
      const keys = Object.keys(raw).filter(k => !k.startsWith('@') && raw[k] !== null && raw[k] !== undefined);
      if (keys.length > 0) return Number(raw[keys[0]]) || 0;
    }
    return 0;
  }

  function setActorExp(actor, val) {
    if (!actor) return;
    const num = Math.max(0, parseInt(val, 10) || 0);
    const rawClassId = actor._classId || actor['@class_id'] || 1;
    const classId = isSafeKey(rawClassId) ? rawClassId : 1;
    if (actor['@exp'] !== undefined) {
      if (typeof actor['@exp'] === 'number') {
        actor['@exp'] = num;
      } else if (actor['@exp'] && typeof actor['@exp'] === 'object') {
        actor['@exp'][classId] = num;
        Object.keys(actor['@exp']).filter(k => !k.startsWith('@') && isSafeKey(k)).forEach(k => { actor['@exp'][k] = num; });
      }
      return;
    }
    if (typeof actor._exp === 'number') {
      actor._exp = num;
    } else {
      if (!actor._exp || typeof actor._exp !== 'object') actor._exp = {};
      if (Array.isArray(actor._exp['@a'])) {
        actor._exp['@a'][classId] = num;
      } else {
        actor._exp[classId] = num;
        Object.keys(actor._exp).filter(k => !k.startsWith('@') && isSafeKey(k)).forEach(k => { actor._exp[k] = num; });
      }
    }
  }

  function renderSystemQolBar(sysObj, playerObj) {
    const qolBar = document.getElementById('qol-system-bar');
    if (!qolBar) return;
    qolBar.innerHTML = '';
    if (!sysObj && !playerObj) return;

    if (playerObj) {
      const spdKey = playerObj['@move_speed'] !== undefined ? '@move_speed' : '_moveSpeed';
      const curSpd = playerObj[spdKey] !== undefined ? playerObj[spdKey] : 4;
      const spdCard = document.createElement('div');
      spdCard.className = 'stat-card';
      spdCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">MOVE SPEED</span>
          <span class="stat-desc">4=Normal, 5=Fast, 6=Max</span>
        </div>
        <input type="number" id="qol-move-speed" class="stat-input" min="1" max="6" value="${escapeHtml(curSpd)}">
      `;
      spdCard.querySelector('input').onchange = (e) => {
        const v = Math.min(6, Math.max(1, parseInt(e.target.value, 10) || 4));
        playerObj[spdKey] = v;
        e.target.value = v;
        markSaveModified('Move Speed');
      };
      qolBar.appendChild(spdCard);

      const thrKey = playerObj['@through'] !== undefined ? '@through' : '_through';
      const isThr = Boolean(playerObj[thrKey]);
      const thrCard = document.createElement('div');
      thrCard.className = 'stat-card';
      thrCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">NO-CLIP (WALK THRU)</span>
          <label class="toggle-switch"><input type="checkbox" id="qol-noclip" ${isThr?'checked':''}><span class="slider"></span></label>
        </div>
        <span class="stat-desc">Bypass walls / stuck tiles</span>
      `;
      thrCard.querySelector('input').onchange = (e) => {
        playerObj[thrKey] = e.target.checked;
        markSaveModified('No-Clip');
      };
      qolBar.appendChild(thrCard);
    }

    if (sysObj) {
      const isRuby = sysObj['@save_disabled'] !== undefined || currentFile.engine === 'ruby';
      const saveAllowed = isRuby ? !sysObj['@save_disabled'] : (sysObj._saveEnabled !== false);
      const saveCard = document.createElement('div');
      saveCard.className = 'stat-card';
      saveCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">ALLOW SAVE</span>
          <label class="toggle-switch"><input type="checkbox" id="qol-allow-save" ${saveAllowed?'checked':''}><span class="slider"></span></label>
        </div>
        <span class="stat-desc">Unlock saving anywhere</span>
      `;
      saveCard.querySelector('input').onchange = (e) => {
        if (isRuby) sysObj['@save_disabled'] = !e.target.checked;
        else sysObj._saveEnabled = e.target.checked;
        markSaveModified('Allow Save');
      };
      qolBar.appendChild(saveCard);

      const encAllowed = isRuby ? !sysObj['@encounter_disabled'] : (sysObj._encounterEnabled !== false);
      const encCard = document.createElement('div');
      encCard.className = 'stat-card';
      encCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">ENCOUNTERS</span>
          <label class="toggle-switch"><input type="checkbox" id="qol-encounters" ${encAllowed?'checked':''}><span class="slider"></span></label>
        </div>
        <span class="stat-desc">Random monster battles</span>
      `;
      encCard.querySelector('input').onchange = (e) => {
        if (isRuby) sysObj['@encounter_disabled'] = !e.target.checked;
        else sysObj._encounterEnabled = e.target.checked;
        markSaveModified('Encounters');
      };
      qolBar.appendChild(encCard);
    }

    if (playerObj) {
      const mapKey = playerObj['@map_id'] !== undefined ? '@map_id' : (playerObj._mapId !== undefined ? '_mapId' : (currentFile.engine === 'ruby' ? '@map_id' : '_mapId'));
      const xKey = playerObj['@x'] !== undefined ? '@x' : (playerObj._x !== undefined ? '_x' : (currentFile.engine === 'ruby' ? '@x' : '_x'));
      const yKey = playerObj['@y'] !== undefined ? '@y' : (playerObj._y !== undefined ? '_y' : (currentFile.engine === 'ruby' ? '@y' : '_y'));
      const curMap = playerObj[mapKey] !== undefined ? playerObj[mapKey] : 0;
      const curX = playerObj[xKey] !== undefined ? playerObj[xKey] : 0;
      const curY = playerObj[yKey] !== undefined ? playerObj[yKey] : 0;

      const locCard = document.createElement('div');
      locCard.className = 'stat-card';
      locCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">LOCATION (MAP / X / Y)</span>
          <span class="stat-desc">Teleport coordinates</span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
          <input type="number" id="qol-map-id" class="stat-input" min="0" value="${escapeHtml(curMap)}" title="Map ID" aria-label="Map ID" style="width:100%; min-width:0; box-sizing:border-box; padding:4px 6px; font-size:0.84rem;">
          <input type="number" id="qol-player-x" class="stat-input" min="0" value="${escapeHtml(curX)}" title="Player X" aria-label="Player X" style="width:100%; min-width:0; box-sizing:border-box; padding:4px 6px; font-size:0.84rem;">
          <input type="number" id="qol-player-y" class="stat-input" min="0" value="${escapeHtml(curY)}" title="Player Y" aria-label="Player Y" style="width:100%; min-width:0; box-sizing:border-box; padding:4px 6px; font-size:0.84rem;">
        </div>
      `;
      const mapIn = locCard.querySelector('#qol-map-id');
      const xIn = locCard.querySelector('#qol-player-x');
      const yIn = locCard.querySelector('#qol-player-y');
      if (mapIn) {
        mapIn.onchange = (e) => {
          const v = Math.max(0, parseInt(e.target.value, 10) || 0);
          playerObj[mapKey] = v;
          e.target.value = v;
          markSaveModified('Player Location');
        };
      }
      if (xIn) {
        xIn.onchange = (e) => {
          const v = Math.max(0, parseInt(e.target.value, 10) || 0);
          playerObj[xKey] = v;
          if (xKey === '_x' && playerObj._realX !== undefined) playerObj._realX = v;
          e.target.value = v;
          markSaveModified('Player Location');
        };
      }
      if (yIn) {
        yIn.onchange = (e) => {
          const v = Math.max(0, parseInt(e.target.value, 10) || 0);
          playerObj[yKey] = v;
          if (yKey === '_y' && playerObj._realY !== undefined) playerObj._realY = v;
          e.target.value = v;
          markSaveModified('Player Location');
        };
      }
      qolBar.appendChild(locCard);
    }
  }

  function renderCharacterStats(actor) {
    const container = document.getElementById('char-stats-container');
    container.innerHTML = '';
    if (!actor) return;

    function makeCard(title, label, val, onCommit, isString = false) {
      const card = document.createElement('div');
      card.className = 'stat-card';
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">${escapeHtml(title)}</span>
          <span class="stat-desc">${escapeHtml(label)}</span>
        </div>
        <input type="text" class="stat-input" value="${escapeHtml(val)}">
      `;
      const input = card.querySelector('input');
      input.onchange = () => {
        if (isString) {
          onCommit(String(input.value));
        } else {
          const num = Math.trunc(Number(input.value) || 0);
          input.value = num;
          onCommit(num);
        }
        markSaveModified('Stat ' + title);
      };
      container.appendChild(card);
      return input;
    }

    function updateDropdownOption() {
      const dd = document.getElementById('char-dropdown');
      if (!dd || !dd.children) return;
      const opt = Array.from(dd.children).find(o => Number(o.value) === activeCharacterIndex);
      if (opt) {
        const nm = actor._name || actor['@name'] || `Actor #${activeCharacterIndex}`;
        const lv = actor._level || actor['@level'] || 1;
        opt.textContent = `#${activeCharacterIndex} — ${nm} (Lv. ${lv})`;
      }
    }

    const lvlKey = actor['@level'] !== undefined ? '@level' : '_level';
    let expInput = null;
    makeCard('LEVEL', 'Character Level', actor[lvlKey] ?? 1, (v) => {
      const prevLvl = Number(actor[lvlKey]) || 1;
      const nextLvl = Math.max(1, parseInt(v, 10) || 1);
      actor[lvlKey] = nextLvl;
      if (nextLvl < prevLvl || nextLvl === 1) {
        setActorExp(actor, 0);
        if (expInput) expInput.value = 0;
      }
      updateDropdownOption();
    });

    expInput = makeCard('EXP', 'Total Experience', getActorExp(actor), (v) => setActorExp(actor, v));

    const hpKey = actor['@hp'] !== undefined ? '@hp' : '_hp';
    makeCard('HP', 'Current HP', actor[hpKey] ?? 100, (v) => actor[hpKey] = Math.max(0, v));

    const mpKey = actor['@mp'] !== undefined ? '@mp' : (actor['@sp'] !== undefined ? '@sp' : '_mp');
    makeCard('MP / SP', 'Current MP / SP', actor[mpKey] ?? 50, (v) => actor[mpKey] = Math.max(0, v));

    const nameKey = actor['@name'] !== undefined ? '@name' : '_name';
    if (actor[nameKey] !== undefined) {
      makeCard('NAME', 'Character Name', String(actor[nameKey] || ''), (v) => {
        actor[nameKey] = String(v);
        updateDropdownOption();
      }, true);
    }

    const paramPlus = actor._paramPlus || actor['@param_plus'];
    if (paramPlus) {
      const pPlus = getJsonExArray(paramPlus);
      const names = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
      names.forEach((name, i) => makeCard(name, `${name} Bonus`, pPlus[i] || 0, (v) => pPlus[i] = v));
    } else if (actor['@str_plus'] !== undefined || actor['@maxhp_plus'] !== undefined) {
      const xpStats = [
        ['MHP', '@maxhp_plus'], ['MSP', '@maxsp_plus'], ['STR', '@str_plus'],
        ['DEX', '@dex_plus'], ['AGI', '@agi_plus'], ['INT', '@int_plus']
      ];
      xpStats.forEach(([label, key]) => {
        if (actor[key] !== undefined) makeCard(label, `${label} Bonus`, actor[key] || 0, (v) => actor[key] = v);
      });
    }

    renderCharacterSkills(actor);
  }

  function renderCharacterSkills(actor) {
    const panel = document.getElementById('char-skills-panel');
    if (!panel || !actor) return;
    const rawSkills = actor['@skills'] !== undefined ? actor['@skills'] : actor._skills;
    let skillsArr = [];
    let skillsAttached = false;
    if (Array.isArray(rawSkills)) {
      skillsArr = rawSkills;
      skillsAttached = true;
    } else if (rawSkills && Array.isArray(rawSkills['@a'])) {
      skillsArr = rawSkills['@a'];
      skillsAttached = true;
    }

    const hasSkillsDb = Object.keys(gameData.skills || {}).length > 0;
    const badgesHtml = skillsArr.map((sid, idx) => {
      const sName = (gameData.skills && gameData.skills[sid]) ? `#${sid} ${gameData.skills[sid]}` : `Skill #${sid}`;
      const sMeta = gameData.meta && gameData.meta.skills ? gameData.meta.skills[sid] : null;
      const sIcon = (sMeta && sMeta.iconIndex) ? getIconHtml(sMeta.iconIndex, 18) : '';
      const sTitle = sMeta ? [sMeta.badgeText, sMeta.cleanDesc].filter(Boolean).join(' — ') : '';
      return `<span class="meta-pill" style="display:inline-flex; align-items:center; gap:6px; padding:4px 8px;"${sTitle ? ` title="${escapeHtml(sTitle)}"` : ''}>${sIcon}${escapeHtml(sName)} <button type="button" class="btn-del-skill" data-idx="${idx}" style="background:none; border:none; color:var(--text-secondary); cursor:pointer; font-weight:700;">&times;</button></span>`;
    }).join('');
    const missingSkillsHtml = (!hasSkillsDb && isRpgMakerSaveEngine())
      ? buildMissingDbBannerHtml('Skills.json', 'to see skill names, icons & MP/TP costs.')
      : '';

    panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
        <span style="font-size:0.82rem; font-weight:600; color:var(--accent-sand); text-transform:uppercase;">Learned Skills (${skillsArr.length})</span>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <select id="char-skill-picker" style="display:none; height:30px; line-height:1.2; min-width:190px; max-width:240px; padding:4px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;"></select>
          <input type="number" id="char-add-skill-id" class="stat-input" placeholder="Skill ID" style="flex:0 0 auto; width:95px; padding:4px 8px;" min="1">
          <button type="button" class="btn btn-primary btn-sm" id="btn-char-add-skill">+ Learn Skill</button>
          <button type="button" class="btn btn-warn btn-sm" id="btn-char-learn-all-skills" title="Learn all non-dummy skills from Skills.json">Learn All DB Skills</button>
        </div>
      </div>
      ${missingSkillsHtml}
      <div style="display:flex; flex-wrap:wrap; gap:6px;">${badgesHtml || '<span style="font-size:0.8rem; color:var(--text-secondary);">No skills learned yet.</span>'}</div>
    `;
    if (missingSkillsHtml) bindMissingDbPromptEvents(panel);

    const skillPicker = document.getElementById('char-skill-picker');
    populateEntityPicker(skillPicker, gameData.skills, null, gameData.meta ? gameData.meta.skills : null);

    const btnAddSkill = document.getElementById('btn-char-add-skill');
    const inpAddSkill = document.getElementById('char-add-skill-id');
    if (btnAddSkill && inpAddSkill) {
      btnAddSkill.onclick = () => {
        const rawSkill = (skillPicker && skillPicker.value) ? skillPicker.value : inpAddSkill.value;
        const sid = parseInt(rawSkill, 10);
        if (!sid || sid <= 0) {
          showToast('Select a skill or enter a valid Skill ID first.', 'warn');
          return;
        }
        if (!skillsArr.includes(sid)) {
          if (!skillsAttached) {
            const isRubyActor = currentFile.engine === 'ruby' || actor.__ruby_class__ || actor['@name'] !== undefined;
            if (isRubyActor) actor['@skills'] = skillsArr;
            else actor._skills = skillsArr;
            skillsAttached = true;
          }
          skillsArr.push(sid);
          if (skillPicker) skillPicker.value = '';
          inpAddSkill.value = '';
          markSaveModified('Learn Skill #' + sid);
          renderCharacterSkills(actor);
          showToast('Learned Skill #' + sid, 'success');
        } else {
          if (skillPicker) skillPicker.value = '';
          inpAddSkill.value = '';
          showToast('Skill #' + sid + ' is already learned.', 'info');
        }
      };
    }
    const btnLearnAllSkills = document.getElementById('btn-char-learn-all-skills');
    if (btnLearnAllSkills) {
      btnLearnAllSkills.onclick = () => {
        if (!hasSkillsDb) {
          showToast('Drop Skills.json first to learn all database skills.', 'warn');
          return;
        }
        let added = 0;
        let skippedDummy = 0;
        Object.keys(gameData.skills).forEach(k => {
          const sid = parseInt(k, 10);
          const sName = gameData.skills[k];
          const sMeta = gameData.meta && gameData.meta.skills ? gameData.meta.skills[k] : null;
          if (!sid || sid <= 0) return;
          if ((sMeta && sMeta.isDummy) || isDummyDbName(sName)) {
            skippedDummy++;
            return;
          }
          if (!skillsArr.includes(sid)) {
            if (!skillsAttached) {
              const isRubyActor = (currentFile && currentFile.engine === 'ruby') || actor.__ruby_class__ || actor['@name'] !== undefined;
              if (isRubyActor) actor['@skills'] = skillsArr;
              else actor._skills = skillsArr;
              skillsAttached = true;
            }
            skillsArr.push(sid);
            added++;
          }
        });
        if (added > 0) {
          markSaveModified('Learn All DB Skills');
          renderCharacterSkills(actor);
          showToast(`Learned ${added} DB skill(s)${skippedDummy ? ` (skipped ${skippedDummy} dummies)` : ''}.`, 'success');
        } else {
          showToast('Character already knows all valid DB skills.', 'info');
        }
      };
    }
    panel.querySelectorAll('.btn-del-skill').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        if (!isNaN(idx)) {
          skillsArr.splice(idx, 1);
          markSaveModified('Remove Skill');
          renderCharacterSkills(actor);
        }
      };
    });
  }
