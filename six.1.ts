#!/usr/bin/env node

import { Console, Effect } from "effect";
import { readFile } from "node:fs/promises";

const Buttons = [
    "[9]",
    "[*9]",
    "[/2]",
    "[1->9]",
    "[oct]",
    "[bksp]",
    "[5]",
    "[/3]",
    "[0->1]",
    "[*7]",
] as const;
type Button = (typeof Buttons)[number];

const TestButtons: Button[] = [
    "[9]",
    "[*9]",
    "[/2]",
    "[1->9]",
    "[oct]",
    "[bksp]",
];

const Part1Buttons: Button[] = [
    "[1->9]",
    "[5]",
    "[/3]",
    "[0->1]",
    "[oct]",
    "[9]",
    "[*7]",
    "[bksp]",
    "[*9]",
];

const runButton = (input: number, button: Button): number => {
    switch (button) {
        case "[5]":
            return input * 10 + 5;
        case "[9]":
            return input * 10 + 9;
        case "[*7]":
            return input * 7;
        case "[*9]":
            return input * 9;
        case "[/2]":
            return Math.floor(input / 2);
        case "[/3]":
            return Math.floor(input / 3);
        case "[0->1]": {
            const inputStr = String(input).replaceAll("0", "1");
            return Number(inputStr);
        }
        case "[1->9]": {
            const inputStr = String(input).replaceAll("1", "9");
            return Number(inputStr);
        }
        case "[oct]": {
            // https://en.wikipedia.org/wiki/Octal
            const octStr = input.toString(8);
            return Number(octStr);
        }
        case "[bksp]":
            return Math.floor(input / 10);
    }
};

const runProgram = (input: number, program: readonly Button[]): number =>
    program.reduce((acc, button) => runButton(acc, button), input);

const allNextPrograms = (
    buttons: readonly Button[],
    currPrograms: Button[][],
): Button[][] => {
    return currPrograms.flatMap((program) => {
        return buttons.map((b) => [...program, b]);
    });
};

const allGoodValues = (buttons: readonly Button[]): Set<number> => {
    const pkey = (program: Button[]): string => program.join("");

    const allVals = new Set<number>();
    let currPrograms = buttons.map((b) => [b]);
    while (currPrograms.length > 0) {
        const goodPrograms: Button[][] = [];
        currPrograms.forEach((program) => {
            const currVal = runProgram(0, program);
            if (!allVals.has(currVal) && currVal < 10000) {
                allVals.add(currVal);
                goodPrograms.push(program);
                console.log(`${pkey(program)},  ${currVal}`);
            }
        });
        currPrograms = allNextPrograms(buttons, goodPrograms);
    }
    return allVals;
};

const sumAllGoodNumbers = (buttons: readonly Button[]): number => {
    const uniqueNums = Array.from(allGoodValues(buttons));
    return uniqueNums.reduce((sum, x) => sum + x, 0);
};

export const testPrograms: readonly {
    program: readonly Button[];
    expected: number;
}[] = [
    { program: [], expected: 0 },
    { program: ["[9]", "[oct]", "[bksp]"], expected: 1 },
    { program: ["[9]", "[/2]", "[/2]"], expected: 2 },
    { program: ["[9]", "[/2]"], expected: 4 },
    { program: ["[9]", "[oct]", "[/2]"], expected: 5 },
    { program: ["[9]", "[*9]", "[bksp]"], expected: 8 },
    { program: ["[9]"], expected: 9 },
    { program: ["[9]", "[oct]"], expected: 11 },
    { program: ["[9]", "[oct]", "[oct]"], expected: 13 },
    { program: ["[9]", "[/2]", "[*9]"], expected: 36 },
    { program: ["[9]", "[*9]", "[/2]"], expected: 40 },
    { program: ["[9]", "[9]", "[/2]"], expected: 49 },
    { program: ["[9]", "[*9]"], expected: 81 },
    { program: ["[9]", "[*9]", "[1->9]"], expected: 89 },
    { program: ["[9]", "[9]"], expected: 99 },
    { program: ["[9]", "[oct]", "[9]"], expected: 119 },
    { program: ["[9]", "[*9]", "[oct]"], expected: 121 },
    { program: ["[9]", "[9]", "[oct]"], expected: 143 },
    { program: ["[9]", "[*9]", "[*9]"], expected: 729 },
    { program: ["[9]", "[*9]", "[9]"], expected: 819 },
    { program: ["[9]", "[9]", "[*9]"], expected: 891 },
    { program: ["[9]", "[9]", "[9]"], expected: 999 },
];

