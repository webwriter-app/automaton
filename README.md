<!-- webwriter:metadata:start -->
# Automaton (`@webwriter/automaton@4.3.0`)
[License: MIT](LICENSE) · Version 4.3.0 · `npm install @webwriter/automaton`

Design, visualize, and test finite automata and pushdown automata.
<!-- webwriter:metadata:end -->

<!-- webwriter:manual:start -->
`<webwriter-automaton>` is for lessons on formal languages: learners build, inspect and run automata. Set the data block's `type` (there is no `type` attribute) to `dfa` for deterministic finite automata, `nfa` for nondeterministic ones with ε-moves, and `pda` for pushdown automata (context-free languages such as aⁿbⁿ). Typical tasks:

- **Build**: an empty or partial machine, with `testlanguage` and `testwords` so that learners can check their answer, and `allowedtypes` limited to the type asked for.
- **Trace**: a finished machine with `mode="simulate" allowedmodes="simulate"`; learners enter words and step through the run. Nothing is editable in simulate mode, so `permissions` is not needed. `testwords` gives words to try; add `testlanguage` as well, since without it the test menu's Check Automaton button tests only the empty word and shows red when the machine rejects it.
- **Analyse or repair**: a given machine, with `permissions` limiting what learners may change (`permissions="177"`: transitions and stack editable, states only movable, renamable and markable, none added or deleted) and `showformaldefinition="false"` or `showtransitionstable="false"` when they should derive these themselves.

### Layout

Arrows run straight from centre to centre unless `bend` is set, and a straight arrow's label sits at its midpoint, so the diagram shows every transition only if:

- no state lies on the line between two states that a transition joins (three states in a cycle form a triangle, not a row);
- both transitions of an opposite pair (p→q and q→p) have `"bend": 0.2`, otherwise they coincide and one label covers the other;
- each loop's `loopAngle` points to a side where none of the state's other arrows leave or enter (in a row of states, 0 or 180).

### Limitations

- Neither test records a score.
- A run stops with a message after 50,000 configurations, or 1,000 within one ε-closure, as when an ε-cycle keeps pushing onto the stack.
- The only transformation is completing a DFA with a sink state. There are no Turing machines.
<!-- webwriter:manual:end -->

<!-- webwriter:reference:start -->
## Usage
Each widget is a custom element with a script and a stylesheet. From a CDN:

```html
<link href="https://cdn.jsdelivr.net/npm/@webwriter/automaton/dist/widgets/webwriter-automaton.css" rel="stylesheet">
<script type="module" src="https://cdn.jsdelivr.net/npm/@webwriter/automaton/dist/widgets/webwriter-automaton.js"></script>
<webwriter-automaton></webwriter-automaton>
```

With a bundler, run `npm install @webwriter/automaton` and import `@webwriter/automaton/widgets/webwriter-automaton.js`.

## `AutomatonComponent` (`<webwriter-automaton>`)

Interactive state-diagram editor and simulator for finite automata (DFA, NFA) and pushdown automata (PDA). Learners build the machine in edit mode and run words step by step in simulate mode. Without a data block the widget starts as an empty DFA.

JFLAP files (`.jff`, finite and pushdown automata) import and export without bends and loop angles; a test for an empty stack becomes an unconditional transition. The diagram exports as `image/svg+xml`, the transitions as a `table`.

