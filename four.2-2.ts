#!/usr/bin/env node

import { Console, Effect } from "effect";
import { readFile } from "node:fs/promises";

const Colors = ["r", "o", "y", "g", "b", "v", "?"] as const;
type Color = (typeof Colors)[number];

const isColor = (char: string): char is Color =>
    Colors.some((color) => color === char);

const toColorArray = (barcode: string): Color[] => {
    const characters = Array.from(barcode);
    if (characters.every(isColor)) {
        return characters;
    }
    throw new Error("Invalid barcode");
}

const areGroupsEqual = (groupA: Color[], groupB: Color[]): boolean => {
    return Array.from({ length: Math.max(groupA.length, groupB.length) }).reduce<boolean>((acc, _, i) => {
        return (
            acc &&
            (!groupA[i] ||
                !groupB[i] ||
                groupA[i] === "?" ||
                groupB[i] === "?" ||
                groupA[i] === groupB[i])
        );

    }, true);
}

const testCycleOfSize = (barcode: string, size: number): boolean => {
    const barcodeArray = toColorArray(barcode);
    const allGroups = barcodeArray.reduce<Color[][]>((acc: Color[][], color: Color) => {
        const [firstGroup, ...restGroups] = acc;
        const [currGroup, ...foundGroups] = firstGroup.length >= size ? [[], firstGroup, ...restGroups] : acc;
        currGroup.push(color);
        return [currGroup, ...foundGroups];
    }, [[]]).reverse(); //reverse at end because we built it backwards
    return allGroups.reduce<boolean>((acc, testGroup) => {
        return acc && allGroups.every(baseGroup => areGroupsEqual(baseGroup, testGroup))
    }, true);
}

const findMinCycleSize = (barcode: string): number => {
    return Array.from({ length: barcode.length }).map((_, i) => i + 1).find((n) => {
        return testCycleOfSize(barcode, n)
    }) ?? barcode.length;
}

const loadFile = (mapFile: string): Effect.Effect<string[], Error> =>
    Effect.tryPromise({
        try: (signal) => readFile(mapFile, { encoding: "utf8", signal }),
        catch: (error) =>
            error instanceof Error ? error : new Error(String(error)),
    }).pipe(Effect.map((data) => data.split("\n")));

export const testBarcodes: readonly { input: string; expected: number }[] = [
    { input: "rgbrgbrgbr", expected: 3 },
    { input: "?rv", expected: 2 },
    { input: "o??v???y", expected: 5 },
    { input: "??bg?v??", expected: 4 },
    { input: "??b?????", expected: 1 },
    { input: "???", expected: 1 },
];

const main = Effect.gen(function* () {
    let failures = 0;

    for (const [index, { input, expected }] of testBarcodes.entries()) {
        const actual = findMinCycleSize(input);
        yield* Console.log(`cool ${input} ${input.slice(0, actual)} ${actual}`)
        if (actual !== expected) {
            failures += 1;
            yield* Console.error(
                `Test ${index + 1} (${input}): expected ${expected}, got ${actual}`,
            );
        }
    }
    if (failures > 0) {
        process.exitCode = 1;
        return;
    }

    yield* Console.log(`All ${testBarcodes.length} barcode tests passed.`);

    // load and run test file if it exists
    const barcodeFile = process.argv[2];
    if (barcodeFile !== undefined) {
        const barcodes = yield* loadFile(barcodeFile);
        const totalInstructions = barcodes.reduce((acc, currCode) => {
            console.log(`${currCode}`);
            if (currCode.length === 0) {
                return acc;
            }
            const minCycle = findMinCycleSize(currCode);
            console.log(`${acc + minCycle}, ${minCycle}`);
            return acc + minCycle;
        }, 0)
        yield* Console.log(`Total instruction: ${totalInstructions}`);

        const bigOne = barcodes.join('');
        const minCycle = findMinCycleSize(bigOne);
        const bigOneInstructions = minCycle;
        yield* Console.log(`Big one instruction: ${bigOneInstructions}`);
    }
});

await Effect.runPromise(main);