const parseGraph = (graphLines: string): Map<number, Set<number>> => {
    return graphLines
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "")
        .reduce<Map<number, Set<number>>>((acc, line) => {
            const newAcc = new Map(acc);
            const [kStr, tsStr] = (line ?? "").split("-");
            if (!kStr) {
                return newAcc;
            }
            const key = Number(kStr.trim());
            const targetList = (tsStr ?? "")
                .split(",")
                .map((s) => Number(s.trim()));

            // update accumulator map w/ two-way connections
            targetList.forEach((target) => {
                newAcc.set(key, (newAcc.get(key) ?? new Set()).add(target));
                newAcc.set(target, (newAcc.get(target) ?? new Set()).add(key));
            });
            return newAcc;
        }, new Map<number, Set<number>>());
};

const loadGraphFile = (
    graphFile: string,
): Effect.Effect<Map<number, Set<number>>, Error> =>
    Effect.tryPromise({
        try: (signal) => readFile(graphFile, { encoding: "utf8", signal }),
        catch: (error) =>
            error instanceof Error ? error : new Error(String(error)),
    }).pipe(Effect.map(parseGraph));

const makeGrid = (graph: Map<number, Set<number>>): number[][] => {
    const nodeSet = new Set(graph.keys());
    const firstCorner = Array.from(nodeSet).find(
        (x) => graph.get(x)?.size == 2,
    );
    if (!firstCorner) {
        throw Error("couldn't find corner");
    }

    // arbitrarily choose edges
    const [top, left] = Array.from(graph.get(firstCorner) ?? []);
    // start final grid w/ corner set
    const finalGrid: number[][] = [[firstCorner, top], [left]];
    nodeSet.delete(firstCorner);
    nodeSet.delete(left);

    // start on top, next node
    let currNode: number | null = top;
    const [x, y] = [1, 0];
    while (currNode) {
        finalGrid[x][y] = currNode;
        nodeSet.delete(currNode);
        const children = graph.get(currNode);
        if (!children) {
            currNode = null;
            continue;
        }

        const unplacedChildren = (children ?? new Set()).intersection(nodeSet);

        if (unplacedChildren.size === 2) {
            // get next row down
            const nextDown = finalGrid[x - 1][y + 1];
            if (!nextDown) {
                // some sort of problem
                currNode = null;
                continue;
            }

            const unplacedNextDown = (
                graph.get(nextDown) ?? new Set()
            ).intersection(nodeSet);

            finalGrid[x + 1][y] = nodeA;
            finalGrid[x][y + 1] = nodeB;
            const [nodeC] = Array.from(
                graph
                    .get(nodeA)
                    ?.intersection?.(graph.get(nodeB) ?? new Set()) ?? [],
            );
        }
    }
    return [];
};

const testGraph = `7-8
6-9,8
1-4,6
5-7,6,2
9-2,4
3-1
8-3
`;

const main = Effect.gen(function* () {
    const graphMap = parseGraph(testGraph);

    Array.from(graphMap.entries()).forEach(([n, setN]) => {
        console.log(`~ ${n}-${Array.from(setN).join()} ~`);
    });

    yield* Console.log(`We are ok.`);

    const failures = 0;
    if (failures > 0) {
        process.exitCode = 1;
        return;
    }
});

await Effect.runPromise(main);
