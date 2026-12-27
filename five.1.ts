#!/usr/bin/env node

import { Console, Effect } from "effect";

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

const allProgramsOfLength = (
    buttons: readonly Button[],
    ofLength: number,
): Button[][] => {
    return Array.from({ length: ofLength }).reduce<Button[][]>(
        (cool) => {
            return cool.flatMap((program) =>
                buttons.map((b) => [...program, b]),
            );
        },
        [[]],
    );
};

const allProgramsUpTo = (
    buttons: readonly Button[],
    upTo: number,
): Button[][] => {
    return Array.from({ length: upTo }).reduce<Button[][]>((acc, _, i) => {
        return [...acc, ...allProgramsOfLength(buttons, i + 1)];
    }, []);
};

const allPossibleNumbers = (
    buttons: readonly Button[],
    maxPresses: number,
): Map<string, number> => {
    const allPrograms = allProgramsUpTo(buttons, maxPresses);
    //console.log(allPrograms.slice(0, 20));
    console.log(
        `Number of programs found up to ${maxPresses}: ${allPrograms.length}`,
    );
    return allPrograms.reduce<Map<string, number>>((acc, program) => {
        return new Map(acc).set(program.join(""), runProgram(0, program));
    }, new Map());
};

const reverseMap = (input: Map<string, number>): Map<number, string[]> => {
    return Array.from(input.entries()).reduce<Map<number, string[]>>(
        (acc, entry) => {
            const [k, v] = entry;
            return acc.get(v)
                ? new Map(acc).set(v, [...(acc.get(v) ?? []), k])
                : new Map(acc).set(v, [k]);
        },
        new Map<number, string[]>(),
    );
};

const sumAllPossibleNumbers = (
    buttons: readonly Button[],
    maxPresses: number,
): number => {
    const programResultMap = allPossibleNumbers(buttons, maxPresses);
    const allNums = Array.from(programResultMap.values());
    const uniqueNums = Array.from(new Set(allNums));
    console.log(`${allNums.length} -- ${uniqueNums.length}`);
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

const main = Effect.gen(function* () {
    let failures = 0;
    const acc = [];
    for (const [index, { program, expected }] of testPrograms.entries()) {
        const actual = runProgram(0, program);
        if (actual !== expected) {
            failures += 1;
            yield* Console.error(
                `Test ${index + 1} (${program.join("") || "no buttons pushed"}): expected ${expected}, got ${actual}`,
            );
        } else {
            acc.push(actual);
        }
    }
    if (failures > 0) {
        process.exitCode = 1;
        return;
    }

    const testTotal = Array.from(new Set(acc)).reduce((sum, x) => sum + x);
    yield* Console.log(
        `All ${testPrograms.length} program tests passed with ${testTotal} as value.`,
    );
    yield* Console.log(
        `Sum of all possible numbers is ${sumAllPossibleNumbers(Part1Buttons, 3)}.`,
    );
});

await Effect.runPromise(main);
