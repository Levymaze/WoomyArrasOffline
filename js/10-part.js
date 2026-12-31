module.exports("hshg",function(t){function e(t,e){if(t.isGhost||e.isGhost)return!1;if(t.submarine&&e.submarine&&t.submarine.submerged!==e.submarine.submerged)return!1;if(t.team===e.team&&-1!==t.team&&-100!==t.team){var i=t.type,s=e.type;if(("bullet"===i||"swarm"===i||"trap"===i||"bullet"===s||"swarm"===s||"trap"===s)&&!t.hitsOwnTeam&&!e.hitsOwnTeam)return!1;var l="drone"===i||"minion"===i,o="drone"===s||"minion"===s;if(l&&o){if(!t.master||!e.master||t.master.id!==e.master.id)return!1}else if((l||o)&&!t.hitsOwnTeam&&!e.hitsOwnTeam)return!1}var n=t.getAABB(),r=e.getAABB();return n.active||r.active?!(n.min[0]>r.max[0]||n.min[1]>r.max[1]||n.max[0]<r.min[0]||n.max[1]<r.min[1]):!1}function i(t,e){return Math.max(Math.abs(e[0]-t[0]),Math.abs(e[1]-t[1]))}function s(){this.MAX_OBJECT_CELL_DENSITY=1/8,this.INITIAL_GRID_LENGTH=256,this.HIERARCHY_FACTOR=2,this.HIERARCHY_FACTOR_SQRT=Math.SQRT2,this._grids=[],this._globalObjects=[]}function l(t,e,i){this.cellSize=t,this.inverseCellSize=1/t,this.rowColumnCount=~~Math.sqrt(e),this.xyHashMask=this.rowColumnCount-1,this.occupiedCells=[],this.allCells=Array(this.rowColumnCount*this.rowColumnCount),this.allObjects=[],this.sharedInnerOffsets=[],this._parentHierarchy=i||null}function n(){this.objectContainer=[],this.neighborOffsetArray,this.occupiedCellsIndex=null,this.allCellsIndex=null}s.prototype.addObject=function(t){var e,s,n,o,h,r=t.getAABB(),a=i(r.min,r.max);if(t.HSHG={globalObjectsIndex:this._globalObjects.length},this._globalObjects.push(t),0===this._grids.length)n=a*this.HIERARCHY_FACTOR_SQRT,h=new l(n,this.INITIAL_GRID_LENGTH,this),h.initCells(),h.addObject(t),this._grids.push(h);else{for(e=0,s=0;s<this._grids.length;s++)if(o=this._grids[s],e=o.cellSize,e>a){if(e/=this.HIERARCHY_FACTOR,e>a){for(;e>a;)e/=this.HIERARCHY_FACTOR;h=new l(e*this.HIERARCHY_FACTOR,this.INITIAL_GRID_LENGTH,this),h.initCells(),h.addObject(t),this._grids.splice(s,0,h)}else o.addObject(t);return}for(;a>=e;)e*=this.HIERARCHY_FACTOR;h=new l(e,this.INITIAL_GRID_LENGTH,this),h.initCells(),h.addObject(t),this._grids.push(h)}},s.prototype.checkIfInHSHG=function(t){var e=t.HSHG;return void 0!==e},s.prototype.removeObject=function(t){var e,i,s=t.HSHG;if(void 0===s)throw Error(t+" was not in the HSHG.");e=s.globalObjectsIndex,e===this._globalObjects.length-1?this._globalObjects.pop():(i=this._globalObjects.pop(),i.HSHG.globalObjectsIndex=e,this._globalObjects[e]=i),s.grid.removeObject(t),delete t.HSHG},s.prototype.update=function(){var t,e,i,s,l,n;for(t=0;t<this._globalObjects.length;t++)e=this._globalObjects[t],s=e.HSHG,i=s.grid,l=e.getAABB(),n=i.toHash(l.min[0],l.min[1]),n!==s.hash&&(i.removeObject(e),i.addObject(e,n))},
s.prototype.queryForCollisionPairs = function (callback) {
  const grids = this._grids;
  const pairs = callback ? null : [];
  const emit = callback || ((a, b) => pairs.push([a, b]));
  const extents = new Map();

  // Rebuild on every query: teams and friendly-fire flags can change
  // without an object moving to a different cell.
  function projectileTeam(objects) {
    const team = objects[0].team;
    if (team == null || team === -1 || team === -100) return null;
    for (let i = 0; i < objects.length; i++) {
      const obj = objects[i];
      if (obj.team !== team || obj.hitsOwnTeam ||
          (obj.type !== "bullet" && obj.type !== "trap" && obj.type !== "swarm"))
        return null;
    }
    return team;
  }

  // Keep the same pair orientation and iteration order as the original HSHG.
  // Only skip groups for which the overlap predicate rejects every pair.
  function visit(first, second) {
    const left = first.objectContainer, right = second.objectContainer;
    if (!right.length) return;
    const team = second.projectileTeam;
    if (team != null && first.projectileTeam === team) return;
    for (let i = 0; i < left.length; i++) {
      const a = left[i];
      if (team != null && a.team === team && !a.hitsOwnTeam) continue;
      if (!a.getAABB().active) continue;
      for (let j = first === second ? i + 1 : 0; j < right.length; j++) {
        const b = right[j];
        if (b.getAABB().active && e(a, b)) emit(a, b);
      }
    }
  }

  for (const grid of grids) {
    for (const cell of grid.occupiedCells)
      cell.projectileTeam = projectileTeam(cell.objectContainer);
  }
  for (let level = 0; level < grids.length; level++) {
    const grid = grids[level];
    for (const cell of grid.occupiedCells) {
      if (cell.objectContainer.length > 1) visit(cell, cell);
      for (let n = 0; n < 4; n++)
        visit(cell, grid.allCells[cell.allCellsIndex + cell.neighborOffsetArray[n]]);
    }
    const adjacent = [];
    for (let j = level + 1; j < grids.length; j++) {
      if (!queryHSHGCrossLevel(grid, grids[j], e, emit, extents))
        adjacent.push(grids[j]);
    }
    if (!adjacent.length) continue;
    for (const a of grid.allObjects) {
      const bounds = a.getAABB();
      if (!bounds.active) continue;
      for (const target of adjacent) {
        const hash = target.toHash(bounds.min[0], bounds.min[1]);
        for (const offset of target.allCells[hash].neighborOffsetArray) {
          const cell = target.allCells[hash + offset];
          if (!cell.objectContainer.length) continue;
          if (cell.projectileTeam != null && cell.projectileTeam === a.team && !a.hitsOwnTeam) continue;
          for (const b of cell.objectContainer)
            if (b.getAABB().active && e(a, b)) emit(a, b);
        }
      }
    }
  }
  return pairs;
},l.prototype.initCells=function(){var t,e,i,s,l,o,h,r,a,c,C,u,d=this.allCells.length,b=this.rowColumnCount,g=[b-1,b,b+1,-1,0,1,-1+-b,-b,-b+1],p=[];for(this.sharedInnerOffsets=g,t=0;d>t;t++)u=new n,i=~~(t/this.rowColumnCount),e=~~(t-i*this.rowColumnCount),s=!1,l=!1,o=!1,h=!1,(e+1)%this.rowColumnCount===0?s=!0:e%this.rowColumnCount===0&&(l=!0),(i+1)%this.rowColumnCount===0?o=!0:i%this.rowColumnCount===0&&(h=!0),s||l||o||h?(a=s===!0?-b+1:1,r=l===!0?b-1:-1,c=o===!0?-d+b:b,C=h===!0?d-b:-b,p=[r+c,c,a+c,r,0,a,r+C,C,a+C],u.neighborOffsetArray=p):u.neighborOffsetArray=this.sharedInnerOffsets,u.allCellsIndex=t,this.allCells[t]=u},l.prototype.toHash=function(t,e,i){var s,l,n;return 0>t?(s=-t*this.inverseCellSize,l=this.rowColumnCount-1-(~~s&this.xyHashMask)):(s=t*this.inverseCellSize,l=~~s&this.xyHashMask),0>e?(s=-e*this.inverseCellSize,n=this.rowColumnCount-1-(~~s&this.xyHashMask)):(s=e*this.inverseCellSize,n=~~s&this.xyHashMask),l+n*this.rowColumnCount},l.prototype.addObject=function(t,e){var i,s,l;void 0!==e?s=e:(i=t.getAABB(),s=this.toHash(i.min[0],i.min[1])),l=this.allCells[s],0===l.objectContainer.length&&(l.occupiedCellsIndex=this.occupiedCells.length,this.occupiedCells.push(l)),t.HSHG.objectContainerIndex=l.objectContainer.length,t.HSHG.hash=s,t.HSHG.grid=this,t.HSHG.allGridObjectsIndex=this.allObjects.length,l.objectContainer.push(t),this.allObjects.push(t),this.allObjects.length/this.allCells.length>this._parentHierarchy.MAX_OBJECT_CELL_DENSITY&&this.expandGrid()},l.prototype.removeObject=function(t){var e,i,s,l,n,o,h=t.HSHG;e=h.hash,i=h.objectContainerIndex,s=h.allGridObjectsIndex,l=this.allCells[e],1===l.objectContainer.length?(l.objectContainer.length=0,l.occupiedCellsIndex===this.occupiedCells.length-1?this.occupiedCells.pop():(n=this.occupiedCells.pop(),n.occupiedCellsIndex=l.occupiedCellsIndex,this.occupiedCells[l.occupiedCellsIndex]=n),l.occupiedCellsIndex=null):i===l.objectContainer.length-1?l.objectContainer.pop():(o=l.objectContainer.pop(),o.HSHG.objectContainerIndex=i,l.objectContainer[i]=o),s===this.allObjects.length-1?this.allObjects.pop():(o=this.allObjects.pop(),o.HSHG.allGridObjectsIndex=s,this.allObjects[s]=o)},l.prototype.expandGrid=function(){var t,e=this.allCells.length,i=(this.rowColumnCount,this.xyHashMask,4*e),s=~~Math.sqrt(i),l=s-1,n=this.allObjects.slice(0);Array.prototype.push;for(t=0;t<n.length;t++)this.removeObject(n[t]);for(this.rowColumnCount=s,this.allCells=Array(this.rowColumnCount*this.rowColumnCount),this.xyHashMask=l,this.initCells(),t=0;t<n.length;t++)this.addObject(n[t])},t.HSHG=s,s._private={Grid:l,Cell:n,testAABBOverlap:e,getLongestAABBEdge:i}}(this))
