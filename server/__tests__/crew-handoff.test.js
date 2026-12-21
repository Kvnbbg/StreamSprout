'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { planHandoff } = require('../crewHandoff');
const { createApp } = require('../app');

const slots = [
    { id: 'notes', requires: ['record'] },
    { id: 'review', requires: ['record', 'review'] },
    { id: 'kit', requires: ['kit'] },
    { id: 'dispatch', requires: ['dispatch'] },
    { id: 'second_review', requires: ['review'] },
];
const crew = [
    { id: 'a', available: true, skills: ['record', 'review'] },
    { id: 'b', available: true, skills: ['record'] },
    { id: 'c', available: false, skills: ['kit'] },
];

test('preserves constrained coverage without staffing a person twice', () => {
    const result = planHandoff({ slots, crew });
    assert.equal(result.filled, 2);
    assert.deepEqual(result.slots, [
        { id: 'notes', crew_id: 'b', reason: null },
        { id: 'review', crew_id: 'a', reason: null },
        { id: 'kit', crew_id: null, reason: 'unavailable' },
        { id: 'dispatch', crew_id: null, reason: 'no_declared_match' },
        { id: 'second_review', crew_id: null, reason: 'shared_capacity' },
    ]);
    assert.deepEqual(planHandoff({ slots, crew: [...crew].reverse() }), result);
});

test('rejects unnamed availability, duplicate IDs and extra personal fields', () => {
    for (const payload of [
        {slots, crew:[{id:'a',skills:['record']}]},
        {slots, crew:[crew[0],crew[0]]},
        {slots, crew:[{...crew[0], email:'c@example.org'}]},
        {slots:[{id:'notes',requires:[]}], crew},
        {slots:[slots[0],slots[0]], crew},
        {slots, crew, name:'a'},
    ]) {
        assert.throws(() => planHandoff(payload), { statusCode: 400 });
    }
});

test('real HTTP request needs neither roster store nor model and is not cacheable', async t => {
    const app = createApp({
        playerRepository: { getAll() { throw new Error('No external roster'); } },
        llmClient: { ask() { throw new Error('No model provider'); } },
        logger: { info() {}, error() {} },
    });
    const server = await new Promise(resolve => {
        const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    t.after(() => new Promise(resolve => server.close(resolve)));
    const url = 'http://127.0.0.1:' + server.address().port + '/crew/handoff';
    const send = payload => fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const result = await send({ slots, crew });
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.equal((await result.json()).filled, 2);
    const bad = await send({ slots, crew:[{id:'a',available:'yes',skills:['record']}] });
    assert.equal(bad.status, 400);
    await bad.json();
});
