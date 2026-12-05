#!/usr/bin/env node

import { Console, Effect } from "effect";
import { readFile } from "node:fs/promises";

const GRASS = ".";
const TREE = "#";

type Tile = typeof GRASS | typeof TREE;
type Point = [number, number];
type Square = [Point, number]; // top left and dimension

const isTree = (forest: Tile[][], point: Point): boolean => {
    const [x, y] = point;
    return forest[y]?.[x] === TREE;
};

const isSquareInForest = (forest: Tile[][], square: Square): boolean => {
    const [[x, y], dimension] = square;
    const a = [x, y] as Point;
    const b = [x + dimension, y] as Point;
    const c = [x + dimension, y + dimension] as Point;
    const d = [x, y + dimension] as Point;
    return isTree(forest, a) && isTree(forest, b) && isTree(forest, c) && isTree(forest, d);
};

const squaresFromTree = (forest: Tile[][], topLeftTree: Point): Square[] => {
    const [x, y] = topLeftTree;
    const row = forest[y];

    return row.slice(x + 1).flatMap((cell, colIndex) => {
        if (cell === TREE) {
            const possibleSquare: Square = [topLeftTree, colIndex + 1];
            if (isSquareInForest(forest, possibleSquare)) {
                return [possibleSquare];
            }
        }
        return [];
    });
};

const countAllSquares = (forest: Tile[][]): number => {
    const trees = forest.flatMap((row, y) => {
        return row.flatMap((cell, x) =>
            cell === TREE ? [[x, y] as Point] : [],
        );
    });
    return trees.reduce((acc, tree) => {
        const squares = squaresFromTree(forest, tree);
        return acc + squares.length;
    }, 0);
};

const parseTileMap = (data: string): Tile[][] =>
    data
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "")
        .map((line) =>
            line.split("").map((char) => (char === TREE ? TREE : GRASS)),
        );

const loadTileMap = (mapFile: string): Effect.Effect<Tile[][], Error> =>
    Effect.tryPromise({
        try: (signal) => readFile(mapFile, { encoding: "utf8", signal }),
        catch: (error) =>
            error instanceof Error ? error : new Error(String(error)),
    }).pipe(Effect.map(parseTileMap));

export const testMaps: readonly { forest: string; count: number }[] = [
    {
        forest: `#...#
.....
.....
.....
#...#`,
        count: 1,
    },
    {
        forest: `.#..#
.....
.....
.#..#
.....`,
        count: 1,
    },
    {
        forest: `.....
.....
.##..
.##..
.....`,
        count: 1,
    },
    {
        forest: `#.###
.##.#
##.##
.#.#.
.##.#`,
        count: 1,
    },
    {
        forest: `#..#
.##.
.##.
#..#`,
        count: 2,
    },
    {
        forest: `#...#
.....
..#.#
.....
#.#.#`,
        count: 2,
    },
    {
        forest: `#...#..
.......
..#...#
.......
#...#..
.......
..#...#`,
        count: 2,
    },
    {
        forest: `.##..
.##.#
.....
#.##.
..##.`,
        count: 2,
    },
    {
        forest: `#.#.#
.....
#.#.#
.....
#.#.#`,
        count: 5,
    },
    {
        forest: `#####
#####
#####
#####
#####`,
        count: 30,
    },
];

const main = Effect.gen(function* () {
    let failures = 0;
    for (const [index, { forest, count }] of testMaps.entries()) {
        const actual = countAllSquares(parseTileMap(forest));
        if (actual !== count) {
            failures += 1;
            yield* Console.error(
                `Test ${index + 1}: expected ${count} squares, got ${actual}\n${forest}`,
            );
        }
    }

    if (failures > 0) {
        process.exitCode = 1;
        return;
    }

    yield* Console.log(`All ${testMaps.length} map tests passed.`);

    const mapFile = process.argv[2];
    if (mapFile !== undefined) {
        const forest = yield* loadTileMap(mapFile);
        yield* Console.log(`Total squares: ${countAllSquares(forest)}`);
    }
});

await Effect.runPromise(main);
