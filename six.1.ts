#!/usr/bin/env node

import { Console, Effect } from "effect";
import { readFile } from "node:fs/promises";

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

const printGrid = (grid: number[][]) => {
    const maxNumber = grid.reduce((s, row) => Math.max(s, ...row), 0);
    const padding = new String(maxNumber).length + 2;
    for (const row of grid) {
        console.log(row.map((n) => String(n).padStart(padding)).join(" ^ "));
    }
};

const loadGraphFile = (
    graphFile: string,
): Effect.Effect<Map<number, Set<number>>, Error> =>
    Effect.tryPromise({
        try: (signal) => readFile(graphFile, { encoding: "utf8", signal }),
        catch: (error) =>
            error instanceof Error ? error : new Error(String(error)),
    }).pipe(Effect.map(parseGraph));

const safeSet = (
    finalGrid: number[][],
    x: number,
    y: number,
    value: number,
): number[][] => {
    if (finalGrid[x]) {
        finalGrid[x][y] = value;
    } else {
        finalGrid[x] = [];
        finalGrid[x][y] = value;
    }
    return finalGrid;
};

const makeGrid = (graph: Map<number, Set<number>>): number[][] => {
    const nodeSet = new Set(graph.keys());
    const dim = Math.sqrt(nodeSet.size);
    const firstCorner = Array.from(nodeSet).find(
        (x) => graph.get(x)?.size == 2,
    );
    if (!firstCorner) {
        throw Error("couldn't find corner");
    }

    // arbitrarily choose next edge
    const [next] = Array.from(graph.get(firstCorner) ?? []);
    let finalGrid: number[][] = [[firstCorner]];
    nodeSet.delete(firstCorner);
    let curr: number | null = next;
    let [x, y] = [1, 0];
    let rowHead: number | null = firstCorner;
    console.log("rowhead: " + rowHead);
    while (curr && rowHead) {
        console.log("saving ", x, y, curr);
        console.log("finalGrid before:");
        printGrid(finalGrid);
        finalGrid = safeSet(finalGrid, x, y, curr);
        console.log("finalGrid after:");
        printGrid(finalGrid);
        nodeSet.delete(curr);
        // candidates for next
        const candidates: Set<number> = (
            graph.get(curr) ?? new Set()
        ).intersection(nodeSet);
        const candidateArray = Array.from(candidates);

        if (candidateArray.length < 2 && y + 1 < dim) {
            const rowHeadConnections: Set<number> = (
                graph.get(rowHead) ?? new Set()
            ).intersection(nodeSet);
            const rowHeadConnectionArray = Array.from(rowHeadConnections);
            console.log(
                "rowHeadConnectionArray: " + rowHeadConnectionArray.join(),
            );
            const [nextRowHead] = rowHeadConnectionArray.sort(
                (a, b) =>
                    (graph.get(a) ?? new Set()).intersection(nodeSet).size -
                    (graph.get(b) ?? new Set()).intersection(nodeSet).size,
            );
            curr = nextRowHead && nodeSet.has(nextRowHead) ? nextRowHead : null;
            console.log("nextRowHead: " + nextRowHead);

            [x, y] = [0, y + 1];
            rowHead = curr;
            continue;
        }

        let nextNodeCandidate: number | null = null;
        if (finalGrid[x + 1] && finalGrid[x + 1][y - 1]) {
            const connectedNode = finalGrid[x + 1][y - 1];
            [nextNodeCandidate] = (graph.get(curr) ?? new Set())
                .intersection(graph.get(connectedNode) ?? new Set())
                .intersection(nodeSet);
        }

        if (!nextNodeCandidate) {
            const [hasFewestConnections] = candidateArray.sort(
                (a, b) =>
                    (graph.get(a) ?? new Set()).intersection(nodeSet).size -
                    (graph.get(b) ?? new Set()).intersection(nodeSet).size,
            );
            nextNodeCandidate = nodeSet.has(hasFewestConnections)
                ? hasFewestConnections
                : null;
        }

        console.log("nextNodeCandidate: " + nextNodeCandidate);
        curr = nextNodeCandidate;
        x = x + 1;
    }

    return finalGrid;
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

    const theGrid = makeGrid(graphMap);
    printGrid(theGrid);

    const failures = 0;
    if (failures > 0) {
        process.exitCode = 1;
        return;
    }
});

await Effect.runPromise(main);
