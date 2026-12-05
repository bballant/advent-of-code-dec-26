#!/usr/bin/env node

import { Console, Effect } from "effect";
import { readFile } from "node:fs/promises";

const GRASS = ".";
const TREE = "#";

type Tile = typeof GRASS | typeof TREE;
type Point = [number, number];
type Vector = [number, number]; // represents a 2 dimensional distance
type Square = [Point, Vector]; // top left and vector representing the square's dimensions

const isTree = (forest: Tile[][], point: Point): boolean => {
    const [x, y] = point;
    return forest[y]?.[x] === TREE;
};

const rotateVector = (vector: Vector): Vector => {
    const [dx, dy] = vector;
    return [-dy, dx];
}

const isSquareInForest = (forest: Tile[][], squareV: Square): boolean => {
    const [[x, y], [dx, dy]] = squareV;
    const a = [x, y] as Point;
    const b = [x + dx, y + dy] as Point;

    const [dxc, dyc] = rotateVector([dx, dy])
    const c = [b[0] + dxc, b[1] + dyc] as Point;

    const [dxd, dyd] = rotateVector([dxc, dyc]);
    const d = [c[0] + dxd, c[1] + dyd] as Point;

    return isTree(forest, a) && isTree(forest, b) && isTree(forest, c) && isTree(forest, d);
}

const squaresFromTree = (forest: Tile[][], topLeftTree: Point): Square[] => {
    const [x, y] = topLeftTree;

    return forest.slice(y).flatMap((row, rowIndex) => {
        return row.slice(x).flatMap((cell, colIndex) => {
            // trees along top of edge are part of this square
            // but trees directly below focal tree can't be part of this square
            if (colIndex > 0 && cell === TREE) {
                const possibleSquare: Square = [topLeftTree, [colIndex, rowIndex]];
                if (isSquareInForest(forest, possibleSquare)) {
                    return [possibleSquare];
                }
            }
            return [];
        })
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
        forest: `.#...
....#
.....
#....
...#.`,
        count: 1,
    },
    {
        forest: `..#..
.....
#...#
.....
..#..`,
        count: 1,
    },
    {
        forest: `....#..
.......
#......
.......
......#
.......
..#....`,
        count: 1,
    },
    {
        forest: `#..#..#
.......
.......
#..#..#
.......
.......
#..#..#`,
        count: 6,
    },
    {
        forest: `..#....
....#..
.#....#
...#...
#....#.
..#....
....#..`,
        count: 6,
    },
    {
        forest: `#.###
.##.#
##.##
.#.#.
.##.#`,
        count: 5,
    },
    {
        forest: `#######
#######
#######
#######
#######
#######
#######`,
        count: 196,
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
