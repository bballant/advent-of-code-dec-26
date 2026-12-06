#!/usr/bin/env node

import { Console, Effect } from "effect";
import { readFile } from "node:fs/promises";

const Colors = ["r", "o", "y", "g", "b", "v"];
type Color = (typeof Colors)[number];

const minCycle = (barcode: string): string => {
    const testCycle = (len: number) => {
        const pattern = barcode.slice(0, len);
        return Array.from(barcode)
            .map((c, i) => c === pattern.charAt(i % pattern.length))
            .reduce((acc, charMatches) => acc && charMatches);
    }
    const cycleLength = Array.from(barcode)
        .flatMap((_, len) => testCycle(len) ? [len] : [])[0]
        ?? barcode.length;
    return barcode.slice(0, cycleLength);
}

const allPossibleColorCodes = (rawBarcode: string, colors: Color[]): Color[][] => {
    const doLoop = (acc: Color[][], raw: string[]): Color[][] => {
        if (raw.length === 0) {
            return acc;
        }
        const [currC, ...restRaw] = raw;
        // color is already set, add to acc
        if (currC !== '?') {
            if (acc.length === 0 || acc[0].length === 0) {
                return doLoop([[currC]], restRaw);
            } else {
                return doLoop(acc.map(partial => [...partial, currC]), restRaw);
            }
        }
        // currC is a "?"
        if (acc.length === 0 || acc[0].length === 0) {
            return doLoop(colors.map(c => [c]), restRaw);
        }
        // make new word w/ all available colors
        const newAcc = acc.flatMap( partial => {
            return colors.map(c => [...partial, c]);
        })
        return doLoop(newAcc, restRaw);
    }
    return doLoop([], Array.from(rawBarcode));
}

const findMinCycle = (barcode: string): string => {
    const colorSet = new Set(Colors);
    const currColors = Array.from(barcode).filter(c => colorSet.has(c));
    const firstColors = currColors.length === 0 ? ['r'] : currColors;
    const firstColorSet = new Set(firstColors);
    const restColors = Colors.filter((v) => !firstColorSet.has(v));
    const doColorLoop = (currMin: string, testColors: Color[], nextColors: Color[]) => {
        if (nextColors.length === 0) {
            return currMin;
        }
        const combos = allPossibleColorCodes(barcode, testColors);
        const maybeMin = combos.reduce((acc, testCode) => {
            const cyc = minCycle(testCode.join(''));
            return acc.length - cyc.length > 0 ? cyc : acc;
        }, barcode);
        const newMin = currMin.length - maybeMin.length > 0 ? maybeMin : currMin;
        const [nextColor, ...newNextColors] = nextColors;
        const newTestColors = [...testColors, nextColor];
        return doColorLoop(newMin, newTestColors, newNextColors);
    }
    return doColorLoop(barcode, firstColors, restColors);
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
            if (currCode.length === 0) {
                return acc;
            }
            const minCycle = findMinCycle(currCode);
            console.log(`${acc + minCycle.length}, ${minCycle}, ${currCode}`);
            return acc + minCycle.length;
        }, 0)

        yield* Console.log(`Total instruction: ${totalInstructions}`);
    }
});

await Effect.runPromise(main);
