#!/usr/bin/env node

import { Console, Effect } from "effect";
import { readFile } from "node:fs/promises";

const Colors = ["r", "o", "y", "g", "b", "v"];
type Color = (typeof Colors)[number];

const codePatternCheck = (barcodePart: string, pattern: Color[]): boolean => {
    return Array.from(barcodePart).reduce((acc, c, i) => {
        return acc && (c === '?' || c === pattern[i]);
    }, true);
}

const isPatternRepeatable = (barcode: string, pattern: Color[]): boolean => {
    return Array.from(barcode).reduce((acc, _, i) => {
        if (i % pattern.length != 0) {
            return acc;
        }
        const endIndex = Math.min(i + pattern.length, barcode.length)
        const size = endIndex - i;
        return acc && codePatternCheck(barcode.slice(i, endIndex), pattern.slice(0, size));
    }, true);
}

const mkColorPatterns = (testColors: Color[], len: number): Color[][] => {
    return Array.from({ length: len }).reduce<Color[][]>(acc => {
        return acc.flatMap(partial => testColors.map(color => [...partial, color]));
    }, [[]] as Color[][]);
};

const findMinCycle = (barcode: string): string => {
    const colorSet = new Set(Colors);
    const currColors = Array.from(barcode).filter(c => colorSet.has(c));
    const testColors = Array.from(currColors.length === 0 ? new Set(['r']) : new Set(currColors));
    const minCycle = Array.from({ length: barcode.length }).reduce<string | null>((acc, _, i) => {
        if (acc || i >= barcode.length) {
            return acc;
        }
        const patterns = mkColorPatterns(testColors, i + 1);
        const foundCycle = patterns.find(pattern => isPatternRepeatable(barcode, pattern));
        if (foundCycle) {
            return foundCycle.join('');
        }
        return null;
    }, null);

    if (!minCycle) {
        throw Error("Could not find cycle!");
    }
    return minCycle;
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
        const minCycle = findMinCycle(input);
        const actual = minCycle.length;
        yield* Console.log(`cool ${input} ${minCycle} ${actual}`)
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
            const minCycle = findMinCycle(currCode);
            console.log(`${acc + minCycle.length}, ${minCycle}`);
            return acc + minCycle.length;
        }, 0)
        yield* Console.log(`Total instruction: ${totalInstructions}`);

        const bigOne = barcodes.join('');
        const minCycle = findMinCycle(bigOne);
        const bigOneInstructions = minCycle.length;
        yield* Console.log(`Big one instruction: ${bigOneInstructions}`);
    }
});

await Effect.runPromise(main);
