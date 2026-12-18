/// <reference types="mocha" />
import { widgetControls } from "@webwriter/widget/widget-options";
import "mocha/mocha.js";
import { getMochaConfig } from "@webwriter/build/test";
import { assert } from "chai";
import "../src/widgets/webwriter-automaton";
import { AutomatonComponent } from "../src/widgets/webwriter-automaton";
import type { StackExtension } from "../src/components/automata/stack-extension";
import type { ManualAutoSimulator } from "../src/components/automata/manual-auto";
import type SlButton from "@shoelace-style/shoelace/dist/components/button/button.component.js";
import type SlTooltip from "@shoelace-style/shoelace/dist/components/tooltip/tooltip.component.js";
import { machineBlockSelector, type MachineData } from "../src/model/machine-data";
import { sourceLocale, targetLocales } from "../localization/generated/locale-codes";

mocha.setup(getMochaConfig());

type Localize = { getLocale(): string; setLocale(tag: string): Promise<void>; msg(text: string): string };
type Rule = MachineData["transitions"][number]["rules"][number];

const state = (id: number, x: number, y: number, flags: { initial?: boolean; final?: boolean } = {}) =>
	({ id, label: `q${id}`, x, y, ...flags });
const edge = (id: number, from: number, to: number, ...rules: (string | Rule)[]) =>
	({ id, from, to, rules: rules.map(rule => typeof rule === "string" ? { read: rule } : rule) });
const machineText = (widget: AutomatonComponent) => widget.querySelector(machineBlockSelector)?.textContent ?? "";
const machineData = (widget: AutomatonComponent): MachineData => {
	const text = machineText(widget);
	return text ? JSON.parse(text) : { format: "webwriter-automaton", version: 1, type: "dfa", states: [], transitions: [] };
};
const setMachine = (widget: AutomatonComponent, patch: Partial<MachineData>) =>
	widget.setData("application/json", JSON.stringify({ ...machineData(widget), ...patch }), { slot: "data" });

async function waitForLocale(widget: AutomatonComponent, expected: string) {
	const { localize } = widget as unknown as { localize: Localize };
	for (let frame = 0; frame < 60 && localize.getLocale() !== expected; frame++) {
		await new Promise(resolve => requestAnimationFrame(resolve));
	}
	assert.equal(localize.getLocale(), expected);
	await widget.updateComplete;
}

const nextFrames = async (count = 3) => {
	for (let frame = 0; frame < count; frame++) await new Promise(resolve => requestAnimationFrame(resolve));
};
const choose = async (widget: AutomatonComponent, ...keys: string[]) => {
	widget.graph!.selection = new Set(keys);
	widget.requestUpdate();
	await widget.updateComplete;
};
const centreOf = (element: Element) => {
	const { left, top, width, height } = element.getBoundingClientRect();
	return { x: left + width / 2, y: top + height / 2 };
};
const pointerEvent = (target: Element, type: string, at: { x: number; y: number }) => target.dispatchEvent(new PointerEvent(type, {
	bubbles: true, composed: true, cancelable: true, pointerId: 9, isPrimary: true, button: 0, clientX: at.x, clientY: at.y,
}));
/** A pointer drag from one element to another, as a reader makes it. */
async function sweep(from: Element, to: { x: number; y: number }) {
	const start = centreOf(from);
	pointerEvent(from, "pointerdown", start);
	pointerEvent(from, "pointermove", { x: start.x + 6, y: start.y + 6 });
	await nextFrames(2);
	pointerEvent(from, "pointermove", to);
	await nextFrames(2);
	pointerEvent(from, "pointerup", to);
	await nextFrames(3);
}
const stateOf = (widget: AutomatonComponent, id: number) => widget.shadowRoot!.querySelector<HTMLElement>(`ww-node[data-ww-key="n${id}"]`)!;
const connectionPoints = (widget: AutomatonComponent) => [...widget.shadowRoot!.querySelectorAll<HTMLElement>(".state__port")];