| Name (Attribute Name) | Type | Description | Default |
| :-- | :-- | :-- | :-- |
| `mode` | `"edit" \| "simulate"` | Opening view: `edit` (build the diagram; default) or `simulate` (run words). Learners switch with the mode toggle; a mode missing from `allowedmodes` becomes its first entry. Simulate shows no input while the machine has errors. | `"edit"` |
| `testlanguage` | `string` | Regular expression without slashes (JavaScript syntax), such as `a(ba)*`. The test menu's Check Automaton button passes when the automaton accepts 10 random words generated from it (rejection is not tested). Every generated word must be in the language: for aⁿbⁿ write `ab\|aabb\|aaabbb`, not `a+b+`. Without a pattern the button still appears next to `testwords` and checks only the empty word. | `""` |
| `testwords` | `string[]` | JSON array of words, such as `["ab","aab"]` (not space-separated). The test menu, in either mode, gets a button per word that turns green when the automaton accepts it and red when it rejects it; there is no expected answer and no score. | `[]` |
| `verbose` | `boolean` | Logs editor and simulation events to the browser console. For debugging only. | - |
| `permissions` | `string` | Three digits for states, transitions and the PDA starting stack, each the sum of 4 (add), 2 (delete) and 1 (change: rename, move, initial/final, symbols): `777` all (default), `000` read-only. Applies to edit mode. Switching the type needs change on transitions, and the sink completion add on states and transitions. Write all three digits; a missing digit counts as 0. | `"777"` |
| `showhelp` | `"true" \| "false"` | `"true"` (default) lists the automaton's errors and marks faulty states; `"false"` hides them (any other value, an empty one too, counts as `"false"`). Errors block simulation either way. | `"true"` |
| `showformaldefinition` | `"true" \| "false"` | `"true"` (default) or `"false"`: whether the Definition pane shows the formal definition (states, alphabet, transitions, initial and final states). | `"true"` |
| `showtransitionstable` | `"true" \| "false"` | `"true"` (default) or `"false"`: whether the Definition pane shows the transition table. With both panes `"false"` the Definition button is disabled. | `"true"` |
| `allowedtypes` | `("dfa" \| "nfa" \| "pda")[]` | Space-separated types that the type menu offers in edit mode and a JFLAP import accepts: `dfa`, `nfa`, `pda` (default all three). An empty value forbids switching. The type in the data block loads either way. | `["dfa", "nfa", "pda"]` |
| `allowedmodes` | `("edit" \| "simulate")[]` | Space-separated modes learners may use: `edit`, `simulate` (default both). `simulate` alone makes a trace-only exercise. | `["edit", "simulate"]` |
| `allowedtransformations` | `"sink"[]` | Space-separated transformations learners may apply: `sink` (complete a DFA with a sink state; the default). An empty value turns it off. | `["sink"]` |

**Data block:** The machine: its type, states and transitions, and optionally its alphabet and PDA starting stack.

