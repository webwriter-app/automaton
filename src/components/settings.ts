import type { Options } from '@webwriter/lit';
import type { AutomatonComponent, AutomatonType } from '../widgets/webwriter-automaton';
import { DFA } from './automata/dfa';
import { sinkStateStatus } from './transformations/sink-state';

const permissionTargets = ['node', 'edge', 'stack'] as const;
const permissionActions = [
    { id: 'add', mask: 4 },
    { id: 'delete', mask: 2 },
    { id: 'change', mask: 1 },
] as const;

export class Settings {
    constructor(private parentComponent: AutomatonComponent) {}

    get permissions() {
        const encoded = this.parentComponent.permissions ?? '777';
        const decode = (index: number) => {
            const bits = Number(encoded[index]);
            return { add: Boolean(bits & 4), delete: Boolean(bits & 2), change: Boolean(bits & 1) };
        };
        return { node: decode(0), edge: decode(1), stack: decode(2) };
    }

    get selectedPermissions() {
        const permissions = this.permissions;
        return permissionTargets.flatMap(target =>
            permissionActions.filter(({ id }) => permissions[target][id]).map(({ id }) => `${target}-${id}`)
        );
    }

    set selectedPermissions(values: string[] | null) {
        if (values === null) {
            this.parentComponent.removeAttribute('permissions');
            return;
        }
        const selected = new Set(values);
        const encoded = permissionTargets.map(target =>
            permissionActions.reduce((bits, { id, mask }) =>
                selected.has(`${target}-${id}`) ? bits | mask : bits, 0)
        ).join('');
        this.parentComponent.setAttribute('permissions', encoded);
    }

    /** Whether `permissions` allow a type switch, which rewrites every transition's rules. */
    get typeSwitchPermitted() {
        return this.permissions.edge.change;
    }

    /** Whether `permissions` allow completing a DFA with a sink, which adds a state and transitions. */
    get sinkPermitted() {
        const { node, edge } = this.permissions;
        return node.add && edge.add;
    }

    get sinkDisabledReason() {
        const { automaton, mode, sinkStateEnabled, msg } = this.parentComponent;
        if (!(automaton instanceof DFA)) return msg('Sink completion is only available for DFAs.');
        if (!sinkStateEnabled) return msg('Sink state completion is turned off.');
        if (!this.sinkPermitted) return msg('Adding states and transitions is not permitted.');
        if (mode !== 'edit') return msg('Switch to Edit mode to complete the DFA.');
        switch (sinkStateStatus(automaton)) {
            case 'empty': return msg('Add a state before completing the DFA.');
            case 'no-alphabet': return msg('Define an alphabet before completing the DFA.');
            case 'complete': return msg('The DFA already has a transition for every symbol at each state.');
            case 'incomplete': return undefined;
        }
    }
}

function editingButtons(widget: AutomatonComponent) {
    const { msg } = widget;
    const changeType = (type: AutomatonType, label: string) => {
        const { automaton, allowedTypes, mode } = widget;
        const hidden = type === automaton.type || !allowedTypes.includes(type);
        const reason = mode !== 'edit' ? msg('Switch to Edit mode to change the automaton type.')
            : !widget.settings.typeSwitchPermitted ? msg('Changing transitions is not permitted.') : undefined;
        const disabled = reason !== undefined;
        const losesStackOperations = !hidden && !disabled && automaton.type === 'pda' && type !== 'pda' &&
            automaton.transitions.get().some(edge => edge.stackOperations?.some(op => op.operation !== 'none' || op.condition));
        return {
            type: 'button' as const, label, buttonGroup: 'automaton-type', hidden, disabled: reason ?? false,
            confirm: losesStackOperations ? { _: msg('Switching away from PDA removes its stack operations. Continue?') } : undefined,
        };
    };

    return {
        completeDfaWithSink: {
            type: 'button' as const, label: msg('Complete DFA with sink'), disabled: widget.settings.sinkDisabledReason ?? false,
        },
        switchToDfa: changeType('dfa', msg('Switch to DFA')),
        switchToNfa: changeType('nfa', msg('Switch to NFA')),
        switchToPda: changeType('pda', msg('Switch to PDA')),
    };
}

export function options(widget: AutomatonComponent) {
    const targetLabels = {
        node: widget.msg('Nodes'),
        edge: widget.msg('Transitions'),
        stack: widget.msg('Stack'),
    };
    const actionLabels = {
        add: widget.msg('Add'),
        delete: widget.msg('Delete'),
        change: widget.msg('Change'),
    };

    return {
        editing: {
            label: widget.msg('Editing'),
            open: true,
            controls: {
                selectedPermissions: {
                    type: 'tree', attribute: false,
                    label: widget.msg('Permissions'),
                    options: permissionTargets.map(target => ({
                        label: targetLabels[target],
                        children: permissionActions.map(({ id }) => ({
                            value: `${target}-${id}`, label: actionLabels[id],
                        })),
                    })),
                },
                allowedTypeOptions: {
                    type: 'select', multiple: true, attribute: false,
                    label: widget.msg('Automaton Types'),
                    options: [
                        { value: 'nfa', label: widget.msg('NFA') },
                        { value: 'dfa', label: widget.msg('DFA') },
                        { value: 'pda', label: widget.msg('PDA') },
                    ],
                },
                sinkStateEnabled: {
                    type: 'switch', attribute: false,
                    label: widget.msg('Enable sink state'),
                },
                ...editingButtons(widget),
            },
        },
        view: {
            label: widget.msg('View'),
            open: true,
            controls: {
                allowedModeOptions: {
                    type: 'select', multiple: true, attribute: false,
                    label: widget.msg('Allowed modes'),
                    options: [
                        { value: 'edit', label: widget.msg('Edit') },
                        { value: 'simulate', label: widget.msg('Simulate') },
                    ],
                },
                helpEnabled: {
                    type: 'switch', attribute: false,
                    label: widget.msg('Show Help'),
                },
                formalDefinitionEnabled: {
                    type: 'switch', attribute: false,
                    label: widget.msg('Show Formal Definition'),
                },
                transitionsTableEnabled: {
                    type: 'switch', attribute: false,
                    label: widget.msg('Show Transitions Table'),
                },
            },
        },
        automation: {
            label: widget.msg('Automation'),
            open: true,
            controls: {
                testLanguage: { type: 'text', label: widget.msg('Test Language') },
                testWordsInput: { type: 'text', attribute: false, label: widget.msg('Test Words') },
                forcedAlphabetInput: { type: 'text', attribute: false, label: widget.msg('Predefined Alphabet') },
            },
        },
    } satisfies Options;
}
