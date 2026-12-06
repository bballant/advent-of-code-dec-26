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
    const firstColors = currColors.length === 0 ? new Set(['r']) : new Set(currColors);
    const restColors = Colors.filter((v) => !firstColors.has(v));

    const doColorLoop = (testColors: Color[], nextColors: Color[], patternLen: number) => {
        if (patternLen > barcode.length) {
            console.log(barcode.length, patternLen);
            throw Error("We've made a mistake")
        }
        // make every combo of colors given input colors and passed len
        const colorPatterns: Color[][] = mkColorPatterns(testColors, patternLen);
        const foundCycle = colorPatterns.find((pattern) => isPatternRepeatable(barcode, pattern));
        if (foundCycle) {
            return foundCycle.join('');
        }
        const [nextColor, ...newNextColors] = nextColors;
        const newTestColors = [...testColors, nextColor];
        return doColorLoop(newTestColors, newNextColors, patternLen + 1);
    }

    const newTestColors = Array.from(firstColors);
    return doColorLoop(newTestColors, restColors, newTestColors.length);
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

    yield* Console.log(isPatternRepeatable("???", ['r']));
    yield* Console.log(isPatternRepeatable("rgbrgbrgbr", ['r', 'g', 'b']));
    yield* Console.log("-------------------------------");

    yield* Console.log(isPatternRepeatable("gyg?r??o", ['g', 'y', 'g', 'x'])); ///gyg?r??o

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

        //const bigOne = barcodes.join('');
        //const minCycle = findMinCycle(bigOne);
        //const totalInstructions = minCycle.length;
        yield* Console.log(`Total instruction: ${totalInstructions}`);
    }
});

await Effect.runPromise(main);