<details>
<summary>JSON Schema</summary>

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://cdn.jsdelivr.net/npm/@webwriter/automaton@4/schemas/machine.schema.json",
  "title": "Automaton machine",
  "description": "The machine of a <webwriter-automaton>: its type, states and transitions, and optionally its alphabet and PDA starting stack. State ids and transition ids must each be unique, and transitions may only refer to existing states. Data that breaks these rules or this schema shows a data error, and the widget can then be neither edited nor simulated. The widget rewrites the block on every edit and drops keys it does not know.",
  "type": "object",
  "required": [
    "format",
    "version",
    "type",
    "states",
    "transitions"
  ],
  "properties": {
    "format": {
      "description": "Marks the format.",
      "const": "webwriter-automaton"
    },
    "version": {
      "description": "Version of the format.",
      "const": 1
    },
    "type": {
      "description": "`dfa`: deterministic finite automaton. It can only be simulated when every state has exactly one transition for every symbol of the alphabet (send missing symbols to a non-final sink state) and no rule reads ε. `nfa`: nondeterministic finite automaton, with ε-moves. `pda`: pushdown automaton, whose rules can change a stack. Runs follow ε-moves on their own, also after the last symbol.",
      "enum": [
        "dfa",
        "nfa",
        "pda"
      ]
    },
    "states": {
      "description": "The states.",
      "type": "array",
      "items": {
        "$ref": "#/$defs/state"
      }
    },
    "transitions": {
      "description": "The arrows between states. Put all rules from one state to another into one transition.",
      "type": "array",
      "items": {
        "$ref": "#/$defs/transition"
      }
    },
    "requiredAlphabet": {
      "description": "The input symbols. When given, the symbol field offers only these and not ε, so leave it out where learners write ε-rules; and a DFA needs a transition for each of them from every state, besides the symbols its rules read. Without it, the alphabet is the symbols the rules read.",
      "type": "array",
      "items": {
        "type": "string"
      },
      "default": [],
      "examples": [
        [
          "a",
          "b"
        ]
      ]
    },
    "startingStack": {
      "description": "PDA only: the stack before each run, bottom first. Empty without it.",
      "type": "array",
      "items": {
        "type": "string"
      },
      "default": [],
      "examples": [
        [
          "Z"
        ]
      ]
    }
  },
  "$defs": {
    "id": {
      "type": "integer",
      "minimum": 0,
      "maximum": 9007199254740991
    },
    "state": {
      "type": "object",
      "required": [
        "id",
        "label",
        "x",
        "y"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/id",
          "description": "Unique among the states. Transitions refer to it in `from` and `to`."
        },
        "label": {
          "description": "The name in the circle, such as `q0`.",
          "type": "string"
        },
        "x": {
          "description": "Horizontal position of the centre in pixels.",
          "type": "number"
        },
        "y": {
          "description": "Vertical position of the centre in pixels; y grows downwards. States are circles of radius 25, so keep them 150 to 200 apart. Arrows run straight from centre to centre: put no state on the line between two states that a transition joins, so three states joined in a cycle form a triangle, not a row.",
          "type": "number"
        },
        "initial": {
          "description": "Whether runs start here; simulation needs exactly one initial state.",
          "type": "boolean",
          "default": false
        },
        "final": {
          "description": "Whether the state accepts: a run accepts its word when it has read all of it and is in a final state. For a PDA the stack need not be empty.",
          "type": "boolean",
          "default": false
        }
      },
      "examples": [
        {
          "id": 0,
          "label": "q0",
          "x": 0,
          "y": 0,
          "initial": true
        }
      ]
    },
    "transition": {
      "type": "object",
      "required": [
        "id",
        "from",
        "to",
        "rules"
      ],
      "properties": {
        "id": {
          "$ref": "#/$defs/id",
          "description": "Unique among the transitions; independent of the state ids."
        },
        "from": {
          "$ref": "#/$defs/id",
          "description": "`id` of the state the arrow leaves."
        },
        "to": {
          "$ref": "#/$defs/id",
          "description": "`id` of the state the arrow enters; the same as `from` for a loop."
        },
        "rules": {
          "description": "What the transition reads, one rule per symbol. The label lists them.",
          "type": "array",
          "items": {
            "$ref": "#/$defs/rule"
          }
        },
        "bend": {
          "description": "Curves the arrow to the left of its direction, from -1 to 1; 0 is straight. Give 0.2 to both transitions of an opposite pair, so that they do not overlap. Loops ignore it.",
          "type": "number",
          "default": 0,
          "examples": [
            0.2
          ]
        },
        "loopAngle": {
          "description": "Where a loop sits on its state, in degrees clockwise from the top: 0 top, 90 right, 180 bottom, 270 left. Point it to a side where none of the state's other arrows leave or enter, or it covers their lines and labels: in a row of states, 0 or 180.",
          "type": "number",
          "default": 45
        }
      },
      "examples": [
        {
          "id": 0,
          "from": 0,
          "to": 1,
          "rules": [
            {
              "read": "a"
            },
            {
              "read": "b"
            }
          ]
        }
      ]
    },
    "rule": {
      "type": "object",
      "required": [
        "read"
      ],
      "properties": {
        "read": {
          "description": "The input symbol: one character, or \"\" for ε (NFA and PDA; a DFA reports it as an error). A symbol of several characters only matches in words written with ; between the symbols, such as `go;stop`.",
          "type": "string",
          "examples": [
            "a",
            ""
          ]
        },
        "stack": {
          "$ref": "#/$defs/stack"
        }
      },
      "examples": [
        {
          "read": "a",
          "stack": {
            "op": "push",
            "symbol": "A",
            "ifTop": "Z"
          }
        }
      ]
    },
    "stack": {
      "description": "PDA only; other types ignore it. The rule's stack operation. Without it, the rule keeps the stack (`none`).",
      "type": "object",
      "required": [
        "op"
      ],
      "properties": {
        "op": {
          "description": "`push`: puts `symbol` on top. `pop`: removes `symbol`; the rule applies only when it is on top. `none`: keeps the stack. `empty`: the rule applies only when the stack is empty; an ε-rule with `empty` into a final state gives acceptance by empty stack.",
          "enum": [
            "push",
            "pop",
            "none",
            "empty"
          ]
        },
        "symbol": {
          "description": "The stack symbol that `push` puts on top or `pop` removes; needed for both, ignored otherwise. Stack symbols need no declaration.",
          "type": "string",
          "default": ""
        },
        "ifTop": {
          "description": "The rule applies only when this symbol is on top; after a push it stays below the new symbol. It belongs here: an `ifTop` next to `read` is ignored.",
          "type": "string",
          "default": "",
          "examples": [
            "Z"
          ]
        }
      }
    }
  }
}
```

</details>

**Signals:**
- `accepted` (boolean): True while the simulation panel shows that the automaton accepts the entered word (after Check, an animation or a step-by-step run); false otherwise, also after a reset. The test menu does not change it. Not stored in the document.

**Properties:**
- `actions`: Editor actions of the widget drawer: complete a DFA with a sink state, and switch between DFA, NFA and PDA.
- `nodes`: The authored states from the JSON data block.
- `transitions`: The authored transitions from the JSON data block.
- `startingStack`: The authored PDA starting stack, ordered from bottom to top.
- `type`: The authored automaton type: `dfa`, `nfa` or `pda`.
- `forcedAlphabet`: The explicitly configured alphabet from the JSON data block.

**Events:**
- `optionschange`: Bubbling `Event` after the data block, the mode or an authored setting changed, so that the editor reads the widget's options and actions again.

**CSS parts:**
- `canvas`: The diagram surface.
- `state`: A state of the diagram.

**CSS properties:**
- `--ww-text-color`: Color of labels and menu text.
- `--ww-font-family`: Font of labels and menus.
- `--ww-theme-accent-1`: Selected and hovered states and transitions.
- `--ww-theme-accent-2`: States and transitions active in a simulation; hovered states.
- `--ww-widget-max`: Maximum width of the widget (default `2100px`).

**Editing config:** `label: Automaton` · `warningIgnorePattern: development` · `importFormats: .jff` · `exportFormats: .jff, image/svg+xml`

## Examples
Markup from the package's snippets: the most complete example of each widget variant, and one from each snippet. `…` marks a data URL shortened to its media type. Copy the structure and attribute encoding, then replace the content.

<details>
<summary>DFA (simple): <code>&lt;webwriter-automaton&gt;</code></summary>

```html
<webwriter-automaton>
  <script type="application/json" slot="data">
    {
      "format": "webwriter-automaton",
      "version": 1,
      "type": "dfa",
      "states": [
        {"id": 0, "label": "q0", "x": 0, "y": 0, "initial": true},
        {"id": 1, "label": "q1", "x": 150, "y": 0, "final": true}
      ],
      "transitions": [
        {"id": 0, "from": 0, "to": 1, "rules": [{"read": "a"}]},
        {"id": 1, "from": 1, "to": 1, "rules": [{"read": "a"}], "loopAngle": 90}
      ]
    }
  </script>
