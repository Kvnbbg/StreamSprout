'use strict';

const { AppError } = require('./errors');
const { maximumAssignment } = require('./maximumAssignment');

const idPattern = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const compareId = (a, b) => a.id === b.id ? 0 : a.id < b.id ? -1 : 1;

function id(value, label) {
    if (typeof value !== 'string' || !idPattern.test(value)) {
        throw new AppError(label + ' must be a lowercase identifier (maximum 48 characters).', 400);
    }
    return value;
}

function object(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new AppError(label + ' must be an object.', 400);
    }
    return value;
}

function fields(value, expected, label) {
    if (Object.keys(value).some(key => !expected.includes(key))) {
        throw new AppError(label + ' contains undeclared fields.', 400);
    }
}

function skills(value, { min, max }) {
    if (!Array.isArray(value) || value.length < min || value.length > max) {
        throw new AppError('Invalid number of declared skills.', 400);
    }
    const ids = value.map(skill => id(skill, 'Skill'));
    const result = new Set(ids);
    if (result.size !== ids.length) {
        throw new AppError('Repeated skill.', 400);
    }
    return result;
}

function unique(entries, label) {
    if (new Set(entries.map(entry => entry.id)).size !== entries.length) {
        throw new AppError('Repeated ' + label + ' ID.', 400);
    }
}

function planHandoff(body) {
    const { slots, crew } = object(body, 'Handoff');
    fields(body, ['slots', 'crew'], 'Handoff');
    if (!Array.isArray(slots) || slots.length < 1 || slots.length > 12 ||
        !Array.isArray(crew) || crew.length > 48) {
        throw new AppError('Provide 1–12 simultaneous slots and up to 48 crew entries.', 400);
    }
    const duties = slots.map(entry => {
        const { id: slotId, requires } = object(entry, 'Slot');
        fields(entry, ['id', 'requires'], 'Slot');
        return { id: id(slotId, 'Slot ID'), requires: skills(requires, { min: 1, max: 8 }) };
    });
    const people = crew.map(entry => {
        const { id: crewId, skills: declared, available } = object(entry, 'Crew entry');
        fields(entry, ['id', 'skills', 'available'], 'Crew entry');
        if (typeof available !== 'boolean') {
            throw new AppError('Crew availability must be stated as true or false.', 400);
        }
        return { id: id(crewId, 'Crew ID'), skills: skills(declared, { min: 0, max: 16 }), available };
    }).sort(compareId);
    unique(duties, 'slot');
    unique(people, 'crew');

    const qualified = duties.map(duty => people.filter(person =>
        [...duty.requires].every(skill => person.skills.has(skill))
    ));
    const available = qualified.map(candidates => candidates.filter(person => person.available));
    const assigned = maximumAssignment(available);
    const filled = assigned.filter(Boolean).length;

    return {
        status: filled === duties.length ? 'complete' : 'partial',
        requested: duties.length,
        filled,
        slots: duties.map(({ id: slotId }, index) => {
            const person = assigned[index];
            return {
                id: slotId,
                crew_id: person ? person.id : null,
                reason: person ? null : qualified[index].length === 0 ? 'no_declared_match' :
                    available[index].length === 0 ? 'unavailable' : 'shared_capacity',
            };
        }),
    };
}

module.exports = { planHandoff };
