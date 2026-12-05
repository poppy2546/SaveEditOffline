  function getGameAdapters(root, engine) {
    let partyObj = null, actorsObj = null, varsObj = null, swObj = null, sysObj = null, playerObj = null;
    if (engine === 'lsd' && root && typeof root === 'object') {
      return {
        party: root.party || {},
        actors: root.actors || {},
        variables: root.variables || {},
        switches: root.switches || {},
        system: null,
        player: null
      };
    }
    if (Array.isArray(root)) {
      for (const item of root) {
        if (!item || typeof item !== 'object') continue;
        const cls = item.__ruby_class__ || '';
        if (!cls && !Array.isArray(item) && (item.party || item.actors || item.variables || item.switches || item.system || item.player)) {
          if (item.party) partyObj = item.party;
          if (item.actors) actorsObj = item.actors;
          if (item.variables) varsObj = item.variables;
          if (item.switches) swObj = item.switches;
          if (item.system) sysObj = item.system;
          if (item.player) playerObj = item.player;
          continue;
        }
        if (cls.includes('Party') || item['@gold'] !== undefined) partyObj = item;
        else if (cls.includes('Actors') || (item['@data'] && Array.isArray(item['@data']) && item['@data'][1] && item['@data'][1]['@name'])) actorsObj = item;
        else if (cls.includes('Variables') || (cls.includes('System') && item['@variables'])) varsObj = item;
        else if (cls.includes('Switches') || (cls.includes('System') && item['@switches'])) swObj = item;
        else if (cls.includes('System')) sysObj = item;
        else if (cls.includes('Player')) playerObj = item;
      }
      if (!partyObj && root[8] && root[8]['@gold'] !== undefined) partyObj = root[8];
      if (!partyObj && root[4] && root[4]['@gold'] !== undefined) partyObj = root[4];
      if (!actorsObj && root[7] && root[7]['@data']) actorsObj = root[7];
      if (!actorsObj && root[10] && root[10]['@data']) actorsObj = root[10];
      if (!varsObj && root[4] && root[4]['@data']) varsObj = root[4];
      if (!varsObj && root[8] && root[8]['@data']) varsObj = root[8];
      if (!swObj && root[3] && root[3]['@data']) swObj = root[3];
      if (!swObj && root[9] && root[9]['@data']) swObj = root[9];
    } else if (root && typeof root === 'object') {
      partyObj = root.party || root['@party'] || {};
      actorsObj = root.actors || root['@actors'] || {};
      varsObj = root.variables || root['@variables'] || {};
      swObj = root.switches || root['@switches'] || {};
      sysObj = root.system || root['@system'] || null;
      playerObj = root.player || root['@player'] || null;
    }
    return { party: partyObj, actors: actorsObj, variables: varsObj, switches: swObj, system: sysObj, player: playerObj };
  }
