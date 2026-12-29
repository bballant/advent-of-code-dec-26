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

const loadGraphFile = (graphFile: string): Effect.Effect<string, Error> =>
    Effect.tryPromise({
        try: (signal) => readFile(graphFile, { encoding: "utf8", signal }),
        catch: (error) =>
            error instanceof Error ? error : new Error(String(error)),
    }).pipe(Effect.map((data) => data));

const safeSet = (
    finalGrid: number[][],
    x: number,
    y: number,
    value: number,
) => {
    if (finalGrid[y]) {
        finalGrid[y][x] = value;
    } else {
        finalGrid[y] = [];
        finalGrid[y][x] = value;
    }
};

const makeGrid = (graph: Map<number, Set<number>>): number[][] => {
    const nodeSet = new Set(graph.keys());
    const gridDim = Math.sqrt(nodeSet.size);
    const grid: number[][] = [[]];

    const firstCorner = Array.from(nodeSet).find(
        (x) => graph.get(x)?.size == 2,
    );
    if (!firstCorner) {
        throw Error("couldn't find corner");
    }
    safeSet(grid, 0, 0, firstCorner);
    nodeSet.delete(firstCorner);

    // arbitrarily choose next edge
    const [next] = Array.from(graph.get(firstCorner) ?? []);

    let curr: number = next;
    let rowHead: number = firstCorner;

    for (let y = 0; y < gridDim; y++) {
        for (let x = 0; x < gridDim; x++) {
            if (y == 0 && x == 0) {
                // skip the very first corner
                continue;
            }

            safeSet(grid, x, y, curr);
            nodeSet.delete(curr);

            if (x + 1 == gridDim) {
                // at the edge, find curr on next line
                const rowHeadConnections: Set<number> = (
                    graph.get(rowHead) ?? new Set()
                ).intersection(nodeSet);

                // unless bottom edge, when filtering out already placed nodes,
                // there should only be one unplaced connection
                const [nextRowHead] = Array.from(rowHeadConnections);
                if (!nextRowHead) {
                    continue;
                }
                curr = nextRowHead;
                rowHead = nextRowHead;
                continue;
            }

            const nextConnectionSet: Set<number> = (
                graph.get(curr) ?? new Set()
            ).intersection(nodeSet);
            const nextConnections = Array.from(nextConnectionSet);

            if (y + 1 == gridDim) {
                const [nextNode] = nextConnections;
                if (!nextNode) {
                    continue;
                }
                curr = nextNode;
                continue;
            }

            const [cool] = nextConnections.sort((a, b) => {
                const connectionsA = graph.get(a) ?? new Set();
                const connectionsB = graph.get(b) ?? new Set();
                const connectionsPlacedA = connectionsA.difference(nodeSet);
                const connectionsPlacedB = connectionsB.difference(nodeSet);
                // get one with most connections place or fewest total connections
                if (connectionsPlacedA.size != connectionsPlacedB.size) {
                    // one with most places goes first
                    return connectionsPlacedB.size - connectionsPlacedA.size;
                } else {
                    // one with fewest connections otherwise
                    return connectionsA.size - connectionsB.size;
                }
            });
            if (!cool) {
                continue;
            }
            curr = cool;
        }
    }
    return grid;
};

const testGraph = `7-8
6-9,8
1-4,6
5-7,6,2
9-2,4
3-1
8-3
`;

const findCoordsOfValue = (
    grid: number[][],
    value: number,
): [number, number] | null => {
    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[y].length; x++) {
            if (grid[y][x] === value) {
                return [x, y];
            }
        }
    }
    return null;
};

const main = Effect.gen(function* () {
    const graphMap = parseGraph(testGraph);

    Array.from(graphMap.entries()).forEach(([n, setN]) => {
        console.log(`~ ${n}-${Array.from(setN).join()} ~`);
    });

    yield* Console.log(`We are ok.`);

    const theGrid = makeGrid(graphMap);
    const gridDim = theGrid.length;

    console.log(theGrid[Math.floor(gridDim / 2)][Math.floor(gridDim / 2)]);

    const newGraph = yield* loadGraphFile("six.input.txt");
    const newGraphMap = parseGraph(newGraph);
    const theNewGrid = makeGrid(newGraphMap);
    const newGridDim = theNewGrid.length;
    const midpoint = Math.floor(newGridDim / 2);

    yield* Console.log("The new value is... ", theNewGrid[midpoint][midpoint]);

    const one = findCoordsOfValue(theNewGrid, 1);

    yield* Console.log(one);

    const failures = 0;
    if (failures > 0) {
        process.exitCode = 1;
        return;
    }
});

await Effect.runPromise(main);
