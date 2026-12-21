'use strict';

// Maximum bipartite matching without double-booking a candidate.
function maximumAssignment(candidates) {
    const owner = new Map();
    const assigned = Array(candidates.length).fill(null);

    function assign(slotIndex, visited) {
        for (const player of candidates[slotIndex]) {
            if (visited.has(player.id)) continue;
            visited.add(player.id);
            if (!owner.has(player.id) || assign(owner.get(player.id), visited)) {
                owner.set(player.id, slotIndex);
                assigned[slotIndex] = player;
                return true;
            }
        }
        return false;
    }

    for (let i = 0; i < candidates.length; i++) assign(i, new Set());
    return assigned;
}

module.exports = { maximumAssignment };