</webwriter-automaton>
```

</details>

<details>
<summary>DFA (complex): <code>&lt;webwriter-automaton&gt;</code></summary>

```html
<webwriter-automaton>
  <script type="application/json" slot="data">
    {
      "format": "webwriter-automaton",
      "version": 1,
      "type": "dfa",
      "states": [
        {"id": 0, "label": "q0", "x": -300, "y": 0, "initial": true},
        {"id": 1, "label": "q1", "x": -100, "y": 0},
        {"id": 2, "label": "q2", "x": -300, "y": 200, "final": true},
        {"id": 3, "label": "q3", "x": -100, "y": 200, "final": true}
      ],
      "transitions": [
        {"id": 0, "from": 0, "to": 1, "rules": [{"read": "a"}]},
        {"id": 1, "from": 1, "to": 3, "rules": [{"read": "a"}]},
        {"id": 2, "from": 3, "to": 2, "rules": [{"read": "a"}]},
        {"id": 3, "from": 1, "to": 2, "rules": [{"read": "b"}]},
        {"id": 4, "from": 2, "to": 0, "rules": [{"read": "a"}, {"read": "b"}]},
        {"id": 5, "from": 3, "to": 3, "rules": [{"read": "b"}], "loopAngle": 135},
        {"id": 6, "from": 0, "to": 0, "rules": [{"read": "b"}], "loopAngle": 0}
      ]
    }
  </script>
</webwriter-automaton>
```

</details>

<details>
<summary>NFA (simple): <code>&lt;webwriter-automaton&gt;</code></summary>

```html
<webwriter-automaton>
  <script type="application/json" slot="data">
    {
      "format": "webwriter-automaton",
      "version": 1,
      "type": "nfa",
      "states": [
        {"id": 0, "label": "q0", "x": 0, "y": 0, "initial": true},
        {"id": 1, "label": "q1", "x": 150, "y": 0, "final": true}
      ],
      "transitions": [
        {"id": 0, "from": 0, "to": 1, "rules": [{"read": ""}]},
        {"id": 1, "from": 0, "to": 0, "rules": [{"read": "a"}], "loopAngle": 0},
        {"id": 2, "from": 1, "to": 1, "rules": [{"read": "b"}], "loopAngle": 90}
      ]
    }
  </script>
</webwriter-automaton>
```

</details>

<details>
<summary>NFA (complex): <code>&lt;webwriter-automaton&gt;</code></summary>

```html
<webwriter-automaton>
  <script type="application/json" slot="data">
    {
      "format": "webwriter-automaton",
      "version": 1,
      "type": "nfa",
      "states": [
        {"id": 0, "label": "q0", "x": 0, "y": 0, "initial": true},
        {"id": 1, "label": "q1", "x": 170, "y": 0, "final": true},
        {"id": 2, "label": "q2", "x": 0, "y": -170},
        {"id": 3, "label": "q3", "x": 170, "y": -170},
        {"id": 4, "label": "q4", "x": 0, "y": 170},
        {"id": 5, "label": "q5", "x": 170, "y": 170}
      ],
      "transitions": [
        {"id": 0, "from": 0, "to": 1, "rules": [{"read": ""}]},
        {"id": 1, "from": 1, "to": 1, "rules": [{"read": "b"}]},
        {"id": 2, "from": 0, "to": 2, "rules": [{"read": "a"}]},
        {"id": 3, "from": 2, "to": 3, "rules": [{"read": "a"}]},
        {"id": 4, "from": 3, "to": 0, "rules": [{"read": "b"}]},
        {"id": 5, "from": 1, "to": 4, "rules": [{"read": "a"}]},
        {"id": 6, "from": 4, "to": 5, "rules": [{"read": "b"}]},
        {"id": 7, "from": 5, "to": 1, "rules": [{"read": "a"}]}
      ]
    }
  </script>
