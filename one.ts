#!/usr/bin/env node

import { Console, Context, Effect } from "effect";
import { readFile } from "node:fs/promises";

class InputFileName extends Context.Tag("InputFileName")<
    InputFileName,
    string
>() {}

const getNumListInput = (): Effect.Effect<number[], Error, InputFileName> =>
    Effect.gen(function* () {
        const inputFileName = yield* InputFileName;

        return yield* Effect.tryPromise({
            try: (signal) =>
                readFile(inputFileName, { encoding: "utf8", signal }).then(
                    (data) =>
                        data
                            .split("\n")
                            .map((line) => line.trim())
                            .filter((line) => line !== "")
                            .map(Number)
                            .filter(Number.isFinite),
                ),
            catch: (error) =>
                error instanceof Error ? error : new Error(String(error)),
        });
    });

const countOccurrences = (inputValues: number[]): Map<number, number> => {
    const doCount = (acc: Map<number, number>, l: number[]) => {
        if (l.length === 0) {
            return acc;
        }
        const [head, ...tail] = l;
        acc.set(head, (acc.get(head) ?? 0) + 1);
        return doCount(acc, tail);
    };
    return doCount(new Map(), inputValues);
};

const sortOccurrences = (
    occurrences: Map<number, number>,
): [number, number][] =>
    Array.from(occurrences.entries()).sort((a, b) => b[1] - a[1]);

const main = getNumListInput().pipe(
    Effect.map(countOccurrences),
    Effect.map(sortOccurrences),
    Effect.map((sortedOccurrences) => {
        const topThree = sortedOccurrences.slice(0, 3);
        const bottomThree = sortedOccurrences.slice(
            sortedOccurrences.length - 3,
            sortedOccurrences.length,
        );
        const topThreeMult = topThree.reduce((m, [v]) => m * v, 1);
        const bottomThreeMult = bottomThree.reduce((m, [v]) => m * v, 1);
        return [topThreeMult, bottomThreeMult, topThreeMult > bottomThreeMult];
    }),
    Effect.flatMap(Console.log),
);

await Effect.runPromise(
    main.pipe(
        Effect.provideService(InputFileName, "one.input.txt"),
        Effect.catchAll((error) =>
            Effect.gen(function* () {
                yield* Console.error(error.message);
                process.exitCode = 1;
            }),
        ),
    ),
);