describe("Simulation Tests", () => {
	let automaton: AutomatonComponent | null;

	const createConfiguredDFA = async () => {
		const element = document.createElement("webwriter-automaton") as AutomatonComponent;
		document.body.appendChild(element);

		// Configure the DFA
		setMachine(element, { type: "dfa" });
		setMachine(element, { states: [
			state(0, -300, 0, { initial: true }),
			state(1, -100, 0),
			state(2, -300, 200, { final: true }),
			state(3, -100, 200, { final: true }),
		] });
		setMachine(element, { transitions: [
			edge(0, 0, 1, "a"),
			edge(1, 1, 3, "a"),
			edge(2, 3, 2, "a"),
			edge(3, 1, 2, "b"),
			edge(4, 2, 0, "a", "b"),
			{ ...edge(5, 3, 3, "b"), loopAngle: 135 },
			{ ...edge(6, 0, 0, "b"), loopAngle: 0 },
		] });

		await element.updateComplete;
		return element;
	};

	const createConfiguredNFA = async () => {
		const element = document.createElement("webwriter-automaton") as AutomatonComponent;
		document.body.appendChild(element);

		// Configure the NFA
		setMachine(element, { type: "nfa" });
		setMachine(element, { states: [
			state(0, 0, 0, { initial: true }),
			state(1, 170, 0, { final: true }),
			state(2, 0, -170),
			state(3, 170, -170),
			state(4, 0, 170),
			state(5, 170, 170),
		] });
		setMachine(element, { transitions: [
			edge(0, 0, 1, ""),
			edge(1, 1, 1, "b"),
			edge(2, 0, 2, "a"),
			edge(3, 2, 3, "a"),
			edge(4, 3, 0, "b"),
			edge(5, 1, 4, "a"),
			edge(6, 4, 5, "b"),
			edge(7, 5, 1, "a"),
		] });

		await element.updateComplete;
		return element;
	};

	const createConfiguredPDA = async () => {
		const element = document.createElement("webwriter-automaton") as AutomatonComponent;
		document.body.appendChild(element);

		// Configure the PDA
		setMachine(element, { type: "pda" });
		setMachine(element, { states: [
			state(0, 0, 0, { initial: true }),
			state(1, 200, 0),
			state(2, 200, 200),
			state(3, 0, 200, { final: true }),
		] });
		setMachine(element, { transitions: [
			edge(0, 0, 1, { read: "", stack: { op: "push", symbol: "$" } }),
			edge(1, 1, 1, { read: "0", stack: { op: "push", symbol: "0" } }, { read: "1", stack: { op: "push", symbol: "1" } }),
			edge(2, 1, 2, { read: "", stack: { op: "none" } }),
			{ ...edge(3, 2, 2, { read: "0", stack: { op: "pop", symbol: "0" } }, { read: "1", stack: { op: "pop", symbol: "1" } }), loopAngle: 135 },
			edge(4, 2, 3, { read: "", stack: { op: "pop", symbol: "$" } }),
		] });

		await element.updateComplete;
		return element;
	};

	// Clean up after each test
	afterEach(() => {
		// Remove all automaton elements
		document
			.querySelectorAll("webwriter-automaton")
			.forEach((el) => el.remove());
	});

	const menuChoice = async (widget: AutomatonComponent, label: string, choice: string) => {
		await widget.updateComplete;
		const menu = widget.shadowRoot!.querySelector("#topMenu") as HTMLElement & { updateComplete: Promise<unknown> };
		await menu.updateComplete;
		const root = menu.shadowRoot!;
		if (!root.querySelector(`sl-button[title="${label}"]`)) {
			root.querySelector<HTMLElement>(".topmenu--hamburger > sl-button")!.click();
			await menu.updateComplete;
		}
		const anchor = root.querySelector<HTMLElement>(`sl-button[title="${label}"]`)!;
		anchor.click();
		await menu.updateComplete;
		const popup = anchor.closest("sl-popup")!;
		assert.isTrue(popup.hasAttribute("active"));
		const button = [...popup.querySelectorAll<HTMLElement>(".topmenu__choices sl-button")]
			.find(option => option.textContent?.trim() === choice)!;
		button.click();
		await widget.updateComplete;
		await menu.updateComplete;
	};

	describe("Automaton tools", () => {
		it("switches types with an empty graph and preserves live edits and edge geometry", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			widget.style.width = "600px";
			document.body.append(widget);
			await menuChoice(widget, "Automaton Type", "NFA");
			assert.equal(widget.automaton.type, "nfa");
			assert.isEmpty(widget.nodes);
			await menuChoice(widget, "Automaton Type", "PDA");
			assert.equal(widget.automaton.type, "pda");
			assert.exists(widget.shadowRoot!.querySelector("stack-extension"));
			setMachine(widget, { states: [state(0, 0, 0, { initial: true }), state(1, 150, 0, { final: true })] });
			setMachine(widget, { transitions: [
				{ ...edge(0, 0, 1, { read: "a", stack: { op: "push", symbol: "X" } }), bend: 0.2 },
				{ ...edge(1, 1, 1, { read: "b", stack: { op: "none" } }), loopAngle: 135 },
			] });
			await widget.updateComplete;
			widget.automaton.updateNode(1, { label: "accept" });
			await menuChoice(widget, "Automaton Type", "DFA");
			assert.equal(widget.automaton.type, "dfa");
			assert.isNull(widget.shadowRoot!.querySelector("stack-extension"));
			assert.equal(widget.automaton.getNode(1)?.label, "accept");
			assert.isTrue(widget.automaton.getNode(1)?.final);
			assert.equal(widget.automaton.getInitialNode().id, 0);
			assert.deepEqual(machineData(widget).transitions, [
				{ ...edge(0, 0, 1, "a"), bend: 0.2 },
				{ ...edge(1, 1, 1, "b"), loopAngle: 135 },
			]);
			await menuChoice(widget, "Automaton Type", "PDA");
			assert.equal(widget.automaton.getTransition(0)?.stackOperations?.[0].operation, "none");
			assert.deepEqual(machineData(widget).transitions, [
				{ ...edge(0, 0, 1, { read: "a", stack: { op: "none" } }), bend: 0.2 },
				{ ...edge(1, 1, 1, { read: "b", stack: { op: "none" } }), loopAngle: 135 },
			]);
		});

		it("completes missing DFA transitions and reuses the sink as the alphabet grows", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			widget.style.width = "300px";
			widget.style.height = "300px";
			document.body.append(widget);
			await widget.updateComplete;
			await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			const root = widget.shadowRoot!;
			const toolbar = root.querySelector("#toolMenu")!.shadowRoot!;
			const sinkButton = () => toolbar.querySelector<SlButton>(".toolmenu__sink");
			const addSink = async () => {
				const button = sinkButton()!;
				await button.updateComplete;
				button.click();
				await widget.updateComplete;
			};
			const sinkRect = sinkButton()!.getBoundingClientRect();
			const plusRect = toolbar.querySelector(".toolmenu__node")!.getBoundingClientRect();
			assert.isBelow(sinkRect.height, plusRect.height);
			assert.isBelow(sinkRect.bottom, plusRect.top);
			assert.closeTo(sinkRect.x + sinkRect.width / 2, plusRect.x + plusRect.width / 2, 1);
			assert.isNull(sinkButton()!.querySelector("sl-icon[name=plus]"));
			await addSink();
			assert.isEmpty(widget.nodes, "An empty graph cannot gain a sink");
			setMachine(widget, { states: [state(0, 0, 0, { initial: true, final: true })] });
			await addSink();
			assert.isEmpty(widget.automaton.getTransitionsFromNode(widget.automaton.getInitialNode()),
				"An empty alphabet cannot produce an empty-symbol transition");
			setMachine(widget, { requiredAlphabet: ["a", "b"] });
			widget.sinkStateEnabled = false;
			await widget.updateComplete;
			assert.isNull(sinkButton());
			assert.equal(typeof widget.options.editing.controls.completeDfaWithSink.disabled, "string");
			widget.sinkStateEnabled = true;
			await widget.updateComplete;
			await addSink();
			const { automaton } = widget;
			const sink = automaton.getNode(1)!;
			assert.isFalse(sink.final);
			assert.isFalse(sink.initial);
			assert.deepEqual(automaton.getTransitionsFromNode(sink).map(edge => [edge.to, edge.symbols]), [[1, ["a", "b"]]]);
			assert.isEmpty(automaton.checkAutomaton());
			await addSink();
			assert.lengthOf(automaton.nodes.get().filter(node => node.id >= 0), 2);
			setMachine(widget, { requiredAlphabet: ["a", "b", "c"] });
			await widget.updateComplete;
			await addSink();
			assert.lengthOf(automaton.nodes.get().filter(node => node.id >= 0), 2);
			assert.deepEqual(automaton.getTransitionsFromNode(sink).map(edge => [edge.to, edge.symbols]), [[1, ["a", "b", "c"]]]);
			assert.isEmpty(automaton.checkAutomaton());
		});
	});

	describe("Component Initialization", () => {
		it("should initialize the automaton component", async () => {
			const automaton = await createConfiguredDFA();
			assert.isNotNull(automaton, "Automaton component should exist");
			assert.equal(
				machineData(automaton).type,
				"dfa",
				"Should be configured as DFA"
			);
		});

		it("releases the graph on removal and restores it from authored data on reconnect", async () => {
			const widget = await createConfiguredDFA();
			const root = widget.shadowRoot!;
			const previous = widget.graph!;
			assert.exists(root.querySelector("ww-scene"));

			widget.remove();
			assert.isUndefined(widget.graph);
			assert.isTrue(previous.signal.aborted);
			assert.isTrue(widget.dispatchEvent(new KeyboardEvent("keydown", {
				key: "m", ctrlKey: true, cancelable: true,
			})), "A detached widget no longer intercepts graph shortcuts");

			const machine = machineData(widget);
			machine.states[0].x = -250;
			setMachine(widget, machine);
			document.body.append(widget);
			await widget.updateComplete;

			assert.notEqual(widget.graph, previous);
			assert.exists(root.querySelector("ww-scene"));
			assert.deepEqual(machineData(widget), machine);
			assert.equal(widget.automaton.getNode(0)?.x, -250);

			await choose(widget, "n0");
			root.querySelector("ww-scene")!.dispatchEvent(new CustomEvent("ww-move", {
				bubbles: true, composed: true, cancelable: true,
				detail: { items: [{ key: "n0", x: -250 - 25 + 10, y: -25 }], dx: 10, dy: 0 },
			}));
			assert.equal(machineData(widget).states[0].x, -240);
		});

		it("dismisses a pending manual simulation choice when the widget is removed", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			setMachine(widget, {
				type: "nfa",
				states: [state(0, 0, 0, { initial: true }), state(1, 170, 0, { final: true })],
				transitions: [edge(0, 0, 1, "", "a")],
			});
			widget.mode = "simulate";
			document.body.append(widget);
			await widget.updateComplete;

			const graph = widget.graph!;
			const simulator = widget.automaton.simulator as ManualAutoSimulator;
			simulator.word = "a";
			simulator.setManualMode(true);
			simulator.initStepByStep(graph, () => {});
			graph.dispatchEvent(new CustomEvent("edge-select", { detail: 0 }));
			assert.exists(widget.shadowRoot!.querySelector("dialog[open]"));

			widget.remove();
			document.body.append(widget);
			await widget.updateComplete;
			assert.isNull(widget.shadowRoot!.querySelector("dialog"));
		});

		it("creates a machine block on the first edit and preserves unrelated light DOM", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			widget.setAttribute("nodes", "#7(0|0)");
			widget.setAttribute("type", "pda");
			const unrelated = document.createElement("script");
			unrelated.type = "application/json";
			unrelated.textContent = '{"notes":"keep"}';
			widget.append(unrelated);
			document.body.append(widget);
			await widget.updateComplete;
			assert.equal(widget.automaton.type, "dfa");
			assert.isEmpty(widget.nodes);
			assert.isNull(widget.querySelector(machineBlockSelector));

			await nextFrames(4);
			widget.graph!.insertNodeFromButton();
			const block = widget.querySelector<HTMLScriptElement>(machineBlockSelector)!;
			assert.deepEqual(machineData(widget).states.map(node => [node.id, node.initial]), [[0, true]]);
			const label = "</script><b>q0</b>";
			widget.automaton.updateNode(0, { label });
			widget.commitGraphEdit();
			assert.strictEqual(widget.querySelector(machineBlockSelector), block);
			assert.equal(unrelated.textContent, '{"notes":"keep"}');
			assert.notInclude(block.textContent, "</script>");

			const container = document.createElement("div");
			container.innerHTML = widget.outerHTML;
			const reopened = container.firstElementChild as AutomatonComponent;
			document.body.append(reopened);
			await reopened.updateComplete;
			assert.equal(reopened.automaton.getNode(0)?.label, label);
			assert.lengthOf(reopened.querySelectorAll("script"), 2);
			assert.isNull(reopened.querySelector("b"));
			reopened.remove();
		});

		it("accepts direct snapshot updates and protects an invalid block from edits", async () => {
			const widget = await createConfiguredDFA();
			const block = widget.querySelector<HTMLScriptElement>(machineBlockSelector)!;
			const original = block.textContent!;
			const next = { ...machineData(widget), states: [state(5, 10, 15, { initial: true })], transitions: [] };
			block.textContent = JSON.stringify(next);
			// A graph edit cannot overwrite a new snapshot before the observer delivers it.
			widget.automaton.updateNode(0, { label: "outdated edit" });
			widget.commitGraphEdit();
			await widget.updateComplete;
			assert.deepEqual(machineData(widget), next);
			assert.isNull(widget.automaton.getNode(0));
			assert.equal(widget.automaton.getNode(5)?.x, 10);

			block.textContent = "invalid";
			widget.requestUpdate();
			await widget.updateComplete;
			assert.include(widget.shadowRoot!.querySelector(".warning-panel")?.textContent, "data block is invalid");
			widget.forcedAlphabetInput = "a";
			await widget.switchToPda();
			assert.equal(block.textContent, "invalid");
			block.textContent = original;
			widget.requestUpdate();
			await widget.updateComplete;
			assert.isNull(widget.automaton.getNode(5));
			assert.exists(widget.automaton.getNode(0));
		});
	});

	describe("Printing", () => {
		it("prints the authored diagram and starting stack independently of the canvas viewport", async () => {
			const widget = await createConfiguredPDA();
			widget.style.width = "300px";
			setMachine(widget, { startingStack: ["Z"] });
			await widget.updateComplete;
			await choose(widget, "n1");
			const figure = widget.shadowRoot!.querySelector<HTMLElement>(".print-machine")!;
			const saved = machineText(widget);
			assert.equal(getComputedStyle(figure).display, "none");

			const diagram = figure.querySelector("svg")!;
			assert.equal(diagram.querySelectorAll("circle").length, widget.automaton.nodes.length + widget.automaton.nodes.get().filter(node => node.final).length);
			assert.equal(diagram.querySelectorAll("polyline[marker-end]").length, widget.automaton.transitions.length + 1, "An arrowhead for each transition and the initial arrow");
			const fitted = diagram.outerHTML;

			widget.viewport.zoomTo(2);
			(widget.automaton.extension as StackExtension).setStack(["runtime"]);
			await widget.updateComplete;
			assert.equal(figure.querySelector("svg")!.outerHTML, fitted);
			assert.include(figure.querySelector("figcaption")!.textContent, "[Z]");
			assert.notInclude(figure.textContent, "runtime");
			assert.equal(machineText(widget), saved);
			assert.equal(widget.viewport.scale, 2);
			assert.deepEqual([...widget.graph!.selection], ["n1"]);

			widget.remove();
			assert.isUndefined(widget.graph);
		});
	});

	describe("Widget options", () => {
		it("uses defaults for omitted settings and restores them when overrides are cleared", async () => {
			const widget = await createConfiguredDFA();
			const overrides = {
				mode: "simulate",
				testlanguage: "a+",
				testwords: '["a"]',
				permissions: "000",
				showhelp: "false",
				showformaldefinition: "false",
				showtransitionstable: "false",
				allowedtypes: "",
				allowedmodes: "simulate",
				allowedtransformations: "",
			};
			const assertDefaults = () => {
				for (const name of Object.keys(overrides)) assert.isFalse(widget.hasAttribute(name), name);
				assert.equal(widget.mode, "edit");
				assert.equal(widget.testLanguage, "");
				assert.deepEqual(widget.testWords, []);
				assert.lengthOf(widget.selectedPermissions, 9);
				assert.isTrue(widget.helpEnabled);
				assert.isTrue(widget.automaton.showErrors);
				assert.isTrue(widget.formalDefinitionEnabled);
				assert.isTrue(widget.transitionsTableEnabled);
				assert.deepEqual(widget.allowedTypeOptions, ["dfa", "nfa", "pda"]);
				assert.deepEqual(widget.allowedModeOptions, ["edit", "simulate"]);
				assert.isTrue(widget.sinkStateEnabled);
			};
			assertDefaults();
			for (const [name, value] of Object.entries(overrides)) widget.setAttribute(name, value);
			await widget.updateComplete;
			assert.isEmpty(widget.allowedTypeOptions, "An explicit empty list is preserved");
			assert.isFalse(widget.sinkStateEnabled);
			assert.isFalse(widget.automaton.showErrors);
			assert.isEmpty(widget.selectedPermissions);

			let refreshes = 0;
			widget.addEventListener("optionschange", () => { refreshes++; });
			for (const name of Object.keys(overrides)) widget.removeAttribute(name);
			await widget.updateComplete;
			assertDefaults();
			assert.isAbove(refreshes, 0);
		});

		it("treats null option values as resets while preserving explicit overrides", async () => {
			const widget = await createConfiguredDFA();
			widget.selectedPermissions = [];
			widget.allowedTypeOptions = [];
			widget.allowedModeOptions = ["edit"];
			widget.sinkStateEnabled = false;
			widget.helpEnabled = false;
			widget.formalDefinitionEnabled = false;
			widget.transitionsTableEnabled = false;
			widget.testWordsInput = "a";
			assert.equal(widget.getAttribute("permissions"), "000");
			assert.equal(widget.getAttribute("allowedtypes"), "");
			assert.equal(widget.getAttribute("showhelp"), "false");

			widget.selectedPermissions = null;
			widget.allowedTypeOptions = null;
			widget.allowedModeOptions = null;
			widget.sinkStateEnabled = null;
			widget.helpEnabled = null;
			widget.formalDefinitionEnabled = null;
			widget.transitionsTableEnabled = null;
			widget.testWordsInput = null;
			await widget.updateComplete;
			assert.lengthOf(widget.selectedPermissions, 9);
			assert.deepEqual(widget.allowedTypeOptions, ["dfa", "nfa", "pda"]);
			assert.deepEqual(widget.allowedModeOptions, ["edit", "simulate"]);
			assert.isTrue(widget.sinkStateEnabled);
			assert.isTrue(widget.helpEnabled);
			assert.isTrue(widget.formalDefinitionEnabled);
			assert.isTrue(widget.transitionsTableEnabled);
			assert.equal(widget.testWordsInput, "");
		});

		it("reads existing settings and keeps controls outside the widget in both modes", async () => {
			const widget = await createConfiguredDFA();
			widget.setAttribute("permissions", "251");
			widget.setAttribute("allowedtypes", "dfa nfa");
			widget.setAttribute("allowedmodes", "edit simulate");
			widget.setAttribute("allowedtransformations", "sink");
			widget.setAttribute("showhelp", "false");
			widget.setAttribute("testwords", '["a","ab"]');
			setMachine(widget, { requiredAlphabet: ["a", "b"] });
			widget.setAttribute("verbose", "");
			await widget.updateComplete;

			assert.deepEqual(widget.selectedPermissions, ["node-delete", "edge-add", "edge-change", "stack-change"]);
			assert.deepEqual(widget.allowedTypeOptions, ["dfa", "nfa"]);
			assert.deepEqual(widget.allowedModeOptions, ["edit", "simulate"]);
			assert.isTrue(widget.sinkStateEnabled);
			assert.equal(widget.options.editing.controls.sinkStateEnabled.type, "switch");
			assert.isFalse(widget.helpEnabled);
			assert.equal(widget.testWordsInput, "a,ab");
			assert.equal(widget.forcedAlphabetInput, "a,b");
			assert.containsAllKeys(widgetControls(widget).fields, [
				"selectedPermissions", "allowedTypeOptions", "sinkStateEnabled",
				"allowedModeOptions", "helpEnabled", "formalDefinitionEnabled", "transitionsTableEnabled",
				"testLanguage", "testWordsInput", "forcedAlphabetInput",
			]);
			assert.notProperty(widgetControls(widget).fields, "verbose");
			assert.isTrue(widget.verbose);
			widget.removeAttribute("verbose");

			for (const editable of ["true", "false"]) {
				widget.setAttribute("contenteditable", editable);
				await widget.updateComplete;
				assert.isNotNull(widget.shadowRoot!.querySelector("#graphCanvas"));
				assert.isNull(widget.shadowRoot!.querySelector('[part~="options"]'));
			}
		});

		it("persists machine and display options in their respective stores", async () => {
			const widget = await createConfiguredPDA();
			await widget.updateComplete;
			widget.selectedPermissions = ["node-add", "edge-delete", "stack-change"];
			widget.allowedTypeOptions = ["pda", "dfa"];
			widget.allowedModeOptions = ["simulate"];
			widget.sinkStateEnabled = false;
			widget.helpEnabled = false;
			widget.formalDefinitionEnabled = false;
			widget.transitionsTableEnabled = false;
			widget.setAttribute("testlanguage", "a+");
			widget.testWordsInput = "a,aa";
			widget.forcedAlphabetInput = "a,b,a,invalid";
			await widget.updateComplete;

			assert.equal(widget.getAttribute("permissions"), "421");
			assert.equal(widget.getAttribute("allowedtypes"), "pda dfa");
			assert.equal(widget.getAttribute("allowedmodes"), "simulate");
			assert.equal(widget.mode, "simulate");
			assert.equal(widget.getAttribute("allowedtransformations"), "");
			assert.isFalse(widget.sinkStateEnabled);
			assert.equal(widget.getAttribute("showhelp"), "false");
			assert.isFalse(widget.automaton.showErrors);
			assert.equal(widget.getAttribute("showformaldefinition"), "false");
			assert.equal(widget.getAttribute("showtransitionstable"), "false");
			assert.equal(widget.testLanguage, "a+");
			assert.equal(widget.getAttribute("testwords"), '["a","aa"]');
			assert.deepEqual(machineData(widget).requiredAlphabet, ["a", "b"]);
			widget.removeAttribute("testlanguage");
			assert.equal(widget.testLanguage, "");

			widget.setAttribute("permissions", "004");
			await widget.updateComplete;
			assert.deepEqual(widget.selectedPermissions, ["stack-add"]);
			assert.isFalse(widget.settings.permissions.node.add);
		});

		it("refreshes drawer actions and reflects sink completion before the action finishes", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			document.body.append(widget);
			await widget.updateComplete;
			assert.equal(typeof widget.options.editing.controls.completeDfaWithSink.disabled, "string");
			assert.include(widget.options.editing.controls.completeDfaWithSink.disabled, "Add a state");
			setMachine(widget, { states: [state(0, 0, 0, { initial: true })] });
			await widget.updateComplete;
			assert.include(widget.options.editing.controls.completeDfaWithSink.disabled, "Define an alphabet");
			let refreshes = 0;
			widget.addEventListener("optionschange", () => { refreshes++; });
			setMachine(widget, { requiredAlphabet: ["a"] });
			await widget.updateComplete;
			assert.isAbove(refreshes, 0);
			assert.isFalse(widget.options.editing.controls.completeDfaWithSink.disabled);
			await widget.completeDfaWithSink();
			assert.equal(machineData(widget).states[1].label, "sink");
			assert.deepEqual(machineData(widget).transitions, [edge(0, 1, 1, "a"), edge(1, 0, 1, "a")]);
			assert.equal(typeof widget.options.editing.controls.completeDfaWithSink.disabled, "string");
			assert.include(widget.options.editing.controls.completeDfaWithSink.disabled, "already has a transition");
		});

		it("declares confirmation only for allowed type switches that discard PDA stack operations", async () => {
			const widget = await createConfiguredPDA();
			await widget.updateComplete;
			const switches = [widget.options.editing.controls.switchToDfa, widget.options.editing.controls.switchToNfa, widget.options.editing.controls.switchToPda];
			assert.deepEqual(switches.map(action => action.buttonGroup), Array(3).fill("automaton-type"));
			assert.notProperty(widget.options.editing.controls.completeDfaWithSink, "buttonGroup");
			assert.exists(widget.options.editing.controls.switchToDfa.confirm);
			assert.exists(widget.options.editing.controls.switchToNfa.confirm);
			assert.isTrue(widget.options.editing.controls.switchToPda.hidden);
			widget.allowedTypes = ["pda", "nfa"];
			await widget.updateComplete;
			assert.isTrue(widget.options.editing.controls.switchToDfa.hidden);
			await widget.switchToDfa();
			assert.equal(widget.type, "pda");
			setMachine(widget, { transitions: [edge(0, 0, 1, { read: "a", stack: { op: "none", ifTop: "X" } })] });
			await widget.updateComplete;
			assert.exists(widget.options.editing.controls.switchToNfa.confirm, "A stack condition affects even a no-op transition");
			setMachine(widget, { transitions: [edge(0, 0, 1, { read: "a", stack: { op: "none" } })] });
			await widget.updateComplete;
			assert.isUndefined(widget.options.editing.controls.switchToNfa.confirm);
			await widget.switchToNfa();
			assert.equal(machineData(widget).type, "nfa");
			assert.deepEqual(machineData(widget).transitions, [edge(0, 0, 1, "a")]);
		});

		it("keeps type switches and sink completion behind permissions", async () => {
			const widget = await createConfiguredDFA();
			setMachine(widget, { requiredAlphabet: ["a", "b", "c"] });
			widget.setAttribute("permissions", "000");
			await widget.updateComplete;
			const before = machineText(widget);
			const topMenu = widget.shadowRoot!.querySelector("#topMenu") as HTMLElement & { updateComplete: Promise<unknown> };
			await topMenu.updateComplete;
			const typeButton = topMenu.shadowRoot!.querySelector<SlButton>('[title="Automaton Type"]')!;
			assert.isTrue(typeButton.disabled, "Read-only learners cannot open the type menu");
			assert.equal(typeof widget.options.editing.controls.switchToNfa.disabled, "string");
			await widget.switchToNfa();
			assert.equal(machineText(widget), before);

			const toolMenu = widget.shadowRoot!.querySelector("#toolMenu") as HTMLElement & { updateComplete: Promise<unknown> };
			await toolMenu.updateComplete;
			assert.isNull(toolMenu.shadowRoot!.querySelector(".toolmenu__sink"), "The sink would add a state");
			assert.equal(typeof widget.options.editing.controls.completeDfaWithSink.disabled, "string");
			await widget.completeDfaWithSink();
			assert.equal(machineText(widget), before);

			widget.setAttribute("permissions", "451");
			await widget.updateComplete;
			assert.isFalse(widget.options.editing.controls.completeDfaWithSink.disabled);
			await widget.switchToNfa();
			assert.equal(machineData(widget).type, "nfa");
		});
	});

	describe("Responsive layout", () => {
		it("shows the empty hint and connection points only when insertion is available", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			document.body.append(widget);
			await widget.updateComplete;
			await widget.updateComplete;
			const root = widget.shadowRoot!;
			assert.equal(root.querySelector(".empty-canvas-hint")?.textContent, "Double click / long tap to add a node");
			widget.permissions = "377";
			await widget.updateComplete;
			assert.isNull(root.querySelector(".empty-canvas-hint"));

			widget.permissions = "777";
			setMachine(widget, { states: [state(0, 0, 0, { initial: true }), state(1, 180, 0, { final: true })] });
			await widget.updateComplete;
			await nextFrames(6);
			assert.isNull(root.querySelector(".empty-canvas-hint"));
			assert.isEmpty(connectionPoints(widget), "Nothing is selected");
			await choose(widget, "n0");
			assert.deepEqual(connectionPoints(widget).map(point => point.dataset.wwPort), ["top", "right", "bottom", "left"]);
			const transitions = () => machineData(widget).transitions;

			// A wire that is let go away from every state adds nothing.
			await sweep(connectionPoints(widget)[1], { x: 5, y: 5 });
			assert.isEmpty(transitions(), "Dragging a connection to nowhere leaves the authored graph unchanged");

			// A wire to the other state adds a transition with the first symbol.
			await sweep(connectionPoints(widget)[1], centreOf(stateOf(widget, 1)));
			assert.deepEqual(transitions(), [edge(0, 0, 1, "a")]);
			assert.deepEqual([...widget.graph!.selection], ["n1"], "The destination is selected");

			// A wire to the source state is a loop; it has no bend of its own.
			await sweep(connectionPoints(widget)[1], centreOf(stateOf(widget, 1)));
			assert.deepEqual(transitions(), [edge(0, 0, 1, "a"), edge(1, 1, 1, "a")]);
			await choose(widget, "n0");
			await sweep(connectionPoints(widget)[1], centreOf(stateOf(widget, 0)));
			assert.deepEqual(transitions().find(transition => transition.id === 2), edge(2, 0, 0, "a"));

			setMachine(widget, { transitions: [{ ...edge(0, 0, 0, "b"), loopAngle: 180 }] });
			await widget.updateComplete;
			await choose(widget, "n0");
			await sweep(connectionPoints(widget)[1], centreOf(stateOf(widget, 0)));
			assert.deepEqual(transitions(), [{ ...edge(0, 0, 0, "b", "a"), loopAngle: 180 }], "Extending a loop preserves its placement");

			// The reverse of an existing arrow bends both.
			setMachine(widget, { transitions: [edge(0, 1, 0, "b")] });
			await widget.updateComplete;
			await choose(widget, "n0");
			await sweep(connectionPoints(widget)[1], centreOf(stateOf(widget, 1)));
			assert.deepEqual(transitions(), [{ ...edge(0, 1, 0, "b"), bend: 0.2 }, { ...edge(1, 0, 1, "a"), bend: 0.2 }]);

			widget.permissions = "757";
			await choose(widget, "e0");
			widget.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace" }));
			assert.exists(widget.automaton.getTransition(0), "Delete permissions still apply");
			widget.permissions = "777";
			await widget.updateComplete;
			await choose(widget, "e0");
			widget.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace" }));
			assert.isNull(widget.automaton.getTransition(0));
			await choose(widget, "e1");
			widget.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete" }));
			assert.isNull(widget.automaton.getTransition(1));
			assert.exists(widget.automaton.getNode(0));
			assert.exists(widget.automaton.getNode(1));

			await choose(widget, "n0");
			widget.permissions = "737";
			await widget.updateComplete;
			assert.isEmpty(connectionPoints(widget));
			widget.permissions = "777";
			await widget.updateComplete;
			assert.lengthOf(connectionPoints(widget), 4);
			widget.mode = "simulate";
			await widget.updateComplete;
			assert.isEmpty(connectionPoints(widget));
		});

		it("adds and selects a node at the center of the visible canvas from the plus button", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			document.body.append(widget);
			await widget.updateComplete;
			await widget.updateComplete;
			await nextFrames(4);
			const root = widget.shadowRoot!;
			const canvas = root.querySelector<HTMLElement>("#graphCanvas")!;
			const plus = root.querySelector("#toolMenu")!.shadowRoot!.querySelector<HTMLElement>(".toolmenu__node")!;
			widget.viewport.zoomTo(1.7);
			widget.viewport.panBy(130, -85);
			await nextFrames(3);
			const box = canvas.getBoundingClientRect();
			const center = widget.viewport.toWorld(box.left + box.width / 2, box.top + box.height / 2);
			plus.click();
			await widget.updateComplete;
			const [selected] = [...widget.graph!.selection];
			const node = widget.automaton.getNode(Number(selected.slice(1)));
			assert.exists(node);
			assert.isTrue(node!.initial, "The first added node is initial");
			assert.exists(widget.graph!.layout.initial, "The initial arrow points to the new node");
			assert.closeTo(node!.x!, center.x, 1);
			assert.closeTo(node!.y!, center.y, 1);
			const bar = root.querySelector(".editing-bar")!.getBoundingClientRect();
			const button = plus.getBoundingClientRect();
			assert.closeTo(bar.height, button.height, 1);
			assert.closeTo(bar.bottom, button.bottom, 1);
			plus.click();
			await widget.updateComplete;
			const [second] = [...widget.graph!.selection];
			assert.isFalse(widget.automaton.getNode(Number(second.slice(1)))!.initial);
			assert.equal(`n${widget.automaton.getInitialNode().id}`, selected);

			widget.permissions = "377";
			await widget.updateComplete;
			plus.click();
			assert.lengthOf(widget.automaton.nodes.getIds(), 2, "Insertion observes current permissions");
		});

		it("edits the selected node or transition in the bottom bar", async () => {
			const widget = await createConfiguredPDA();
			widget.style.width = "300px";
			widget.style.height = "300px";
			await widget.updateComplete;
			await widget.updateComplete;
			const root = widget.shadowRoot!;
			const bar = () => root.querySelector<HTMLElement>(".editing-bar");
			const select = (type: "node" | "edge", id: number) => choose(widget, `${type === "node" ? "n" : "e"}${id}`);
			const edit = (field: Element, property: "value" | "checked", value: string | boolean, event: string) => {
				Object.assign(field, { [property]: value });
				field.dispatchEvent(new Event(event, { bubbles: true, composed: true }));
			};
			assert.isNull(bar());
			await select("node", 1);
			const label = bar()!.querySelector("sl-input")!;
			const final = bar()!.querySelector("sl-checkbox[name=final]")!;
			const initial = bar()!.querySelector("sl-checkbox[name=initial]")!;
			const barBounds = bar()!.getBoundingClientRect();
			const plusBounds = root.querySelector("#toolMenu")!.shadowRoot!
				.querySelector(".toolmenu__node")!.getBoundingClientRect();
			const graphBounds = root.querySelector(".graph")!.getBoundingClientRect();
			assert.closeTo(barBounds.right, graphBounds.right - 10, 1);
			assert.closeTo(barBounds.bottom, plusBounds.bottom, 1);
			assert.isAbove(barBounds.left, plusBounds.right);
			assert.isAtMost(label.getBoundingClientRect().width, 88);
			assert.isAtLeast(initial.getBoundingClientRect().left, label.getBoundingClientRect().right);
			const centerY = (element: Element) => {
				const rect = element.getBoundingClientRect();
				return rect.top + rect.height / 2;
			};
			assert.closeTo(initial.getBoundingClientRect().left, final.getBoundingClientRect().left, 1);
			assert.isAtLeast(final.getBoundingClientRect().top, initial.getBoundingClientRect().bottom);
			assert.closeTo(initial.getBoundingClientRect().top, label.getBoundingClientRect().top, 1);
			assert.closeTo(final.getBoundingClientRect().bottom, label.getBoundingClientRect().bottom, 1);
			assert.isBelow(bar()!.querySelector(".editing-bar__delete")!.getBoundingClientRect().height,
				label.getBoundingClientRect().height);
			label.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true, composed: true }));
			assert.exists(widget.automaton.getNode(1));
			edit(label, "value", "middle", "sl-input");
			edit(final, "checked", true, "sl-change");
			edit(initial, "checked", true, "sl-change");
			await widget.updateComplete;
			assert.equal(widget.automaton.getNode(1)?.label, "middle");
			assert.isTrue(widget.automaton.getNode(1)?.final);
			assert.equal(widget.automaton.getInitialNode().id, 1);
			assert.equal(machineData(widget).states.find(node => node.id === 1)?.label, "middle");
			assert.strictEqual(bar()!.querySelector("sl-input"), label, "Editing preserves the focused field");

			await select("edge", 0);
			assert.equal(bar()!.getAttribute("aria-label"), "Edge");
			assert.isNull(bar()!.querySelector("sl-checkbox"));
			const fields = bar()!.querySelector<HTMLElement>(".editing-bar__edge-fields")!;
			const symbol = fields.querySelector("sl-input[placeholder=Symbol]")!;
			edit(symbol, "value", "b", "sl-input");
			await widget.updateComplete;
			assert.equal(widget.automaton.getTransition(0)?.symbols[0], "b");
			assert.isNull(bar()!.querySelector("details"));
			assert.isAbove(fields.scrollWidth, fields.clientWidth, "Long rows scroll within the compact bar");
			assert.closeTo(centerY(fields.querySelector("input[type=range]")!), centerY(symbol), 2);
			assert.deepEqual(machineData(widget).transitions[0].rules, [{ read: "b", stack: { op: "push", symbol: "$" } }]);
			edit(fields.querySelector("sl-input[placeholder=If]")!, "value", "X", "sl-input");
			assert.deepEqual(machineData(widget).transitions[0].rules, [{ read: "b", stack: { op: "push", symbol: "$", ifTop: "X" } }]);
			bar()!.querySelector<HTMLElement>(".editing-bar__delete")!.click();
			await widget.updateComplete;
			assert.isNull(widget.automaton.getTransition(0));
			assert.equal(widget.automaton.getTransition(widget.transitions[0].id)?.from, widget.transitions[0].from,
				"Remaining transition IDs still identify the live edges");
			assert.isNull(bar());
			widget.style.width = "900px";
			await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			await select("node", 1);
			assert.closeTo(bar()!.getBoundingClientRect().right, widget.getBoundingClientRect().right - 10, 1,
				"The bar remains aligned with the widget's edge on a wide PDA");
			widget.permissions = "077";
			await widget.updateComplete;
			assert.isNull(bar()!.querySelector(".editing-bar__delete"));
			assert.isTrue((bar()!.querySelector("sl-input") as unknown as HTMLElement & { disabled: boolean }).disabled);
			widget.mode = "simulate";
			await widget.updateComplete;
			assert.isNull(bar());
		});

		it("commits a bend on release and restores its default when the authored bend is undone", async () => {
			const widget = await createConfiguredDFA();
			await widget.updateComplete;
			const original = machineData(widget).transitions;
			await choose(widget, "e0");
			const range = widget.shadowRoot!.querySelector<HTMLInputElement>(".editing-bar__range input")!;
			range.value = "40";
			range.dispatchEvent(new Event("input"));
			assert.deepEqual(machineData(widget).transitions, original, "Dragging previews the curve");
			range.dispatchEvent(new Event("change"));
			const bent = machineData(widget).transitions;
			assert.equal(bent[0].bend, 0.4);
			setMachine(widget, { transitions: original });
			await widget.updateComplete;
			assert.isUndefined(widget.automaton.getTransition(0)?.bend);
			assert.deepEqual(machineData(widget).transitions, original);
			setMachine(widget, { transitions: bent });
			await widget.updateComplete;
			assert.equal(widget.automaton.getTransition(0)?.bend, 0.4);
		});

		it("saves the authored PDA starting stack and reopens without the simulation stack", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			setMachine(widget, { type: "pda" });
			setMachine(widget, { states: [state(0, 0, 0, { initial: true }), state(1, 150, 0, { final: true })] });
			setMachine(widget, { transitions: [edge(0, 0, 1, { read: "a", stack: { op: "push", symbol: "X" } })] });
			setMachine(widget, { startingStack: ["Z"] });
			document.body.append(widget);
			await widget.updateComplete;
			const stack = widget.shadowRoot!.querySelector<StackExtension>("stack-extension")!;
			await stack.updateComplete;
			assert.deepEqual(stack.getStack(), ["Z"]);
			stack.shadowRoot!.querySelector<HTMLElement>(".pda__stack-button")!.click();
			assert.deepEqual(machineData(widget).startingStack, ["Z", "a"]);
			widget.mode = "simulate";
			await widget.updateComplete;
			const simulator = widget.automaton.simulator;
			simulator.word = "a";
			simulator.simulate();
			assert.deepEqual(stack.getStack(), ["Z", "a", "X"]);
			assert.deepEqual(machineData(widget).startingStack, ["Z", "a"]);
			simulator.init();
			simulator.simulate();
			assert.deepEqual(stack.getStack(), ["Z", "a", "X"], "Another run starts from the same authored stack");

			const saved = widget.outerHTML;
			const container = document.createElement("div");
			container.innerHTML = saved;
			const reopened = container.firstElementChild as AutomatonComponent;
			document.body.append(reopened);
			await reopened.updateComplete;
			const reopenedStack = reopened.shadowRoot!.querySelector<StackExtension>("stack-extension")!;
			assert.deepEqual(reopenedStack.getStack(), ["Z", "a"]);
			setMachine(widget, { startingStack: ["Z"] });
			await widget.updateComplete;
			assert.deepEqual(stack.getStack(), ["Z"], "An authored undo replaces the simulation display");
			setMachine(widget, { startingStack: ["Z", "a"] });
			await widget.updateComplete;
			assert.deepEqual(stack.getStack(), ["Z", "a"]);
		});

		it("moves the initial arrow clear of a nearby node or transition", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			setMachine(widget, { states: [state(0, 0, 0, { initial: true }), state(1, -220, 0)] });
			setMachine(widget, { transitions: [edge(0, 1, 0, "a")] });
			document.body.append(widget);
			await widget.updateComplete;
			await widget.updateComplete;
			const tail = () => widget.graph!.initialArrow![0];
			assert.isAbove(Math.abs(tail().y), 20, "The arrow avoids the incoming transition");
			setMachine(widget, { transitions: [] });
			await widget.updateComplete;
			assert.isBelow(tail().x, 0);
			assert.closeTo(tail().y, 0, 1, "The arrow points from the left when clear");
			setMachine(widget, { states: [state(0, 0, 0, { initial: true }), state(1, -65, 0)] });
			await widget.updateComplete;
			assert.isAbove(Math.abs(tail().y), 20, "The arrow moves when a node obstructs it");
			assert.deepEqual(machineData(widget).states, [state(0, 0, 0, { initial: true }), state(1, -65, 0)]);
		});

		it("explains invalid graphs and enables simulation once they are valid", async () => {
			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			document.body.append(widget);
			await widget.updateComplete;
			await widget.updateComplete;
			const root = widget.shadowRoot!;
			const simulate = root.querySelector<HTMLButtonElement>(".mode_switch__buttons button:last-child")!;
			const shortcut = () => widget.dispatchEvent(new KeyboardEvent("keydown", { key: "m", ctrlKey: true }));
			assert.isTrue(simulate.disabled);
			simulate.click();
			shortcut();
			assert.equal(widget.mode, "edit");

			const indicator = root.querySelector<HTMLButtonElement>(".mode_switch__error_indicator")!;
			const indicatorBounds = indicator.getBoundingClientRect();
			const simulateBounds = simulate.getBoundingClientRect();
			assert.isBelow(indicatorBounds.top, simulateBounds.bottom);
			assert.isBelow(indicatorBounds.left, simulateBounds.right);
			const warning = root.querySelector<HTMLElement>(".warning-panel--all")!;
			assert.equal(indicator.getAttribute("aria-describedby"), warning.id);
			assert.include(warning.textContent, "No initial state defined");

			setMachine(widget, { states: [state(0, 0, 0, { initial: true })] });
			setMachine(widget, { transitions: [edge(0, 0, 0, "")] });
			await widget.updateComplete;
			assert.isTrue(simulate.disabled, "An invalid transition blocks simulation");
			setMachine(widget, { transitions: [edge(0, 0, 0, "a")] });
			await widget.updateComplete;
			assert.isFalse(simulate.disabled);
			assert.isNull(root.querySelector(".warning-panel--all"));
			shortcut();
			await widget.updateComplete;
			assert.equal(widget.mode, "simulate");

			setMachine(widget, { states: [state(0, 0, 0)] });
			await widget.updateComplete;
			assert.isTrue(simulate.disabled, "Removing the initial flag blocks simulation");
			assert.isTrue(root.querySelector<HTMLElement>("#simulatorMenu")!.hidden);
			setMachine(widget, { states: [state(0, 0, 0, { initial: true })] });
			await widget.updateComplete;
			assert.isFalse(simulate.disabled);
			setMachine(widget, { states: [], transitions: [] });
			await widget.updateComplete;
			assert.isTrue(simulate.disabled, "Removing the graph blocks simulation again");
		});

		it("loads every locale and resolves regional and script variants", async function () {
			this.timeout(10000);
			const host = document.createElement("webwriter-automaton") as AutomatonComponent;
			document.body.append(host);
			const { localize } = host as unknown as { localize: Localize };
			for (const locale of targetLocales) {
				await localize.setLocale(locale);
				assert.equal(localize.getLocale(), locale);
			}
			for (const [tag, expected] of [
				["PT-br", "pt-BR"],
				["pt", "pt"],
				["de", "de"],
				["zh-TW", "zh-Hant"],
				["zh-CN", "zh-Hans"],
				["pa-PK", "pa"],
				["pa-Aran-PK", "pa"],
				["pa-IN", "pa"],
				["sr-ME", "sr"],
				["cnr", "cnr"],
				["en-GB", "en-GB"],
				["en", "en"],
				["", sourceLocale],
			]) {
				await localize.setLocale(tag);
				assert.equal(localize.getLocale(), expected, tag);
			}
			for (const locale of ["ca-valencia", "sr", "am", "so", "sw", "ha", "vi", "de-AT", "de-CH"]) {
				await localize.setLocale(locale);
				assert.equal(localize.getLocale(), locale);
				assert.notEqual(localize.msg("Choose a move:"), "Choose a move:", locale);
				assert.notEqual(localize.msg("Changing transitions is not permitted."), "Changing transitions is not permitted.", locale);
			}
			await localize.setLocale("om");
			assert.equal(localize.getLocale(), sourceLocale, "Unsupported locales fall back to the source language");
			assert.equal(localize.msg("Choose a move:"), "Choose a move:");
			await Promise.all([localize.setLocale("de-DE"), localize.setLocale(sourceLocale)]);
			assert.equal(localize.getLocale(), sourceLocale, "A late load cannot restore an earlier language");
			host.remove();
		});

		it("keeps separate translations when Automaton instances have different languages", async () => {
			const parent = document.createElement("section");
			parent.lang = "de-DE";
			document.body.append(parent);
			try {
				const first = await createConfiguredPDA();
				const second = await createConfiguredPDA();
				parent.append(first, second);
				await Promise.all([waitForLocale(first, "de"), waitForLocale(second, "de")]);
				const editLabel = (widget: AutomatonComponent) =>
					widget.shadowRoot!.querySelector(".mode_switch__label")!.textContent!.trim();
				const stackLabel = (widget: AutomatonComponent) =>
					widget.shadowRoot!.querySelector("stack-extension")!.shadowRoot!
						.querySelector(".pda__stack-title")!.textContent;
				assert.equal(editLabel(first), "Bearbeiten");
				assert.equal(editLabel(second), "Bearbeiten");

				second.lang = "en-GB";
				await waitForLocale(second, "en-GB");
				assert.equal(editLabel(first), "Bearbeiten");
				assert.equal(editLabel(second), "Edit");
				assert.equal(stackLabel(first), "Stapel");
				assert.equal(stackLabel(second), "Stack");
				assert.deepEqual(first.options.editing.controls.sinkStateEnabled.label, "Fangzustand aktivieren");
				assert.deepEqual(second.options.editing.controls.sinkStateEnabled.label, "Enable sink state");

				parent.lang = "HR-hr";
				await waitForLocale(first, "hr");
				assert.equal(editLabel(first), "Uredi");
				assert.equal(stackLabel(first), "Stog");
				assert.equal(editLabel(second), "Edit");
				assert.isNull(first.getAttribute("lang"));
			} finally {
				parent.remove();
			}
		});

		it("fits the compact menu, German help and mode buttons at 300 by 300 pixels", async () => {
			const widget = await createConfiguredDFA();
			widget.style.width = "300px";
			widget.style.height = "300px";
			widget.lang = "de";
			await waitForLocale(widget, "de");
			try {
				const layout = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
				await layout();
				const root = widget.shadowRoot!;
				const menu = root.querySelector("#topMenu")!.shadowRoot!;
				const bounds = widget.getBoundingClientRect();
				const assertInside = (element: Element) => {
					const rect = element.getBoundingClientRect();
					assert.isAbove(rect.height, 0);
					assert.isAtLeast(rect.top, bounds.top);
					assert.isAtLeast(rect.left, bounds.left);
					assert.isAtMost(rect.bottom, bounds.bottom);
					assert.isAtMost(rect.right, bounds.right);
				};

				const buttonLabel = (button: Element) => button.shadowRoot!
					.querySelector<HTMLSlotElement>("button slot:not([name])")!.assignedNodes()
					.map(node => node.textContent).join("").trim();
				const toggle = menu.querySelector<HTMLElement>(".topmenu--hamburger > sl-button")!;
				assert.equal(buttonLabel(toggle), "Menü");
				toggle.click();
				await layout();
				const panel = menu.querySelector(".topmenu__collapsed_panel")!;
				assertInside(panel);
				const labels = [...panel.querySelectorAll(".topmenu__button")].map(buttonLabel);
				for (const label of ["Vollbildschirm", "Hilfe", "Testfälle", "Definition"]) assert.include(labels, label);
				panel.querySelector<HTMLElement>("sl-button.topmenu__help")!.click();
				await layout();
				const help = root.querySelector(".compact-help")!;
				assertInside(help);
				assert.include(help.textContent, "Übergänge");
				assert.include(help.textContent, "Fangzustand hinzufügen");
				assert.equal(help.scrollWidth, help.clientWidth, "German help text wraps");
				panel.querySelector<HTMLElement>("sl-button.topmenu__help")!.click();
				panel.querySelector<SlButton>(".definition-trigger")!.click();
				await layout();
				assertInside(menu.querySelector(".definition-pane")!);
				menu.querySelector<HTMLButtonElement>(".definition-pane__close")!.click();
				await layout();
				menu.querySelector<HTMLElement>(".topmenu--hamburger > sl-button")!.click();
				await layout();

				const tooltip = root.querySelector<SlTooltip>(".mode_switch sl-tooltip")!;
				const group = root.querySelector<HTMLElement>(".mode_switch__buttons")!;
				const [edit, simulate] = group.querySelectorAll<HTMLButtonElement>("button");
				assertInside(group);
				assert.equal(edit.textContent!.trim(), "Bearbeiten");
				assert.equal(simulate.textContent!.trim(), "Simulieren");
				assert.exists(edit.querySelector("sl-icon"));
				assert.exists(simulate.querySelector("sl-icon"));
				assert.equal(edit.getAttribute("aria-pressed"), "true");
				await tooltip.show();
				assertInside(tooltip.body);
				await tooltip.hide();
				simulate.click();
				await layout();
				assert.equal(widget.mode, "simulate");
				assert.equal(simulate.getAttribute("aria-pressed"), "true");
				assert.equal(edit.getAttribute("aria-pressed"), "false");
				widget.allowedModes = ["simulate"];
				await widget.updateComplete;
				assert.isTrue(edit.disabled);
				edit.click();
				assert.equal(widget.mode, "simulate");
				const playbackTooltips = root.querySelector("#simulatorMenu")!.shadowRoot!
					.querySelectorAll<SlTooltip>(".simulator_buttons sl-tooltip");
				const lastVisibleTooltip = Array.from(playbackTooltips)
					.filter(tip => tip.firstElementChild?.getClientRects().length).at(-1)!;
				await lastVisibleTooltip.show();
				assertInside(lastVisibleTooltip.body);
			} finally {
				widget.remove();
			}
		});

		it("shows PDA definitions and the transition table in a scrollable bottom sheet", async () => {
			const widget = await createConfiguredPDA();
			widget.style.width = "300px";
			widget.style.height = "300px";
			setMachine(widget, { startingStack: ["Z", "X"] });
			const transitions = [
				edge(0, 0, 2, { read: "b", stack: { op: "pop", symbol: "X" } }, { read: "a", stack: { op: "none", ifTop: "Z" } }),
				edge(1, 0, 1, { read: "", stack: { op: "push", symbol: "A", ifTop: "X" } }),
				edge(2, 1, 2, { read: "b", stack: { op: "pop", symbol: "A" } }),
				edge(3, 2, 3, { read: "", stack: { op: "empty" } }),
			];
			setMachine(widget, { transitions });
			const layout = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			await layout();

			const menu = widget.shadowRoot!.querySelector("#topMenu")!.shadowRoot!;
			menu.querySelector<SlButton>(".topmenu--hamburger > sl-button")!.click();
			await layout();
			menu.querySelector<SlButton>(".definition-trigger")!.click();
			await layout();
			const pane = menu.querySelector<HTMLElement>(".definition-pane")!;
			const bounds = widget.getBoundingClientRect();
			const sheet = pane.getBoundingClientRect();
			assert.closeTo(sheet.left, bounds.left + 8, 1);
			assert.closeTo(sheet.right, bounds.right - 8, 1);
			assert.closeTo(sheet.bottom, bounds.bottom - 8, 1);
			assert.isAbove(sheet.top, bounds.top + 50, "The toolbar remains visible");
			assert.isNull(menu.querySelector(".topmenu__collapsed_panel"));

			const summary = [...pane.querySelectorAll("dd")].map(value => value.textContent!.trim());
			assert.deepEqual(summary, ["{ q0, q1, q2, q3 }", "{ a, b }", "q0", "{ q3 }", "{ A, X, Z }", "[Z, X]"]);
			const groups = [...pane.querySelectorAll(".definition-transitions")];
			assert.deepEqual(groups.map(group => group.querySelector("h4")!.textContent), ["q0", "q1", "q2"]);
			assert.deepEqual([...groups[0].querySelectorAll("li > code")].map(row => row.textContent), ["ε → q1", "a → q2", "b → q2"]);
			const operations = [...pane.querySelectorAll(".definition-stack-operation")].map(row => row.textContent!.trim());
			assert.deepEqual(operations, ["Push A · Top is X", "Leave stack unchanged · Top is Z", "Pop X", "Pop A", "Require an empty stack"]);
			assert.deepEqual(machineData(widget).transitions, transitions, "Sorting the list preserves authored transitions");
			const firstGroup = groups[0];
			const firstRule = firstGroup.querySelector("li > code")!.getBoundingClientRect();
			assert.closeTo(firstGroup.querySelector("h4 > code")!.getBoundingClientRect().top, firstRule.top, 1);
			assert.isAbove(firstGroup.querySelector("li .definition-stack-operation")!.getBoundingClientRect().left, firstRule.right);

			const tabs = pane.querySelector("sl-tab-group")!;
			const viewport = tabs.shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
			const header = tabs.shadowRoot!.querySelector('[part="nav"]')!;
			const headerTop = header.getBoundingClientRect().top;
			assert.isAbove(viewport.scrollHeight, viewport.clientHeight);
			assert.equal(viewport.scrollWidth, viewport.clientWidth, "The definition wraps within the sheet");
			viewport.scrollTop = viewport.scrollHeight;
			assert.isAbove(viewport.scrollTop, 0);
			assert.equal(header.getBoundingClientRect().top, headerTop, "Scrolling keeps the tabs in place");

			pane.querySelector<HTMLElement>('sl-tab[panel="table"]')!.click();
			await layout();
			assert.exists(pane.querySelector('sl-tab-panel[name="table"][active]'));
			assert.equal(header.getBoundingClientRect().top, headerTop, "Switching tabs keeps the sheet in place");
			assert.deepEqual([...pane.querySelectorAll("thead th")].map(th => th.textContent), ["State", "a", "b", "ε"]);
			assert.equal(pane.querySelector("tbody tr td:last-child")!.textContent!.trim(), "q1");

			widget.style.width = "640px";
			await layout();
			assert.equal(menu.querySelector(".definition-pane"), pane, "Resizing keeps the open pane");
			assert.exists(pane.querySelector('sl-tab-panel[name="table"][active]'));
			assert.closeTo(pane.getBoundingClientRect().top, bounds.top + 58, 1);

			widget.transitionsTableEnabled = false;
			await layout();
			assert.exists(pane.querySelector('sl-tab-panel[name="def"][active]'));
			assert.exists(pane.querySelector('sl-tab[panel="table"][disabled]'));
			setMachine(widget, { startingStack: ["Y"] });
			await layout();
			assert.equal(pane.querySelector(".definition-summary > div:last-child dd")?.textContent, "[Y]");
			await choose(widget, "n0");
			pane.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, composed: true }));
			assert.exists(widget.automaton.getNode(0), "Reading the pane does not trigger canvas editing shortcuts");
			pane.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
			await layout();
			assert.isNull(menu.querySelector(".definition-pane"));
			assert.equal(menu.activeElement, menu.querySelector(".definition-trigger"));
			widget.formalDefinitionEnabled = false;
			await layout();
			assert.isTrue(menu.querySelector<SlButton>(".definition-trigger")!.disabled);
			widget.transitionsTableEnabled = true;
			await layout();
			menu.querySelector<SlButton>(".definition-trigger")!.click();
			await layout();
			assert.exists(menu.querySelector('sl-tab-panel[name="table"][active]'));
			assert.isNull(menu.querySelector(".definition-summary"));
		});

		it("enforces embedded size limits and defaults to 500 pixels tall", async () => {
			const widget = await createConfiguredDFA();
			await widget.updateComplete;
			widget.style.width = "250px";
			assert.equal(widget.getBoundingClientRect().width, 300);
			assert.equal(widget.getBoundingClientRect().height, 500);
			widget.style.height = "250px";
			assert.equal(widget.getBoundingClientRect().height, 300);
			widget.style.height = "640px";
			assert.equal(widget.getBoundingClientRect().height, 640);
			widget.style.height = "1400px";
			assert.equal(widget.getBoundingClientRect().height, 1200);
		});

		it("allows canvas focus without drawing a widget focus outline", async () => {
			const widget = await createConfiguredDFA();
			await widget.updateComplete;
			const frame = widget.shadowRoot!.querySelector<HTMLElement>("#graphCanvas")!;
			frame.focus();
			assert.equal(widget.shadowRoot!.activeElement, frame);
			assert.equal(getComputedStyle(widget).outlineStyle, "none");
		});

		it("persists stack handle drops and discards cancelled gestures", async () => {
			const widget = await createConfiguredPDA();
			widget.style.width = "600px";
			setMachine(widget, { startingStack: ["A", "B", "C"] });
			await widget.updateComplete;
			const stack = widget.shadowRoot!.querySelector<StackExtension>("stack-extension")!;
			await stack.updateComplete;
			const root = stack.shadowRoot!;
			const grip = root.querySelector<HTMLButtonElement>(".pda__stack-grip")!;
			const trash = root.querySelector<HTMLElement>(".pda__stack-button")!;
			const last = root.querySelector<HTMLElement>('[data-index="2"]')!;
			// Synthetic events have no active browser pointer to capture.
			grip.setPointerCapture = () => {};
			const point = (element: HTMLElement, fraction = 0.5) => {
				const { left, top, width, height } = element.getBoundingClientRect();
				return { clientX: left + width / 2, clientY: top + height * fraction };
			};
			const pointer = (type: string, position: ReturnType<typeof point>) => {
				grip.dispatchEvent(new PointerEvent(type, {
					...position, bubbles: true, composed: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: "mouse",
				}));
			};
			const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
			const marker = () => root.querySelector("[data-ww-drop-marker]");
			const hold = async (target: HTMLElement, fraction: number) => {
				const start = point(grip);
				pointer("pointerdown", start);
				pointer("pointermove", { clientX: start.clientX + 6, clientY: start.clientY + 6 });
				await frame();
				pointer("pointermove", point(target, fraction));
				await frame();
				await stack.updateComplete;
			};
			const settle = async () => {
				for (let i = 0; i < 5; i++) await frame();
				await stack.updateComplete;
			};
			let changes = 0;
			stack.addEventListener("starting-stack-change", () => changes++);

			await hold(last, 0.9);
			assert.isNotNull(marker(), "The drop marker shows where the item lands");
			pointer("pointercancel", point(last, 0.9));
			await settle();
			assert.isNull(marker());
			assert.equal(changes, 0);

			await hold(last, 0.9);
			pointer("pointerup", point(last, 0.9));
			await settle();
			assert.deepEqual(machineData(widget).startingStack, ["C", "A", "B"]);
			assert.equal(changes, 1);

			await hold(trash, 0.5);
			assert.isTrue(trash.hasAttribute("data-ww-drop-over"));
			pointer("pointerup", point(trash));
			await settle();
			assert.deepEqual(machineData(widget).startingStack, ["C", "A"]);
			assert.equal(changes, 2);
			assert.isFalse(trash.hasAttribute("data-ww-drop-over"));
		});

		it("shows stack removal and help within the widget at compact and wide widths", async () => {
			const widget = await createConfiguredPDA();
			widget.style.width = "300px";
			widget.style.height = "300px";
			const layout = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			await layout();
			const root = widget.shadowRoot!;
			const stack = root.querySelector<StackExtension>("stack-extension")!;
			const stackRoot = stack.shadowRoot!;
			const removeButtons = () => stackRoot.querySelectorAll<HTMLButtonElement>(".pda__stack-remove");
			const assertInside = (element: Element) => {
				const rect = element.getBoundingClientRect();
				const widgetRect = widget.getBoundingClientRect();
				assert.isAbove(rect.width, 0);
				assert.isAtLeast(rect.left, widgetRect.left);
				assert.isAtMost(rect.right, widgetRect.right);
				assert.isAtLeast(rect.top, widgetRect.top);
				assert.isAtMost(rect.bottom, widgetRect.bottom);
			};
			stack.setStack(["A", "B", "C"]);
			stackRoot.querySelector<HTMLButtonElement>(".pda__stack-toggle")!.click();
			await layout();
			assert.lengthOf(removeButtons(), 3);
			assertInside(removeButtons()[1]);
			const field = removeButtons()[1].parentElement!.querySelector("sl-input")!;
			assertInside(field);
			assert.isAtMost(field.getBoundingClientRect().right, removeButtons()[1].getBoundingClientRect().left);
			if (CSS.supports("field-sizing", "content")) {
				const shortWidth = field.getBoundingClientRect().width;
				assert.isAtLeast(shortWidth, 36);
				stack.setStack(["A", "BBBBBBBB", "C"]);
				await layout();
				assert.isAbove(field.getBoundingClientRect().width, shortWidth);
				const fieldBounds = field.shadowRoot!.querySelector('[part="base"]')!.getBoundingClientRect();
				assert.closeTo(fieldBounds.width, field.getBoundingClientRect().width, 1);
				assert.isAtMost(fieldBounds.right, removeButtons()[1].getBoundingClientRect().left);
				stack.setStack(["A", "B", "C"]);
				await layout();
			}
			removeButtons()[1].click();
			await stack.updateComplete;
			assert.deepEqual(stack.getStack(), ["A", "C"]);

			const menu = root.querySelector("#topMenu")!.shadowRoot!;
			menu.querySelector<HTMLElement>(".topmenu--hamburger > sl-button")!.click();
			await layout();
			menu.querySelector<HTMLElement>("sl-button.topmenu__help")!.click();
			await layout();
			const compactHelp = root.querySelector(".compact-help")!;
			const stackHelp = [...compactHelp.children].find(item => item.textContent?.includes("Remove stack items with ×"))!;
			assertInside(compactHelp);
			assert.isAtMost(stackHelp.getBoundingClientRect().bottom, compactHelp.getBoundingClientRect().bottom);
			for (const width of [500, 800]) {
				widget.style.width = `${width}px`;
				await layout();
				const help = stackRoot.querySelector(".pda__stack-help")!;
				assert.include(help.textContent, "Remove stack items with ×");
				assertInside(help);
			}
			widget.permissions = "775";
			await widget.updateComplete;
			await stack.updateComplete;
			assert.lengthOf(removeButtons(), 0);
			widget.permissions = "777";
			await widget.updateComplete;
			await stack.updateComplete;
			assert.lengthOf(removeButtons(), 2);
			widget.mode = "simulate";
			await widget.updateComplete;
			await stack.updateComplete;
			assert.lengthOf(removeButtons(), 0);
			assert.equal(stackRoot.querySelector(".pda__stack-help")!.textContent?.trim(), "Stack");
		});

		it("adapts the menus, graph and PDA stack to the widget width", async () => {
			const widget = await createConfiguredPDA();
			widget.style.height = "300px";
			await widget.updateComplete;
			const root = widget.shadowRoot!;
			const plus = root.querySelector("#toolMenu")!.shadowRoot!.querySelector(".toolmenu__node")!;
			const plusBounds = plus.getBoundingClientRect();
			widget.mode = "simulate";
			await widget.updateComplete;
			const graph = root.querySelector("#graphCanvas")!;
			const topMenu = root.querySelector("#topMenu")!.shadowRoot!;
			const simulator = root.querySelector("#simulatorMenu")!.shadowRoot!;
			const stack = root.querySelector<StackExtension>("stack-extension")!;
			stack.setStack(Array(16).fill("X"));
			await stack.updateComplete;
			const panel = stack.shadowRoot!.querySelector(".pda__stack")!;
			const toggle = stack.shadowRoot!.querySelector<HTMLButtonElement>(".pda__stack-toggle")!;
			const items = () => stack.shadowRoot!.querySelector(".pda__stack-items")!;

			for (const width of [300, 499, 500, 799, 800, 2100]) {
				widget.style.width = `${width}px`;
				// Let the top menu's ResizeObserver react to the new container width.
				await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
				const compact = width < 500;
				assert.equal(!!topMenu.querySelector(".topmenu--hamburger"), compact, `${width}px top menu`);
				const modeButtons = root.querySelector(".mode_switch__buttons")!.getBoundingClientRect();
				const circleButton = topMenu.querySelector("sl-button")!.getBoundingClientRect();
				assert.closeTo(modeButtons.top, circleButton.top, 1, `${width}px mode buttons align`);
				assert.closeTo(modeButtons.height, circleButton.height, 1, `${width}px mode buttons match toolbar height`);
				assert.isAtMost(modeButtons.right, topMenu.querySelector(".topmenu")!.getBoundingClientRect().left);
				const input = simulator.querySelector("#wordInput")!.getBoundingClientRect();
				const buttons = Array.from(simulator.querySelectorAll(".simulator_buttons"))
					.find(group => group.getClientRects().length)!.getBoundingClientRect();
				assert.closeTo(input.top, buttons.top, 1, `${width}px single simulator row`);
				assert.closeTo(input.top + input.height / 2, plusBounds.top + plusBounds.height / 2,
					1, `${width}px simulator bar aligns with the add button`);
				assert.isBelow(input.height, plusBounds.height, `${width}px simulator bar is shorter than the add button`);
				assert.isAbove(input.width, 75, `${width}px word input has room`);
				assert.isAtMost(buttons.right, widget.getBoundingClientRect().right, `${width}px playback controls fit`);
				const canvas = graph.getBoundingClientRect();
				const stackPanel = panel.getBoundingClientRect();
				assert.isBelow(input.top, canvas.bottom, `${width}px simulator overlays the canvas`);
				assert.isAtMost(input.bottom, canvas.bottom);
				assert.isAtMost(stackPanel.bottom, input.top, `${width}px stack clears the simulator bar`);
				assert.isBelow(stackPanel.left, canvas.right, `${width}px stack overlays the canvas`);
				assert.isAtMost(stackPanel.right, canvas.right);
				assert.closeTo(canvas.width, widget.getBoundingClientRect().width, 1, `${width}px canvas fills the widget`);
				assert.equal(getComputedStyle(toggle).display !== "none", compact, `${width}px stack toggle`);
				assert.equal(getComputedStyle(items()).display === "none", compact, `${width}px stack visibility`);
			}

			widget.style.width = "300px";
			toggle.click();
			await new Promise(resolve => requestAnimationFrame(resolve));
			assert.equal(toggle.getAttribute("aria-expanded"), "true");
			assert.isAbove(items().getBoundingClientRect().height, 0);
			assert.isAbove(items().scrollHeight, items().clientHeight);
			assert.isAtMost(panel.getBoundingClientRect().bottom, graph.getBoundingClientRect().bottom);
		});

		it("keeps the canvas zoom through width and height changes", async () => {
			const widget = await createConfiguredPDA();
			widget.style.width = "800px";
			await widget.updateComplete;
			const afterResize = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			await afterResize();

			const scale = 1.75;
			widget.viewport.zoomTo(scale);
			for (const [width, height] of [[300, 500], [300, 300], [1000, 600]]) {
				widget.style.width = `${width}px`;
				widget.style.height = `${height}px`;
				await afterResize();
				assert.equal(widget.viewport.scale, scale, `${width} × ${height} zoom`);
			}
		});
	});

	describe("DFA Configuration", () => {
		it("should load and configure the test DFA", async () => {
			const automaton = await createConfiguredDFA();

			// Verify nodes are set
			const nodes = automaton.nodes;
			assert.equal(nodes.length, 4, "Should have 4 nodes");

			// Verify transitions are set
			const transitions = automaton.transitions;
			assert.equal(transitions.length, 7, "Should have 7 transitions");

			// Verify initial state exists
			const initialNode = nodes.find((n) => n.initial);
			assert.isNotNull(initialNode, "Should have an initial state");

			// Verify final states exist
			const finalNodes = nodes.filter((n) => n.final);
			assert.equal(finalNodes.length, 2, "Should have 2 final states");
		});
	});

	describe("NFA Configuration", () => {
		it("should load and configure the test NFA", async () => {
			const automaton = await createConfiguredNFA();

			// Verify nodes are set
			const nodes = automaton.nodes;
			assert.equal(nodes.length, 6, "Should have 6 nodes");

			// Verify transitions are set
			const transitions = automaton.transitions;
			assert.equal(transitions.length, 8, "Should have 8 transitions");

			// Verify initial state exists
			const initialNode = nodes.find((n) => n.initial);
			assert.isNotNull(initialNode, "Should have an initial state");

			// Verify final state exists
			const finalNodes = nodes.filter((n) => n.final);
			assert.equal(finalNodes.length, 1, "Should have 1 final state");
		});
	});

	describe("PDA Configuration", () => {
		it("should load and configure the test PDA", async () => {
			const automaton = await createConfiguredPDA();

			// Verify nodes are set
			const nodes = automaton.nodes;
			assert.equal(nodes.length, 4, "Should have 4 nodes");

			// Verify transitions are set
			const transitions = automaton.transitions;
			assert.equal(transitions.length, 5, "Should have 5 transitions");

			// Verify initial state exists
			const initialNode = nodes.find((n) => n.initial);
			assert.isNotNull(initialNode, "Should have an initial state");

			// Verify final state exists
			const finalNodes = nodes.filter((n) => n.final);
			assert.equal(finalNodes.length, 1, "Should have 1 final state");
		});
	});

	describe("DFA Simulation", () => {
		beforeEach(async () => {
			automaton = await createConfiguredDFA();
		});

		const testCases = [
			{
				word: "aa",
				expected: "accepted",
				description: "should accept 'aa'",
			},
			{
				word: "ababab",
				expected: "accepted",
				description: "should accept 'ababab'",
			},
			{
				word: "a",
				expected: "rejected",
				description: "should reject 'a'",
			},
			{
				word: "aba",
				expected: "rejected",
				description: "should reject 'aba'",
			},
		];

		testCases.forEach(({ word, expected, description }) => {
			it(description, () => {
				automaton!.automaton.simulator.word = word;

				const result = automaton!.automaton.simulator.simulate();

				assert.equal(
					result!.status,
					expected,
					`Word '${word}' should be ${expected}`
				);
				assert.equal(
					result!.simulationResult?.accepted,
					expected === "accepted",
					`Word '${word}' should be ${expected}`
				);
				assert.isNotOk(
					result!.simulationResult?.errors,
					`Word '${word}' should be ${expected} without errors`
				);
			});
		});
	});

	describe("NFA Simulation", () => {
		beforeEach(async () => {
			automaton = await createConfiguredNFA();
		});

		const testCases = [
			{
				word: "",
				expected: "accepted",
				description: "should accept ''",
			},
			{
				word: "aabb",
				expected: "accepted",
				description: "should accept 'aabb'",
			},
			{
				word: "a",
				expected: "no_path",
				description: "should reject 'a'",
			},
			{
				word: "ba",
				expected: "no_path",
				description: "should reject 'ba'",
			},
		];

		testCases.forEach(({ word, expected, description }) => {
			it(description, () => {
				automaton!.automaton.simulator.word = word;

				const result = automaton!.automaton.simulator.simulate();

				assert.equal(
					result!.status,
					expected,
					`Word '${word}' should be ${expected}`
				);
				assert.equal(
					result!.simulationResult?.accepted,
					expected === "accepted",
					`Word '${word}' should be ${expected}`
				);
				assert.isNotOk(
					result!.simulationResult?.errors,
					`Word '${word}' should be ${expected} without errors`
				);
			});
		});
	});

	describe("PDA Simulation", () => {
		beforeEach(async () => {
			automaton = await createConfiguredPDA();
		});

		const testCases = [
			{
				word: "",
				expected: "accepted",
				description: "should accept ''",
			},
			{
				word: "0110",
				expected: "accepted",
				description: "should accept '0110'",
			},
			{
				word: "01",
				expected: "no_path",
				description: "should reject '01'",
			},
			{
				word: "1100",
				expected: "no_path",
				description: "should reject '1100'",
			},
		];

		testCases.forEach(({ word, expected, description }) => {
			it(description, () => {
				automaton!.automaton.simulator.word = word;

				const result = automaton!.automaton.simulator.simulate();

				assert.equal(
					result!.status,
					expected,
					`Word '${word}' should be ${expected}`
				);
				assert.equal(
					result!.simulationResult?.accepted,
					expected === "accepted",
					`Word '${word}' should be ${expected}`
				);
				assert.isNotOk(
					result!.simulationResult?.errors,
					`Word '${word}' should be ${expected} without errors`
				);
			});
		});

		it("tests ifTop on a later ε-move of a chain against the stack the chain has built", async () => {
			const run = async (ifTop: string) => {
				const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
				setMachine(widget, { type: "pda", startingStack: ["Z"] });
				setMachine(widget, { states: [state(0, 0, 0, { initial: true }), state(1, 150, 0), state(2, 300, 0, { final: true })] });
				setMachine(widget, { transitions: [
					edge(0, 0, 1, { read: "", stack: { op: "push", symbol: "A" } }),
					edge(1, 1, 2, { read: "", stack: { op: "none", ifTop } }),
				] });
				document.body.append(widget);
				await widget.updateComplete;
				const simulator = widget.automaton.simulator;
				simulator.word = "";
				return simulator.simulate()!;
			};

			const pushed = await run("A");
			assert.equal(pushed.status, "accepted", "The second ε-move sees the A that the first one pushed");
			assert.deepEqual(pushed.simulationResult?.path?.stacks, [["Z"], ["Z", "A"], ["Z", "A"]]);
			assert.equal((await run("Z")).status, "no_path", "Z is no longer on top after the push");
		});

		it("stops an ε-cycle that keeps pushing at the configuration limit and says why", async function () {
			this.timeout(20000);
			automaton!.automaton.simulator.word = "0".repeat(200);
			assert.equal(automaton!.automaton.simulator.simulate().status, "accepted", "A long word below the limit is still decided");

			const widget = document.createElement("webwriter-automaton") as AutomatonComponent;
			widget.style.width = "800px";
			widget.setAttribute("testwords", '["a"]');
			setMachine(widget, { type: "pda", startingStack: ["Z"] });
			setMachine(widget, { states: [state(0, 0, 0, { initial: true }), state(1, 150, 0, { final: true })] });
			setMachine(widget, { transitions: [
				edge(0, 0, 0, { read: "", stack: { op: "push", symbol: "A" } }),
				edge(1, 0, 1, { read: "a", stack: { op: "none" } }),
			] });
			document.body.append(widget);
			await widget.updateComplete;
			const simulator = widget.automaton.simulator;
			simulator.word = "a";
			const started = performance.now();
			const result = simulator.simulate();
			assert.isBelow(performance.now() - started, 2000, "The run stops quickly");
			assert.equal(result.status, "error");
			assert.deepEqual(result.simulationResult?.errors?.map(error => error.type), ["configuration-limit"]);

			widget.mode = "simulate";
			await widget.updateComplete;
			const menu = widget.shadowRoot!.querySelector("#simulatorMenu") as HTMLElement & { run(): void; updateComplete: Promise<unknown> };
			menu.run();
			await menu.updateComplete;
			const label = menu.shadowRoot!.querySelector(".simulator__label")!.textContent!;
			assert.include(label, "too many configurations");
			assert.notInclude(label, "Please fix", "The machine itself has no error to fix");

			const topMenu = widget.shadowRoot!.querySelector("#topMenu") as HTMLElement & { updateComplete: Promise<unknown> };
			const word = [...topMenu.shadowRoot!.querySelectorAll<SlButton>(".topmenu__popup sl-button")]
				.find(button => button.textContent?.trim() === "a")!;
			word.click();
			await topMenu.updateComplete;
			assert.equal(word.variant, "warning", "Neither accepted nor rejected");
			assert.include(topMenu.shadowRoot!.querySelector(".topmenu__note")?.textContent, "too many configurations");
		});
	});
});

mocha.run();
