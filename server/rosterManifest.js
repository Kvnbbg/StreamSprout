'use strict';

const { maximumAssignment } = require('./maximumAssignment');
const { AppError } = require('./errors');
const MAX_SLOTS = 5;
const same = (left, right) => typeof left === 'string' && left.trim().toLowerCase() === right;

function field(value, name) {
    if (typeof value !== 'string' || !value.trim() || value.length > 64) {
        throw new AppError(name + ' must contain 1–64 characters.', 400);
    }
    return value.trim().toLowerCase();
}

function parseSlots(slots) {
    if (!Array.isArray(slots) || slots.length < 1 || slots.length > MAX_SLOTS) {
        throw new AppError('Provide between 1 and 5 roster slots.', 400);
    }
    return slots.map((slot) => {
        if (!slot || typeof slot !== 'object' || Array.isArray(slot)) {
            throw new AppError('Each slot must be an object.', 400);
        }
        return {
            role: field(slot.role, 'Role'),
            agent: slot.agent === undefined ? null : field(slot.agent, 'Agent'),
        };
    });
}

// Ascending player ID breaks ties deterministically.
function planRoster(slots, players) {
    const ordered = [...players].sort((a, b) => a.id - b.id);
    const candidates = slots.map(({ role, agent }) => ordered.filter((player) =>
        same(player.role, role) && (agent === null || same(player.agent, agent))
    ));
    const assigned = maximumAssignment(candidates);
    const filled = assigned.filter(Boolean).length;
    return {
        status: filled === slots.length ? 'complete' : 'partial',
        requested: slots.length,
        filled,
        slots: slots.map((slot, index) => {
            const player = assigned[index];
            return {
                ...slot,
                player: player ? { id: player.id, name: player.name, role: player.role, rank: player.rank, agent: player.agent } : null,
            };
        }),
    };
}

module.exports = { parseSlots, planRoster };
