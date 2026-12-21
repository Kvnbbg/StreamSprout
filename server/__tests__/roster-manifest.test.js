'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseSlots, planRoster } = require('../rosterManifest');
const { createApp } = require('../app');
const { createInMemoryPlayerRepository } = require('../repositories/playerRepository');

const jett = { id: 1, name: 'Test A', role: 'Duelist', rank: 'Gold', agent: 'Jett' };
const raze = { id: 2, name: 'Test B', role: 'Duelist', rank: 'Gold', agent: 'Raze' };

test('reassigns a flexible slot instead of starving a constrained slot', () => {
    const result = planRoster(parseSlots([{ role: ' duelist ' }, { role: 'Duelist', agent: 'JETT' }]), [jett, raze]);
    assert.equal(result.status, 'complete');
    assert.deepEqual(result.slots.map(({ player }) => player.id), [2, 1]);
});

test('reports genuine gaps, never reuses a player and preserves input order', () => {
    const slots = parseSlots([{ role: 'Duelist' }, { role: 'Duelist' }, { role: 'Sentinel' }]);
    const result = planRoster(slots, [jett]);
    assert.equal(result.requested, 3);
    assert.equal(result.filled, 1);
    assert.equal(result.status, 'partial');
    assert.equal(result.slots.filter(({ player }) => player === null).length, 2);
    assert.equal(result.slots[2].role, 'sentinel');
    assert.deepEqual(planRoster(slots, []).slots.map(({ player }) => player), [null, null, null]);
});

test('tie breaks do not depend on database row ordering', () => {
    const slots = parseSlots([{ role: 'Duelist' }, { role: 'Duelist' }]);
    assert.deepEqual(planRoster(slots, [jett, raze]), planRoster(slots, [raze, jett]));
});

test('rejects invalid manifests', () => {
    for (const value of [null, [], Array(6).fill({ role: 'Duelist' }), [{}], [null], [{ role: 'Duelist', agent: 123 }], [{ role: 'x'.repeat(65) }]]) {
        assert.throws(() => parseSlots(value), { statusCode: 400 });
    }
});

test('real HTTP request works without the model and does not change the roster', async (t) => {
    const repository = createInMemoryPlayerRepository();
    await repository.create(jett);
    await repository.create(raze);
    let modelCalls = 0;
    const app = createApp({
        playerRepository: repository,
        llmClient: { ask() { modelCalls++; throw new Error('No model provider'); } },
        logger: { info() {}, error() {} },
    });
    const server = await new Promise((resolve) => {
        const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const url = 'http://127.0.0.1:' + server.address().port + '/roster/manifest';
    async function post(slots) {
        return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slots }) });
    }
    const response = await post([{ role: 'duelist' }, { role: 'duelist', agent: 'jett' }]);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal((await response.json()).filled, 2);
    const invalid = await post([]);
    assert.equal(invalid.status, 400);
    await invalid.json();
    assert.equal(modelCalls, 0);
    assert.deepEqual((await repository.getAll()).map(({ id }) => id), [1, 2]);
});