</webwriter-automaton>
```

</details>

<details>
<summary>PDA (simple): <code>&lt;webwriter-automaton&gt;</code></summary>

```html
<webwriter-automaton>
  <script type="application/json" slot="data">
    {
      "format": "webwriter-automaton",
      "version": 1,
      "type": "pda",
      "states": [
        {"id": 0, "label": "q0", "x": -160, "y": 0, "initial": true},
        {"id": 1, "label": "q1", "x": 0, "y": 0},
        {"id": 2, "label": "q2", "x": 160, "y": 0, "final": true}
      ],
      "transitions": [
        {"id": 0, "from": 0, "to": 1, "rules": [{"read": "", "stack": {"op": "none"}}]},
        {"id": 1, "from": 1, "to": 2, "rules": [{"read": "", "stack": {"op": "empty"}}]},
        {"id": 2, "from": 1, "to": 1, "rules": [{"read": "a", "stack": {"op": "pop", "symbol": "a"}}, {"read": "b", "stack": {"op": "pop", "symbol": "b"}}], "loopAngle": 0},
        {"id": 3, "from": 0, "to": 0, "rules": [{"read": "a", "stack": {"op": "push", "symbol": "a"}}, {"read": "b", "stack": {"op": "push", "symbol": "b"}}], "loopAngle": 0}
      ]
    }
  </script>
</webwriter-automaton>
```

</details>

<details>
<summary>PDA (complex): <code>&lt;webwriter-automaton&gt;</code></summary>

```html
<webwriter-automaton>
  <script type="application/json" slot="data">
    {
      "format": "webwriter-automaton",
      "version": 1,
      "type": "pda",
      "states": [
        {"id": 0, "label": "q0", "x": 0, "y": 0, "initial": true},
        {"id": 1, "label": "q1", "x": 200, "y": 0},
        {"id": 2, "label": "q2", "x": 200, "y": 200},
        {"id": 3, "label": "q3", "x": 0, "y": 200, "final": true}
      ],
      "transitions": [
        {"id": 0, "from": 0, "to": 1, "rules": [{"read": "", "stack": {"op": "push", "symbol": "$"}}]},
        {"id": 1, "from": 1, "to": 1, "rules": [{"read": "0", "stack": {"op": "push", "symbol": "0"}}, {"read": "1", "stack": {"op": "push", "symbol": "1"}}]},
        {"id": 2, "from": 1, "to": 2, "rules": [{"read": "", "stack": {"op": "none"}}]},
        {"id": 3, "from": 2, "to": 2, "rules": [{"read": "0", "stack": {"op": "pop", "symbol": "0"}}, {"read": "1", "stack": {"op": "pop", "symbol": "1"}}], "loopAngle": 135},
        {"id": 4, "from": 2, "to": 3, "rules": [{"read": "", "stack": {"op": "pop", "symbol": "$"}}]}
      ]
    }
  </script>
</webwriter-automaton>
```

</details>

## Snippets
Examples and templates that WebWriter inserts as they are: DFA (simple) (`@webwriter/automaton/snippets/dfa-simple.html`), DFA (complex) (`@webwriter/automaton/snippets/dfa-complex.html`), NFA (simple) (`@webwriter/automaton/snippets/nfa-simple.html`), NFA (complex) (`@webwriter/automaton/snippets/nfa-complex.html`), PDA (simple) (`@webwriter/automaton/snippets/pda-simple.html`), PDA (complex) (`@webwriter/automaton/snippets/pda-complex.html`).

*Attributes configure a widget in HTML; properties, methods and events are its JavaScript API. Signals are values a widget publishes; a widget with an id publishes them as `#id[signal]`, which another widget's effect attribute reads. Editing config describes how [WebWriter](https://webwriter.app) treats the widget.*
<!-- webwriter:reference:end -->

---
*Generated with @webwriter/build@1.16.0*
